import firestore, {
  FirebaseFirestoreTypes,
} from '@react-native-firebase/firestore';
import { Order, OrderStatus, PaginatedResult } from '../../types';

const COLLECTION = 'orders';

export const OrderService = {
  // ── Place Order ───────────────────────────────────────────────────────────────
  placeOrder: async (data: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> => {
    const ref = await firestore().collection(COLLECTION).add({
      ...data,
      statusHistory: [
        {
          status: 'pending',
          timestamp: firestore.FieldValue.serverTimestamp(),
          note: 'Order placed',
        },
      ],
      createdAt: firestore.FieldValue.serverTimestamp(),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
    await ref.update({ id: ref.id });
    return ref.id;
  },

  // ── Get Order ─────────────────────────────────────────────────────────────────
  getOrder: async (orderId: string): Promise<Order | null> => {
    const doc = await firestore().collection(COLLECTION).doc(orderId).get();
    if (!doc.exists()) return null;
    return { id: doc.id, ...doc.data() } as Order;
  },

  // ── Get User Orders (Paginated) ───────────────────────────────────────────────
  getUserOrders: async (
    userId: string,
    lastDoc?: FirebaseFirestoreTypes.QueryDocumentSnapshot,
    limit = 10,
  ): Promise<PaginatedResult<Order>> => {
    let query = firestore()
      .collection(COLLECTION)
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(limit);

    if (lastDoc) {
      query = query.startAfter(lastDoc);
    }

    const snapshot = await query.get();
    return {
      data: snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Order),
      lastDoc: snapshot.docs[snapshot.docs.length - 1] ?? null,
      hasMore: snapshot.docs.length === limit,
    };
  },

  // ── Get Restaurant Orders ─────────────────────────────────────────────────────
  getRestaurantOrders: async (
    restaurantId: string,
    status?: OrderStatus,
    lastDoc?: FirebaseFirestoreTypes.QueryDocumentSnapshot,
    limit = 20,
  ): Promise<PaginatedResult<Order>> => {
    let query: FirebaseFirestoreTypes.Query = firestore()
      .collection(COLLECTION)
      .where('restaurantId', '==', restaurantId);

    if (status) {
      query = query.where('status', '==', status);
    }

    query = query.orderBy('createdAt', 'desc').limit(limit);

    if (lastDoc) {
      query = query.startAfter(lastDoc);
    }

    const snapshot = await query.get();
    return {
      data: snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Order),
      lastDoc: snapshot.docs[snapshot.docs.length - 1] ?? null,
      hasMore: snapshot.docs.length === limit,
    };
  },

  // ── Subscribe to Order (Real-time tracking) ───────────────────────────────────
  subscribeToOrder: (
    orderId: string,
    callback: (order: Order | null) => void,
  ): (() => void) => {
    return firestore()
      .collection(COLLECTION)
      .doc(orderId)
      .onSnapshot((doc) => {
        if (doc.exists()) {
          callback({ id: doc.id, ...doc.data() } as Order);
        } else {
          callback(null);
        }
      });
  },

  // ── Subscribe to Active Orders ─────────────────────────────────────────────────
  subscribeToActiveOrders: (
    userId: string,
    callback: (orders: Order[]) => void,
  ): (() => void) => {
    const activeStatuses: OrderStatus[] = [
      'pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'out_for_delivery',
    ];
    return firestore()
      .collection(COLLECTION)
      .where('userId', '==', userId)
      .where('status', 'in', activeStatuses)
      .orderBy('createdAt', 'desc')
      .onSnapshot((snapshot) => {
        callback(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Order));
      });
  },

  // ── Update Status ─────────────────────────────────────────────────────────────
  updateOrderStatus: async (
    orderId: string,
    status: OrderStatus,
    note = '',
  ): Promise<void> => {
    await firestore()
      .collection(COLLECTION)
      .doc(orderId)
      .update({
        status,
        statusHistory: firestore.FieldValue.arrayUnion({
          status,
          timestamp: firestore.FieldValue.serverTimestamp(),
          note,
        }),
        updatedAt: firestore.FieldValue.serverTimestamp(),
        ...(status === 'delivered' ? { actualDeliveryTime: firestore.FieldValue.serverTimestamp() } : {}),
      });
  },

  // ── Cancel Order ─────────────────────────────────────────────────────────────
  cancelOrder: async (orderId: string, reason: string): Promise<void> => {
    await OrderService.updateOrderStatus(orderId, 'cancelled', reason);
    await firestore().collection(COLLECTION).doc(orderId).update({
      cancellationReason: reason,
    });
  },

  // ── Assign Delivery Agent ──────────────────────────────────────────────────────
  assignDeliveryAgent: async (orderId: string, agentId: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(orderId).update({
      deliveryAgentId: agentId,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── Save Rating ───────────────────────────────────────────────────────────────
  saveRating: async (
    orderId: string,
    rating: Order['rating'],
  ): Promise<void> => {
    await firestore().collection(COLLECTION).doc(orderId).update({
      rating: { ...rating, isRated: true },
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── Save Invoice URL ──────────────────────────────────────────────────────────
  saveInvoiceURL: async (orderId: string, invoiceURL: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(orderId).update({
      invoiceURL,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── Update Payment Status ─────────────────────────────────────────────────────
  updatePaymentStatus: async (
    orderId: string,
    paymentStatus: Order['paymentStatus'],
    stripePaymentIntentId?: string,
  ): Promise<void> => {
    await firestore()
      .collection(COLLECTION)
      .doc(orderId)
      .update({
        paymentStatus,
        ...(stripePaymentIntentId ? { stripePaymentIntentId } : {}),
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
  },

  // ── Admin: All Orders ─────────────────────────────────────────────────────────
  getAllOrders: async (
    status?: OrderStatus,
    lastDoc?: FirebaseFirestoreTypes.QueryDocumentSnapshot,
    limit = 20,
  ): Promise<PaginatedResult<Order>> => {
    let query: FirebaseFirestoreTypes.Query = firestore().collection(COLLECTION);

    if (status) {
      query = query.where('status', '==', status);
    }

    query = query.orderBy('createdAt', 'desc').limit(limit);

    if (lastDoc) {
      query = query.startAfter(lastDoc);
    }

    const snapshot = await query.get();
    return {
      data: snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Order),
      lastDoc: snapshot.docs[snapshot.docs.length - 1] ?? null,
      hasMore: snapshot.docs.length === limit,
    };
  },
};
