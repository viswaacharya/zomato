import firestore from '@react-native-firebase/firestore';
import { Address } from '../../types';

const COLLECTION = 'addresses';

export const AddressService = {
  // ── Create ───────────────────────────────────────────────────────────────────
  createAddress: async (data: Omit<Address, 'id' | 'createdAt'>): Promise<string> => {
    // If this is the first address or isDefault=true, unset others
    if (data.isDefault) {
      await AddressService.unsetDefaultAddresses(data.userId);
    }

    const ref = await firestore().collection(COLLECTION).add({
      ...data,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
    await ref.update({ id: ref.id });
    return ref.id;
  },

  // ── Get All User Addresses ─────────────────────────────────────────────────
  getUserAddresses: async (userId: string): Promise<Address[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Address);
  },

  // ── Get Address by ID ────────────────────────────────────────────────────────
  getAddress: async (addressId: string): Promise<Address | null> => {
    const doc = await firestore().collection(COLLECTION).doc(addressId).get();
    if (!doc.exists()) return null;
    return { id: doc.id, ...doc.data() } as Address;
  },

  // ── Get Default Address ───────────────────────────────────────────────────────
  getDefaultAddress: async (userId: string): Promise<Address | null> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('userId', '==', userId)
      .where('isDefault', '==', true)
      .limit(1)
      .get();

    if (snapshot.empty) return null;
    const doc = snapshot.docs[0];
    return { id: doc.id, ...doc.data() } as Address;
  },

  // ── Update ────────────────────────────────────────────────────────────────────
  updateAddress: async (addressId: string, userId: string, data: Partial<Address>): Promise<void> => {
    if (data.isDefault) {
      await AddressService.unsetDefaultAddresses(userId);
    }
    await firestore().collection(COLLECTION).doc(addressId).update(data);
  },

  // ── Delete ────────────────────────────────────────────────────────────────────
  deleteAddress: async (addressId: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(addressId).delete();
  },

  // ── Set as Default ────────────────────────────────────────────────────────────
  setAsDefault: async (addressId: string, userId: string): Promise<void> => {
    await AddressService.unsetDefaultAddresses(userId);
    await firestore().collection(COLLECTION).doc(addressId).update({ isDefault: true });
  },

  // ── Unset All Defaults ─────────────────────────────────────────────────────────
  unsetDefaultAddresses: async (userId: string): Promise<void> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('userId', '==', userId)
      .where('isDefault', '==', true)
      .get();

    const batch = firestore().batch();
    snapshot.docs.forEach((doc) => {
      batch.update(doc.ref, { isDefault: false });
    });
    await batch.commit();
  },
};
