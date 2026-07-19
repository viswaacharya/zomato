import firestore, {
  FirebaseFirestoreTypes,
} from '@react-native-firebase/firestore';
import { User } from '../../types';

const COLLECTION = 'users';

export const UserService = {
  // ── Create ──────────────────────────────────────────────────────────────────
  createUser: async (data: Omit<User, 'createdAt' | 'updatedAt'>): Promise<void> => {
    await firestore()
      .collection(COLLECTION)
      .doc(data.id)
      .set({
        ...data,
        createdAt: firestore.FieldValue.serverTimestamp(),
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
  },

  // ── Read ─────────────────────────────────────────────────────────────────────
  getUser: async (userId: string): Promise<User | null> => {
    const doc = await firestore().collection(COLLECTION).doc(userId).get();
    if (!doc.exists()) return null;
    return { id: doc.id, ...doc.data() } as User;
  },

  // ── Update ───────────────────────────────────────────────────────────────────
  updateUser: async (userId: string, data: Partial<User>): Promise<void> => {
    await firestore()
      .collection(COLLECTION)
      .doc(userId)
      .update({
        ...data,
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
  },

  // ── Deactivate ───────────────────────────────────────────────────────────────
  deactivateUser: async (userId: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(userId).update({
      isActive: false,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── FCM Token Management ─────────────────────────────────────────────────────
  addFCMToken: async (userId: string, token: string): Promise<void> => {
    await firestore()
      .collection(COLLECTION)
      .doc(userId)
      .update({
        fcmTokens: firestore.FieldValue.arrayUnion(token),
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
  },

  removeFCMToken: async (userId: string, token: string): Promise<void> => {
    await firestore()
      .collection(COLLECTION)
      .doc(userId)
      .update({
        fcmTokens: firestore.FieldValue.arrayRemove(token),
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
  },

  // ── Real-time Subscription ───────────────────────────────────────────────────
  subscribeToUser: (
    userId: string,
    callback: (user: User | null) => void,
  ): (() => void) => {
    return firestore()
      .collection(COLLECTION)
      .doc(userId)
      .onSnapshot((doc) => {
        if (doc.exists()) {
          callback({ id: doc.id, ...doc.data() } as User);
        } else {
          callback(null);
        }
      });
  },

  // ── Update Default Address ───────────────────────────────────────────────────
  setDefaultAddress: async (userId: string, addressId: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(userId).update({
      defaultAddressId: addressId,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── Update Wallet Balance ─────────────────────────────────────────────────────
  updateWalletBalance: async (userId: string, amount: number): Promise<void> => {
    await firestore()
      .collection(COLLECTION)
      .doc(userId)
      .update({
        walletBalance: firestore.FieldValue.increment(amount),
        updatedAt: firestore.FieldValue.serverTimestamp(),
      });
  },

  // ── Update Photo ─────────────────────────────────────────────────────────────
  updateProfilePhoto: async (userId: string, photoURL: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(userId).update({
      photoURL,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── Admin: List All Users ─────────────────────────────────────────────────────
  listUsers: async (
    lastDoc?: FirebaseFirestoreTypes.QueryDocumentSnapshot,
    limit = 20,
  ) => {
    let query = firestore()
      .collection(COLLECTION)
      .orderBy('createdAt', 'desc')
      .limit(limit);

    if (lastDoc) {
      query = query.startAfter(lastDoc);
    }

    const snapshot = await query.get();
    return {
      data: snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as User),
      lastDoc: snapshot.docs[snapshot.docs.length - 1] ?? null,
      hasMore: snapshot.docs.length === limit,
    };
  },
};
