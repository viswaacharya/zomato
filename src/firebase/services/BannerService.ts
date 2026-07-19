import firestore from '@react-native-firebase/firestore';
import { Banner } from '../../types';

const COLLECTION = 'banners';

export const BannerService = {
  getActiveBanners: async (): Promise<Banner[]> => {
    const now = new Date();
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('isActive', '==', true)
      .orderBy('order', 'asc')
      .limit(10)
      .get();

    return snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }) as Banner)
      .filter((b) => {
        const end = b.endDate?.toDate?.();
        return !end || end > now;
      });
  },

  createBanner: async (data: Omit<Banner, 'id' | 'createdAt'>): Promise<string> => {
    const ref = await firestore().collection(COLLECTION).add({
      ...data,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
    await ref.update({ id: ref.id });
    return ref.id;
  },

  updateBanner: async (bannerId: string, data: Partial<Banner>): Promise<void> => {
    await firestore().collection(COLLECTION).doc(bannerId).update(data);
  },

  deleteBanner: async (bannerId: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(bannerId).delete();
  },

  getAllBanners: async (): Promise<Banner[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .orderBy('order', 'asc')
      .get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Banner);
  },
};
