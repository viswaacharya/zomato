import firebase from '@react-native-firebase/app';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import storage from '@react-native-firebase/storage';
import functions from '@react-native-firebase/functions';
import messaging from '@react-native-firebase/messaging';
import analytics from '@react-native-firebase/analytics';

// Firebase is auto-initialized via google-services.json (Android) and
// GoogleService-Info.plist (iOS). The config below is for reference only.
const firebaseConfig = {
  apiKey: 'AIzaSyCDJIBvEOptTqo3C8KH7qR22fwu3nd7LEk',
  authDomain: 'qwerty-fe332.firebaseapp.com',
  databaseURL: 'https://qwerty-fe332-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'qwerty-fe332',
  storageBucket: 'qwerty-fe332.firebasestorage.app',
  messagingSenderId: '616858756445',
  appId: '1:616858756445:web:8b57a6b024432658e774b4',
  measurementId: 'G-FCJ9KC5TM1',
};

// Export initialized Firebase services
export const firebaseApp = firebase.app();
export const firebaseAuth = auth();
export const firebaseFirestore = firestore();
export const firebaseStorage = storage();
export const firebaseFunctions = functions();
export const firebaseMessaging = messaging();
export const firebaseAnalytics = analytics();

export { firebaseConfig };
export default firebaseApp;
