import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported, Analytics } from 'firebase/analytics';
import {
  getAuth,
  Auth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  confirmPasswordReset,
  verifyPasswordResetCode,
  checkActionCode,
  applyActionCode,
  signInWithPhoneNumber,
  signInWithCustomToken,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  fetchSignInMethodsForEmail,
  linkWithCredential,
  GoogleAuthProvider,
  FacebookAuthProvider,
  GithubAuthProvider,
  RecaptchaVerifier,
  ConfirmationResult,
  ActionCodeSettings,
  updateProfile as updateFirebaseProfile,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  Firestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  getDocFromServer,
} from 'firebase/firestore';
import firebaseAppletConfig from '../../firebase-applet-config.json';

// Helper to sanitize environment variable strings (removes accidental wrapping quotes and whitespace)
const sanitizeEnvVar = (val: string | undefined, fallback: string = ''): string => {
  if (!val) return fallback;
  return val.replace(/^["']|["']$/g, '').trim() || fallback;
};

// Read authoritative client Firebase configuration from firebase-applet-config.json (hasiblearnbd)
// Only allow Vite environment variable overrides if VITE_FIREBASE_PROJECT_ID explicitly matches the active project
const activeProjectId = firebaseAppletConfig.projectId;
const envProjectId = sanitizeEnvVar(import.meta.env.VITE_FIREBASE_PROJECT_ID);
const useEnvOverrides = Boolean(envProjectId && envProjectId === activeProjectId);
const envOrFallback = (envVal: string | undefined, fallback: string): string =>
  useEnvOverrides ? sanitizeEnvVar(envVal, fallback) : fallback;

const resolvedMeasurementId = envOrFallback(
  import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  firebaseAppletConfig.measurementId || ''
);

const firebaseConfig: {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
} = {
  apiKey: envOrFallback(import.meta.env.VITE_FIREBASE_API_KEY, firebaseAppletConfig.apiKey),
  authDomain: envOrFallback(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, firebaseAppletConfig.authDomain),
  projectId: envOrFallback(import.meta.env.VITE_FIREBASE_PROJECT_ID, firebaseAppletConfig.projectId),
  storageBucket: envOrFallback(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET, firebaseAppletConfig.storageBucket),
  messagingSenderId: envOrFallback(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    firebaseAppletConfig.messagingSenderId
  ),
  appId: envOrFallback(
    import.meta.env.VITE_FIREBASE_APP_ID,
    firebaseAppletConfig.appId
  ),
  ...(resolvedMeasurementId ? { measurementId: resolvedMeasurementId } : {}),
};

const configuredDatabaseId = envOrFallback(
  import.meta.env.VITE_FIREBASE_DATABASE_ID,
  firebaseAppletConfig.firestoreDatabaseId || '(default)'
);

export const firebaseProjectId = firebaseConfig.projectId;
export const firebaseDatabaseId = configuredDatabaseId;

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let analytics: Analytics | null = null;

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.apiKey.trim() !== '' &&
    firebaseConfig.projectId &&
    firebaseConfig.projectId !== 'remixed-project-id'
);

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    const targetDbId =
      configuredDatabaseId && configuredDatabaseId !== '(default)'
        ? configuredDatabaseId
        : undefined;
    try {
      db = initializeFirestore(
        app,
        { experimentalAutoDetectLongPolling: true },
        targetDbId
      );
    } catch {
      db = targetDbId ? getFirestore(app, targetDbId) : getFirestore(app);
    }
    if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
      isAnalyticsSupported()
        .then((supported) => {
          if (supported && app) {
            analytics = getAnalytics(app);
          }
        })
        .catch(() => {
          // Ignore analytics errors in restricted WebViews or ad-blocked browsers
        });
    }
    console.info(
      `[HasibLearn] Firebase initialized successfully with project: ${firebaseConfig.projectId} (db: ${configuredDatabaseId})`
    );
  } catch (err) {
    console.error('[HasibLearn] Firebase initialization failed:', err);
  }
} else {
  console.info('[HasibLearn] Firebase configuration missing. Running in local sandbox mode.');
}

async function testConnection() {
  if (!db) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

  const probe = async () => {
    await getDocFromServer(doc(db!, 'test', 'connection'));
  };

  try {
    await probe();
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      // Allow experimentalAutoDetectLongPolling transport fallback to negotiate
      await new Promise((r) => setTimeout(r, 1200));
      try {
        await probe();
        return;
      } catch (retryError) {
        if (retryError instanceof Error && retryError.message.includes('the client is offline')) {
          try {
            const dbName =
              configuredDatabaseId && configuredDatabaseId !== '(default)'
                ? configuredDatabaseId
                : '(default)';
            const restRes = await fetch(
              `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${encodeURIComponent(dbName)}/documents/test/connection?key=${encodeURIComponent(firebaseConfig.apiKey)}`
            );
            if (restRes.status === 200 || restRes.status === 403) {
              console.warn(
                '[HasibLearn] Firestore realtime channel is temporarily unavailable in this network; app sync continues via backend API.'
              );
              return;
            }
          } catch {
            // Fall through to configuration warning only if genuinely unreachable/misconfigured
          }
          if (typeof navigator === 'undefined' || navigator.onLine !== false) {
            console.error('Please check your Firebase configuration.');
          }
        }
      }
    }
  }
}
void testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export {
  app,
  auth,
  db,
  analytics,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  confirmPasswordReset,
  verifyPasswordResetCode,
  checkActionCode,
  applyActionCode,
  signInWithPhoneNumber,
  signInWithCustomToken,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  fetchSignInMethodsForEmail,
  linkWithCredential,
  GoogleAuthProvider,
  FacebookAuthProvider,
  GithubAuthProvider,
  RecaptchaVerifier,
  updateFirebaseProfile,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
};

export type { FirebaseUser, ConfirmationResult, ActionCodeSettings };

/**
 * Maps standard Firebase Auth error codes to user-friendly Bengali messages.
 */
export function getBengaliAuthErrorMessage(error: any): string {
  if (!error) return 'একটি অজানা সমস্যা হয়েছে।';
  const code = error.code || '';
  const message = error.message || '';

  switch (code) {
    case 'auth/invalid-email':
      return 'সঠিক ও কার্যকর ইমেইল এড্রেস প্রদান করুন।';
    case 'auth/user-disabled':
      return 'এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে। অ্যাডমিনের সাথে যোগাযোগ করুন।';
    case 'auth/user-not-found':
      return 'এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি। অনুগ্রহ করে সঠিক নিবন্ধিত ইমেইল দিন অথবা সাইন-আপ করুন।';
    case 'auth/wrong-password':
      return 'পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে পুনরায় চেষ্টা করুন।';
    case 'auth/invalid-credential':
      return 'ইমেইল বা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে যাচাই করুন।';
    case 'auth/email-already-in-use':
      return 'এই ইমেইল দিয়ে ইতোমধ্যে একটি অ্যাকাউন্ট রয়েছে। লগইন করার চেষ্টা করুন।';
    case 'auth/weak-password':
      return 'পাসওয়ার্ডটি দুর্বল। কমপক্ষে ৬ অক্ষরের শক্তিশালী পাসওয়ার্ড প্রদান করুন।';
    case 'auth/expired-action-code':
      return 'পাসওয়ার্ড রিসেট লিংকের মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে আবার নতুন রিসেট লিংক রিকোয়েস্ট করুন।';
    case 'auth/invalid-action-code':
      return 'পাসওয়ার্ড রিসেট লিংকটি অবৈধ অথবা ইতোমধ্যে একবার ব্যবহার করা হয়েছে। নতুন লিংক পাঠান।';
    case 'auth/invalid-phone-number':
      return 'সঠিক আন্তর্জাতিক মোবাইল নম্বর প্রদান করুন (যেমন: +88017XXXXXXXX বা 017XXXXXXXX)।';
    case 'auth/missing-phone-number':
      return 'মোবাইল নম্বর প্রদান করা আবশ্যক।';
    case 'auth/quota-exceeded':
      return 'SMS প্রেরণের দৈনিক কোটা শেষ হয়ে গেছে। কিছুক্ষণ পর চেষ্টা করুন অথবা Firebase Console-এ কোটা চেক করুন।';
    case 'auth/code-expired':
      return 'OTP কোডের মেয়াদ শেষ হয়ে গেছে। দয়া করে পুনরায় নতুন কোড রিকোয়েস্ট করুন।';
    case 'auth/invalid-verification-code':
      return 'ভুল OTP কোড প্রদান করেছেন। অনুগ্রহ করে সঠিক কোডটি লিখুন।';
    case 'auth/captcha-check-failed':
      return 'reCAPTCHA ভেরিফিকেশন ব্যর্থ হয়েছে। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।';
    case 'auth/too-many-requests':
      return 'অতিরিক্ত ব্যর্থ চেষ্টার কারণে সাময়িকভাবে ব্লক করা হয়েছে। কিছুক্ষণ পর পুনরায় চেষ্টা করুন।';
    case 'auth/network-request-failed':
      return 'ইন্টারনেট সংযোগে সমস্যা দেখা দিয়েছে। আপনার নেটওয়ার্ক কানেকশন চেক করুন।';
    case 'auth/popup-closed-by-user':
      return 'লগইন পপ-আপ উইন্ডোটি সম্পন্ন করার আগেই বন্ধ করা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
    case 'auth/cancelled-popup-request':
      return 'আগের লগইন অনুরোধটি বাতিল হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
    case 'auth/popup-blocked':
      return 'ব্রাউজারে পপ-আপ ব্লক করা আছে। অনুগ্রহ করে পপ-আপ অনুমতি দিয়ে পুনরায় চেষ্টা করুন।';
    case 'auth/user-cancelled':
      return 'সোশ্যাল লগইন অনুমতি বাতিল করা হয়েছে।';
    case 'auth/account-exists-with-different-credential':
      return 'এই ইমেইল দিয়ে ইতোমধ্যে অন্য একটি লগইন মাধ্যমে অ্যাকাউন্ট তৈরি আছে। পূর্বের মাধ্যম বা ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।';
    case 'auth/credential-already-in-use':
      return 'এই Google, Facebook বা GitHub অ্যাকাউন্টটি ইতোমধ্যে অন্য একটি ব্যবহারকারীর সাথে যুক্ত রয়েছে।';
    case 'auth/operation-not-allowed':
      return 'Firebase Console-এ এই লগইন পদ্ধতিটি (Google / Facebook / GitHub) এখনো সক্রিয় করা হয়নি। Authentication -> Sign-in method থেকে এটি সক্রিয় করুন।';
    case 'auth/operation-not-supported-in-this-environment':
      return 'এই ব্রাউজার বা অ্যাপ পরিবেশে পপ-আপ লগইন সমর্থিত নয়। অনুগ্রহ করে স্ট্যান্ডার্ড ব্রাউজারে চেষ্টা করুন।';
    case 'auth/app-not-authorized':
      return 'এই ডোমেইনটি Firebase Console-এর Authorized Domains তালিকায় যুক্ত নেই।';
    case 'auth/unauthorized-domain':
      return 'এই ডোমেইনটি Firebase Console-এর Authorized Domains তালিকায় যুক্ত নেই।';
    case 'auth/internal-error':
      return 'সোশ্যাল অথেনটিকেশন কনফিগারেশন বা সংযোগে ত্রুটি হয়েছে। অনুগ্রহ করে Firebase Console-এ প্রোভাইডার সেটিংস যাচাই করুন।';
    case 'auth/redirect-cancelled-by-user':
      return 'সোশ্যাল লগইন প্রক্রিয়া সম্পূর্ণ হওয়ার আগেই বাতিল করা হয়েছে।';
    case 'auth/redirect-operation-pending':
      return 'একটি সোশ্যাল লগইন প্রক্রিয়া চলমান আছে। অনুগ্রহ করে অপেক্ষা করুন।';
    case 'auth/rejected-credential':
      return 'প্রোভাইডার ক্রেডেনশিয়ালটি গ্রহণ করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।';
    default:
      if (message.includes('reCAPTCHA')) {
        return 'reCAPTCHA ভেরিফিকেশনে সমস্যা হয়েছে। আবার চেষ্টা করুন।';
      }
      return 'লগইন সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
  }
}

export {
  formatBangladeshiPhoneNumber,
  normalizeInternationalPhoneNumber,
  getAllCountries,
  type CountryInfo,
  type PhoneNormalizationResult,
} from './phoneUtils';
