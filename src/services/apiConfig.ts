import { Capacitor } from '@capacitor/core';
import { auth } from './firebase';

// Storage key for user-configured custom backend URL on mobile/desktop
export const CUSTOM_API_URL_STORAGE_KEY = 'hasiblearn_custom_api_url';

// Strip potential enclosing quotes or whitespace from environment variables
const sanitize = (val: string | undefined): string => {
  if (!val) return '';
  return val.replace(/^["']|["']$/g, '').trim();
};

/**
 * Retrieves user-configured custom API URL from localStorage (if any)
 */
export function getCustomApiUrl(): string {
  try {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem(CUSTOM_API_URL_STORAGE_KEY);
      if (stored && stored.trim()) {
        return stored.trim().replace(/\/+$/, '');
      }
    }
  } catch {}
  return '';
}

/**
 * Sets a custom API URL in localStorage (useful for physical device testing without rebuild)
 */
export function setCustomApiUrl(url: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      const clean = (url || '').trim().replace(/\/+$/, '');
      if (clean) {
        localStorage.setItem(CUSTOM_API_URL_STORAGE_KEY, clean);
      } else {
        localStorage.removeItem(CUSTOM_API_URL_STORAGE_KEY);
      }
    }
  } catch {}
}

/**
 * Clears custom API URL from localStorage
 */
export function clearCustomApiUrl(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(CUSTOM_API_URL_STORAGE_KEY);
    }
  } catch {}
}

export function isNativePlatformContext(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      Capacitor.isNativePlatform() ||
      window.location.protocol === 'capacitor:' ||
      window.location.protocol === 'ionic:'
    );
  } catch {
    return false;
  }
}

export function isRemoteHttpsOriginContext(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const protocol = (window.location?.protocol || '').toLowerCase();
    const host = (window.location?.hostname || '').toLowerCase();
    return (
      protocol === 'https:' &&
      host !== 'localhost' &&
      host !== '127.0.0.1' &&
      host !== '0.0.0.0'
    );
  } catch {
    return false;
  }
}

export function isNativeApiBaseUrlMissing(): boolean {
  if (!isNativePlatformContext()) return false;
  // When Capacitor loads the live Render HTTPS site via server.url, same-origin /api calls work directly.
  if (isRemoteHttpsOriginContext()) return false;
  const custom = getCustomApiUrl();
  const envUrl = sanitize(import.meta.env.VITE_API_BASE_URL);
  return !custom && !envUrl;
}

function getConfiguredEnvApiBase(): string {
  const envUrl = sanitize(import.meta.env.VITE_API_BASE_URL).replace(/\/+$/, '');
  if (!envUrl || !/^https?:\/\//i.test(envUrl)) return '';
  try {
    new URL(envUrl);
    return envUrl;
  } catch {
    return '';
  }
}

function isStaticOnlyWebHost(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const host = (window.location?.hostname || '').toLowerCase();
    return (
      host.endsWith('.web.app') ||
      host.endsWith('.firebaseapp.com') ||
      /^ais-pre-[a-z0-9-]+\.[a-z0-9-]+\.run\.app$/.test(host)
    );
  } catch {
    return false;
  }
}

function buildApiUrlWithBase(base: string, endpoint: string): string {
  const cleanBase = (base || '').trim().replace(/\/+$/, '');
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  if (!cleanBase) {
    return path;
  }

  if (cleanBase.endsWith('/api') && path.startsWith('/api')) {
    return `${cleanBase}${path.substring(4)}`;
  }

  return `${cleanBase}${path}`;
}

export function getApiBaseUrl(): string {
  const isNative = isNativePlatformContext();
  const envUrl = getConfiguredEnvApiBase();

  // 1. Dynamic runtime user override (critical for testing on Android device without rebuilding APK)
  // Ignore plain http:// overrides on HTTPS web origins since browsers block Mixed Content requests,
  // and ignore custom overrides pointing to static-only web hosts that lack Express /api routes.
  const custom = getCustomApiUrl();
  if (custom) {
    const isUnsafeHttpOnHttpsWeb =
      !isNative && isRemoteHttpsOriginContext() && custom.toLowerCase().startsWith('http://');
    let pointsToStaticHost = false;
    if (!isNative && typeof window !== 'undefined') {
      try {
        const parsedCustomHost = new URL(custom).hostname.toLowerCase();
        pointsToStaticHost =
          parsedCustomHost.endsWith('.web.app') ||
          parsedCustomHost.endsWith('.firebaseapp.com') ||
          /^ais-pre-[a-z0-9-]+\.[a-z0-9-]+\.run\.app$/.test(parsedCustomHost);
      } catch {}
    }
    if (!isUnsafeHttpOnHttpsWeb && !pointsToStaticHost) {
      return custom;
    }
  }

  // 2. Web browser environments (non-Capacitor native app) OR Capacitor loading live remote HTTPS Render app:
  // Prefer same-origin relative URLs ("") when served by Express/Render/AI Studio dev,
  // unless hosted on static-only hosts (*.web.app / *.firebaseapp.com / ais-pre-*) where VITE_API_BASE_URL is required.
  if (!isNative || isRemoteHttpsOriginContext()) {
    if (typeof window !== 'undefined' && window.location?.origin && envUrl) {
      try {
        const parsedEnv = new URL(envUrl);
        if (parsedEnv.origin === window.location.origin) {
          return '';
        }
        if (isStaticOnlyWebHost()) {
          return envUrl;
        }
      } catch {
        // Ignore malformed envUrl on web and fall back to same-origin
      }
    }
    return '';
  }

  // 3. Build-time environment variable for local-asset Native mobile apps (Android/iOS APK)
  if (envUrl) {
    if (typeof window !== 'undefined' && window.location?.origin && envUrl.startsWith(window.location.origin)) {
      return '';
    }
    return envUrl;
  }

  // 4. Native platform without VITE_API_BASE_URL or custom URL
  return '';
}

const SAME_ORIGIN_BASE_KEY = '__SAME_ORIGIN__';

function getCandidateApiBases(): string[] {
  const primary = getApiBaseUrl();
  const candidates: string[] = [primary];

  if (!isNativePlatformContext()) {
    if (primary && !isStaticOnlyWebHost()) {
      candidates.push('');
    }
    const envUrl = getConfiguredEnvApiBase();
    if (envUrl) {
      let envOrigin = '';
      try {
        envOrigin = new URL(envUrl).origin;
      } catch {}
      const currentOrigin = typeof window !== 'undefined' ? window.location?.origin || '' : '';
      if (envOrigin && envOrigin !== currentOrigin && !candidates.includes(envUrl)) {
        candidates.push(envUrl);
      }
    }
  }

  return candidates;
}

/**
 * Constructs a full, production-safe API URL for any backend endpoint.
 * Accurately prevents duplicate /api/api occurrences.
 * Example: getApiUrl('/api/auth/otp/request-login-otp')
 */
export function getApiUrl(endpoint: string): string {
  return buildApiUrlWithBase(getApiBaseUrl(), endpoint);
}

export interface ApiFetchOptions extends RequestInit {
  timeoutMs?: number;
  _retriedAuth?: boolean;
  _coldRetryCount?: number;
  _networkRetryCount?: number;
  _activeBase?: string;
  _failedBases?: string[];
  _usedCustomOverride?: boolean;
}

export interface ApiResponse<T = any> {
  ok: boolean;
  status: number;
  data: T;
  rawText?: string;
  url: string;
}

/**
 * Resolves the freshest active Bearer token for backend requests.
 * Prefers a live Firebase ID token when auth.currentUser is signed in (auto-refreshed by SDK),
 * and falls back to server-issued hlt_* token for Email-OTP sessions.
 */
export async function getActiveAuthToken(forceRefresh = false): Promise<string | null> {
  try {
    if (auth?.currentUser) {
      const idToken = await auth.currentUser.getIdToken(forceRefresh);
      if (idToken) return idToken;
    }
  } catch {}
  if (!forceRefresh) {
    try {
      if (typeof localStorage !== 'undefined') {
        const storedToken = (localStorage.getItem('hasiblearn_auth_token') || '').trim();
        if (storedToken) return storedToken;
      }
    } catch {}
  }
  return null;
}

let lastWarmUpAt = 0;

/**
 * Lightweight background ping to wake up Render Free Plan / cold containers early
 * (e.g., when Login/SignUp mounts or when a user starts Google/Facebook/GitHub sign-in).
 */
export function warmUpBackend(force = false): void {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (!force && now - lastWarmUpAt < 20000) return;
  lastWarmUpAt = now;

  const primaryHealthUrl = getApiUrl('/api/health');
  fetch(primaryHealthUrl, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  }).catch(() => {});

  const envUrl = getConfiguredEnvApiBase();
  if (envUrl && !isNativePlatformContext()) {
    try {
      const envOrigin = new URL(envUrl).origin;
      if (envOrigin && envOrigin !== window.location?.origin) {
        const envHealthUrl = buildApiUrlWithBase(envUrl, '/api/health');
        if (envHealthUrl !== primaryHealthUrl) {
          fetch(envHealthUrl, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            cache: 'no-store',
          }).catch(() => {});
        }
      }
    } catch {}
  }
}

/**
 * Safe fetch wrapper that handles network errors, cold-start timeouts, CORS failures,
 * missing native API base URL, 401 token refresh retry, and non-JSON responses.
 */
export async function safeApiFetch(
  endpoint: string,
  options: ApiFetchOptions = {}
): Promise<ApiResponse> {
  const isApiPath = endpoint.startsWith('/api/') || endpoint.startsWith('api/');
  const primaryBase = getApiBaseUrl();
  const activeBase = options._activeBase !== undefined ? options._activeBase : primaryBase;
  const activeBaseKey = activeBase || SAME_ORIGIN_BASE_KEY;
  const failedBases = Array.isArray(options._failedBases) ? options._failedBases : [];
  const usedCustomOverride =
    options._usedCustomOverride !== undefined
      ? options._usedCustomOverride
      : Boolean(!isNativePlatformContext() && getCustomApiUrl() && activeBase && activeBase === getCustomApiUrl());
  const url = buildApiUrlWithBase(activeBase, endpoint);
  // Allow sufficient time (35s default) for Render Free Plan cold-start wake-up
  const timeoutMs = options.timeoutMs || 35000;

  // Fail fast with an honest message in native APK if no backend URL is configured at all
  if (isApiPath && isNativeApiBaseUrlMissing()) {
    return {
      ok: false,
      status: 503,
      data: {
        success: false,
        isBackendUnconfigured: true,
        error:
          'অ্যাপটির ব্যাকএন্ড সার্ভার URL সেট করা নেই। অনুগ্রহ করে সার্ভার সংযোগ সেটিংস থেকে আপনার Render/Production ব্যাকএন্ড URL যুক্ত করুন।',
        message:
          'অ্যাপটির ব্যাকএন্ড সার্ভার URL সেট করা নেই। অনুগ্রহ করে সার্ভার সংযোগ সেটিংস থেকে আপনার Render/Production ব্যাকএন্ড URL যুক্ত করুন।',
      },
      rawText: 'Missing VITE_API_BASE_URL in native build',
      url,
    };
  }

  const pickNextFallbackBase = (excludeKeys: string[]): string | null => {
    const candidates = getCandidateApiBases();
    for (const cand of candidates) {
      const key = cand || SAME_ORIGIN_BASE_KEY;
      if (!excludeKeys.includes(key)) {
        return cand;
      }
    }
    return null;
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (!headers.has('Authorization')) {
    const activeToken = await getActiveAuthToken(Boolean(options._retriedAuth));
    if (activeToken) {
      headers.set('Authorization', `Bearer ${activeToken}`);
    }
  }

  if (options.signal) {
    if (options.signal.aborted) {
      clearTimeout(timeoutId);
      return {
        ok: false,
        status: 499,
        data: null,
        rawText: 'Request aborted',
        url,
      };
    }
    options.signal.addEventListener('abort', () => controller.abort());
  }

  try {
    const response = await fetch(url, {
      cache: 'no-store',
      ...options,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    // On 401 unauthorized: clear any stale server token and retry once if Firebase session can force-refresh
    if (
      response.status === 401 &&
      !options._retriedAuth &&
      !endpoint.includes('/api/auth/login') &&
      !endpoint.includes('/api/auth/social-login')
    ) {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem('hasiblearn_auth_token');
        }
      } catch {}
      if (auth?.currentUser) {
        const refreshed = await getActiveAuthToken(true);
        if (refreshed) {
          const retryHeaders = new Headers(options.headers || {});
          retryHeaders.set('Authorization', `Bearer ${refreshed}`);
          return safeApiFetch(endpoint, {
            ...options,
            headers: retryHeaders,
            _retriedAuth: true,
          });
        }
      }
    }

    const rawText = await response.text().catch(() => '');
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    let data: any = null;

    if (rawText && rawText.trim()) {
      try {
        data = JSON.parse(rawText);
      } catch {
        // Not JSON
      }
    }

    // Detect if an API call returned HTML (e.g. index.html SPA fallback, AI Studio cookie check, or proxy error page)
    const trimmedRaw = rawText.trim().toLowerCase();
    const isHtmlResponse =
      contentType.includes('text/html') ||
      trimmedRaw.startsWith('<!doctype html') ||
      trimmedRaw.startsWith('<html');

    if (isHtmlResponse && (isApiPath || url.includes('/api/'))) {
      const coldRetryCount = options._coldRetryCount || 0;
      const isGatewayStarting = response.status === 502 || response.status === 503 || response.status === 504;
      const nextFailedBases = failedBases.includes(activeBaseKey) ? failedBases : [...failedBases, activeBaseKey];
      const nextBase = pickNextFallbackBase(nextFailedBases);

      // 1. On transient 502/503/504 wake-up pages: retry briefly on current target, or switch cleanly to fallback
      if (isGatewayStarting) {
        const maxColdRetries = nextBase !== null ? 1 : 3;
        if (coldRetryCount < maxColdRetries) {
          const delayMs = coldRetryCount === 0 ? 1500 : coldRetryCount === 1 ? 2800 : 4000;
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          return safeApiFetch(endpoint, {
            ...options,
            _activeBase: activeBase,
            _failedBases: failedBases,
            _usedCustomOverride: usedCustomOverride,
            _coldRetryCount: coldRetryCount + 1,
          });
        }
      }

      // 2. Switch immediately to the next candidate backend base (resetting retry counters for the new target)
      if (nextBase !== null) {
        return safeApiFetch(endpoint, {
          ...options,
          _activeBase: nextBase,
          _failedBases: nextFailedBases,
          _usedCustomOverride: usedCustomOverride,
          _coldRetryCount: 0,
          _networkRetryCount: 0,
        });
      }

      // 3. No alternate base left: retry transient HTML proxy responses up to 2 times
      if (coldRetryCount < 2) {
        const delayMs = coldRetryCount === 0 ? 1500 : 2800;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        return safeApiFetch(endpoint, {
          ...options,
          _activeBase: activeBase,
          _failedBases: failedBases,
          _usedCustomOverride: usedCustomOverride,
          _coldRetryCount: coldRetryCount + 1,
        });
      }

      console.warn('[HasibLearn API] HTML response received for API endpoint:', url, 'HTTP', response.status);
      const htmlDiagnostic = isNativePlatformContext()
        ? 'অ্যাপ সার্ভারের সাথে সঠিক API সংযোগ পাওয়া যায়নি (সার্ভার URL ভুল বা ব্যাকএন্ড বন্ধ রয়েছে)। অনুগ্রহ করে সার্ভার সংযোগ সেটিংস পরীক্ষা করুন।'
        : 'ব্যাকএন্ড সার্ভার থেকে সঠিক রেসপন্স পাওয়া যায়নি (সার্ভার চালু হচ্ছে অথবা অস্থায়ীভাবে অনুপলব্ধ)। অনুগ্রহ করে কয়েক সেকেন্ড পর আবার চেষ্টা করুন।';
      return {
        ok: false,
        status: 502,
        data: {
          success: false,
          isHtml: true,
          error: htmlDiagnostic,
          message: htmlDiagnostic,
        },
        rawText,
        url,
      };
    }

    // Retry transient non-HTML 502/503/504 cold-start gateway responses up to 2 times
    if (
      (response.status === 502 || response.status === 503 || response.status === 504) &&
      (options._coldRetryCount || 0) < 2 &&
      (isApiPath || url.includes('/api/'))
    ) {
      const coldRetryCount = options._coldRetryCount || 0;
      const delayMs = coldRetryCount === 0 ? 1500 : 2600;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return safeApiFetch(endpoint, {
        ...options,
        _activeBase: activeBase,
        _failedBases: failedBases,
        _usedCustomOverride: usedCustomOverride,
        _coldRetryCount: coldRetryCount + 1,
      });
    }

    // If a fallback succeeded while web had a broken custom URL override saved in localStorage, clear it automatically
    if (usedCustomOverride && activeBase !== getCustomApiUrl() && (response.ok || data !== null)) {
      clearCustomApiUrl();
    }

    // Normalize response contract
    let isOk = response.ok;
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      if (!response.ok || data.success === false || Boolean(data.error)) {
        isOk = false;
        data.success = false;
      } else if (response.ok && data.success !== false) {
        data.success = true;
        isOk = true;
      }
      if (data.error && !data.message) {
        data.message = data.error;
      }
      if (data.message && !data.error && !isOk) {
        data.error = data.message;
      }
    } else if (response.ok && !data) {
      data = { success: true };
      isOk = true;
    } else if (!response.ok && !data) {
      isOk = false;
      const statusMsg =
        response.status === 502 || response.status === 503 || response.status === 504
          ? `সার্ভার সাময়িকভাবে প্রস্তুত নয় বা রিস্টার্ট হচ্ছে (HTTP ${response.status})। অনুগ্রহ করে ২০–৩০ সেকেন্ড পর আবার চেষ্টা করুন।`
          : `সার্ভার ত্রুটি হয়েছে (HTTP ${response.status})`;
      data = {
        success: false,
        error: statusMsg,
        message: statusMsg,
      };
    }

    return {
      ok: isOk,
      status: response.status,
      data,
      rawText,
      url,
    };
  } catch (networkErr: any) {
    clearTimeout(timeoutId);

    // If request was aborted (timeout or component unmount), handle gracefully without noisy crash logs
    const isAborted =
      networkErr?.name === 'AbortError' ||
      networkErr?.name === 'TimeoutError' ||
      networkErr?.code === 20 ||
      controller.signal.aborted ||
      Boolean(options.signal?.aborted) ||
      String(networkErr?.name || '').includes('Abort') ||
      String(networkErr?.message || '').toLowerCase().includes('abort') ||
      String(networkErr || '').toLowerCase().includes('abort');

    if (isAborted) {
      return {
        ok: false,
        status: 499,
        data: {
          success: false,
          isTimeout: true,
          error: 'সার্ভার থেকে রেসপন্স পেতে বেশি সময় লাগছে (Timeout)। অনুগ্রহ করে কয়েক সেকেন্ড পর আবার চেষ্টা করুন।',
          message: 'সার্ভার থেকে রেসপন্স পেতে বেশি সময় লাগছে (Timeout)। অনুগ্রহ করে কয়েক সেকেন্ড পর আবার চেষ্টা করুন।',
        },
        rawText: 'Request aborted or timed out',
        url,
      };
    }

    const deviceOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const netRetries = options._networkRetryCount || 0;

    if (!deviceOffline && (isApiPath || url.includes('/api/'))) {
      // Retry transient network drop once on current target before failing over
      if (netRetries < 1) {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        return safeApiFetch(endpoint, {
          ...options,
          _activeBase: activeBase,
          _failedBases: failedBases,
          _usedCustomOverride: usedCustomOverride,
          _networkRetryCount: netRetries + 1,
        });
      }

      // Switch to next unattempted candidate backend base (never bouncing back to a base that returned HTML)
      const nextFailedBases = failedBases.includes(activeBaseKey) ? failedBases : [...failedBases, activeBaseKey];
      const nextBase = pickNextFallbackBase(nextFailedBases);
      if (nextBase !== null) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        return safeApiFetch(endpoint, {
          ...options,
          _activeBase: nextBase,
          _failedBases: nextFailedBases,
          _usedCustomOverride: usedCustomOverride,
          _coldRetryCount: 0,
          _networkRetryCount: 0,
        });
      }
    }

    console.warn('[HasibLearn API] Network failure for endpoint:', url, networkErr?.message || networkErr);

    const netMsg = deviceOffline
      ? 'আপনার ডিভাইসে ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। অনুগ্রহ করে Wi-Fi বা মোবাইল ডেটা চালু করে আবার চেষ্টা করুন।'
      : 'ব্যাকএন্ড সার্ভারে সংযোগ করা যাচ্ছে না। আপনার ইন্টারনেট সচল থাকলেও সার্ভার সাময়িকভাবে বন্ধ থাকতে পারে বা সার্ভার URL সঠিক নয়।';

    return {
      ok: false,
      status: 0,
      data: {
        success: false,
        isNetworkError: true,
        isOffline: deviceOffline,
        isServerUnreachable: !deviceOffline,
        error: netMsg,
        message: netMsg,
      },
      rawText: networkErr?.message || 'Network error',
      url,
    };
  }
}

/**
 * Diagnostic health check utility to verify connectivity to a target backend
 */
export async function testApiConnection(targetUrl?: string): Promise<{
  success: boolean;
  latencyMs?: number;
  message: string;
  appName?: string;
}> {
  const base = (targetUrl !== undefined ? targetUrl : getApiBaseUrl()).trim().replace(/\/+$/, '');
  const testUrl = base ? (base.endsWith('/api') ? `${base}/health` : `${base}/api/health`) : '/api/health';

  const startTime = Date.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(testUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    const latencyMs = Date.now() - startTime;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const text = await res.text().catch(() => '');
    const trimmed = text.trim().toLowerCase();

    if (contentType.includes('text/html') || trimmed.startsWith('<!doctype html') || trimmed.startsWith('<html')) {
      return {
        success: false,
        latencyMs,
        message: 'এই URL-এ ব্যাকএন্ড API পাওয়া যায়নি (HTML পেজ রিটার্ন করেছে)',
      };
    }

    if (res.ok) {
      let data: any = null;
      try {
        data = JSON.parse(text);
      } catch {}
      if (!data || typeof data !== 'object' || data.status !== 'ok') {
        return {
          success: false,
          latencyMs,
          message: 'সার্ভার থেকে সঠিক JSON হেলথ রেসপন্স পাওয়া যায়নি',
        };
      }
      return {
        success: true,
        latencyMs,
        message: `সার্ভার সক্রিয় (${latencyMs}ms)`,
        appName: data.appName === 'HasibLearn' ? 'Hasib Learn' : (data.appName || 'Hasib Learn'),
      };
    } else {
      return {
        success: false,
        latencyMs,
        message: `সার্ভার ত্রুটি কোড: HTTP ${res.status}`,
      };
    }
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      return { success: false, message: 'সংযোগের সময়সীমা শেষ হয়েছে (Timeout - 8s)' };
    }
    return { success: false, message: err?.message || 'সার্ভারে সংযোগ ব্যর্থ হয়েছে' };
  }
}
