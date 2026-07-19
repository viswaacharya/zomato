import auth, {
  FirebaseAuthTypes,
  GoogleAuthProvider,
  PhoneAuthProvider,
} from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { Platform } from 'react-native';
import { UserService } from './services/UserService';

// Configure Google Sign-In
GoogleSignin.configure({
  webClientId: '616858756445-REPLACE_WITH_YOUR_WEB_CLIENT_ID.apps.googleusercontent.com',
  offlineAccess: true,
});

// ─────────────────────────────────────────────────────────────────────────────
// EMAIL / PASSWORD AUTH
// ─────────────────────────────────────────────────────────────────────────────

export const signUpWithEmail = async (
  email: string,
  password: string,
  displayName: string,
) => {
  const credential = await auth().createUserWithEmailAndPassword(email, password);
  await credential.user.updateProfile({ displayName });
  await credential.user.sendEmailVerification();
  await UserService.createUser({
    id: credential.user.uid,
    email,
    displayName,
    phone: '',
    photoURL: '',
    role: 'customer',
    fcmTokens: [],
    defaultAddressId: '',
    walletBalance: 0,
    loyaltyPoints: 0,
    referralCode: generateReferralCode(),
    isVerified: false,
    isActive: true,
  });
  return credential.user;
};

export const signInWithEmail = async (email: string, password: string) => {
  const credential = await auth().signInWithEmailAndPassword(email, password);
  return credential.user;
};

export const sendPasswordResetEmail = async (email: string) => {
  await auth().sendPasswordResetEmail(email);
};

// ─────────────────────────────────────────────────────────────────────────────
// GOOGLE SIGN-IN
// ─────────────────────────────────────────────────────────────────────────────

export const signInWithGoogle = async () => {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const signInResult = await GoogleSignin.signIn();
  const idToken = signInResult.data?.idToken;
  if (!idToken) throw new Error('Google Sign-In failed: No ID token');

  const googleCredential = GoogleAuthProvider.credential(idToken);
  const credential = await auth().signInWithCredential(googleCredential);

  const isNew = credential.additionalUserInfo?.isNewUser;
  if (isNew) {
    await UserService.createUser({
      id: credential.user.uid,
      email: credential.user.email ?? '',
      displayName: credential.user.displayName ?? '',
      phone: credential.user.phoneNumber ?? '',
      photoURL: credential.user.photoURL ?? '',
      role: 'customer',
      fcmTokens: [],
      defaultAddressId: '',
      walletBalance: 0,
      loyaltyPoints: 0,
      referralCode: generateReferralCode(),
      isVerified: true,
      isActive: true,
    });
  }
  return credential.user;
};

// ─────────────────────────────────────────────────────────────────────────────
// PHONE OTP AUTH
// ─────────────────────────────────────────────────────────────────────────────

export const sendPhoneOTP = async (
  phoneNumber: string,
): Promise<FirebaseAuthTypes.ConfirmationResult> => {
  const confirmation = await auth().signInWithPhoneNumber(phoneNumber);
  return confirmation;
};

export const verifyPhoneOTP = async (
  confirmation: FirebaseAuthTypes.ConfirmationResult,
  code: string,
) => {
  const credential = await confirmation.confirm(code);
  if (!credential) throw new Error('Invalid OTP');

  const isNew = credential.additionalUserInfo?.isNewUser;
  if (isNew) {
    await UserService.createUser({
      id: credential.user.uid,
      email: credential.user.email ?? '',
      displayName: credential.user.displayName ?? '',
      phone: credential.user.phoneNumber ?? '',
      photoURL: '',
      role: 'customer',
      fcmTokens: [],
      defaultAddressId: '',
      walletBalance: 0,
      loyaltyPoints: 0,
      referralCode: generateReferralCode(),
      isVerified: true,
      isActive: true,
    });
  }
  return credential.user;
};

// ─────────────────────────────────────────────────────────────────────────────
// APPLE SIGN-IN (iOS)
// ─────────────────────────────────────────────────────────────────────────────

export const signInWithApple = async () => {
  if (Platform.OS !== 'ios') throw new Error('Apple Sign-In is only available on iOS');

  const AppleAuthentication = await import('expo-apple-authentication');
  const nonce = generateNonce();
  const hashedNonce = await hashNonce(nonce);

  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
    nonce: hashedNonce,
  });

  const { identityToken } = credential;
  if (!identityToken) throw new Error('Apple Sign-In failed: No identity token');

  const appleCredential = auth.AppleAuthProvider.credential(identityToken, nonce);
  const firebaseCredential = await auth().signInWithCredential(appleCredential);

  const isNew = firebaseCredential.additionalUserInfo?.isNewUser;
  if (isNew) {
    const fullName = credential.fullName
      ? `${credential.fullName.givenName ?? ''} ${credential.fullName.familyName ?? ''}`.trim()
      : '';
    await UserService.createUser({
      id: firebaseCredential.user.uid,
      email: firebaseCredential.user.email ?? '',
      displayName: fullName,
      phone: '',
      photoURL: '',
      role: 'customer',
      fcmTokens: [],
      defaultAddressId: '',
      walletBalance: 0,
      loyaltyPoints: 0,
      referralCode: generateReferralCode(),
      isVerified: true,
      isActive: true,
    });
  }
  return firebaseCredential.user;
};

// ─────────────────────────────────────────────────────────────────────────────
// SIGN OUT
// ─────────────────────────────────────────────────────────────────────────────

export const signOut = async () => {
  await auth().signOut();
  try {
    await GoogleSignin.signOut();
  } catch {
    // Not signed in with Google
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE ACCOUNT
// ─────────────────────────────────────────────────────────────────────────────

export const deleteAccount = async () => {
  const user = auth().currentUser;
  if (!user) throw new Error('No user logged in');
  await UserService.deactivateUser(user.uid);
  await user.delete();
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const generateReferralCode = (): string => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

const generateNonce = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from({ length: 32 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

const hashNonce = async (nonce: string): Promise<string> => {
  const Crypto = await import('expo-crypto');
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
};

// Auth state observer
export const onAuthStateChanged = (callback: (user: FirebaseAuthTypes.User | null) => void) => {
  return auth().onAuthStateChanged(callback);
};

export const getCurrentUser = () => auth().currentUser;
