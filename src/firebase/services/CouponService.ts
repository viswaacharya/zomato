import firestore from '@react-native-firebase/firestore';
import { Coupon } from '../../types';

const COLLECTION = 'coupons';
const USAGE_COLLECTION = 'coupon_usage';

export const CouponService = {
  // ── Validate & Apply Coupon ────────────────────────────────────────────────
  validateCoupon: async (
    code: string,
    userId: string,
    orderAmount: number,
    restaurantId: string,
  ): Promise<{ valid: boolean; discount: number; message: string; coupon?: Coupon }> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('code', '==', code.toUpperCase())
      .where('isActive', '==', true)
      .limit(1)
      .get();

    if (snapshot.empty) return { valid: false, discount: 0, message: 'Invalid coupon code' };

    const doc = snapshot.docs[0];
    const coupon = { id: doc.id, ...doc.data() } as Coupon;

    // Check expiry
    if (coupon.expiryDate && coupon.expiryDate.toDate() < new Date()) {
      return { valid: false, discount: 0, message: 'This coupon has expired' };
    }

    // Check usage limit
    if (coupon.usageLimit > 0 && coupon.usageCount >= coupon.usageLimit) {
      return { valid: false, discount: 0, message: 'Coupon usage limit reached' };
    }

    // Check min order amount
    if (orderAmount < coupon.minOrderAmount) {
      return {
        valid: false, discount: 0,
        message: `Minimum order amount is ₹${coupon.minOrderAmount}`,
      };
    }

    // Check per-user limit
    if (coupon.perUserLimit > 0) {
      const usageSnap = await firestore()
        .collection(USAGE_COLLECTION)
        .where('couponId', '==', coupon.id)
        .where('userId', '==', userId)
        .get();
      if (usageSnap.size >= coupon.perUserLimit) {
        return { valid: false, discount: 0, message: 'You have already used this coupon' };
      }
    }

    // Check restaurant restriction
    if (coupon.applicableRestaurantIds?.length > 0 && !coupon.applicableRestaurantIds.includes(restaurantId)) {
      return { valid: false, discount: 0, message: 'Coupon not valid for this restaurant' };
    }

    // Calculate discount
    let discount = 0;
    if (coupon.type === 'percentage') {
      discount = Math.min((orderAmount * coupon.discountValue) / 100, coupon.maxDiscount || Infinity);
    } else if (coupon.type === 'flat') {
      discount = Math.min(coupon.discountValue, orderAmount);
    } else if (coupon.type === 'free_delivery') {
      discount = 0; // handled separately
    }

    return { valid: true, discount, message: 'Coupon applied successfully!', coupon };
  },

  // ── Record Usage ─────────────────────────────────────────────────────────────
  recordUsage: async (couponId: string, userId: string, orderId: string): Promise<void> => {
    await firestore().collection(USAGE_COLLECTION).add({ couponId, userId, orderId, usedAt: firestore.FieldValue.serverTimestamp() });
    await firestore().collection(COLLECTION).doc(couponId).update({
      usageCount: firestore.FieldValue.increment(1),
    });
  },

  // ── Get All Active Coupons (Admin) ────────────────────────────────────────
  getActiveCoupons: async (): Promise<Coupon[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('isActive', '==', true)
      .orderBy('expiryDate', 'asc')
      .get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Coupon);
  },

  // ── Create Coupon ─────────────────────────────────────────────────────────
  createCoupon: async (data: Omit<Coupon, 'id' | 'createdAt' | 'usageCount'>): Promise<string> => {
    const ref = await firestore().collection(COLLECTION).add({
      ...data,
      usageCount: 0,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
    await ref.update({ id: ref.id });
    return ref.id;
  },

  // ── Update / Delete ───────────────────────────────────────────────────────
  updateCoupon: async (id: string, data: Partial<Coupon>): Promise<void> => {
    await firestore().collection(COLLECTION).doc(id).update(data);
  },

  deleteCoupon: async (id: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(id).delete();
  },
};
