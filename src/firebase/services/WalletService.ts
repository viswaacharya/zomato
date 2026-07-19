import firestore from '@react-native-firebase/firestore';
import { Wallet, Transaction } from '../../types';

const WALLET_COLLECTION = 'wallet';
const TRANSACTION_COLLECTION = 'transactions';

export const WalletService = {
  // ── Get Wallet ────────────────────────────────────────────────────────────
  getWallet: async (userId: string): Promise<Wallet | null> => {
    const doc = await firestore().collection(WALLET_COLLECTION).doc(userId).get();
    if (!doc.exists()) return null;
    return doc.data() as Wallet;
  },

  // ── Create Wallet (on signup) ─────────────────────────────────────────────
  createWallet: async (userId: string): Promise<void> => {
    await firestore().collection(WALLET_COLLECTION).doc(userId).set({
      userId,
      balance: 0,
      totalCredited: 0,
      totalDebited: 0,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  },

  // ── Subscribe to Wallet ───────────────────────────────────────────────────
  subscribeToWallet: (userId: string, callback: (wallet: Wallet | null) => void): (() => void) => {
    return firestore()
      .collection(WALLET_COLLECTION)
      .doc(userId)
      .onSnapshot((doc) => {
        callback(doc.exists() ? (doc.data() as Wallet) : null);
      });
  },

  // ── Atomic Transaction ────────────────────────────────────────────────────
  processTransaction: async (
    userId: string,
    amount: number,
    type: Transaction['type'],
    description: string,
    orderId = '',
  ): Promise<void> => {
    await firestore().runTransaction(async (txn) => {
      const walletRef = firestore().collection(WALLET_COLLECTION).doc(userId);
      const walletDoc = await txn.get(walletRef);

      let currentBalance = 0;
      if (walletDoc.exists()) {
        currentBalance = (walletDoc.data() as Wallet).balance;
      }

      const isCredit = ['credit', 'refund', 'cashback', 'top_up'].includes(type);
      const newBalance = isCredit ? currentBalance + amount : currentBalance - amount;

      if (!isCredit && newBalance < 0) {
        throw new Error('INSUFFICIENT_BALANCE');
      }

      // Update wallet
      txn.set(walletRef, {
        userId,
        balance: newBalance,
        totalCredited: isCredit
          ? firestore.FieldValue.increment(amount)
          : firestore.FieldValue.increment(0),
        totalDebited: !isCredit
          ? firestore.FieldValue.increment(amount)
          : firestore.FieldValue.increment(0),
        updatedAt: firestore.FieldValue.serverTimestamp(),
      }, { merge: true });

      // Create transaction record
      const txnRef = firestore().collection(TRANSACTION_COLLECTION).doc();
      txn.set(txnRef, {
        id: txnRef.id,
        userId,
        type,
        amount,
        description,
        orderId,
        balance: newBalance,
        status: 'success',
        createdAt: firestore.FieldValue.serverTimestamp(),
      });
    });
  },

  // ── Get Transactions ──────────────────────────────────────────────────────
  getTransactions: async (userId: string, limit = 20): Promise<Transaction[]> => {
    const snapshot = await firestore()
      .collection(TRANSACTION_COLLECTION)
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Transaction);
  },
};
