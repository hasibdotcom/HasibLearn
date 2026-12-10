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

export function getApiBaseUrl(): string {
  const isNative = isNativePlatformContext();
  // 1. Dynamic runtime user override (critical for testing on Android device without rebuilding APK)
  // Ignore plain http:// overrides on HTTPS web origins since browsers block Mixed Content requests
  const custom = getCustomApiUrl();
  if (custom) {
    const isUnsafeHttpOnHttpsWeb =
      !isNative && isRemoteHttpsOriginContext() && custom.toLowerCase().startsWith('http://');
    if (!isUnsafeHttpOnHttpsWeb) {
      return custom;
    }
  }

  const envUrl = sanitize(import.meta.env.VITE_API_BASE_URL);

  // 2. Web browser environments (non-Capacitor native app) OR Capacitor loading live remote HTTPS Render app:
  // Prefer same-origin relative URLs ("") when served by Express/Render/AI Studio,
  // unless hosted on static Firebase Hosting (*.web.app / *.firebaseapp.com) with explicit remote VITE_API_BASE_URL.
  if (!isNative || isRemoteHttpsOriginContext()) {
    if (typeof window !== 'undefined' && window.location?.origin && envUrl) {
      try {
        const parsedEnv = new URL(envUrl);
        if (parsedEnv.origin === window.location.origin) {
          return '';
        }
        const host = window.location.hostname.toLowerCase();
        if (host.endsWith('.web.app') || host.endsWith('.firebaseapp.com')) {
          return envUrl.replace(/\/+$/, '');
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
    return envUrl.replace(/\/+$/, '');
  }

  // 4. Native platform without VITE_API_BASE_URL or custom URL
  return '';
}

/**
 * Constructs a full, production-safe API URL for any backend endpoint.
 * Accurately prevents duplicate /api/api occurrences.
 * Example: getApiUrl('/api/auth/otp/request-login-otp')
 */
export function getApiUrl(endpoint: string): string {
  const base = getApiBaseUrl().replace(/\/+$/, '');
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  if (!base) {
    return path;
  }

  // Prevent duplicate /api/api if base already ends with /api
  if (base.endsWith('/api') && path.startsWith('/api')) {
    return `${base}${path.substring(4)}`;
  }

  return `${base}${path}`;
}

export interface ApiFetchOptions extends RequestInit {
  timeoutMs?: number;
  _retriedAuth?: boolean;
  _coldRetryCount?: number;
  _networkRetryCount?: number;
  _triedFallbackBase?: boolean;
  _explicitUrl?: string;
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
}

/**
 * Safe fetch wrapper that handles network errors, cold-start timeouts, CORS failures,
 * missing native API base URL, 401 token refresh retry, and non-JSON responses.
 */
export async function safeApiFetch(
  endpoint: string,
  options: ApiFetchOptions = {}
): Promise<ApiResponse> {
  const url = options._explicitUrl || getApiUrl(endpoint);
  // Allow sufficient time (35s default) for Render Free Plan cold-start wake-up
  const timeoutMs = options.timeoutMs || 35000;

  // Fail fast with an honest message in native APK if no backend URL is configured at all
  if ((endpoint.startsWith('/api/') || endpoint.startsWith('api/')) && isNativeApiBaseUrlMissing()) {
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

    // Detect if an API call returned HTML (e.g. index.html SPA fallback or proxy error page)
    const trimmedRaw = rawText.trim().toLowerCase();
    const isHtmlResponse =
      contentType.includes('text/html') ||
      trimmedRaw.startsWith('<!doctype html') ||
      trimmedRaw.startsWith('<html');

    if (isHtmlResponse && (endpoint.startsWith('/api/') || url.includes('/api/'))) {
      const coldRetryCount = options._coldRetryCount || 0;
      const isGatewayStarting = response.status === 502 || response.status === 503 || response.status === 504;

      // 1. On transient 502/503/504 proxy wake-up HTML pages, retry same target first before cross-origin fallback
      if (isGatewayStarting && coldRetryCount < 2) {
        const delayMs = coldRetryCount === 0 ? 1500 : 2600;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        return safeApiFetch(endpoint, {
          ...options,
          _coldRetryCount: coldRetryCount + 1,
        });
      }

      // 2. If a relative same-origin /api call hit a static/SPA HTML 404 on a non-backend origin,
      //    fall back to configured VITE_API_BASE_URL (e.g. Render backend) once.
      const envUrl = sanitize(import.meta.env.VITE_API_BASE_URL).replace(/\/+$/, '');
      if (
        !options._triedFallbackBase &&
        !options._explicitUrl &&
        url.startsWith('/') &&
        envUrl &&
        /^https?:\/\//i.test(envUrl)
      ) {
        let envOrigin = '';
        try {
          envOrigin = new URL(envUrl).origin;
        } catch {}
        const currentOrigin = typeof window !== 'undefined' ? window.location?.origin || '' : '';
        if (envOrigin && envOrigin !== currentOrigin) {
          const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
          const fallbackUrl =
            envUrl.endsWith('/api') && cleanEndpoint.startsWith('/api')
              ? `${envUrl}${cleanEndpoint.substring(4)}`
              : `${envUrl}${cleanEndpoint}`;
          return safeApiFetch(endpoint, {
            ...options,
            _triedFallbackBase: true,
            _explicitUrl: fallbackUrl,
          });
        }
      }

      // 3. Otherwise retry HTML proxy response up to 2 times
      if (coldRetryCount < 2) {
        const delayMs = coldRetryCount === 0 ? 1500 : 2600;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        return safeApiFetch(endpoint, {
          ...options,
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
      (endpoint.startsWith('/api/') || url.includes('/api/'))
    ) {
      const coldRetryCount = options._coldRetryCount || 0;
      const delayMs = coldRetryCount === 0 ? 1500 : 2600;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return safeApiFetch(endpoint, {
        ...options,
        _coldRetryCount: coldRetryCount + 1,
      });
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
    const isApiEndpoint = endpoint.startsWith('/api/') || url.includes('/api/');
    const netRetries = options._networkRetryCount || 0;
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

    if (!deviceOffline && isApiEndpoint) {
      // 1. If a web browser has a stale/unreachable custom API URL configured, recover cleanly to same-origin
      if (!isNativePlatformContext() && getCustomApiUrl() && !options._explicitUrl && netRetries < 2) {
        return safeApiFetch(endpoint, {
          ...options,
          _explicitUrl: cleanEndpoint,
          _networkRetryCount: netRetries + 1,
        });
      }

      // 2. If cross-origin fallback to VITE_API_BASE_URL was blocked (CORS/CSP/iframe) or dropped,
      //    wait briefly and fall back to relative same-origin endpoint
      if (options._triedFallbackBase && options._explicitUrl && options._explicitUrl !== cleanEndpoint && netRetries < 2) {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        return safeApiFetch(endpoint, {
          ...options,
          _explicitUrl: cleanEndpoint,
          _networkRetryCount: netRetries + 1,
        });
      }

      // 3. Retry transient network drops (e.g., server restart or connection switch) up to 2 times
      if (netRetries < 2) {
        const delayMs = netRetries === 0 ? 1200 : 2200;
        await new Promise((resolve) => setTimeout(resolve, delayMs));

        if (netRetries === 1 && url.startsWith('/') && !options._triedFallbackBase) {
          const envUrl = sanitize(import.meta.env.VITE_API_BASE_URL).replace(/\/+$/, '');
          if (envUrl && /^https?:\/\//i.test(envUrl)) {
            let envOrigin = '';
            try {
              envOrigin = new URL(envUrl).origin;
            } catch {}
            const currentOrigin = typeof window !== 'undefined' ? window.location?.origin || '' : '';
            if (envOrigin && envOrigin !== currentOrigin) {
              const fallbackUrl =
                envUrl.endsWith('/api') && cleanEndpoint.startsWith('/api')
                  ? `${envUrl}${cleanEndpoint.substring(4)}`
                  : `${envUrl}${cleanEndpoint}`;
              return safeApiFetch(endpoint, {
                ...options,
                _triedFallbackBase: true,
                _explicitUrl: fallbackUrl,
                _networkRetryCount: netRetries + 1,
              });
            }
          }
        }

        return safeApiFetch(endpoint, {
          ...options,
          _networkRetryCount: netRetries + 1,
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
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(testUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    const latencyMs = Date.now() - startTime;

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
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
      return { success: false, message: 'সংযোগের সময়সীমা শেষ হয়েছে (Timeout - 6s)' };
    }
    return { success: false, message: err?.message || 'সার্ভারে সংযোগ ব্যর্থ হয়েছে' };
  }
}
