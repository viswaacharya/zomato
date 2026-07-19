import firestore, {
  FirebaseFirestoreTypes,
} from '@react-native-firebase/firestore';
import { Restaurant, PaginatedResult } from '../../types';

const COLLECTION = 'restaurants';

export interface RestaurantFilter {
  cuisineType?: string;
  isVeg?: boolean;
  maxDeliveryFee?: number;
  minRating?: number;
  maxDeliveryTime?: number;
  hasOffers?: boolean;
  sortBy?: 'rating' | 'deliveryTime' | 'distance' | 'popularity';
  sortOrder?: 'asc' | 'desc';
}

export const RestaurantService = {
  // ── Create ───────────────────────────────────────────────────────────────────
  createRestaurant: async (
    data: Omit<Restaurant, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<string> => {
    const ref = await firestore().collection(COLLECTION).add({
      ...data,
      createdAt: firestore.FieldValue.serverTimestamp(),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
    await ref.update({ id: ref.id });
    return ref.id;
  },

  // ── Get by ID ────────────────────────────────────────────────────────────────
  getRestaurant: async (restaurantId: string): Promise<Restaurant | null> => {
    const doc = await firestore().collection(COLLECTION).doc(restaurantId).get();
    if (!doc.exists()) return null;
    return { id: doc.id, ...doc.data() } as Restaurant;
  },

  // ── Get All Active (Paginated) ─────────────────────────────────────────────
  getRestaurants: async (
    lastDoc?: FirebaseFirestoreTypes.QueryDocumentSnapshot,
    limit = 15,
    filter?: RestaurantFilter,
  ): Promise<PaginatedResult<Restaurant>> => {
    let query = firestore()
      .collection(COLLECTION)
      .where('isActive', '==', true)
      .where('isVerified', '==', true);

    if (filter?.minRating) {
      query = query.where('rating', '>=', filter.minRating);
    }
    if (filter?.maxDeliveryFee !== undefined) {
      query = query.where('deliveryFee', '<=', filter.maxDeliveryFee);
    }
    if (filter?.maxDeliveryTime) {
      query = query.where('avgDeliveryTime', '<=', filter.maxDeliveryTime);
    }

    // Sort
    const sortField = filter?.sortBy === 'rating' ? 'rating'
      : filter?.sortBy === 'deliveryTime' ? 'avgDeliveryTime'
      : filter?.sortBy === 'popularity' ? 'totalOrders'
      : 'createdAt';

    query = query.orderBy(sortField, filter?.sortOrder ?? 'desc').limit(limit);

    if (lastDoc) {
      query = query.startAfter(lastDoc);
    }

    const snapshot = await query.get();
    return {
      data: snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Restaurant),
      lastDoc: snapshot.docs[snapshot.docs.length - 1] ?? null,
      hasMore: snapshot.docs.length === limit,
    };
  },

  // ── Search ────────────────────────────────────────────────────────────────────
  searchRestaurants: async (searchQuery: string): Promise<Restaurant[]> => {
    const q = searchQuery.toLowerCase();
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('isActive', '==', true)
      .where('isVerified', '==', true)
      .orderBy('name')
      .startAt(q)
      .endAt(q + '\uf8ff')
      .limit(20)
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Restaurant);
  },

  // ── Get by Category ───────────────────────────────────────────────────────────
  getRestaurantsByCategory: async (categoryId: string): Promise<Restaurant[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('categoryIds', 'array-contains', categoryId)
      .where('isActive', '==', true)
      .where('isVerified', '==', true)
      .orderBy('rating', 'desc')
      .limit(20)
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Restaurant);
  },

  // ── Get Trending ──────────────────────────────────────────────────────────────
  getTrendingRestaurants: async (): Promise<Restaurant[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('isActive', '==', true)
      .where('isVerified', '==', true)
      .orderBy('totalOrders', 'desc')
      .limit(10)
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Restaurant);
  },

  // ── Get Highly Rated ─────────────────────────────────────────────────────────
  getTopRatedRestaurants: async (): Promise<Restaurant[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('isActive', '==', true)
      .where('isVerified', '==', true)
      .where('rating', '>=', 4.0)
      .orderBy('rating', 'desc')
      .limit(10)
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Restaurant);
  },

  // ── Update ────────────────────────────────────────────────────────────────────
  updateRestaurant: async (
    restaurantId: string,
    data: Partial<Restaurant>,
  ): Promise<void> => {
    await firestore()
      .collection(COLLECTION)
      .doc(restaurantId)
      .update({
        ...data,
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
  },

  // ── Toggle Open Status ────────────────────────────────────────────────────────
  toggleOpenStatus: async (restaurantId: string, isOpen: boolean): Promise<void> => {
    await firestore().collection(COLLECTION).doc(restaurantId).update({
      isOpen,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── Real-time Subscription ────────────────────────────────────────────────────
  subscribeToRestaurant: (
    restaurantId: string,
    callback: (restaurant: Restaurant | null) => void,
  ): (() => void) => {
    return firestore()
      .collection(COLLECTION)
      .doc(restaurantId)
      .onSnapshot((doc) => {
        if (doc.exists()) {
          callback({ id: doc.id, ...doc.data() } as Restaurant);
        } else {
          callback(null);
        }
      });
  },

  // ── Update Rating (Called from Cloud Function) ────────────────────────────────
  updateRating: async (
    restaurantId: string,
    newRating: number,
    totalRatings: number,
  ): Promise<void> => {
    await firestore().collection(COLLECTION).doc(restaurantId).update({
      rating: newRating,
      totalRatings,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── Admin: Verify Restaurant ──────────────────────────────────────────────────
  verifyRestaurant: async (restaurantId: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(restaurantId).update({
      isVerified: true,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── Admin: Suspend Restaurant ─────────────────────────────────────────────────
  suspendRestaurant: async (restaurantId: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(restaurantId).update({
      isActive: false,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },
};
