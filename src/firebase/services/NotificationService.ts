import firestore from '@react-native-firebase/firestore';
import messaging from '@react-native-firebase/messaging';
import { AppNotification, NotificationType } from '../../types';

const COLLECTION = 'notifications';

export const NotificationService = {
  // ── Request Permission ────────────────────────────────────────────────────────
  requestPermission: async (): Promise<boolean> => {
    const authStatus = await messaging().requestPermission();
    return (
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL
    );
  },

  // ── Get FCM Token ────────────────────────────────────────────────────────────
  getFCMToken: async (): Promise<string | null> => {
    try {
      return await messaging().getToken();
    } catch {
      return null;
    }
  },

  // ── Store Notification ────────────────────────────────────────────────────────
  createNotification: async (
    data: Omit<AppNotification, 'id' | 'createdAt'>,
  ): Promise<string> => {
    const ref = await firestore().collection(COLLECTION).add({
      ...data,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
    await ref.update({ id: ref.id });
    return ref.id;
  },

  // ── Get User Notifications (Paginated) ───────────────────────────────────────
  getUserNotifications: async (
    userId: string,
    limit = 20,
  ): Promise<AppNotification[]> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as AppNotification);
  },

  // ── Subscribe to Notifications ────────────────────────────────────────────────
  subscribeToNotifications: (
    userId: string,
    callback: (notifications: AppNotification[]) => void,
  ): (() => void) => {
    return firestore()
      .collection(COLLECTION)
      .where('userId', '==', userId)
      .where('isRead', '==', false)
      .orderBy('createdAt', 'desc')
      .onSnapshot((snapshot) => {
        callback(
          snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as AppNotification),
        );
      });
  },

  // ── Mark as Read ──────────────────────────────────────────────────────────────
  markAsRead: async (notificationId: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(notificationId).update({ isRead: true });
  },

  // ── Mark All as Read ──────────────────────────────────────────────────────────
  markAllAsRead: async (userId: string): Promise<void> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('userId', '==', userId)
      .where('isRead', '==', false)
      .get();

    const batch = firestore().batch();
    snapshot.docs.forEach((doc) => batch.update(doc.ref, { isRead: true }));
    await batch.commit();
  },

  // ── Get Unread Count ──────────────────────────────────────────────────────────
  getUnreadCount: async (userId: string): Promise<number> => {
    const snapshot = await firestore()
      .collection(COLLECTION)
      .where('userId', '==', userId)
      .where('isRead', '==', false)
      .get();

    return snapshot.size;
  },

  // ── Delete Notification ───────────────────────────────────────────────────────
  deleteNotification: async (notificationId: string): Promise<void> => {
    await firestore().collection(COLLECTION).doc(notificationId).delete();
  },

  // ── Subscribe to Token Refresh ────────────────────────────────────────────────
  onTokenRefresh: (callback: (token: string) => void): (() => void) => {
    return messaging().onTokenRefresh(callback);
  },

  // ── Foreground Message Handler ────────────────────────────────────────────────
  onForegroundMessage: (
    callback: (notification: { title?: string; body?: string; data?: Record<string, string> }) => void,
  ): (() => void) => {
    return messaging().onMessage((remoteMessage) => {
      callback({
        title: remoteMessage.notification?.title,
        body: remoteMessage.notification?.body,
        data: remoteMessage.data as Record<string, string>,
      });
    });
  },

  // ── Background/Quit Message Handler ──────────────────────────────────────────
  setBackgroundHandler: (): void => {
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      console.log('Background message:', remoteMessage);
    });
  },
};
