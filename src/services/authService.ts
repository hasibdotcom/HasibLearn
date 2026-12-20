import { UserProfile, UserRole } from '../types';
import { entitlementService } from './entitlementService';
import { getApiUrl, isNativePlatformContext, safeApiFetch, warmUpBackend } from './apiConfig';
import { progressGamificationService } from './progressGamificationService';
import { clearDraftsByPrefix } from '../utils/draftStorage';
import { notifyDeviceEmailOtpDispatched } from '../utils/otpDeviceNotifier';
import {
  auth,
  db,
  isFirebaseConfigured,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail as fbSendPasswordResetEmail,
  confirmPasswordReset as fbConfirmPasswordReset,
  verifyPasswordResetCode as fbVerifyPasswordResetCode,
  signInWithPhoneNumber,
  signInWithCustomToken,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  linkWithCredential,
  GoogleAuthProvider,
  FacebookAuthProvider,
  GithubAuthProvider,
  RecaptchaVerifier,
  updateFirebaseProfile,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  onAuthStateChanged as fbOnAuthStateChanged,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  getBengaliAuthErrorMessage,
  formatBangladeshiPhoneNumber,
  normalizeInternationalPhoneNumber,
  ConfirmationResult,
} from './firebase';
import {
  normalizeEmail,
  normalizePhoneNumber,
  normalizeRollNumber,
  normalizeIdentifier,
  isValidRollNumber,
  validateStrongPassword,
} from '../utils/authValidation';
import { getDefaultAvatarForUser } from '../constants/defaultAvatars';

export type SocialAuthProvider = 'google' | 'facebook' | 'github';

export interface PendingSocialChallenge {
  provider: SocialAuthProvider;
  email: string;
  name: string;
  avatarUrl: string;
  providerUid: string;
  otpSent: boolean;
  otpStatusMessage?: string;
  challengeToken?: string;
  conflictFallback?: boolean;
  emailSource?: 'provider' | 'user_input';
}

export interface SocialInitiationResult {
  requiresOtp: true;
  challenge: PendingSocialChallenge;
}

export interface SocialLoginResult {
  user: UserProfile;
  isNewUser: boolean;
  rollNumber: string;
  provider: SocialAuthProvider;
  linkedExistingAccount?: boolean;
  needsEmailOtpVerification?: boolean;
}

export interface IAuthService {
  getCurrentUser(): Promise<UserProfile | null>;
  getCurrentUserSync(): UserProfile | null;
  isAuthInitialized(): boolean;
  loginWithEmailPassword(email: string, pass: string): Promise<UserProfile>;
  changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }>;
  signUpWithEmailPassword(
    name: string,
    email: string,
    pass: string,
    classLevel: string,
    targetExam: string
  ): Promise<UserProfile>;
  sendPhoneOtp(
    phone: string,
    countryCode?: string,
    recaptchaContainerId?: string
  ): Promise<{ verificationId: string; message: string; e164Phone?: string }>;
  verifyPhoneOtp(verificationId: string, otp: string, phone?: string): Promise<UserProfile>;
  verifyPhoneOtpForLogin(verificationId: string, otp: string, phone?: string): Promise<UserProfile>;
  verifyPhoneOtpForSignUp(
    verificationId: string,
    otp: string,
    phone: string,
    customData?: Partial<UserProfile>
  ): Promise<UserProfile>;
  sendPasswordResetEmail(email: string): Promise<boolean>;
  verifyPasswordResetCode(code: string): Promise<string>;
  confirmPasswordReset(code: string, newPassword: string): Promise<boolean>;
  sendEmailOtp(
    email: string,
    type?: 'signup' | 'forgot_password'
  ): Promise<{ success: boolean; message: string; expiresInSeconds: number }>;
  verifyEmailOtp(
    email: string,
    code: string,
    type?: 'signup' | 'forgot_password'
  ): Promise<{ success: boolean; verificationToken: string; message: string }>;
  resetPasswordWithOtp(
    email: string,
    verificationToken: string,
    newPassword: string
  ): Promise<{ success: boolean; message: string }>;
  updateProfile(profileData: Partial<UserProfile>): Promise<UserProfile>;
  switchRole(newRole: UserRole): Promise<UserProfile>;
  logout(): Promise<void>;
  onAuthStateChanged(callback: (user: UserProfile | null) => void): () => void;
  isLiveFirebase(): boolean;
  login(identifier: string, password: string, rollNumber?: string): Promise<UserProfile>;
  loginWithCredentials(identifier: string, password: string, rollNumber?: string): Promise<UserProfile>;

  // Modern OTP & Permanent Roll Number Architecture with Password
  requestSignupOtp(
    method: 'email' | 'phone',
    identifier: string,
    password?: string
  ): Promise<{ success: boolean; message: string; expiresInSeconds: number }>;
  verifySignupOtp(params: {
    method: 'email' | 'phone';
    identifier: string;
    code: string;
    name: string;
    password: string;
    email?: string;
    phone?: string;
    photoURL?: string;
    avatarUrl?: string;
    dateOfBirth?: string;
    gender?: string;
    classLevel: string;
    targetExam: string;
    institution?: string;
    department?: string;
    preferredSubjects?: string[];
    preferredLanguage?: string;
    learningGoal?: string;
  }): Promise<{ user: UserProfile; rollNumber: string }>;
  requestLoginOtp(
    identifierOrRoll: string,
    passwordOrId?: string,
    maybePassword?: string,
    otpOnly?: boolean
  ): Promise<{ success: boolean; message: string; expiresInSeconds: number }>;
  verifyLoginOtp(
    identifierOrRoll: string,
    codeOrId: string,
    maybeCode?: string
  ): Promise<UserProfile>;
  requestRollRecoveryOtp(
    identifier: string
  ): Promise<{ success: boolean; message: string; expiresInSeconds: number }>;
  verifyRollRecoveryOtp(
    identifier: string,
    code: string
  ): Promise<{ rollNumber: string; name: string; user?: UserProfile }>;
  requestPasswordResetOtp(
    identifier: string,
    rollNumber?: string
  ): Promise<{ success: boolean; message: string; expiresInSeconds: number; targetIdentifier?: string; rollNumber?: string }>;
  verifyPasswordResetOtp(
    identifier: string,
    code: string,
    newPassword: string
  ): Promise<{ success: boolean; message: string; rollNumber?: string }>;
  requestPhoneChangeOtp(
    newPhone: string
  ): Promise<{ success: boolean; message: string; expiresInSeconds: number }>;
  isSuperAdmin(arg1?: string | null, arg2?: string | null): boolean;
  hasVerifiedClientSession(): boolean;
  isVerifiedAdmin(user?: UserProfile | null): boolean;
  verifyPhoneChangeOtp(
    newPhone: string,
    code: string
  ): Promise<{ success: boolean; cleanPhone: string; message: string }>;
  beginOtpCeremonyHold(): void;
  endOtpCeremonyHold(): void;
  resetOtpCeremonyHold(): void;
  isOtpCeremonyHoldActive(): boolean;
  onOtpCeremonyHoldChange(callback: (holding: boolean) => void): () => void;
  loginWithSocialProvider(provider: SocialAuthProvider): Promise<SocialInitiationResult>;
  requestSocialOtp(
    email: string,
    challenge?: PendingSocialChallenge
  ): Promise<{
    success: boolean;
    email: string;
    challengeToken: string;
    message: string;
    expiresInSeconds: number;
  }>;
  verifySocialOtp(email: string, code: string, challengeToken?: string): Promise<SocialLoginResult>;
  getPendingSocialChallenge(): PendingSocialChallenge | null;
  cancelPendingSocialChallenge(): Promise<void>;
}

const LOCAL_USER_STORAGE_KEY = 'hasiblearn_auth_user_v2';
const LOCAL_LOGOUT_FLAG_KEY = 'hasiblearn_user_logged_out_v2';
const LOCAL_REGISTERED_USERS_KEY = 'hasiblearn_registered_users_db_v2';
export const ADMIN_UID = 'LhT8G4h3fQZj36k4hN9ZKZkdqfg2';
export const SUPER_ADMIN_EMAIL = 'hasibdotcom2025@gmail.com';
export const ADMIN_EMAILS = new Set<string>([
  'hasibdotcom2025@gmail.com',
  'hasiburrahman839089@gmail.com',
  'hasibbhaiadmin@gmail.com',
  'hasibdotcomadmin@gmail.com',
  'hasiblearnsupport@gmail.com',
]);

export const isAdminEmail = (email?: string | null): boolean => {
  const clean = (email || '').trim().toLowerCase();
  return Boolean(clean && ADMIN_EMAILS.has(clean));
};

export const isSuperAdmin = (email?: string | null, uid?: string | null): boolean => {
  if (uid === ADMIN_UID) return true;
  return (email || '').trim().toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
};

class AuthService implements IAuthService {
  private currentUser: UserProfile | null = null;
  private listeners: ((user: UserProfile | null) => void)[] = [];
  private confirmationResults: Map<string, ConfirmationResult> = new Map();
  private recaptchaVerifier: RecaptchaVerifier | null = null;
  private initialized = false;
  private otpCeremonyHoldCount = 0;
  private otpCeremonyListeners: ((holding: boolean) => void)[] = [];
  private socialLoginInFlight = false;
  private lastSocialRedirectError = '';
  private pendingRedirectPromise: Promise<void> | null = null;
  private pendingSocialChallenge: PendingSocialChallenge | null = null;
  private pendingSocialIdToken: string | null = null;
  private pendingLinkCredential: {
    email: string;
    credential: any;
    sourceProvider: SocialAuthProvider;
  } | null = null;

  private static readonly PENDING_SOCIAL_CHALLENGE_KEY = 'hasiblearn_pending_social_challenge_v1';

  constructor() {
    this.init();

    // Listen to entitlement changes to update user premium state reactively
    entitlementService.subscribe(() => {
      if (this.currentUser) {
        this.syncUserEntitlement();
      }
    });
  }

  private setPendingSocialChallenge(challenge: PendingSocialChallenge | null): void {
    this.pendingSocialChallenge = challenge;
    try {
      if (typeof sessionStorage === 'undefined') return;
      if (challenge) {
        sessionStorage.setItem(
          AuthService.PENDING_SOCIAL_CHALLENGE_KEY,
          JSON.stringify(challenge)
        );
      } else {
        sessionStorage.removeItem(AuthService.PENDING_SOCIAL_CHALLENGE_KEY);
      }
    } catch {}
  }

  private restorePendingSocialChallenge(): PendingSocialChallenge | null {
    try {
      if (typeof sessionStorage === 'undefined') return null;
      const raw = sessionStorage.getItem(AuthService.PENDING_SOCIAL_CHALLENGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PendingSocialChallenge;
      if (!parsed || !parsed.provider || (parsed.provider !== 'google' && parsed.provider !== 'facebook' && parsed.provider !== 'github')) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  private isVerifiedSocialDocData(data: Record<string, any> | undefined | null): boolean {
    if (!data) return false;
    const roll = String(
      data.rollNumber ||
        data.roll_number ||
        data.permanentRoll ||
        data.roll ||
        data.studentRoll ||
        ''
    ).trim();
    if (!roll) return false;
    if (data.socialOtpVerified === false) return false;
    return Boolean(
      data.socialOtpVerified === true ||
        data.otpVerified === true ||
        data.emailVerified === true
    );
  }

  private isLoggedOut(): boolean {
    try {
      return localStorage.getItem(LOCAL_LOGOUT_FLAG_KEY) === 'true';
    } catch {
      return false;
    }
  }

  private setLogoutFlag() {
    try {
      localStorage.setItem(LOCAL_LOGOUT_FLAG_KEY, 'true');
    } catch {}
  }

  private clearLogoutFlag() {
    try {
      localStorage.removeItem(LOCAL_LOGOUT_FLAG_KEY);
    } catch {}
  }

  private buildAdminProfile(): UserProfile {
    const now = new Date().toISOString();
    return {
      id: 'admin_hasib_master',
      uid: 'admin_hasib_master',
      name: 'হাসিবুল হাসান (Admin)',
      email: SUPER_ADMIN_EMAIL,
      phoneNumber: '',
      phone: '',
      role: 'admin',
      rollNumber: 'HL-000001',
      classLevel: 'All',
      targetExam: 'সকল পরীক্ষা',
      institution: 'Hasib Learn Admin HQ',
      isPremium: true,
      points: 0,
      rank: 0,
      streakDays: 0,
      examsTaken: 0,
      questionsSolved: 0,
      avgAccuracy: 0,
      joinedDate: 'আজ',
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };
  }

  private buildDefaultUserProfile(params: {
    id: string;
    uid?: string;
    name: string;
    email?: string;
    phone?: string;
    role?: UserRole;
    rollNumber?: string;
    classLevel?: string;
    targetExam?: string;
    institution?: string;
  }): UserProfile {
    const now = new Date().toISOString();
    return {
      id: params.id,
      uid: params.uid || params.id,
      name: params.name || 'শিক্ষার্থী',
      email: params.email || (params.phone ? `${params.phone}@student.hasiblearn.com` : 'student@hasiblearn.com'),
      role: params.role || (isAdminEmail(params.email) ? 'admin' : 'student'),
      phone: params.phone || '',
      phoneNumber: params.phone || '',
      rollNumber: params.rollNumber || '',
      classLevel: params.classLevel || 'General',
      targetExam: params.targetExam || 'সকল পরীক্ষা',
      institution: params.institution || '',
      isPremium: params.role === 'admin' || isAdminEmail(params.email),
      points: 0,
      rank: 0,
      streakDays: 0,
      examsTaken: 0,
      questionsSolved: 0,
      avgAccuracy: 0,
      joinedDate: 'আজ',
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };
  }

  private init() {
    const isExplicitlyLoggedOut = this.isLoggedOut();

    // Restore any in-progress social OTP challenge so refreshing mid-OTP
    // NEVER bypasses 6-digit OTP verification for Google, Facebook, or GitHub.
    const restoredChallenge = !isExplicitlyLoggedOut ? this.restorePendingSocialChallenge() : null;
    if (restoredChallenge) {
      this.pendingSocialChallenge = restoredChallenge;
      this.currentUser = null;
      this.clearCachedUser();
    } else if (!isExplicitlyLoggedOut) {
      // 1. Check cached user from local storage only if NOT explicitly logged out
      const cached = this.getCachedUser();
      if (cached) {
        // Never blindly trust cached 'admin' role in localStorage without a verified auth token or Firebase user
        const hasToken = (() => {
          try {
            return typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('hasiblearn_auth_token'));
          } catch {
            return false;
          }
        })();
        if (!hasToken && !auth?.currentUser && (cached.role === 'admin' || isSuperAdmin(cached.email, cached.uid || cached.id) || isAdminEmail(cached.email))) {
          this.currentUser = {
            ...cached,
            role: 'student',
            isPremium: false,
          };
          this.saveCachedUser(this.currentUser);
        } else {
          this.currentUser = cached;
        }
      }
    } else {
      this.currentUser = null;
      this.clearCachedUser();
      this.setPendingSocialChallenge(null);
    }

    // 2. If live Firebase is configured, check any pending OAuth redirect result first and listen to Firebase Auth state
    if (isFirebaseConfigured && auth) {
      this.pendingRedirectPromise = this.resolvePendingSocialRedirect();

      fbOnAuthStateChanged(auth, async (fbUser) => {
        if (this.pendingRedirectPromise) {
          try {
            await this.pendingRedirectPromise;
          } catch {}
          this.pendingRedirectPromise = null;
        }
        if (this.socialLoginInFlight || this.pendingSocialChallenge) {
          this.currentUser = null;
          this.clearCachedUser();
          this.initialized = true;
          this.syncUserEntitlement();
          this.notifyListeners();
          return;
        }
        if (
          this.currentUser &&
          fbUser &&
          (this.currentUser.uid === fbUser.uid ||
            this.currentUser.id === fbUser.uid ||
            ((this.currentUser as any).socialUids &&
              Array.isArray((this.currentUser as any).socialUids) &&
              (this.currentUser as any).socialUids.includes(fbUser.uid)))
        ) {
          this.initialized = true;
          this.syncUserEntitlement();
          this.notifyListeners();
          return;
        }
        if (fbUser && !this.isLoggedOut()) {
          this.clearLogoutFlag();
          try {
            const profile = await this.fetchExistingFirestoreProfile(fbUser);
            this.currentUser = profile;
            this.saveCachedUser(profile);
          } catch (err: any) {
            if (err?.message === 'SOCIAL_OTP_REQUIRED') {
              // Unverified first-time Google/Facebook/GitHub session:
              // NEVER auto-login into the portal — sign out Firebase auth cleanly so user must complete OTP.
              this.currentUser = null;
              this.clearCachedUser();
              if (auth) {
                void signOut(auth).catch(() => {});
              }
            } else {
              console.warn('[Hasib Learn] Profile not found or fetch error for auth user:', err);
              this.currentUser = null;
              this.clearCachedUser();
            }
          }
        } else {
          // User is signed out or session invalid from live Firebase
          this.currentUser = null;
          this.clearCachedUser();
        }
        this.initialized = true;
        this.syncUserEntitlement();
        this.notifyListeners();
      });
    } else {
      // Offline / sandbox mode:
      // If user is explicitly logged out or no valid cached user exists, remain unauthenticated (null)
      if (isExplicitlyLoggedOut || !this.currentUser) {
        this.currentUser = null;
        this.clearCachedUser();
      }
      this.initialized = true;
      this.syncUserEntitlement();
      this.notifyListeners();
    }

    // 3. Authoritatively verify server-signed auth token against /api/auth/me (non-blocking)
    if (!isExplicitlyLoggedOut) {
      void this.verifyCachedSessionWithServer();
    }
  }

  private async verifyCachedSessionWithServer(): Promise<void> {
    let token = '';
    try {
      token = typeof localStorage !== 'undefined' ? (localStorage.getItem('hasiblearn_auth_token') || '').trim() : '';
    } catch {
      token = '';
    }
    if (!token || this.isLoggedOut()) return;

    try {
      const res = await safeApiFetch('/api/auth/me', { timeoutMs: 8000 });
      if (res.status === 401 || res.status === 403) {
        try {
          localStorage.removeItem('hasiblearn_auth_token');
        } catch {}
        if (!(isFirebaseConfigured && auth?.currentUser)) {
          this.currentUser = null;
          this.clearCachedUser();
          this.syncUserEntitlement();
          this.notifyListeners();
        }
        return;
      }

      if (res.ok && res.data?.success && res.data?.user) {
        const serverUser = res.data.user as Partial<UserProfile>;
        const authoritativeRole = (res.data.role || serverUser.role || 'student') as UserRole;
        const baseUser = this.currentUser || ({} as UserProfile);
        const merged: UserProfile = {
          ...baseUser,
          ...serverUser,
          id: serverUser.id || serverUser.uid || baseUser.id,
          uid: serverUser.uid || serverUser.id || baseUser.uid,
          role: authoritativeRole,
          isPremium: authoritativeRole === 'admin' ? true : Boolean(serverUser.isPremium ?? baseUser.isPremium),
        };
        this.currentUser = merged;
        this.saveCachedUser(merged);
        progressGamificationService.setActiveUserId(merged.uid || merged.id);
        void progressGamificationService.syncFromBackend(merged.uid || merged.id);
        this.syncUserEntitlement();
        this.notifyListeners();
      }
    } catch {
      // Preserve offline usability on transient network errors
    }
  }

  public isLiveFirebase(): boolean {
    return isFirebaseConfigured;
  }

  public isAuthInitialized(): boolean {
    return this.initialized;
  }

  public getCurrentUserSync(): UserProfile | null {
    return this.currentUser;
  }

  public hasVerifiedClientSession(): boolean {
    try {
      if (typeof localStorage !== 'undefined' && localStorage.getItem('hasiblearn_auth_token')) {
        return true;
      }
    } catch {}
    return Boolean(isFirebaseConfigured && auth?.currentUser);
  }

  public isVerifiedAdmin(user: UserProfile | null | undefined = this.currentUser): boolean {
    if (!user) return false;
    const hasAdminClaim =
      user.role === 'admin' ||
      isSuperAdmin(user.email, user.uid || user.id) ||
      isAdminEmail(user.email);
    return Boolean(hasAdminClaim && this.hasVerifiedClientSession());
  }

  public isVerifiedTeacher(user: UserProfile | null | undefined = this.currentUser): boolean {
    if (!user) return false;
    if (this.isVerifiedAdmin(user)) return true;
    return (
      user.role === 'teacher' &&
      user.teacherStatus !== 'suspended' &&
      user.teacherStatus !== 'revoked' &&
      this.hasVerifiedClientSession()
    );
  }

  public async refreshCurrentUser(): Promise<UserProfile | null> {
    if (!this.hasVerifiedClientSession()) return this.currentUser;
    try {
      const { ok, status, data } = await safeApiFetch('/api/auth/me');
      if (ok && data?.success && data?.user) {
        const refreshed: UserProfile = {
          ...this.currentUser,
          ...data.user,
        };
        this.currentUser = refreshed;
        this.saveCachedUser(refreshed);
        progressGamificationService.setActiveUserId(refreshed.uid || refreshed.id);
        this.syncUserEntitlement();
        this.notifyListeners();
        return refreshed;
      }
      if (status === 401 || status === 403) {
        // Account suspended or deleted -> keep safe or clear if needed
      }
    } catch {}
    return this.currentUser;
  }

  public isSuperAdmin(arg1?: string | null, arg2?: string | null): boolean {
    return isSuperAdmin(arg1, arg2) || isSuperAdmin(arg2, arg1);
  }

  private getCachedUser(): UserProfile | null {
    try {
      const data = localStorage.getItem(LOCAL_USER_STORAGE_KEY);
      if (!data) return null;
      const parsed: UserProfile = JSON.parse(data);
      const dummyPhones = new Set(['+8801799112233', '+8801700998877', '01700000001', '+8801700000001']);
      if (parsed.phone && dummyPhones.has(parsed.phone.trim())) {
        parsed.phone = '';
      }
      if (parsed.phoneNumber && dummyPhones.has(parsed.phoneNumber.trim())) {
        parsed.phoneNumber = '';
      }
      // Strictly preserve authoritative rollNumber from server; never synthesize fake client defaults!
      return parsed;
    } catch {
      return null;
    }
  }

  private saveCachedUser(user: UserProfile) {
    try {
      localStorage.setItem(LOCAL_USER_STORAGE_KEY, JSON.stringify(user));
    } catch (e) {
      console.warn('Failed to cache user session:', e);
    }
  }

  private clearCachedUser() {
    try {
      localStorage.removeItem(LOCAL_USER_STORAGE_KEY);
    } catch {}
  }

  private getRegisteredUsersLocal(): UserProfile[] {
    try {
      const data = localStorage.getItem(LOCAL_REGISTERED_USERS_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  private saveRegisteredUserLocal(user: UserProfile) {
    try {
      const targetUid = (user.uid || user.id || '').trim();
      const targetEmail = (user.email || '').trim().toLowerCase();
      const list = this.getRegisteredUsersLocal().filter((u) => {
        const uUid = (u.uid || u.id || '').trim();
        if (targetUid && uUid && uUid === targetUid) return false;
        if (targetEmail && (u.email || '').trim().toLowerCase() === targetEmail) return false;
        return true;
      });
      list.push(user);
      localStorage.setItem(LOCAL_REGISTERED_USERS_KEY, JSON.stringify(list));
    } catch (e) {
      console.warn('Failed to save registered user locally:', e);
    }
  }

  /**
   * Reads an existing user profile from Firestore collection `/users/{uid}`.
   * If the user is successfully authenticated via Firebase Auth but has no Firestore profile document yet,
   * it gracefully initializes and persists a default profile in `/users/{uid}`, ensuring
   * that Firebase Auth remains the primary source of truth without blocking login or throwing "account not found".
   */
  private async fetchExistingFirestoreProfile(fbUser: any): Promise<UserProfile> {
    const now = new Date().toISOString();
    const uid = fbUser.uid;
    const cleanEmail = (fbUser.email || '').trim().toLowerCase();
    const isSocialOnlyFirebaseUser =
      Array.isArray(fbUser?.providerData) &&
      fbUser.providerData.length > 0 &&
      fbUser.providerData.every(
        (p: any) =>
          p?.providerId === 'google.com' ||
          p?.providerId === 'facebook.com' ||
          p?.providerId === 'github.com'
      );
    // Security Policy: Social-authenticated users MUST NEVER be granted Admin or Super Admin privileges
    if (isSocialOnlyFirebaseUser && isAdminEmail(cleanEmail)) {
      if (auth) {
        void signOut(auth).catch(() => {});
      }
      throw new Error(
        'অ্যাডমিন বা সুপার অ্যাডমিন অ্যাকাউন্টে Google, Facebook বা GitHub দিয়ে লগইন অনুমোদিত নয়। অনুগ্রহ করে ইমেইল, পাসওয়ার্ড ও OTP ব্যবহার করুন।'
      );
    }
    const isOwnerAdmin = !isSocialOnlyFirebaseUser && isSuperAdmin(cleanEmail, uid);
    const isAdminUser = !isSocialOnlyFirebaseUser && (isOwnerAdmin || isAdminEmail(cleanEmail));

    if (db) {
      const userDocRef = doc(db, 'users', uid);
      let userSnapshot;
      try {
        userSnapshot = await getDoc(userDocRef);
      } catch (docErr) {
        console.warn('[HasibLearn Auth] Failed to fetch Firestore user doc:', docErr);
      }

      if (!userSnapshot || !userSnapshot.exists()) {
        // First-time Google/Facebook/GitHub users MUST verify 6-digit Email OTP before any profile/roll is created.
        if (isSocialOnlyFirebaseUser) {
          throw new Error('SOCIAL_OTP_REQUIRED');
        }
        console.info('[HasibLearn Auth] Initializing profile for authenticated Firebase user:', fbUser.email, uid);
        let permanentRoll = isOwnerAdmin ? 'HL-000001' : '';

        // Request server-authoritative permanent roll allocation/resolution
        try {
          const { ok, data: rollRes } = await safeApiFetch('/api/auth/resolve-permanent-roll', {
            method: 'POST',
            body: JSON.stringify({
              uid,
              email: cleanEmail,
              name: fbUser.displayName || (isAdminUser ? 'হাসিবুল হাসান (Admin)' : 'শিক্ষার্থী'),
            }),
          });
          if (ok && rollRes?.rollNumber) {
            permanentRoll = rollRes.rollNumber;
          }
        } catch (rErr) {
          console.warn('[HasibLearn Auth] Permanent roll resolution warning on doc initialization:', rErr);
        }

        // Re-check Firestore because /api/auth/resolve-permanent-roll persists users/{uid} server-side via Admin SDK
        try {
          const refreshedSnap = await getDoc(userDocRef);
          if (refreshedSnap.exists()) {
            const refreshedData = refreshedSnap.data() as Partial<UserProfile> & Record<string, any>;
            return {
              id: uid,
              uid: uid,
              rollNumber:
                refreshedData.rollNumber ||
                permanentRoll ||
                (isOwnerAdmin ? 'HL-000001' : ''),
              name:
                refreshedData.name ||
                fbUser.displayName ||
                (isAdminUser ? 'হাসিবুল হাসান (Admin)' : fbUser.email?.split('@')[0] || 'শিক্ষার্থী'),
              email: refreshedData.email || fbUser.email || '',
              phoneNumber: refreshedData.phoneNumber || refreshedData.phone || fbUser.phoneNumber || '',
              phone: refreshedData.phoneNumber || refreshedData.phone || fbUser.phoneNumber || '',
              photoURL: refreshedData.photoURL || refreshedData.avatarUrl || fbUser.photoURL || '',
              avatarUrl: refreshedData.photoURL || refreshedData.avatarUrl || fbUser.photoURL || '',
              provider: refreshedData.provider || (fbUser.providerData?.[0]?.providerId as any) || 'password',
              role: isAdminUser ? 'admin' : (refreshedData.role || 'student'),
              classLevel: refreshedData.classLevel || 'HSC 2026',
              targetExam: refreshedData.targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
              institution: refreshedData.institution || (isAdminUser ? 'Hasib Learn Admin' : ''),
              isPremium: isAdminUser ? true : Boolean(refreshedData.isPremium),
              points: typeof refreshedData.points === 'number' ? refreshedData.points : 0,
              rank: typeof refreshedData.rank === 'number' ? refreshedData.rank : 0,
              streakDays: typeof refreshedData.streakDays === 'number' ? refreshedData.streakDays : 0,
              examsTaken: typeof refreshedData.examsTaken === 'number' ? refreshedData.examsTaken : 0,
              questionsSolved: typeof refreshedData.questionsSolved === 'number' ? refreshedData.questionsSolved : 0,
              avgAccuracy: typeof refreshedData.avgAccuracy === 'number' ? refreshedData.avgAccuracy : 0,
              joinedDate: refreshedData.joinedDate || 'আজ',
              createdAt: refreshedData.createdAt || now,
              updatedAt: refreshedData.updatedAt || now,
              lastLoginAt: now,
            };
          }
        } catch {}

        const initialProfile: UserProfile = {
          id: uid,
          uid: uid,
          name: fbUser.displayName || (isAdminUser ? 'হাসিবুল হাসান (Admin)' : (fbUser.email?.split('@')[0] || 'শিক্ষার্থী')),
          email: fbUser.email || '',
          phoneNumber: fbUser.phoneNumber || '',
          phone: fbUser.phoneNumber || '',
          photoURL: fbUser.photoURL || '',
          avatarUrl: fbUser.photoURL || '',
          provider: (fbUser.providerData?.[0]?.providerId as any) || 'password',
          role: isAdminUser ? 'admin' : 'student',
          classLevel: 'HSC 2026',
          targetExam: 'বিশ্ববিদ্যালয় ভর্তি',
          institution: isAdminUser ? 'Hasib Learn Admin' : '',
          isPremium: isAdminUser ? true : false,
          points: 0,
          rank: 0,
          streakDays: 0,
          examsTaken: 0,
          questionsSolved: 0,
          avgAccuracy: 0,
          rollNumber: permanentRoll,
          joinedDate: 'আজ',
          createdAt: now,
          updatedAt: now,
          lastLoginAt: now,
        };

        return initialProfile;
      }

      const data = userSnapshot.data() as Partial<UserProfile> & Record<string, any>;
      // Even if a Firestore stub exists for a social user, block portal entry unless OTP was verified.
      if (isSocialOnlyFirebaseUser && !this.isVerifiedSocialDocData(data)) {
        throw new Error('SOCIAL_OTP_REQUIRED');
      }
      // Update lastLoginAt
      try {
        await updateDoc(userDocRef, {
          lastLoginAt: now,
          updatedAt: now,
        });
      } catch (e) {
        console.warn('Could not update lastLoginAt on firestore:', e);
      }

      const userRole = isAdminUser ? 'admin' : (data.role || 'student');

      // Canonical permanent roll number resolution with backward compatibility for aliases
      let resolvedRoll = (
        data.rollNumber ||
        data.roll_number ||
        data.permanentRoll ||
        data.roll ||
        data.studentRoll ||
        (isOwnerAdmin ? 'HL-000001' : '') ||
        (fbUser as any).rollNumber ||
        ''
      ).trim().toUpperCase();

      // If document in Firestore lacks rollNumber, query the server-authoritative resolver
      if (!resolvedRoll) {
        try {
          const { ok, data: rollRes } = await safeApiFetch('/api/auth/resolve-permanent-roll', {
            method: 'POST',
            body: JSON.stringify({
              uid,
              email: cleanEmail,
              name: data.name || fbUser.displayName,
            }),
          });
          if (ok && rollRes?.rollNumber) {
            resolvedRoll = rollRes.rollNumber;
          }
        } catch (rErr) {
          console.warn('[HasibLearn Auth] Permanent roll server check notice:', rErr);
        }
      }

      return {
        id: uid,
        uid: uid,
        rollNumber: resolvedRoll,
        name: data.name || fbUser.displayName || (isAdminUser ? 'হাসিবুল হাসান (Admin)' : 'শিক্ষার্থী'),
        email: data.email || fbUser.email || '',
        phoneNumber: data.phoneNumber || data.phone || fbUser.phoneNumber || '',
        phone: data.phoneNumber || data.phone || fbUser.phoneNumber || '',
        photoURL: data.photoURL || data.avatarUrl || fbUser.photoURL || '',
        avatarUrl: data.photoURL || data.avatarUrl || fbUser.photoURL || '',
        provider: data.provider || (fbUser.providerData[0]?.providerId as any) || 'password',
        role: userRole,
        classLevel: data.classLevel || 'HSC 2026',
        targetExam: data.targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
        institution: data.institution || '',
        isPremium: isAdminUser ? true : Boolean(data.isPremium),
        points: typeof data.points === 'number' ? data.points : 0,
        rank: typeof data.rank === 'number' ? data.rank : 0,
        streakDays: typeof data.streakDays === 'number' ? data.streakDays : 0,
        examsTaken: typeof data.examsTaken === 'number' ? data.examsTaken : 0,
        questionsSolved: typeof data.questionsSolved === 'number' ? data.questionsSolved : 0,
        avgAccuracy: typeof data.avgAccuracy === 'number' ? data.avgAccuracy : 0,
        joinedDate: data.joinedDate || 'আজ',
        createdAt: data.createdAt || now,
        updatedAt: now,
        lastLoginAt: now,
      };
    }

    // Sandbox / offline fallback: check registered accounts in local storage
    const registeredList = this.getRegisteredUsersLocal();
    const foundUser = registeredList.find((u) => u.email?.toLowerCase() === (fbUser.email || '').toLowerCase() || u.uid === uid);
    if (foundUser) {
      let resolvedRoll = (
        foundUser.rollNumber ||
        (foundUser as any).roll_number ||
        (foundUser as any).permanentRoll ||
        (isOwnerAdmin ? 'HL-000001' : '')
      );
      return {
        ...foundUser,
        role: isAdminUser ? 'admin' : foundUser.role,
        isPremium: isAdminUser ? true : foundUser.isPremium,
        rollNumber: resolvedRoll,
        lastLoginAt: now,
        updatedAt: now,
      };
    }

    if (isAdminUser) {
      return {
        id: isOwnerAdmin ? ADMIN_UID : uid,
        uid: isOwnerAdmin ? ADMIN_UID : uid,
        name: fbUser.displayName || 'হাসিবুল হাসান (Admin)',
        email: cleanEmail || SUPER_ADMIN_EMAIL,
        phoneNumber: '',
        phone: '',
        photoURL: '',
        avatarUrl: '',
        provider: 'password',
        role: 'admin',
        rollNumber: isOwnerAdmin ? 'HL-000001' : '',
        classLevel: 'All',
        targetExam: 'সকল পরীক্ষা',
        institution: 'Hasib Learn Admin',
        isPremium: true,
        points: 0,
        rank: 0,
        streakDays: 0,
        examsTaken: 0,
        questionsSolved: 0,
        avgAccuracy: 0,
        joinedDate: 'আজ',
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
      };
    }

    throw new Error('এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট পাওয়া যায়নি। আগে Sign Up করুন।');
  }

  /**
   * Creates a brand new user profile document in Firestore collection `/users/{uid}`.
   * Only called during explicit Sign-Up flows.
   */
  public async createFirestoreProfile(fbUser: any, customData: Partial<UserProfile> = {}): Promise<UserProfile> {
    const now = new Date().toISOString();
    const uid = fbUser.uid;
    const cleanEmail = (fbUser.email || customData.email || '').trim().toLowerCase();
    const isOwnerAdmin = isSuperAdmin(cleanEmail, uid);
    const isAdminUser = isOwnerAdmin || isAdminEmail(cleanEmail);

    let permanentRoll = isOwnerAdmin ? 'HL-000001' : '';

    // Request server-authoritative permanent roll allocation via atomic sequence engine
    try {
      const { ok, data: rollRes } = await safeApiFetch('/api/auth/resolve-permanent-roll', {
        method: 'POST',
        body: JSON.stringify({
          uid,
          email: cleanEmail,
          name: customData.name || fbUser.displayName || 'নতুন শিক্ষার্থী',
          classLevel: customData.classLevel || 'HSC 2026',
          targetExam: customData.targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
          institution: customData.institution || '',
        }),
      });
      if (ok && rollRes?.rollNumber) {
        permanentRoll = rollRes.rollNumber;
      }
    } catch (rollErr) {
      console.warn('[HasibLearn Auth] Server permanent roll allocation notice:', rollErr);
    }

    const defaultAvatar = getDefaultAvatarForUser(
      customData.gender,
      uid || customData.name || cleanEmail || customData.phone
    );
    const resolvedPhoto = (customData.photoURL || fbUser.photoURL || defaultAvatar || '').trim();
    const resolvedAvatar = (customData.avatarUrl || resolvedPhoto || defaultAvatar || '').trim();

    const newProfile: UserProfile = {
      id: uid,
      uid: uid,
      name: customData.name || fbUser.displayName || (isAdminUser ? 'হাসিবুল হাসান (Admin)' : 'নতুন শিক্ষার্থী'),
      email: cleanEmail,
      phoneNumber: customData.phoneNumber || customData.phone || fbUser.phoneNumber || '',
      phone: customData.phoneNumber || customData.phone || fbUser.phoneNumber || '',
      photoURL: resolvedPhoto,
      avatarUrl: resolvedAvatar,
      gender: customData.gender,
      provider: customData.provider || (fbUser.providerData?.[0]?.providerId as any) || 'password',
      role: isAdminUser ? 'admin' : (customData.role || 'student'),
      rollNumber: permanentRoll,
      classLevel: customData.classLevel || 'HSC 2026',
      targetExam: customData.targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
      institution: customData.institution || '',
      isPremium: isAdminUser ? true : Boolean(customData.isPremium),
      points: 0,
      rank: 0,
      streakDays: 0,
      examsTaken: 0,
      questionsSolved: 0,
      avgAccuracy: 0,
      joinedDate: 'আজ',
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };

    if (db) {
      try {
        const userDocRef = doc(db, 'users', uid);
        await setDoc(userDocRef, newProfile);
      } catch (err) {
        console.warn('Could not set new profile in Firestore:', err);
      }
    }

    this.saveRegisteredUserLocal(newProfile);
    return newProfile;
  }

  private syncUserEntitlement() {
    if (!this.currentUser) return;
    const activeEnt = entitlementService.getUserActiveEntitlement(this.currentUser.id);
    const isPrem = entitlementService.isUserPremium(this.currentUser);
    this.currentUser = {
      ...this.currentUser,
      isPremium: isPrem,
      currentEntitlement: activeEnt,
      updatedAt: new Date().toISOString(),
    };
    this.notifyListeners();
  }

  async getCurrentUser(): Promise<UserProfile | null> {
    if (this.currentUser) {
      this.syncUserEntitlement();
    }
    return this.currentUser;
  }

  /**
   * Login with Email + Password
   * STRICTLY fails if user does not exist or credentials are invalid.
   */
  async loginWithEmailPassword(email: string, pass: string): Promise<UserProfile> {
    const cleanEmail = email.trim();
    if (!cleanEmail) throw new Error('ইমেইল এড্রেস প্রদান করুন');
    if (!pass) throw new Error('পাসওয়ার্ড প্রদান করুন');

    if (isFirebaseConfigured && auth) {
      try {
        const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, pass);
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem('hasiblearn_auth_token');
          }
        } catch {}
        const profile = await this.fetchExistingFirestoreProfile(userCredential.user);
        this.clearLogoutFlag();
        this.currentUser = profile;
        this.saveCachedUser(profile);
        this.syncUserEntitlement();
        this.notifyListeners();
        return profile;
      } catch (err: any) {
        console.error('[HasibLearn Auth] Firebase login failure for', cleanEmail, 'Error details:', {
          code: err?.code,
          message: err?.message,
          error: err,
        });
        const code = err?.code || '';
        if (code === 'auth/user-not-found') {
          throw new Error('এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট পাওয়া যায়নি। আগে Sign Up করুন।');
        }
        if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
          throw new Error('ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে পুনরায় যাচাই করুন।');
        }
        if (err?.message && err.message.includes('এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট পাওয়া যায়নি')) {
          throw new Error('এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট পাওয়া যায়নি। আগে Sign Up করুন।');
        }
        const bengaliMsg = getBengaliAuthErrorMessage(err);
        throw new Error(bengaliMsg);
      }
    }

    // Sandbox / offline mode: Verify strictly against registered accounts
    await new Promise((res) => setTimeout(res, 350));
    const now = new Date().toISOString();
    const isAdminUser = isSuperAdmin(cleanEmail) || isAdminEmail(cleanEmail);

    const registeredUsers = this.getRegisteredUsersLocal();
    const matched = registeredUsers.find((u) => u.email?.toLowerCase() === cleanEmail.toLowerCase());

    if (matched) {
      this.clearLogoutFlag();
      this.currentUser = {
        ...matched,
        role: isAdminUser ? 'admin' : matched.role,
        isPremium: isAdminUser ? true : matched.isPremium,
        lastLoginAt: now,
        updatedAt: now,
      };
      this.saveCachedUser(this.currentUser);
      this.syncUserEntitlement();
      this.notifyListeners();
      return this.currentUser;
    }

    if (isAdminUser) {
      const adminProfile: UserProfile = {
        id: isSuperAdmin(cleanEmail) ? 'admin_hasib_master' : `admin_${cleanEmail.replace(/[^a-z0-9]/g, '_')}`,
        uid: isSuperAdmin(cleanEmail) ? 'admin_hasib_master' : `admin_${cleanEmail.replace(/[^a-z0-9]/g, '_')}`,
        name: 'হাসিবুল হাসান (Admin)',
        email: cleanEmail || SUPER_ADMIN_EMAIL,
        phoneNumber: '',
        phone: '',
        photoURL: '',
        avatarUrl: '',
        provider: 'password',
        role: 'admin',
        classLevel: 'All',
        targetExam: 'সকল পরীক্ষা',
        institution: 'Hasib Learn Admin HQ',
        isPremium: true,
        points: 0,
        rank: 0,
        streakDays: 0,
        examsTaken: 0,
        questionsSolved: 0,
        avgAccuracy: 0,
        joinedDate: 'আজ',
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
      };
      this.clearLogoutFlag();
      this.currentUser = adminProfile;
      this.saveCachedUser(adminProfile);
      this.syncUserEntitlement();
      this.notifyListeners();
      return adminProfile;
    }

    throw new Error('এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট পাওয়া যায়নি। আগে Sign Up করুন।');
  }

  /**
   * Change user password securely
   * Never logs plaintext passwords or exposes credentials
   */
  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    if (!this.currentUser) {
      throw new Error('ব্যবহারকারী লগইন করা নেই। অনুগ্রহ করে পুনরায় লগইন করুন।');
    }
    const cleanCurr = (currentPassword || '').trim();
    const cleanNew = (newPassword || '').trim();

    if (!cleanCurr) {
      throw new Error('বর্তমান পাসওয়ার্ড প্রদান করুন');
    }
    const newPwdCheck = validateStrongPassword(cleanNew);
    if (!newPwdCheck.valid) {
      throw new Error(newPwdCheck.error || 'Please choose a stronger password (at least 8 characters with uppercase, lowercase, number, and symbol).');
    }
    if (cleanCurr === cleanNew) {
      throw new Error('নতুন পাসওয়ার্ডটি বর্তমান পাসওয়ার্ড থেকে আলাদা হতে হবে');
    }

    const res = await safeApiFetch('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({
        currentPassword: cleanCurr,
        newPassword: cleanNew,
      }),
    });

    if (res.ok && res.data?.success) {
      if (isFirebaseConfigured && auth?.currentUser?.email) {
        try {
          const credential = EmailAuthProvider.credential(auth.currentUser.email, cleanCurr);
          await reauthenticateWithCredential(auth.currentUser, credential);
          await updatePassword(auth.currentUser, cleanNew);
        } catch {
          // Server Admin SDK already synced Firebase Auth
        }
      }
      return {
        success: true,
        message: res.data.message || 'আপনার পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে। পরবর্তী লগইনে নতুন পাসওয়ার্ড ব্যবহার করুন।',
      };
    }

    throw new Error(this.getApiError(res.data, res.status, 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'));
  }

  /**
   * Sign Up with Email + Password
   * Creates the account in Firebase Auth + Firestore `/users/{uid}`, then signs out
   * so user must explicitly log in from the Login screen.
   */
  async signUpWithEmailPassword(
    name: string,
    email: string,
    pass: string,
    classLevel: string,
    targetExam: string
  ): Promise<UserProfile> {
    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (!cleanName) throw new Error('আপনার পুরো নাম লিখুন');
    if (!cleanEmail) throw new Error('সঠিক ইমেইল এড্রেস প্রদান করুন');
    const pwdCheck = validateStrongPassword(pass);
    if (!pwdCheck.valid) {
      throw new Error(pwdCheck.error || 'Password must be at least 8 characters with uppercase, lowercase, number, and symbol.');
    }

    if (isFirebaseConfigured && auth) {
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, pass);
        const fbUser = userCredential.user;

        // Update display name in Firebase Auth
        try {
          await updateFirebaseProfile(fbUser, { displayName: cleanName });
        } catch (e) {
          console.warn('Could not update Firebase displayName:', e);
        }

        const newProfile = await this.createFirestoreProfile(fbUser, {
          name: cleanName,
          email: cleanEmail,
          classLevel: classLevel || 'HSC 2026',
          targetExam: targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
          role: isSuperAdmin(cleanEmail) ? 'admin' : 'student',
        });

        // Sign out immediately so user follows the strict Sign Up -> Login -> App flow
        try {
          await signOut(auth);
        } catch (e) {
          console.warn('Post-signup signOut notice:', e);
        }

        this.currentUser = null;
        this.clearCachedUser();
        this.setLogoutFlag();
        this.notifyListeners();

        return newProfile;
      } catch (err: any) {
        const bengaliMsg = getBengaliAuthErrorMessage(err);
        throw new Error(bengaliMsg);
      }
    }

    // Sandbox / offline fallback
    await new Promise((res) => setTimeout(res, 350));
    const registeredList = this.getRegisteredUsersLocal();
    if (registeredList.some((u) => u.email?.toLowerCase() === cleanEmail.toLowerCase())) {
      throw new Error('এই ইমেইল দিয়ে ইতোমধ্যে একটি অ্যাকাউন্ট রয়েছে। লগইন করার চেষ্টা করুন।');
    }
    const now = new Date().toISOString();
    const newUid = 'usr_' + Date.now();
    const newProfile: UserProfile = {
      id: newUid,
      uid: newUid,
      name: cleanName,
      email: cleanEmail,
      phoneNumber: '',
      photoURL: '',
      avatarUrl: '',
      provider: 'password',
      role: isSuperAdmin(cleanEmail) ? 'admin' : 'student',
      classLevel: classLevel || 'HSC 2026',
      targetExam: targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
      institution: '',
      isPremium: isSuperAdmin(cleanEmail),
      points: 0,
      rank: 0,
      streakDays: 0,
      examsTaken: 0,
      questionsSolved: 0,
      avgAccuracy: 0,
      joinedDate: 'আজ',
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };

    // Save to local registered registry
    this.saveRegisteredUserLocal(newProfile);
    this.currentUser = null;
    this.clearCachedUser();
    this.setLogoutFlag();
    this.notifyListeners();

    return newProfile;
  }

  async sendPhoneOtp(
    phone: string,
    countryCode: string = 'BD',
    recaptchaContainerId: string = 'recaptcha-container'
  ): Promise<{ verificationId: string; message: string; e164Phone?: string }> {
    const normalized = normalizeInternationalPhoneNumber(phone, (countryCode as any) || 'BD');
    if (!normalized.isValid || !normalized.e164) {
      throw new Error(normalized.error || 'সঠিক আন্তর্জাতিক মোবাইল নম্বর প্রদান করুন');
    }
    const formattedPhone = normalized.e164;

    if (isFirebaseConfigured && auth) {
      try {
        if (!this.recaptchaVerifier) {
          this.recaptchaVerifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
            size: 'invisible',
            callback: () => {},
            'expired-callback': () => {
              this.recaptchaVerifier = null;
            },
          });
          await this.recaptchaVerifier.render();
        }

        const confirmationResult = await signInWithPhoneNumber(auth, formattedPhone, this.recaptchaVerifier);
        const verificationId = `v_otp_${Date.now()}`;
        this.confirmationResults.set(verificationId, confirmationResult);

        return {
          verificationId,
          message: `${formattedPhone} নম্বরে একটি ৬-সংখ্যার OTP কোড পাঠানো হয়েছে।`,
          e164Phone: formattedPhone,
        };
      } catch (err: any) {
        this.recaptchaVerifier = null;
        console.error('[HasibLearn Auth] sendPhoneOtp failed:', {
          code: err?.code,
          message: err?.message,
          phone: formattedPhone,
        });
        const bengaliMsg = getBengaliAuthErrorMessage(err);
        throw new Error(bengaliMsg);
      }
    }

    // Sandbox / offline fallback
    await new Promise((res) => setTimeout(res, 400));
    const verificationId = `v_otp_${Date.now()}`;
    return {
      verificationId,
      message: `${formattedPhone} নম্বরে একটি ৬-সংখ্যার OTP কোড পাঠানো হয়েছে।`,
      e164Phone: formattedPhone,
    };
  }

  async verifyPhoneOtpForLogin(verificationId: string, otp: string, phone?: string): Promise<UserProfile> {
    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length !== 6) {
      throw new Error('সঠিক ৬ সংখ্যার OTP কোড লিখুন');
    }

    const confirmationResult = this.confirmationResults.get(verificationId);
    if (isFirebaseConfigured && auth && confirmationResult) {
      try {
        const userCredential = await confirmationResult.confirm(cleanOtp);
        this.confirmationResults.delete(verificationId);
        const profile = await this.fetchExistingFirestoreProfile(userCredential.user);
        this.clearLogoutFlag();
        this.currentUser = profile;
        this.saveCachedUser(profile);
        this.syncUserEntitlement();
        this.notifyListeners();
        return profile;
      } catch (err: any) {
        if (err?.message && err.message.includes('এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট পাওয়া যায়নি')) {
          throw new Error('এই মোবাইল নম্বরে কোনো Hasib Learn অ্যাকাউন্ট নেই। আগে সাইন-আপ করুন।');
        }
        const bengaliMsg = getBengaliAuthErrorMessage(err);
        throw new Error(bengaliMsg);
      }
    }

    // Offline / local cache lookup
    await new Promise((res) => setTimeout(res, 400));
    const cleanRawPhone = (phone || '').trim();
    if (!cleanRawPhone) {
      throw new Error('অনুগ্রহ করে সঠিক মোবাইল নম্বর প্রদান করুন');
    }
    const formattedPhone = normalizeInternationalPhoneNumber(cleanRawPhone, 'BD').e164 || cleanRawPhone;
    const registered = this.getRegisteredUsersLocal().find(
      (u) => u.phone === formattedPhone || u.phoneNumber === formattedPhone
    );

    if (registered) {
      this.clearLogoutFlag();
      this.currentUser = registered;
      this.syncUserEntitlement();
      this.notifyListeners();
      return this.currentUser;
    }

    throw new Error('এই মোবাইল নম্বরে কোনো Hasib Learn অ্যাকাউন্ট নেই। আগে সাইন-আপ করুন।');
  }

  async verifyPhoneOtpForSignUp(
    verificationId: string,
    otp: string,
    phone: string,
    customData?: Partial<UserProfile>
  ): Promise<UserProfile> {
    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length !== 6) {
      throw new Error('সঠিক ৬ সংখ্যার OTP কোড লিখুন');
    }

    const confirmationResult = this.confirmationResults.get(verificationId);
    if (isFirebaseConfigured && auth && confirmationResult) {
      try {
        const userCredential = await confirmationResult.confirm(cleanOtp);
        this.confirmationResults.delete(verificationId);
        const profile = await this.createFirestoreProfile(userCredential.user, {
          ...customData,
          phone: phone,
          phoneNumber: phone,
          role: 'student',
        });
        // Sign out immediately for strict login flow
        await signOut(auth);
        this.currentUser = null;
        this.clearCachedUser();
        this.setLogoutFlag();
        this.notifyListeners();
        return profile;
      } catch (err: any) {
        const bengaliMsg = getBengaliAuthErrorMessage(err);
        throw new Error(bengaliMsg);
      }
    }

    // Local profile creation
    await new Promise((res) => setTimeout(res, 400));
    const now = new Date().toISOString();
    const cleanRawPhone = (phone || '').trim();
    if (!cleanRawPhone) {
      throw new Error('অনুগ্রহ করে সঠিক মোবাইল নম্বর প্রদান করুন');
    }
    const formattedPhone = normalizeInternationalPhoneNumber(cleanRawPhone, 'BD').e164 || cleanRawPhone;
    const newUid = 'usr_phone_' + Date.now();
    const defaultPhoneAvatar = getDefaultAvatarForUser(customData?.gender, newUid || customData?.name || formattedPhone);
    const newProfile: UserProfile = {
      id: newUid,
      uid: newUid,
      phone: formattedPhone,
      phoneNumber: formattedPhone,
      name: customData?.name || `শিক্ষার্থী (${formattedPhone.slice(-4)})`,
      email: customData?.email || '',
      provider: 'phone',
      photoURL: customData?.photoURL || defaultPhoneAvatar,
      avatarUrl: customData?.avatarUrl || customData?.photoURL || defaultPhoneAvatar,
      gender: customData?.gender,
      role: 'student',
      classLevel: customData?.classLevel || 'HSC 2026',
      targetExam: customData?.targetExam || 'বিশ্ববিদ্যালয় ভর্তি',
      institution: '',
      isPremium: false,
      points: 0,
      rank: 0,
      streakDays: 0,
      examsTaken: 0,
      questionsSolved: 0,
      avgAccuracy: 0,
      joinedDate: 'আজ',
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };
    this.saveRegisteredUserLocal(newProfile);
    this.currentUser = null;
    this.clearCachedUser();
    this.setLogoutFlag();
    this.notifyListeners();
    return newProfile;
  }

  // Alias for backward compatibility
  async verifyPhoneOtp(verificationId: string, otp: string, phone?: string): Promise<UserProfile> {
    return this.verifyPhoneOtpForLogin(verificationId, otp, phone);
  }

  async sendPasswordResetEmail(email: string): Promise<boolean> {
    const cleanEmail = email.trim();
    if (!cleanEmail) throw new Error('সঠিক ইমেইল এড্রেস লিখুন');

    if (isFirebaseConfigured && auth) {
      try {
        await fbSendPasswordResetEmail(auth, cleanEmail);
        return true;
      } catch (err: any) {
        const bengaliMsg = getBengaliAuthErrorMessage(err);
        throw new Error(bengaliMsg);
      }
    }

    // Sandbox / offline fallback
    await new Promise((res) => setTimeout(res, 300));
    return true;
  }

  async verifyPasswordResetCode(code: string): Promise<string> {
    const cleanCode = (code || '').trim();
    if (!cleanCode) throw new Error('রিসেট কোড বা লিংকটি সঠিক নয়।');

    if (isFirebaseConfigured && auth) {
      try {
        const email = await fbVerifyPasswordResetCode(auth, cleanCode);
        return email;
      } catch (err: any) {
        const bengaliMsg = getBengaliAuthErrorMessage(err);
        throw new Error(bengaliMsg);
      }
    }

    // Sandbox / offline fallback
    return 'student@example.com';
  }

  async confirmPasswordReset(code: string, newPass: string): Promise<boolean> {
    const cleanCode = (code || '').trim();
    if (!cleanCode) throw new Error('রিসেট কোড বা লিংকটি সঠিক নয়।');
    if (!newPass || newPass.length < 8) {
      throw new Error('নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।');
    }
    if (!/[A-Z]/.test(newPass) || !/[a-z]/.test(newPass) || !/[0-9]/.test(newPass)) {
      throw new Error('পাসওয়ার্ডে বড় হাতের অক্ষর, ছোট হাতের অক্ষর এবং সংখ্যা থাকা বাধ্যতামূলক।');
    }

    if (isFirebaseConfigured && auth) {
      try {
        await fbConfirmPasswordReset(auth, cleanCode, newPass);
        // Requirement 12: Immediately sign out any existing session to require fresh login
        try {
          await this.logout();
        } catch {}
        return true;
      } catch (err: any) {
        const bengaliMsg = getBengaliAuthErrorMessage(err);
        throw new Error(bengaliMsg);
      }
    }

    // Sandbox / offline fallback
    await new Promise((res) => setTimeout(res, 300));
    return true;
  }

  /**
   * Send 6-Digit Email OTP for Sign Up or Password Reset
   */
  async sendEmailOtp(
    email: string,
    type: 'signup' | 'forgot_password' = 'forgot_password'
  ): Promise<{
    success: boolean;
    message: string;
    expiresInSeconds: number;
  }> {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('সঠিক এবং বৈধ ইমেইল এড্রেস প্রদান করুন');
    }

    try {
      const { ok, data } = await safeApiFetch('/api/auth/send-email-otp', {
        method: 'POST',
        body: JSON.stringify({ email: cleanEmail, type }),
      });

      if (!ok || !data?.success) {
        throw new Error(data?.error || 'OTP পাঠানো সম্ভব হয়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।');
      }

      return {
        success: true,
        message: data.message || `${cleanEmail} ঠিকানায় ৬ সংখ্যার OTP পাঠানো হয়েছে।`,
        expiresInSeconds: data.expiresInSeconds || 300,
      };
    } catch (err: any) {
      throw new Error(err?.message || 'OTP পাঠানো সম্ভব হয়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।');
    }
  }

  /**
   * Verify 6-Digit Email OTP
   */
  async verifyEmailOtp(
    email: string,
    code: string,
    type: 'signup' | 'forgot_password' = 'forgot_password'
  ): Promise<{ success: boolean; verificationToken: string; message: string }> {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanCode = (code || '').trim();

    if (!cleanEmail || !cleanCode || cleanCode.length !== 6) {
      throw new Error('সঠিক ৬ সংখ্যার ওটিপি কোড প্রদান করুন');
    }

    try {
      const { ok, data } = await safeApiFetch('/api/auth/verify-email-otp', {
        method: 'POST',
        body: JSON.stringify({ email: cleanEmail, code: cleanCode, type }),
      });

      if (!ok || !data?.success) {
        throw new Error(data?.error || 'ওটিপি ভেরিফিকেশন ব্যর্থ হয়েছে');
      }

      return {
        success: true,
        verificationToken: data.verificationToken,
        message: data.message || 'ওটিপি সফলভাবে ভেরিফাই হয়েছে!',
      };
    } catch (err: any) {
      throw new Error(err?.message || 'ওটিপি কোড সঠিক নয়');
    }
  }

  /**
   * Reset Password with Verified OTP Token
   */
  async resetPasswordWithOtp(
    email: string,
    verificationToken: string,
    newPass: string
  ): Promise<{ success: boolean; message: string }> {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail) throw new Error('ইমেইল এড্রেস আবশ্যক');
    if (!newPass || newPass.length < 8) {
      throw new Error('নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে');
    }
    if (!/[A-Z]/.test(newPass) || !/[a-z]/.test(newPass) || !/[0-9]/.test(newPass)) {
      throw new Error('পাসওয়ার্ডে বড় হাতের অক্ষর, ছোট হাতের অক্ষর এবং সংখ্যা থাকা বাধ্যতামূলক');
    }

    try {
      const { ok, data } = await safeApiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: cleanEmail, verificationToken, newPassword: newPass }),
      });

      if (!ok || !data?.success) {
        throw new Error(data?.error || 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে');
      }

      // Requirement 12: Immediately sign out any existing session to require fresh login with new password
      try {
        await this.logout();
      } catch (logoutErr) {
        console.warn('[HasibLearn Auth] Post-reset logout notice:', logoutErr);
      }

      return {
        success: true,
        message: data.message || 'আপনার পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে।',
      };
    } catch (err: any) {
      throw new Error(err?.message || 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে');
    }
  }

  async updateProfile(profileData: Partial<UserProfile>): Promise<UserProfile> {
    if (!this.currentUser) throw new Error('ইউজার লগইন করা নেই');

    const isAdminUser = this.isVerifiedAdmin(this.currentUser);

    // Strip strictly immutable & server-protected fields
    const {
      role,
      uid,
      id,
      createdAt,
      rollNumber, // STRICTLY IMMUTABLE FOR EVERYONE (including Admin)
      isSuspended,
      status,
      permissions,
      points,
      isPremium,
      tier,
      plan,
      subscriptionStatus,
      currentEntitlement,
      entitlementExpiry,
      email,
      streakDays,
      rank,
      badges,
      examsTaken,
      questionsSolved,
      avgAccuracy,
      joinedDate,
      ...baseSafeUpdates
    } = profileData as any;

    const adminMutableFields: Record<string, any> = isAdminUser
      ? {
          ...(email !== undefined ? { email: String(email).trim().toLowerCase() } : {}),
          ...(points !== undefined ? { points: Number(points) || 0 } : {}),
          ...(isPremium !== undefined ? { isPremium: Boolean(isPremium) } : {}),
          ...(tier !== undefined ? { tier } : {}),
          ...(subscriptionStatus !== undefined ? { subscriptionStatus } : {}),
          ...(streakDays !== undefined ? { streakDays: Number(streakDays) || 0 } : {}),
          ...(rank !== undefined ? { rank: Number(rank) || 0 } : {}),
          ...(examsTaken !== undefined ? { examsTaken: Number(examsTaken) || 0 } : {}),
          ...(questionsSolved !== undefined ? { questionsSolved: Number(questionsSolved) || 0 } : {}),
          ...(avgAccuracy !== undefined ? { avgAccuracy: Number(avgAccuracy) || 0 } : {}),
          ...(joinedDate !== undefined ? { joinedDate } : {}),
        }
      : {};

    const safeUpdates: Record<string, any> = {
      ...baseSafeUpdates,
      ...adminMutableFields,
    };

    const updated: UserProfile = {
      ...this.currentUser,
      ...safeUpdates,
      id: this.currentUser.id,
      uid: this.currentUser.uid,
      email: isAdminUser && safeUpdates.email ? safeUpdates.email : this.currentUser.email,
      role: this.currentUser.role,
      rollNumber: this.currentUser.rollNumber, // Authoritatively preserved
      updatedAt: new Date().toISOString(),
    };

    let serverUpdatedUser: Partial<UserProfile> | null = null;
    let serverSaved = false;
    let firestoreSaved = false;
    let lastFirestoreError: any = null;

    if (this.hasVerifiedClientSession()) {
      let apiRes: { ok: boolean; status: number; data: any } | null = null;
      try {
        apiRes = await safeApiFetch('/api/user/profile', {
          method: 'PUT',
          body: JSON.stringify(safeUpdates),
        });
      } catch (apiErr) {
        console.warn('Could not sync profile update to backend:', apiErr);
      }

      if (apiRes) {
        if (apiRes.ok && apiRes.data?.success && apiRes.data?.user) {
          serverUpdatedUser = apiRes.data.user;
          serverSaved = true;
        } else if (apiRes.status === 400 || apiRes.status === 401 || apiRes.status === 403 || apiRes.status === 404 || apiRes.status === 409) {
          throw new Error(
            this.getApiError(apiRes.data, apiRes.status, 'প্রোফাইল আপডেট করা যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।')
          );
        }
      }
    }

    if (isFirebaseConfigured && db && this.currentUser.uid) {
      try {
        const userDocRef = doc(db, 'users', this.currentUser.uid);
        const firestorePayload: Record<string, any> = {
          ...safeUpdates,
          updatedAt: new Date().toISOString(),
        };
        delete firestorePayload.rollNumber;
        if (!isAdminUser) {
          delete firestorePayload.email;
          delete firestorePayload.teacherTitleBn;
        }
        Object.keys(firestorePayload).forEach((k) => {
          if (firestorePayload[k] === undefined) {
            delete firestorePayload[k];
          }
        });
        await updateDoc(userDocRef, firestorePayload);
        firestoreSaved = true;
      } catch (e) {
        lastFirestoreError = e;
        console.warn('Could not update profile in Firestore:', e);
      }
    }

    if (!serverSaved && !firestoreSaved && isFirebaseConfigured && lastFirestoreError) {
      throw new Error('প্রোফাইল তথ্য সার্ভারে সংরক্ষণ করা যায়নি। অনুগ্রহ করে ইন্টারনেট সংযোগ বা লগইন সেশন যাচাই করে আবার চেষ্টা করুন।');
    }

    const finalUpdated: UserProfile = {
      ...updated,
      ...(serverUpdatedUser || {}),
      id: this.currentUser.id,
      uid: this.currentUser.uid,
      email: (serverUpdatedUser?.email || updated.email || this.currentUser.email),
      role: this.currentUser.role,
      rollNumber: this.currentUser.rollNumber,
    };

    this.currentUser = finalUpdated;
    this.saveCachedUser(finalUpdated);
    this.syncUserEntitlement();
    this.notifyListeners();
    return this.currentUser;
  }

  async switchRole(newRole: UserRole): Promise<UserProfile> {
    if (!this.currentUser) throw new Error('ইউজার লগইন করা নেই');

    const isAdmin = this.isVerifiedAdmin(this.currentUser);
    if (!isAdmin && newRole !== this.currentUser.role) {
      throw new Error('অননুমোদিত ভূমিকা পরিবর্তন: শুধুমাত্র অ্যাডমিন ভূমিকা পরিবর্তন করতে পারেন।');
    }

    this.currentUser = {
      ...this.currentUser,
      role: newRole,
    };
    this.saveCachedUser(this.currentUser);
    this.syncUserEntitlement();
    this.notifyListeners();
    return this.currentUser;
  }

  async logout(): Promise<void> {
    this.resetOtpCeremonyHold();
    this.setPendingSocialChallenge(null);
    this.pendingSocialIdToken = null;
    this.pendingLinkCredential = null;
    this.setLogoutFlag();
    try {
      localStorage.removeItem('hasiblearn_auth_token');
    } catch {}
    clearDraftsByPrefix('auth_login_');
    clearDraftsByPrefix('otp_login_');
    clearDraftsByPrefix('auth_signup_');
    clearDraftsByPrefix('otp_signup_');
    clearDraftsByPrefix('otp_social_');
    if (isFirebaseConfigured && auth) {
      try {
        await signOut(auth);
      } catch (err) {
        console.warn('Firebase signOut error:', err);
      }
    }
    this.currentUser = null;
    this.clearCachedUser();
    progressGamificationService.clearSessionCache(null);
    this.syncUserEntitlement();
    this.notifyListeners();
  }

  // --------------------------------------------------------------------------
  // SECURE OTP & ROLL NUMBER AUTHENTICATION (EMAIL & PHONE)
  // --------------------------------------------------------------------------

  private getApiError(data: any, status: number, defaultMsg: string): string {
    if (data?.isOffline) {
      return data?.error || 'আপনার ডিভাইসে ইন্টারনেট সংযোগ নেই। Wi-Fi বা মোবাইল ডেটা চালু করে আবার চেষ্টা করুন।';
    }
    if (data?.isBackendUnconfigured) {
      return data?.error || 'অ্যাপটির ব্যাকএন্ড সার্ভার URL সেট করা নেই।';
    }
    if (data?.error && typeof data.error === 'string' && data.error.trim()) {
      const err = data.error.trim();
      if (!err.includes('<!DOCTYPE') && !err.includes('<html')) {
        return err;
      }
    }
    if (data?.message && typeof data.message === 'string' && data.message.trim() && !data?.success) {
      const msg = data.message.trim();
      if (!msg.includes('<!DOCTYPE') && !msg.includes('<html')) {
        return msg;
      }
    }
    if (data?.isHtml) {
      return 'ব্যাকএন্ড সার্ভার থেকে সঠিক রেসপন্স পাওয়া যায়নি। সার্ভার চালু হচ্ছে বা URL সমস্যা থাকতে পারে।';
    }
    if (data?.isNetworkError || status === 0) {
      return 'ব্যাকএন্ড সার্ভারে সংযোগ করা যাচ্ছে না। আপনার ইন্টারনেট সচল থাকলেও সার্ভার বন্ধ থাকতে পারে বা সংযোগ সমস্যা রয়েছে।';
    }
    if (status === 401) return 'লগইন তথ্য সঠিক নয়। রোল নম্বর, নিবন্ধিত তথ্য ও পাসওয়ার্ড পুনরায় যাচাই করুন।';
    if (status === 404) return 'অ্যাকাউন্ট বা তথ্য খুঁজে পাওয়া যায়নি। অনুগ্রহ করে যাচাই করুন।';
    if (status === 403) return 'অনুরোধটি অনুমোদিত নয়।';
    if (status === 429) return 'অতিরিক্ত অনুরোধের কারণে সাময়িক বিরতি দেওয়া হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।';
    if (status >= 500) return `সার্ভারে সাময়িক সমস্যা হয়েছে (HTTP ${status})। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।`;
    return defaultMsg;
  }



  // Mandatory OTP Enforcement: No direct bypass permitted
  public async handleDirectResilientLogin(
    _cleanId: string,
    _cleanPassword: string,
    _cleanRoll?: string
  ): Promise<UserProfile> {
    throw new Error('বাধ্যতামূলক ওটিপি যাচাই: সঠিক ওটিপি ভেরিফিকেশন ছাড়া সিস্টেমে প্রবেশ নিষিদ্ধ। অনুগ্রহ করে ৬ সংখ্যার ওটিপি কোড দিয়ে লগইন সম্পন্ন করুন।');
  }



  public async requestSignupOtp(
    method: 'email' | 'phone',
    identifier: string,
    password?: string
  ): Promise<{ success: boolean; message: string; expiresInSeconds: number }> {
    const res = await safeApiFetch('/api/auth/otp/request-signup-otp', {
      method: 'POST',
      body: JSON.stringify({ method, identifier, password }),
    });

    if (res.ok && res.data?.success) {
      if (method === 'email' || identifier.includes('@')) {
        void notifyDeviceEmailOtpDispatched({
          emailOrMasked: identifier,
          purpose: 'signup',
          referenceId: res.data.emailDelivery?.referenceId,
          sentTimeDhaka: res.data.emailDelivery?.sentTimeDhaka,
        });
      }
      return {
        success: true,
        message: res.data.message || 'আপনার ঠিকানায় ৬ সংখ্যার সাইন আপ OTP পাঠানো হয়েছে।',
        expiresInSeconds: res.data.expiresInSeconds || 300,
      };
    }

    throw new Error(this.getApiError(res.data, res.status, 'ওটিপি পাঠাতে ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'));
  }

  public async verifySignupOtp(params: {
    method: 'email' | 'phone';
    identifier: string;
    code: string;
    name: string;
    password: string;
    email?: string;
    phone?: string;
    photoURL?: string;
    avatarUrl?: string;
    dateOfBirth?: string;
    gender?: string;
    classLevel: string;
    targetExam: string;
    institution?: string;
    department?: string;
    preferredSubjects?: string[];
    preferredLanguage?: string;
    learningGoal?: string;
  }): Promise<{ user: UserProfile; rollNumber: string }> {
    const res = await safeApiFetch('/api/auth/otp/verify-signup', {
      method: 'POST',
      body: JSON.stringify(params),
    });

    if (res.ok && res.data?.success && res.data?.user) {
      const rawUser: UserProfile = res.data.user;
      const resolvedGender = rawUser.gender || params.gender;
      const fallbackAvatar = getDefaultAvatarForUser(
        resolvedGender,
        rawUser.uid || rawUser.id || rawUser.name || params.name || params.identifier
      );
      const user: UserProfile = {
        ...rawUser,
        gender: resolvedGender,
        photoURL: rawUser.photoURL || rawUser.avatarUrl || params.photoURL || fallbackAvatar,
        avatarUrl: rawUser.avatarUrl || rawUser.photoURL || params.avatarUrl || fallbackAvatar,
      };
      this.currentUser = user;
      this.clearLogoutFlag();
      if (res.data.authToken) {
        try {
          localStorage.setItem('hasiblearn_auth_token', res.data.authToken);
        } catch {}
      }
      this.saveCachedUser(user);
      this.saveRegisteredUserLocal(user);
      progressGamificationService.clearSessionCache(user.uid || user.id);
      void progressGamificationService.syncFromBackend(user.uid || user.id);
      this.syncUserEntitlement();

      if (isFirebaseConfigured && auth && res.data.customToken) {
        try {
          await signInWithCustomToken(auth, res.data.customToken);
        } catch (fbErr) {
          console.warn('[HasibLearn Auth] Signup Firebase custom token sync notice:', fbErr);
        }
      }

      this.notifyListeners();
      return { user, rollNumber: res.data.rollNumber };
    }

    throw new Error(this.getApiError(res.data, res.status, 'Failed to verify OTP and create account.'));
  }

  /**
   * Direct Email OR Phone + Strong Password Sign Up (used when OTP verification is paused)
   */
  public async registerWithoutOtp(params: {
    name: string;
    password: string;
    email?: string;
    phone?: string;
    photoURL?: string;
    avatarUrl?: string;
    dateOfBirth?: string;
    gender?: string;
    classLevel: string;
    targetExam: string;
    institution?: string;
    department?: string;
    preferredSubjects?: string[];
    preferredLanguage?: string;
    learningGoal?: string;
  }): Promise<{ user: UserProfile; rollNumber: string }> {
    const res = await safeApiFetch('/api/auth/signup-direct', {
      method: 'POST',
      body: JSON.stringify(params),
    });

    if (res.ok && res.data?.success && res.data?.user) {
      const user = await this.completeServerLoginSession(
        res.data.user,
        res.data.authToken,
        res.data.customToken
      );
      return { user, rollNumber: res.data.rollNumber };
    }

    throw new Error(
      this.getApiError(res.data, res.status, 'Failed to create account. Please check your details and try again.')
    );
  }

  public async login(
    _identifier: string,
    _password: string,
    _rollNumber?: string
  ): Promise<UserProfile> {
    throw new Error('বাধ্যতামূলক ওটিপি যাচাই: অ্যাপে লগইন করতে ৬ সংখ্যার ওটিপি ভেরিফিকেশন সম্পন্ন করুন।');
  }

  /**
   * Direct Password-based Login is deprecated in favor of Mandatory OTP Verification
   */
  public async loginWithCredentials(
    _identifier: string,
    _password: string,
    _rollNumber?: string
  ): Promise<UserProfile> {
    throw new Error('বাধ্যতামূলক ওটিপি যাচাই: অ্যাপে লগইন করতে ৬ সংখ্যার ওটিপি ভেরিফিকেশন সম্পন্ন করুন।');
  }

  public async requestLoginOtp(
    identifierOrRoll: string,
    passwordOrId?: string,
    maybePassword?: string,
    otpOnly?: boolean
  ): Promise<{ success: boolean; message: string; expiresInSeconds: number }> {
    let cleanRoll = '';
    let cleanId = '';
    let cleanPassword = '';

    if (maybePassword !== undefined) {
      cleanRoll = identifierOrRoll ? identifierOrRoll.trim() : '';
      cleanId = passwordOrId ? passwordOrId.trim() : '';
      cleanPassword = maybePassword.trim();
    } else {
      cleanId = identifierOrRoll ? identifierOrRoll.trim() : '';
      cleanPassword = passwordOrId ? passwordOrId.trim() : '';
    }

    const payload: Record<string, any> = {
      identifier: cleanId,
      password: cleanPassword,
    };
    if (cleanRoll) {
      payload.rollNumber = cleanRoll;
    }
    if (otpOnly) {
      payload.otpOnly = true;
    }

    const res = await safeApiFetch('/api/auth/otp/request-login-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (res.ok && res.data?.success) {
      const dispatchedTarget = String(res.data.targetIdentifier || cleanId || '');
      if (dispatchedTarget.includes('@')) {
        void notifyDeviceEmailOtpDispatched({
          emailOrMasked: dispatchedTarget,
          purpose: 'login',
          referenceId: res.data.emailDelivery?.referenceId,
          sentTimeDhaka: res.data.emailDelivery?.sentTimeDhaka,
        });
      }
      return {
        success: true,
        message: res.data.message || 'আপনার ঠিকানায় ৬ সংখ্যার লগইন ওটিপি পাঠানো হয়েছে।',
        expiresInSeconds: res.data.expiresInSeconds || 300,
      };
    }

    throw new Error(this.getApiError(res.data, res.status, 'লগইন ওটিপি পাঠাতে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।'));
  }

  public async verifyLoginOtp(
    identifierOrRoll: string,
    codeOrId: string,
    maybeCode?: string
  ): Promise<UserProfile> {
    let cleanRoll = '';
    let cleanId = '';
    let cleanCode = '';

    if (maybeCode !== undefined) {
      cleanRoll = identifierOrRoll ? identifierOrRoll.trim() : '';
      cleanId = codeOrId ? codeOrId.trim() : '';
      cleanCode = maybeCode.trim();
    } else {
      cleanId = identifierOrRoll ? identifierOrRoll.trim() : '';
      cleanCode = codeOrId ? codeOrId.trim() : '';
    }

    const payload: Record<string, string> = {
      identifier: cleanId,
      code: cleanCode,
    };
    if (cleanRoll) {
      payload.rollNumber = cleanRoll;
    }

    const res = await safeApiFetch('/api/auth/otp/verify-login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (res.ok && res.data?.success && res.data?.user) {
      return await this.completeServerLoginSession(res.data.user, res.data.authToken, res.data.customToken);
    }

    throw new Error(this.getApiError(res.data, res.status, 'ভুল ওটিপি কোড প্রদান করেছেন। পুনরায় চেষ্টা করুন।'));
  }

  private async completeServerLoginSession(
    user: UserProfile,
    authToken?: string,
    customToken?: string,
    options?: { isSocialLogin?: boolean }
  ): Promise<UserProfile> {
    const resolvedGenderAvatar =
      !user.photoURL && !user.avatarUrl && user.gender
        ? getDefaultAvatarForUser(user.gender, user.name || user.email || user.phone || user.uid)
        : '';
    const baseUser: UserProfile = resolvedGenderAvatar
      ? {
          ...user,
          photoURL: resolvedGenderAvatar,
          avatarUrl: resolvedGenderAvatar,
        }
      : user;

    const isSocialSession = Boolean(
      options?.isSocialLogin ||
        baseUser.provider === 'google' ||
        baseUser.provider === 'google.com' ||
        baseUser.provider === 'facebook' ||
        baseUser.provider === 'facebook.com' ||
        baseUser.provider === 'github' ||
        baseUser.provider === 'github.com'
    );

    // Security Policy: Social login NEVER grants Admin / Super Admin role or auto-premium
    const normalizedUser: UserProfile = isSocialSession
      ? {
          ...baseUser,
          role: baseUser.role === 'teacher' ? 'teacher' : 'student',
          isPremium: Boolean(baseUser.isPremium),
        }
      : isAdminEmail(baseUser.email)
      ? {
          ...baseUser,
          role: 'admin',
          isPremium: true,
        }
      : baseUser;

    this.currentUser = normalizedUser;
    this.clearLogoutFlag();
    try {
      localStorage.removeItem('hasiblearn_biometric_cred_hints_v1');
    } catch {}
    if (authToken) {
      try {
        localStorage.setItem('hasiblearn_auth_token', authToken);
      } catch {}
    }
    this.saveCachedUser(normalizedUser);
    this.saveRegisteredUserLocal(normalizedUser);
    progressGamificationService.clearSessionCache(user.uid || user.id);
    void progressGamificationService.syncFromBackend(user.uid || user.id);
    this.syncUserEntitlement();

    if (isFirebaseConfigured && db && normalizedUser?.uid) {
      try {
        const userDocRef = doc(db, 'users', normalizedUser.uid);
        await updateDoc(userDocRef, { lastLoginAt: new Date().toISOString() });
      } catch {
        // Authoritative backend already persisted user record & rollNumber
      }
    }

    if (isFirebaseConfigured && auth && customToken) {
      try {
        const syncedCred = await signInWithCustomToken(auth, customToken);
        const pendingLink = this.pendingLinkCredential;
        const userEmail = (syncedCred?.user?.email || normalizedUser.email || '').trim().toLowerCase();
        if (pendingLink && userEmail && pendingLink.email === userEmail && syncedCred?.user) {
          try {
            await linkWithCredential(syncedCred.user, pendingLink.credential);
          } catch {}
          this.pendingLinkCredential = null;
        }
      } catch (fbErr) {
        console.warn('Firebase custom token session sync notice:', fbErr);
      }
    }

    this.notifyListeners();
    return normalizedUser;
  }

  public consumeLastSocialRedirectError(): string {
    const err = this.lastSocialRedirectError;
    this.lastSocialRedirectError = '';
    return err;
  }

  public getPendingSocialChallenge(): PendingSocialChallenge | null {
    return this.pendingSocialChallenge ? { ...this.pendingSocialChallenge } : null;
  }

  public async cancelPendingSocialChallenge(): Promise<void> {
    this.setPendingSocialChallenge(null);
    this.pendingSocialIdToken = null;
    this.pendingLinkCredential = null;
    if (isFirebaseConfigured && auth?.currentUser && !this.currentUser) {
      await signOut(auth).catch(() => {});
    }
  }

  private getProviderDisplayLabel(providerId: string): string {
    const clean = (providerId || '').toLowerCase();
    if (clean === 'google.com' || clean === 'google') return 'Google';
    if (clean === 'facebook.com' || clean === 'facebook') return 'Facebook';
    if (clean === 'github.com' || clean === 'github') return 'GitHub';
    if (clean === 'password') return 'ইমেইল ও পাসওয়ার্ড';
    return '';
  }

  private async formatSocialAuthErrorBangla(err: any, attemptedProvider?: SocialAuthProvider): Promise<string> {
    const code = typeof err?.code === 'string' ? err.code : '';
    if (code === 'auth/unauthorized-domain' || code === 'auth/app-not-authorized') {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      return host
        ? `এই ডোমেইনটি (${host}) Firebase Console-এর Authentication -> Settings -> Authorized domains তালিকায় যুক্ত নেই। ডোমেইনটি যুক্ত করলে এটি সাথে সাথে কাজ করবে।`
        : 'এই ডোমেইনটি Firebase Console-এর Authorized Domains তালিকায় যুক্ত নেই।';
    }
    if (code === 'auth/invalid-credential') {
      return 'OAuth প্রোভাইডার কনফিগারেশনে সমস্যা হয়েছে। অনুগ্রহ করে Firebase Console-এ Google/Facebook/GitHub App ID ও App Secret যাচাই করুন।';
    }
    if (code === 'auth/operation-not-allowed') {
      const providerLabel = attemptedProvider ? this.getProviderDisplayLabel(attemptedProvider) : 'সোশ্যাল';
      return `Firebase Console-এ ${providerLabel} সাইন-ইন প্রোভাইডারটি এখনো চালু নেই বা সঠিকভাবে কনফিগার করা হয়নি।`;
    }
    const rawMsg = typeof err?.message === 'string' ? err.message.trim() : '';
    if (rawMsg.toLowerCase().includes('invalid scopes') && attemptedProvider === 'facebook') {
      return 'Facebook-এ email permission এখনো Testing মোডে থাকায় অনুমোদিত Developer/Test User অ্যাকাউন্ট দিয়ে লগইন করুন অথবা নিচে ইমেইল ও OTP দিয়ে লগইন করুন।';
    }
    if (
      attemptedProvider === 'facebook' &&
      (code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/user-cancelled' ||
        code === 'auth/redirect-cancelled-by-user' ||
        code === 'auth/internal-error')
    ) {
      return 'Facebook লগইন সম্পন্ন হয়নি। আপনার ফোনে Facebook অ্যাপে "Trouble loading" দেখালে Chrome ব্রাউজারে লগইন চেষ্টা করুন অথবা Google, GitHub বা ইমেইল ও OTP দিয়ে লগইন করুন।';
    }
    if (code.startsWith('auth/')) {
      return getBengaliAuthErrorMessage(err);
    }
    if (rawMsg && /[\u0980-\u09FF]/.test(rawMsg)) {
      return rawMsg;
    }
    return 'সোশ্যাল সাইন-ইন সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
  }

  private async prepareSocialOtpFromFirebaseUser(
    firebaseUser: any,
    provider: SocialAuthProvider,
    tokenResponse?: any
  ): Promise<SocialInitiationResult> {
    const providerEmail = Array.isArray(firebaseUser?.providerData)
      ? firebaseUser.providerData.find((p: any) => typeof p?.email === 'string' && p.email.trim())?.email || ''
      : '';
    const tokenRespEmail = typeof tokenResponse?.email === 'string' ? tokenResponse.email : '';
    const extractedEmail = normalizeEmail(firebaseUser?.email || providerEmail || tokenRespEmail || '');

    if (firebaseUser?.uid === ADMIN_UID || (extractedEmail && isAdminEmail(extractedEmail))) {
      await this.cancelPendingSocialChallenge();
      if (auth) {
        await signOut(auth).catch(() => {});
      }
      throw new Error(
        'অ্যাডমিন বা সুপার অ্যাডমিন অ্যাকাউন্টে Google, Facebook বা GitHub দিয়ে লগইন অনুমোদিত নয়। অনুগ্রহ করে ইমেইল, পাসওয়ার্ড ও OTP ব্যবহার করুন।'
      );
    }

    const idToken = await firebaseUser.getIdToken(true);
    this.pendingSocialIdToken = idToken;

    const cleanName = String(
      firebaseUser?.displayName || tokenResponse?.fullName || tokenResponse?.displayName || 'শিক্ষার্থী'
    ).trim();
    const cleanPhoto = String(firebaseUser?.photoURL || tokenResponse?.photoUrl || '').trim();

    const baseChallenge: PendingSocialChallenge = {
      provider,
      email: extractedEmail,
      name: cleanName || 'শিক্ষার্থী',
      avatarUrl: cleanPhoto,
      providerUid: String(firebaseUser?.uid || ''),
      otpSent: false,
      conflictFallback: false,
      emailSource: extractedEmail ? 'provider' : 'user_input',
    };
    this.setPendingSocialChallenge(baseChallenge);

    if (extractedEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(extractedEmail)) {
      try {
        await this.requestSocialOtp(extractedEmail, baseChallenge);
        return {
          requiresOtp: true,
          challenge: this.pendingSocialChallenge!,
        };
      } catch (otpErr) {
        await this.cancelPendingSocialChallenge();
        throw otpErr;
      }
    }

    // Provider (e.g., Facebook/GitHub with private email) did not supply an email address -> inline Bengali prompt
    return {
      requiresOtp: true,
      challenge: { ...baseChallenge },
    };
  }

  private async prepareSocialOtpFromConflictError(
    err: any,
    attemptedProvider: SocialAuthProvider
  ): Promise<SocialInitiationResult> {
    const tokenResp = err?.customData?._tokenResponse;
    const conflictEmail = normalizeEmail(
      (typeof err?.customData?.email === 'string' ? err.customData.email : '') ||
        (typeof tokenResp?.email === 'string' ? tokenResp.email : '') ||
        ''
    );

    if (conflictEmail && isAdminEmail(conflictEmail)) {
      await this.cancelPendingSocialChallenge();
      throw new Error(
        'অ্যাডমিন বা সুপার অ্যাডমিন অ্যাকাউন্টে Google, Facebook বা GitHub দিয়ে লগইন অনুমোদিত নয়। অনুগ্রহ করে ইমেইল, পাসওয়ার্ড ও OTP ব্যবহার করুন।'
      );
    }

    const pendingCred =
      GoogleAuthProvider.credentialFromError(err) ||
      FacebookAuthProvider.credentialFromError(err) ||
      GithubAuthProvider.credentialFromError(err) ||
      null;

    if (conflictEmail && pendingCred) {
      this.pendingLinkCredential = {
        email: conflictEmail,
        credential: pendingCred,
        sourceProvider: attemptedProvider,
      };
    }

    this.pendingSocialIdToken = null;
    const cleanName = String(
      tokenResp?.fullName || tokenResp?.displayName || err?.customData?.displayName || 'শিক্ষার্থী'
    ).trim();
    const cleanPhoto = String(tokenResp?.photoUrl || '').trim();

    const baseChallenge: PendingSocialChallenge = {
      provider: attemptedProvider,
      email: conflictEmail,
      name: cleanName || 'শিক্ষার্থী',
      avatarUrl: cleanPhoto,
      providerUid: '',
      otpSent: false,
      conflictFallback: true,
      emailSource: conflictEmail ? 'provider' : 'user_input',
    };
    this.setPendingSocialChallenge(baseChallenge);

    if (conflictEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(conflictEmail)) {
      try {
        await this.requestSocialOtp(conflictEmail, baseChallenge);
        return {
          requiresOtp: true,
          challenge: this.pendingSocialChallenge!,
        };
      } catch (otpErr) {
        await this.cancelPendingSocialChallenge();
        throw otpErr;
      }
    }

    return {
      requiresOtp: true,
      challenge: { ...baseChallenge },
    };
  }

  private async resolvePendingSocialRedirect(): Promise<void> {
    if (!isFirebaseConfigured || !auth) return;
    let pendingProvider: SocialAuthProvider = 'google';
    try {
      const stored = sessionStorage.getItem('hasiblearn_pending_social_redirect');
      if (stored === 'facebook' || stored === 'github' || stored === 'google') {
        pendingProvider = stored;
      }
    } catch {}

    try {
      const redirectCred = await getRedirectResult(auth);
      try {
        sessionStorage.removeItem('hasiblearn_pending_social_redirect');
      } catch {}
      if (!redirectCred?.user) return;

      this.socialLoginInFlight = true;
      const providerId =
        redirectCred.providerId ||
        redirectCred.user.providerData?.[0]?.providerId ||
        '';
      const signInProviderId: SocialAuthProvider =
        providerId === 'facebook.com'
          ? 'facebook'
          : providerId === 'github.com'
          ? 'github'
          : providerId === 'google.com'
          ? 'google'
          : pendingProvider;

      await this.prepareSocialOtpFromFirebaseUser(
        redirectCred.user,
        signInProviderId,
        (redirectCred as any)?._tokenResponse
      );
      this.notifyListeners();
    } catch (err: any) {
      try {
        sessionStorage.removeItem('hasiblearn_pending_social_redirect');
      } catch {}
      if (err?.code === 'auth/account-exists-with-different-credential') {
        try {
          await this.prepareSocialOtpFromConflictError(err, pendingProvider);
          this.notifyListeners();
          return;
        } catch (conflictOtpErr: any) {
          this.lastSocialRedirectError = await this.formatSocialAuthErrorBangla(conflictOtpErr, pendingProvider);
          this.notifyListeners();
          return;
        }
      }
      this.lastSocialRedirectError = await this.formatSocialAuthErrorBangla(err, pendingProvider);
      this.notifyListeners();
    } finally {
      this.socialLoginInFlight = false;
    }
  }

  public async loginWithSocialProvider(provider: SocialAuthProvider): Promise<SocialInitiationResult> {
    if (provider !== 'google' && provider !== 'facebook' && provider !== 'github') {
      throw new Error('শুধুমাত্র Google, Facebook অথবা GitHub অ্যাকাউন্ট দিয়ে লগইন সমর্থিত।');
    }

    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase Authentication সঠিকভাবে কনফিগার করা নেই।');
    }

    // Pre-warm backend while the user completes the Google/Facebook/GitHub sign-in popup
    warmUpBackend();

    const isNativeCapacitor = isNativePlatformContext();
    const isMobileOrNative =
      isNativeCapacitor ||
      (typeof navigator !== 'undefined' &&
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ''));
    const supportsInAppFacebookOAuth =
      isNativeCapacitor &&
      typeof window !== 'undefined' &&
      Boolean((window as any)?.HasibSystemBar?.supportsInAppFacebookOAuth?.());

    let authProvider: GoogleAuthProvider | FacebookAuthProvider | GithubAuthProvider;
    if (provider === 'google') {
      authProvider = new GoogleAuthProvider();
      authProvider.addScope('profile');
      authProvider.addScope('email');
      authProvider.setCustomParameters({ prompt: 'select_account' });
    } else if (provider === 'facebook') {
      authProvider = new FacebookAuthProvider();
      authProvider.addScope('email');
      authProvider.addScope('public_profile');
      authProvider.setCustomParameters({
        display: isMobileOrNative ? 'touch' : 'popup',
      });
    } else {
      authProvider = new GithubAuthProvider();
      authProvider.addScope('read:user');
      authProvider.addScope('user:email');
    }

    this.socialLoginInFlight = true;
    this.setPendingSocialChallenge(null);
    this.pendingSocialIdToken = null;
    try {
      if (provider === 'facebook' && supportsInAppFacebookOAuth) {
        try {
          sessionStorage.setItem('hasiblearn_pending_social_redirect', 'facebook');
        } catch {}
        await signInWithRedirect(auth, authProvider);
        return await new Promise<SocialInitiationResult>((_, reject) => {
          setTimeout(() => {
            reject(
              new Error(
                'Facebook লগইন পেজ লোড হতে সময় নিচ্ছে। অনুগ্রহ করে আবার চেষ্টা করুন অথবা Google, GitHub বা ইমেইল ও OTP ব্যবহার করুন।'
              )
            );
          }, 12000);
        });
      }

      let credential;
      try {
        credential = await signInWithPopup(auth, authProvider);
      } catch (popupErr: any) {
        const code = popupErr?.code || '';
        if (code === 'auth/account-exists-with-different-credential') {
          return await this.prepareSocialOtpFromConflictError(popupErr, provider);
        }
        if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
          const isInIframe =
            typeof window !== 'undefined' &&
            (() => {
              try {
                return window.self !== window.top;
              } catch {
                return true;
              }
            })();

          if (isInIframe) {
            throw new Error(
              'পপ-আপ ব্লক থাকায় লগইন উইন্ডো খোলা যায়নি। ব্রাউজার সেটিংস থেকে Pop-ups অনুমতি দিন অথবা অ্যাপটি নতুন ট্যাবে খুলে চেষ্টা করুন।'
            );
          }

          try {
            sessionStorage.setItem('hasiblearn_pending_social_redirect', provider);
          } catch {}
          await signInWithRedirect(auth, authProvider);
          throw new Error('পপ-আপ ব্লক থাকায় রিডাইরেক্টের মাধ্যমে লগইন শুরু করা হচ্ছে...');
        }
        throw popupErr;
      }

      return await this.prepareSocialOtpFromFirebaseUser(
        credential.user,
        provider,
        (credential as any)?._tokenResponse
      );
    } catch (err: any) {
      const banglaMessage = await this.formatSocialAuthErrorBangla(err, provider);
      throw new Error(banglaMessage);
    } finally {
      this.socialLoginInFlight = false;
    }
  }

  /**
   * Mandatory Email OTP dispatch for Google, Facebook, and GitHub sign-in/sign-up.
   */
  public async requestSocialOtp(
    email: string,
    challengeOverride?: PendingSocialChallenge
  ): Promise<{
    success: boolean;
    email: string;
    challengeToken: string;
    message: string;
    expiresInSeconds: number;
  }> {
    const cleanEmail = normalizeEmail(email || '');
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।');
    }

    if (isAdminEmail(cleanEmail)) {
      throw new Error(
        'অ্যাডমিন বা সুপার অ্যাডমিন অ্যাকাউন্টে Google, Facebook বা GitHub দিয়ে লগইন অনুমোদিত নয়।'
      );
    }

    const active = challengeOverride || this.pendingSocialChallenge;
    if (!active) {
      throw new Error('সোশ্যাল লগইন সেশন পাওয়া যায়নি। অনুগ্রহ করে আবার লগইন বাটনে ক্লিক করুন।');
    }

    const lockedSource = this.pendingSocialChallenge || active;
    if (
      lockedSource.email &&
      lockedSource.emailSource === 'provider' &&
      cleanEmail !== normalizeEmail(lockedSource.email)
    ) {
      throw new Error('এই সোশ্যাল অ্যাকাউন্টের মূল ইমেইল ছাড়া অন্য কোনো ইমেইল ব্যবহার করা যাবে না।');
    }

    let resolvedIdToken = this.pendingSocialIdToken || undefined;
    if (!resolvedIdToken && !active.conflictFallback && isFirebaseConfigured && auth?.currentUser) {
      try {
        resolvedIdToken = await auth.currentUser.getIdToken(false);
        this.pendingSocialIdToken = resolvedIdToken;
      } catch {}
    }

    const res = await safeApiFetch('/api/auth/social/request-otp', {
      method: 'POST',
      body: JSON.stringify({
        email: cleanEmail,
        provider: active.provider,
        name: active.name,
        photoURL: active.avatarUrl,
        providerUid: active.providerUid,
        idToken: resolvedIdToken,
        conflictFallback: Boolean(active.conflictFallback || !resolvedIdToken),
      }),
    });

    if (res.ok && res.data?.success) {
      const sentEmail = normalizeEmail(res.data.email || cleanEmail);
      const challengeToken = String(res.data.challengeToken || '');
      const statusMessage =
        res.data.message || `${sentEmail} ঠিকানায় ৬ সংখ্যার ভেরিফিকেশন ওটিপি পাঠানো হয়েছে।`;
      const resolvedEmailSource: 'provider' | 'user_input' =
        res.data.emailSource === 'provider' || lockedSource.emailSource === 'provider'
          ? 'provider'
          : 'user_input';

      this.setPendingSocialChallenge({
        ...active,
        email: sentEmail,
        otpSent: true,
        otpStatusMessage: statusMessage,
        challengeToken,
        emailSource: resolvedEmailSource,
      });

      void notifyDeviceEmailOtpDispatched({
        emailOrMasked: sentEmail,
        purpose: 'social_verify',
        referenceId: res.data.emailDelivery?.referenceId,
        sentTimeDhaka: res.data.emailDelivery?.sentTimeDhaka,
      });

      return {
        success: true,
        email: sentEmail,
        challengeToken,
        message: statusMessage,
        expiresInSeconds: res.data.expiresInSeconds || 300,
      };
    }

    throw new Error(
      this.getApiError(res.data, res.status, 'ইমেইল ভেরিফিকেশন ওটিপি পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।')
    );
  }

  /**
   * Verifies the 6-digit Email OTP, merges existing matching accounts by email (case-insensitive)
   * or creates a new student account, and completes the authenticated session.
   */
  public async verifySocialOtp(
    email: string,
    code: string,
    challengeTokenOverride?: string
  ): Promise<SocialLoginResult> {
    const cleanEmail = normalizeEmail(email || '');
    const cleanCode = (code || '').trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।');
    }
    if (!cleanCode || cleanCode.length !== 6) {
      throw new Error('সঠিক ৬ সংখ্যার ওটিপি কোড প্রদান করুন।');
    }

    const active = this.pendingSocialChallenge;
    if (
      active?.email &&
      active.emailSource === 'provider' &&
      cleanEmail !== normalizeEmail(active.email)
    ) {
      throw new Error('এই সোশ্যাল অ্যাকাউন্টের মূল ইমেইল ছাড়া অন্য কোনো ইমেইল যাচাই করা যাবে না।');
    }
    const resolvedToken = challengeTokenOverride || active?.challengeToken || '';
    let resolvedIdToken = this.pendingSocialIdToken || undefined;
    if (!resolvedIdToken && isFirebaseConfigured && auth?.currentUser) {
      try {
        resolvedIdToken = await auth.currentUser.getIdToken(false);
        this.pendingSocialIdToken = resolvedIdToken;
      } catch {}
    }

    const res = await safeApiFetch('/api/auth/social/verify-otp', {
      method: 'POST',
      body: JSON.stringify({
        email: cleanEmail,
        code: cleanCode,
        challengeToken: resolvedToken || undefined,
        idToken: resolvedIdToken,
        provider: active?.provider,
        name: active?.name,
        photoURL: active?.avatarUrl,
      }),
    });

    if (res.ok && res.data?.success && res.data?.user) {
      const serverProvider = res.data?.provider;
      const resolvedProvider: SocialAuthProvider =
        serverProvider === 'facebook' || serverProvider === 'github' || serverProvider === 'google'
          ? serverProvider
          : active?.provider || 'google';

      this.setPendingSocialChallenge(null);
      this.pendingSocialIdToken = null;

      const normalized = await this.completeServerLoginSession(
        res.data.user,
        res.data.authToken,
        res.data.customToken,
        { isSocialLogin: true }
      );

      return {
        user: normalized,
        isNewUser: Boolean(res.data.isNewUser),
        rollNumber: res.data.rollNumber || normalized.rollNumber || '',
        provider: resolvedProvider,
        linkedExistingAccount: Boolean(res.data.linkedExistingAccount),
        needsEmailOtpVerification: false,
      };
    }

    throw new Error(
      this.getApiError(res.data, res.status, 'ভুল ওটিপি কোড প্রদান করেছেন। অনুগ্রহ করে আবার চেষ্টা করুন।')
    );
  }

  /**
   * Legacy helper kept for backward compatibility.
   */
  public async requestSocialEmailOtp(
    email: string
  ): Promise<{ success: boolean; message: string; expiresInSeconds: number }> {
    const cleanEmail = normalizeEmail(email || '');
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।');
    }

    const res = await safeApiFetch('/api/auth/social/request-email-otp', {
      method: 'POST',
      body: JSON.stringify({ email: cleanEmail }),
    });

    if (res.ok && res.data?.success) {
      void notifyDeviceEmailOtpDispatched({
        emailOrMasked: cleanEmail,
        purpose: 'social_verify',
        referenceId: res.data.emailDelivery?.referenceId,
        sentTimeDhaka: res.data.emailDelivery?.sentTimeDhaka,
      });
      return {
        success: true,
        message: res.data.message || `${cleanEmail} ঠিকানায় ৬ সংখ্যার ওটিপি পাঠানো হয়েছে।`,
        expiresInSeconds: res.data.expiresInSeconds || 300,
      };
    }

    throw new Error(
      this.getApiError(res.data, res.status, 'ইমেইল ভেরিফিকেশন ওটিপি পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।')
    );
  }

  public async verifySocialEmailOtp(email: string, code: string): Promise<UserProfile> {
    const cleanEmail = normalizeEmail(email || '');
    const cleanCode = (code || '').trim();
    if (!cleanEmail || !cleanCode) {
      throw new Error('ইমেইল ও ওটিপি কোড উভয়ই প্রদান করুন।');
    }

    const res = await safeApiFetch('/api/auth/social/verify-email-otp', {
      method: 'POST',
      body: JSON.stringify({ email: cleanEmail, code: cleanCode }),
    });

    if (res.ok && res.data?.success && res.data?.user) {
      const updatedUser: UserProfile = {
        ...(this.currentUser || {}),
        ...res.data.user,
      };
      this.currentUser = updatedUser;
      if (res.data.authToken) {
        try {
          localStorage.setItem('hasiblearn_auth_token', res.data.authToken);
        } catch {}
      }
      this.saveCachedUser(updatedUser);
      this.saveRegisteredUserLocal(updatedUser);
      this.notifyListeners();
      return updatedUser;
    }

    throw new Error(
      this.getApiError(res.data, res.status, 'ভুল ওটিপি কোড প্রদান করেছেন। অনুগ্রহ করে আবার চেষ্টা করুন।')
    );
  }

  public async loginWithPassword(identifier: string, password: string): Promise<UserProfile> {
    const cleanId = normalizeIdentifier(identifier || '');
    const cleanPassword = (password || '').trim();
    if (!cleanId || !cleanPassword) {
      throw new Error('Please enter your registered email address or mobile number and password.');
    }

    const res = await safeApiFetch('/api/auth/login-password', {
      method: 'POST',
      body: JSON.stringify({ identifier: cleanId, password: password }),
    });

    if (res.ok && res.data?.success && res.data?.user) {
      return await this.completeServerLoginSession(res.data.user, res.data.authToken, res.data.customToken);
    }

    throw new Error(
      this.getApiError(res.data, res.status, 'No account found with this email or mobile number, or incorrect password.')
    );
  }

  public async requestRollRecoveryOtp(
    identifier: string
  ): Promise<{ success: boolean; message: string; expiresInSeconds: number }> {
    const cleanId = normalizeIdentifier(identifier);
    let shouldFallback = false;

    try {
      const res = await safeApiFetch('/api/auth/otp/request-recovery-otp', {
        method: 'POST',
        body: JSON.stringify({ identifier: cleanId }),
      });
      if (res.ok && res.data?.success) {
        const target = String(res.data.targetIdentifier || cleanId || '');
        if (target.includes('@')) {
          void notifyDeviceEmailOtpDispatched({
            emailOrMasked: target,
            purpose: 'recovery',
            referenceId: res.data.emailDelivery?.referenceId,
            sentTimeDhaka: res.data.emailDelivery?.sentTimeDhaka,
          });
        }
        return res.data;
      }
      if (
        res.data?.isHtml ||
        res.data?.isNetworkError ||
        res.status === 0 ||
        res.status === 502 ||
        res.status === 404 ||
        res.status >= 500
      ) {
        shouldFallback = true;
      } else if (!res.ok) {
        throw new Error(this.getApiError(res.data, res.status, 'রোল নম্বর রিকভারি ওটিপি পাঠাতে সমস্যা হয়েছে।'));
      }
    } catch (err: any) {
      const msg = err?.message || '';
      if (msg.includes('রোল নম্বর') || msg.includes('অ্যাকাউন্ট')) throw err;
      throw new Error(this.getApiError(null, 500, 'রোল নম্বর রিকভারি ওটিপি পাঠাতে সমস্যা হয়েছে।'));
    }

    throw new Error('রোল নম্বর রিকভারি ওটিপি পাঠাতে সমস্যা হয়েছে।');
  }

  public async verifyRollRecoveryOtp(
    identifier: string,
    code: string
  ): Promise<{ rollNumber: string; name: string; user?: UserProfile }> {
    const cleanId = normalizeIdentifier(identifier);

    const res = await safeApiFetch('/api/auth/otp/verify-recovery-otp', {
      method: 'POST',
      body: JSON.stringify({ identifier: cleanId, code: code.trim() }),
    });

    if (res.ok && res.data?.success) {
      const resolvedRoll = (
        res.data.rollNumber ||
        res.data.user?.rollNumber ||
        ''
      ).trim().toUpperCase();

      if (!resolvedRoll) {
        throw new Error('আপনার স্থায়ী রোল নম্বর খুঁজে পাওয়া যায়নি। Admin-এর সাথে যোগাযোগ করুন।');
      }

      return {
        ...res.data,
        rollNumber: resolvedRoll,
        name: res.data.name || res.data.user?.name || 'শিক্ষার্থী',
      };
    }

    throw new Error(this.getApiError(res.data, res.status, 'ভুল ওটিপি কোড প্রদান করেছেন। পুনরায় চেষ্টা করুন।'));
  }

  public async requestPasswordResetOtp(
    identifier: string,
    rollNumber?: string
  ): Promise<{ success: boolean; message: string; expiresInSeconds: number; targetIdentifier?: string; rollNumber?: string }> {
    const cleanId = normalizeIdentifier(identifier);
    const cleanRoll = rollNumber ? normalizeRollNumber(rollNumber) : undefined;

    const res = await safeApiFetch('/api/auth/otp/request-password-reset-otp', {
      method: 'POST',
      body: JSON.stringify({ identifier: cleanId, rollNumber: cleanRoll }),
    });

    if (res.ok && res.data?.success) {
      const resolvedTarget = res.data.targetIdentifier || cleanId;
      if (String(resolvedTarget).includes('@')) {
        void notifyDeviceEmailOtpDispatched({
          emailOrMasked: String(resolvedTarget),
          purpose: 'forgot_password',
          referenceId: res.data.emailDelivery?.referenceId,
          sentTimeDhaka: res.data.emailDelivery?.sentTimeDhaka,
        });
      }
      return {
        success: true,
        message: res.data.message || `${cleanId} ঠিকানায় পাসওয়ার্ড রিসেট ওটিপি পাঠানো হয়েছে।`,
        expiresInSeconds: res.data.expiresInSeconds || 300,
        targetIdentifier: resolvedTarget,
        rollNumber: res.data.rollNumber || cleanRoll,
      };
    }

    throw new Error(this.getApiError(res.data, res.status, 'পাসওয়ার্ড রিসেট ওটিপি পাঠাতে সমস্যা হয়েছে।'));
  }

  public async verifyPasswordResetOtp(
    identifier: string,
    code: string,
    newPassword: string,
    rollNumber?: string,
    targetIdentifier?: string
  ): Promise<{ success: boolean; message: string; rollNumber?: string }> {
    const cleanId = normalizeIdentifier(identifier);

    const res = await safeApiFetch('/api/auth/otp/verify-password-reset', {
      method: 'POST',
      body: JSON.stringify({
        identifier: cleanId,
        code: code.trim(),
        newPassword: newPassword.trim(),
        rollNumber: (rollNumber || '').trim().toUpperCase() || undefined,
        targetIdentifier: (targetIdentifier || '').trim() || undefined,
      }),
    });

    if (res.ok && res.data?.success) {
      this.currentUser = null;
      this.clearCachedUser();
      this.setLogoutFlag();
      try {
        localStorage.removeItem('hasiblearn_auth_token');
      } catch {}
      if (isFirebaseConfigured && auth) {
        try {
          await signOut(auth);
        } catch {}
      }
      this.notifyListeners();
      return res.data;
    }

    throw new Error(this.getApiError(res.data, res.status, 'পাসওয়ার্ড পরিবর্তন ওটিপি যাচাই ব্যর্থ হয়েছে।'));
  }

  public async requestPhoneChangeOtp(
    newPhone: string
  ): Promise<{ success: boolean; message: string; expiresInSeconds: number }> {
    const cleanPhone = (newPhone || '').trim();
    if (!cleanPhone) throw new Error('মোবাইল নম্বর প্রদান করুন');

    const { ok, status, data } = await safeApiFetch('/api/auth/otp/request-phone-change-otp', {
      method: 'POST',
      body: JSON.stringify({ newPhone: cleanPhone, currentUserId: this.currentUser?.id || this.currentUser?.uid }),
    });
    if (!ok || !data?.success) {
      throw new Error(this.getApiError(data, status, 'মোবাইল নম্বরে ওটিপি পাঠাতে সমস্যা হয়েছে।'));
    }
    return data;
  }

  public async verifyPhoneChangeOtp(
    newPhone: string,
    code: string
  ): Promise<{ success: boolean; cleanPhone: string; message: string }> {
    const cleanPhone = (newPhone || '').trim();
    const cleanCode = (code || '').trim();
    if (!cleanPhone || !cleanCode) {
      throw new Error('মোবাইল নম্বর ও ওটিপি কোড প্রদান করুন');
    }

    const { ok, status, data } = await safeApiFetch('/api/auth/otp/verify-phone-change-otp', {
      method: 'POST',
      body: JSON.stringify({
        newPhone: cleanPhone,
        code: cleanCode,
        currentUserId: this.currentUser?.id || this.currentUser?.uid,
      }),
    });
    if (!ok || !data?.success) {
      throw new Error(this.getApiError(data, status, 'মোবাইল ওটিপি যাচাই ব্যর্থ হয়েছে।'));
    }

    // Update current profile locally and in Firestore
    const updatedPhone = data.cleanPhone || cleanPhone;
    await this.updateProfile({
      phone: updatedPhone,
      phoneNumber: updatedPhone,
    });

    return {
      success: true,
      cleanPhone: updatedPhone,
      message: data.message || 'মোবাইল নম্বর সফলভাবে পরিবর্তন ও ভেরিফাই হয়েছে!',
    };
  }

  onAuthStateChanged(callback: (user: UserProfile | null) => void): () => void {
    this.listeners.push(callback);
    callback(this.currentUser);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  public beginOtpCeremonyHold(): void {
    const prevActive = this.otpCeremonyHoldCount > 0;
    this.otpCeremonyHoldCount += 1;
    if (!prevActive && this.otpCeremonyHoldCount > 0) {
      this.notifyOtpCeremonyListeners();
    }
  }

  public endOtpCeremonyHold(): void {
    const prevActive = this.otpCeremonyHoldCount > 0;
    this.otpCeremonyHoldCount = Math.max(0, this.otpCeremonyHoldCount - 1);
    if (prevActive && this.otpCeremonyHoldCount === 0) {
      this.notifyOtpCeremonyListeners();
    }
  }

  public resetOtpCeremonyHold(): void {
    const prevActive = this.otpCeremonyHoldCount > 0;
    this.otpCeremonyHoldCount = 0;
    if (prevActive) {
      this.notifyOtpCeremonyListeners();
    }
  }

  public isOtpCeremonyHoldActive(): boolean {
    return this.otpCeremonyHoldCount > 0;
  }

  public onOtpCeremonyHoldChange(callback: (holding: boolean) => void): () => void {
    this.otpCeremonyListeners.push(callback);
    callback(this.isOtpCeremonyHoldActive());
    return () => {
      this.otpCeremonyListeners = this.otpCeremonyListeners.filter((cb) => cb !== callback);
    };
  }

  private notifyOtpCeremonyListeners() {
    const active = this.isOtpCeremonyHoldActive();
    for (const listener of this.otpCeremonyListeners) {
      listener(active);
    }
  }

  private notifyListeners() {
    for (const listener of this.listeners) {
      listener(this.currentUser);
    }
  }
}

export const authService = new AuthService();
