import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseHealthReport {
  configured: boolean;
  reachable: boolean;
  projectUrl: string | null;
  keySource: 'SUPABASE_SECRET_KEY' | 'SUPABASE_SERVICE_ROLE_KEY' | null;
  latencyMs: number | null;
  httpStatus: number | null;
  message: string;
  checkedAt: string;
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature: string | null = null;

function sanitizeEnvValue(raw: string | undefined): string {
  if (!raw) return '';
  return raw.replace(/^["']|["']$/g, '').trim();
}

function resolveSupabaseConfig(): {
  url: string;
  secretKey: string;
  keySource: 'SUPABASE_SECRET_KEY' | 'SUPABASE_SERVICE_ROLE_KEY' | null;
} {
  const url = sanitizeEnvValue(process.env.SUPABASE_URL).replace(/\/+$/, '');
  const primaryKey = sanitizeEnvValue(process.env.SUPABASE_SECRET_KEY);
  const legacyKey = sanitizeEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (primaryKey) {
    return { url, secretKey: primaryKey, keySource: 'SUPABASE_SECRET_KEY' };
  }
  if (legacyKey) {
    return { url, secretKey: legacyKey, keySource: 'SUPABASE_SERVICE_ROLE_KEY' };
  }
  return { url, secretKey: '', keySource: null };
}

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getSupabasePublicProjectUrl(): string | null {
  const { url } = resolveSupabaseConfig();
  return isValidHttpUrl(url) ? url : null;
}

export function isSupabaseConfigured(): boolean {
  const { url, secretKey } = resolveSupabaseConfig();
  return Boolean(isValidHttpUrl(url) && secretKey.length > 0);
}

/**
 * Returns a server-only singleton Supabase client authenticated with the
 * backend secret key. Never import this module from frontend code under src/.
 * Returns null cleanly when SUPABASE_URL or SUPABASE_SECRET_KEY is missing.
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  const { url, secretKey } = resolveSupabaseConfig();
  if (!isValidHttpUrl(url) || !secretKey) {
    return null;
  }

  // Rebuild singleton only if runtime env config changed (e.g. rotated secret)
  const signature = `${url}|${secretKey.length}`;
  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }

  cachedClient = createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
  cachedSignature = signature;
  return cachedClient;
}

/**
 * Performs a safe, read-only connectivity check against the Supabase REST endpoint.
 * Never returns, logs, or leaks SUPABASE_SECRET_KEY or any database row contents.
 */
export async function checkSupabaseHealth(timeoutMs = 5000): Promise<SupabaseHealthReport> {
  const checkedAt = new Date().toISOString();
  const { url, secretKey, keySource } = resolveSupabaseConfig();

  if (!url || !isValidHttpUrl(url)) {
    return {
      configured: false,
      reachable: false,
      projectUrl: null,
      keySource,
      latencyMs: null,
      httpStatus: null,
      message: 'SUPABASE_URL environment variable is not configured or invalid.',
      checkedAt,
    };
  }

  if (!secretKey) {
    return {
      configured: false,
      reachable: false,
      projectUrl: url,
      keySource: null,
      latencyMs: null,
      httpStatus: null,
      message: 'SUPABASE_SECRET_KEY environment variable is not configured.',
      checkedAt,
    };
  }

  const client = getSupabaseAdminClient();
  if (!client) {
    return {
      configured: false,
      reachable: false,
      projectUrl: url,
      keySource,
      latencyMs: null,
      httpStatus: null,
      message: 'Supabase client could not be initialized.',
      checkedAt,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();

  try {
    const res = await fetch(`${url}/rest/v1/`, {
      method: 'GET',
      headers: {
        apikey: secretKey,
        Authorization: `Bearer ${secretKey}`,
        Accept: 'application/openapi+json, application/json',
      },
      cache: 'no-store',
      signal: controller.signal,
    });
    const latencyMs = Date.now() - startedAt;
    const isReachable = res.status >= 200 && res.status < 500 && res.status !== 401 && res.status !== 403;

    let message = 'Supabase REST endpoint is reachable and credentials were accepted.';
    if (res.status === 401 || res.status === 403) {
      message = 'Supabase endpoint reached, but the configured secret key was rejected (401/403).';
    } else if (!isReachable) {
      message = `Supabase endpoint returned HTTP ${res.status}.`;
    }

    return {
      configured: true,
      reachable: isReachable,
      projectUrl: url,
      keySource,
      latencyMs,
      httpStatus: res.status,
      message,
      checkedAt,
    };
  } catch (err: any) {
    const latencyMs = Date.now() - startedAt;
    const isTimeout = err?.name === 'AbortError' || String(err?.message || '').toLowerCase().includes('abort');
    return {
      configured: true,
      reachable: false,
      projectUrl: url,
      keySource,
      latencyMs,
      httpStatus: null,
      message: isTimeout
        ? `Supabase health check timed out after ${timeoutMs}ms.`
        : 'Unable to reach Supabase endpoint from backend.',
      checkedAt,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function resetSupabaseClientCache(): void {
  cachedClient = null;
  cachedSignature = null;
}
