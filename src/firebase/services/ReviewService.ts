import firestore from '@react-native-firebase/firestore';
import { Review } from '../../types';

const COLLECTION = 'reviews';

export const ReviewService = {
  // ── Create Review ─────────────────────────────────────────────────────────
  createReview: async (data: Omit<Review, 'id' | 'createdAt' | 'likes'>): Promise<string> => {
    const ref = await firestore().collection(COLLECTION).add({
      ...data,
      likes: 0,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
    await ref.update({ id: ref.id });
    return ref.id;
  },

  // ── Get Restaurant Reviews ────────────────────────────────────────────────
  getRestaurantReviews: async (restaurantId: string, limit = 20): Promise<Review[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('restaurantId', '==', restaurantId)
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Review);
  },

  // ── Get User Reviews ──────────────────────────────────────────────────────
  getUserReviews: async (userId: string): Promise<Review[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Review);
  },

  // ── Like Review ────────────────────────────────────────────────────────────
  likeReview: async (reviewId: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(reviewId).update({
      likes: firestore.FieldValue.increment(1),
    });
  },

  // ── Delete Review ──────────────────────────────────────────────────────────
  deleteReview: async (reviewId: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(reviewId).delete();
  },
};
