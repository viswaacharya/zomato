import firestore, {
  FirebaseFirestoreTypes,
} from '@react-native-firebase/firestore';
import { Food, FoodCategory, PaginatedResult } from '../../types';

const COLLECTION = 'foods';
const CATEGORY_COLLECTION = 'food_categories';

export const FoodService = {
  // ── Create ───────────────────────────────────────────────────────────────────
  createFood: async (data: Omit<Food, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> => {
    const ref = await firestore().collection(COLLECTION).add({
      ...data,
      createdAt: firestore.FieldValue.serverTimestamp(),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
    await ref.update({ id: ref.id });
    return ref.id;
  },

  // ── Get by ID ────────────────────────────────────────────────────────────────
  getFood: async (foodId: string): Promise<Food | null> => {
    const doc = await firestore().collection(COLLECTION).doc(foodId).get();
    if (!doc.exists()) return null;
    return { id: doc.id, ...doc.data() } as Food;
  },

  // ── Get by Restaurant ─────────────────────────────────────────────────────────
  getFoodsByRestaurant: async (restaurantId: string): Promise<Food[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('restaurantId', '==', restaurantId)
      .where('isAvailable', '==', true)
      .orderBy('isBestseller', 'desc')
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Food);
  },

  // ── Get by Category ───────────────────────────────────────────────────────────
  getFoodsByCategory: async (
    restaurantId: string,
    categoryId: string,
  ): Promise<Food[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('restaurantId', '==', restaurantId)
      .where('categoryId', '==', categoryId)
      .where('isAvailable', '==', true)
      .orderBy('isBestseller', 'desc')
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Food);
  },

  // ── Search ────────────────────────────────────────────────────────────────────
  searchFoods: async (
    searchQuery: string,
    restaurantId?: string,
  ): Promise<Food[]> => {
    const q = searchQuery.toLowerCase();
    let query = firestore()
      .collection(COLLECTION)
      .where('isAvailable', '==', true)
      .orderBy('name')
      .startAt(q)
      .endAt(q + '\uf8ff')
      .limit(20);

    if (restaurantId) {
      query = firestore()
        .collection(COLLECTION)
        .where('restaurantId', '==', restaurantId)
        .where('isAvailable', '==', true)
        .orderBy('name')
        .startAt(q)
        .endAt(q + '\uf8ff')
        .limit(20);
    }

    const snapshot = await query.get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Food);
  },

  // ── Get Trending Foods ────────────────────────────────────────────────────────
  getTrendingFoods: async (): Promise<Food[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('isAvailable', '==', true)
      .where('isFeatured', '==', true)
      .orderBy('rating', 'desc')
      .limit(10)
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Food);
  },

  // ── Get Bestsellers ───────────────────────────────────────────────────────────
  getBestsellers: async (restaurantId: string): Promise<Food[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('restaurantId', '==', restaurantId)
      .where('isBestseller', '==', true)
      .where('isAvailable', '==', true)
      .limit(10)
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Food);
  },

  // ── Get Veg Only ──────────────────────────────────────────────────────────────
  getVegFoods: async (restaurantId: string): Promise<Food[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('restaurantId', '==', restaurantId)
      .where('isVeg', '==', true)
      .where('isAvailable', '==', true)
      .orderBy('isBestseller', 'desc')
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Food);
  },

  // ── Update ────────────────────────────────────────────────────────────────────
  updateFood: async (foodId: string, data: Partial<Food>): Promise<void> => {
    await firestore()
      .collection(COLLECTION)
      .doc(foodId)
      .update({
        ...data,
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
  },

  // ── Toggle Availability ───────────────────────────────────────────────────────
  toggleAvailability: async (foodId: string, isAvailable: boolean): Promise<void> => {
    await firestore().collection(COLLECTION).doc(foodId).update({
      isAvailable,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── Delete Food ───────────────────────────────────────────────────────────────
  deleteFood: async (foodId: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(foodId).delete();
  },

  // ── Update Food Rating ─────────────────────────────────────────────────────────
  updateRating: async (foodId: string, rating: number, totalRatings: number): Promise<void> => {
    await firestore().collection(COLLECTION).doc(foodId).update({
      rating,
      totalRatings,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ─── CATEGORIES ──────────────────────────────────────────────────────────────

  createCategory: async (
    data: Omit<FoodCategory, 'id' | 'createdAt'>,
  ): Promise<string> => {
    const ref = await firestore().collection(CATEGORY_COLLECTION).add({
      ...data,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
    await ref.update({ id: ref.id });
    return ref.id;
  },

  getCategoriesByRestaurant: async (restaurantId: string): Promise<FoodCategory[]> => {
    const snapshot = await firestore()
      .collection(CATEGORY_COLLECTION)
      .where('restaurantId', '==', restaurantId)
      .where('isActive', '==', true)
      .orderBy('order', 'asc')
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as FoodCategory);
  },

  updateCategory: async (categoryId: string, data: Partial<FoodCategory>): Promise<void> => {
    await firestore().collection(CATEGORY_COLLECTION).doc(categoryId).update(data);
  },

  deleteCategory: async (categoryId: string): Promise<void> => {
    await firestore().collection(CATEGORY_COLLECTION).doc(categoryId).delete();
  },
};
