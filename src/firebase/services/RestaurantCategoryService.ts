import firestore from '@react-native-firebase/firestore';
import { RestaurantCategory } from '../../types';

const COLLECTION = 'restaurant_categories';

export const RestaurantCategoryService = {
  getAll: async (): Promise<RestaurantCategory[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('isActive', '==', true)
      .orderBy('order', 'asc')
      .get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as RestaurantCategory);
  },

  create: async (data: Omit<RestaurantCategory, 'id' | 'createdAt'>): Promise<string> => {
    const ref = await firestore().collection(COLLECTION).add({
      ...data,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
    await ref.update({ id: ref.id });
    return ref.id;
  },

  update: async (id: string, data: Partial<RestaurantCategory>): Promise<void> => {
    await firestore().collection(COLLECTION).doc(id).update(data);
  },

  delete: async (id: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(id).delete();
  },
};
