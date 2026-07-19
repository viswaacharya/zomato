import * as functions from 'firebase-functions/v2';
import * as admin from 'firebase-admin';
import Stripe from 'stripe';

admin.initializeApp();

const db = admin.firestore();
const messaging = admin.messaging();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? '', {
  apiVersion: '2023-10-16',
});

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: Send Push Notification
// ─────────────────────────────────────────────────────────────────────────────
async function sendPushNotification(
  userId: string,
  title: string,
  body: string,
  data: Record<string, string> = {},
): Promise<void> {
  const userDoc = await db.collection('users').doc(userId).get();
  if (!userDoc.exists) return;

  const fcmTokens: string[] = userDoc.data()?.fcmTokens ?? [];
  if (!fcmTokens.length) return;

  // Store notification in Firestore
  await db.collection('notifications').add({
    id: '',
    userId,
    title,
    body,
    type: data.type ?? 'system',
    targetId: data.orderId ?? '',
    imageURL: '',
    isRead: false,
    data,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // Send to all user devices
  const messages = fcmTokens.map((token) => ({
    token,
    notification: { title, body },
    data,
    android: { notification: { channelId: 'default', priority: 'high' as const } },
    apns: { payload: { aps: { badge: 1, sound: 'default' } } },
  }));

  await messaging.sendEach(messages);
}

// ─────────────────────────────────────────────────────────────────────────────
// TRIGGER: On Order Created
// ─────────────────────────────────────────────────────────────────────────────
export const onOrderCreated = functions.firestore.onDocumentCreated(
  'orders/{orderId}',
  async (event) => {
    const order = event.data?.data();
    if (!order) return;

    // Notify customer
    await sendPushNotification(
      order.userId,
      '🎉 Order Placed!',
      `Your order from ${order.restaurantName} has been placed successfully`,
      { type: 'order_confirmed', orderId: event.params.orderId },
    );

    // Notify restaurant (if they have FCM)
    const restaurantDoc = await db.collection('restaurants').doc(order.restaurantId).get();
    const ownerId: string = restaurantDoc.data()?.ownerId;
    if (ownerId) {
      await sendPushNotification(
        ownerId,
        '🆕 New Order Received!',
        `Order #${event.params.orderId.slice(-6).toUpperCase()} — ₹${order.grandTotal}`,
        { type: 'new_order', orderId: event.params.orderId },
      );
    }
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// TRIGGER: On Order Status Updated
// ─────────────────────────────────────────────────────────────────────────────
export const onOrderStatusUpdated = functions.firestore.onDocumentUpdated(
  'orders/{orderId}',
  async (event) => {
    const before = event.data?.before?.data();
    const after = event.data?.after?.data();
    if (!before || !after || before.status === after.status) return;

    const STATUS_MESSAGES: Record<string, { title: string; body: string }> = {
      confirmed: { title: '✅ Order Confirmed!', body: `${after.restaurantName} accepted your order` },
      preparing: { title: '👨‍🍳 Cooking Started!', body: `${after.restaurantName} is preparing your food` },
      picked_up: { title: '🏍️ Order Picked Up!', body: 'Your order is on its way' },
      out_for_delivery: { title: '🚀 Out for Delivery!', body: 'Your order will arrive soon' },
      delivered: { title: '🎉 Delivered!', body: 'Enjoy your meal! Don\'t forget to rate.' },
      cancelled: { title: '❌ Order Cancelled', body: after.cancellationReason || 'Your order was cancelled' },
    };

    const msg = STATUS_MESSAGES[after.status];
    if (!msg) return;

    await sendPushNotification(
      after.userId,
      msg.title,
      msg.body,
      { type: `order_${after.status}`, orderId: event.params.orderId },
    );
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// HTTP: Validate Coupon (Server-side)
// ─────────────────────────────────────────────────────────────────────────────
export const validateCoupon = functions.https.onCall(
  { enforceAppCheck: true },
  async (request) => {
    const { code, userId, orderAmount, restaurantId } = request.data;

    if (!code || !userId || !orderAmount) {
      throw new functions.https.HttpsError('invalid-argument', 'Missing required fields');
    }

    const snapshot = await db
      .collection('coupons')
      .where('code', '==', code.toUpperCase())
      .where('isActive', '==', true)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return { valid: false, discount: 0, message: 'Invalid coupon code' };
    }

    const coupon = snapshot.docs[0].data();
    const now = new Date();

    if (coupon.expiryDate && coupon.expiryDate.toDate() < now) {
      return { valid: false, discount: 0, message: 'Coupon has expired' };
    }

    if (coupon.usageLimit > 0 && coupon.usageCount >= coupon.usageLimit) {
      return { valid: false, discount: 0, message: 'Coupon usage limit reached' };
    }

    if (orderAmount < coupon.minOrderAmount) {
      return {
        valid: false, discount: 0,
        message: `Minimum order amount is ₹${coupon.minOrderAmount}`,
      };
    }

    let discount = 0;
    if (coupon.type === 'percentage') {
      discount = Math.min((orderAmount * coupon.discountValue) / 100, coupon.maxDiscount || Infinity);
    } else if (coupon.type === 'flat') {
      discount = Math.min(coupon.discountValue, orderAmount);
    }

    return { valid: true, discount, message: 'Coupon applied successfully!' };
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// HTTP: Process Wallet Transaction (Atomic)
// ─────────────────────────────────────────────────────────────────────────────
export const processWalletTransaction = functions.https.onCall(
  { enforceAppCheck: true },
  async (request) => {
    const { userId, amount, type, description, orderId } = request.data;

    if (!userId || !amount || !type) {
      throw new functions.https.HttpsError('invalid-argument', 'Missing required fields');
    }

    const walletRef = db.collection('wallet').doc(userId);

    return db.runTransaction(async (txn) => {
      const walletDoc = await txn.get(walletRef);
      const currentBalance = walletDoc.exists ? (walletDoc.data()?.balance ?? 0) : 0;
      const isCredit = ['credit', 'refund', 'cashback', 'top_up'].includes(type);
      const newBalance = isCredit ? currentBalance + amount : currentBalance - amount;

      if (!isCredit && newBalance < 0) {
        throw new functions.https.HttpsError('failed-precondition', 'Insufficient wallet balance');
      }

      txn.set(walletRef, {
        userId,
        balance: newBalance,
        totalCredited: isCredit
          ? admin.firestore.FieldValue.increment(amount)
          : admin.firestore.FieldValue.increment(0),
        totalDebited: !isCredit
          ? admin.firestore.FieldValue.increment(amount)
          : admin.firestore.FieldValue.increment(0),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { merge: true });

      const txnRef = db.collection('transactions').doc();
      txn.set(txnRef, {
        id: txnRef.id,
        userId,
        type,
        amount,
        description,
        orderId: orderId ?? '',
        balance: newBalance,
        status: 'success',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return { success: true, newBalance };
    });
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// TRIGGER: On User Deleted — Cleanup
// ─────────────────────────────────────────────────────────────────────────────
export const onUserDeleted = functions.auth.onUserDeleted(async (user) => {
  const userId = user.uid;
  const batch = db.batch();

  // Delete user data
  batch.delete(db.collection('users').doc(userId));
  batch.delete(db.collection('wallet').doc(userId));
  batch.delete(db.collection('cart').doc(userId));

  // Mark addresses as deleted
  const addresses = await db.collection('addresses').where('userId', '==', userId).get();
  addresses.docs.forEach((doc) => batch.delete(doc.ref));

  await batch.commit();
});

// ─────────────────────────────────────────────────────────────────────────────
// TRIGGER: Recalculate Restaurant Rating On Review
// ─────────────────────────────────────────────────────────────────────────────
export const onReviewCreated = functions.firestore.onDocumentCreated(
  'reviews/{reviewId}',
  async (event) => {
    const review = event.data?.data();
    if (!review?.restaurantId) return;

    const reviews = await db
      .collection('reviews')
      .where('restaurantId', '==', review.restaurantId)
      .get();

    if (reviews.empty) return;

    const totalRatings = reviews.size;
    const avgRating =
      reviews.docs.reduce((sum, doc) => sum + (doc.data().overallRating ?? 0), 0) / totalRatings;

    await db.collection('restaurants').doc(review.restaurantId).update({
      rating: Math.round(avgRating * 10) / 10,
      totalRatings,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// CALLABLE: Send Promotional Notification (Admin Only)
// ─────────────────────────────────────────────────────────────────────────────
export const sendPromotionalNotification = functions.https.onCall(
  { enforceAppCheck: true },
  async (request) => {
    // Verify admin role
    const callerDoc = await db.collection('users').doc(request.auth?.uid ?? '').get();
    if (callerDoc.data()?.role !== 'admin') {
      throw new functions.https.HttpsError('permission-denied', 'Admin access required');
    }

    const { title, body, data } = request.data;

    // Get all active users with FCM tokens
    const usersSnap = await db
      .collection('users')
      .where('isActive', '==', true)
      .where('fcmTokens', '!=', [])
      .limit(500)
      .get();

    const messages = usersSnap.docs.flatMap((doc) => {
      const tokens: string[] = doc.data().fcmTokens ?? [];
      return tokens.map((token) => ({
        token,
        notification: { title, body },
        data: data ?? {},
      }));
    });

    if (messages.length === 0) return { sent: 0 };

    const result = await messaging.sendEach(messages);
    return { sent: result.successCount, failed: result.failureCount };
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// HTTP: Create Stripe Payment Intent
// ─────────────────────────────────────────────────────────────────────────────
export const createPaymentIntent = functions.https.onCall(
  { enforceAppCheck: true },
  async (request) => {
    const { amount, currency = 'inr', userId } = request.data;

    if (!amount || !userId) {
      throw new functions.https.HttpsError('invalid-argument', 'Missing amount or userId');
    }

    try {
      // Create a PaymentIntent with the specified amount
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Stripe expects amounts in the smallest currency unit
        currency,
        metadata: { userId },
      });

      return {
        clientSecret: paymentIntent.client_secret,
      };
    } catch (error: any) {
      console.error('Stripe error:', error);
      throw new functions.https.HttpsError('internal', error.message);
    }
  },
);
