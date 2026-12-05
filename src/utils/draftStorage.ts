export type DraftStorageType = 'local' | 'session';

const DRAFT_PREFIX = 'hl_draft_v1:';

const IN_PROGRESS_DRAFT_PREFIXES = [
  'auth_signup_',
  'auth_login_',
  'otp_',
  'forgot_',
  'change_pw_',
  'change_phone_',
  'feedback_',
  'q_creator_',
  'teacher_',
  'profile_modal_',
  'profile_inline_',
  'note_',
  'report_',
  'checkout_',
  'custom_exam_',
  'api_server_',
  'settings_social_',
];

function getStorage(type: DraftStorageType): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return type === 'session' ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

export function readDraft<T>(
  key: string,
  storageType: DraftStorageType = 'local'
): { found: boolean; value?: T } {
  if (!key) return { found: false };
  const storage = getStorage(storageType);
  if (!storage) return { found: false };
  try {
    const raw = storage.getItem(`${DRAFT_PREFIX}${key}`);
    if (raw === null) return { found: false };
    return { found: true, value: JSON.parse(raw) as T };
  } catch {
    return { found: false };
  }
}

export function writeDraft<T>(
  key: string,
  value: T,
  storageType: DraftStorageType = 'local'
): void {
  if (!key) return;
  const storage = getStorage(storageType);
  if (!storage) return;
  try {
    if (value === undefined) {
      storage.removeItem(`${DRAFT_PREFIX}${key}`);
      return;
    }
    storage.setItem(`${DRAFT_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function removeDraft(
  key: string,
  storageType: DraftStorageType = 'local'
): void {
  if (!key) return;
  const storage = getStorage(storageType);
  if (!storage) return;
  try {
    storage.removeItem(`${DRAFT_PREFIX}${key}`);
  } catch {
    // Ignore storage access errors
  }
}

export function clearDraftsByPrefix(
  keyPrefix: string,
  storageType?: DraftStorageType
): void {
  const fullPrefix = `${DRAFT_PREFIX}${keyPrefix}`;
  const types: DraftStorageType[] = storageType ? [storageType] : ['local', 'session'];

  for (const t of types) {
    const storage = getStorage(t);
    if (!storage) continue;
    try {
      const toDelete: string[] = [];
      for (let i = 0; i < storage.length; i += 1) {
        const k = storage.key(i);
        if (k && k.startsWith(fullPrefix)) {
          toDelete.push(k);
        }
      }
      toDelete.forEach((k) => storage.removeItem(k));
    } catch {
      // Ignore storage access errors
    }
  }
}

function hasMeaningfulValue(val: unknown): boolean {
  if (typeof val === 'string') return val.length > 0;
  if (Array.isArray(val)) return val.some((item) => hasMeaningfulValue(item));
  if (val && typeof val === 'object') {
    return Object.values(val as Record<string, unknown>).some((v) =>
      hasMeaningfulValue(v)
    );
  }
  return false;
}

/**
 * Returns true if the user is currently typing/focused in an input,
 * any visible input/textarea on the page contains text, or there is
 * an in-progress form/OTP/editor draft saved in storage.
 * Used to defer automatic full-page live-update reloads so user text
 * never vanishes mid-typing or across app/tab switches.
 */
export function hasAnyActiveDraftOrInput(): boolean {
  if (typeof document !== 'undefined') {
    const active = document.activeElement as HTMLElement | null;
    if (active) {
      const tag = active.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || active.isContentEditable) {
        return true;
      }
    }

    const fields = document.querySelectorAll('input, textarea, [contenteditable="true"]');
    for (let i = 0; i < fields.length; i += 1) {
      const el = fields[i] as HTMLInputElement | HTMLTextAreaElement | HTMLElement;
      if (el instanceof HTMLInputElement) {
        const type = (el.type || 'text').toLowerCase();
        if (
          type === 'hidden' ||
          type === 'checkbox' ||
          type === 'radio' ||
          type === 'file' ||
          type === 'submit' ||
          type === 'button' ||
          type === 'reset' ||
          type === 'range' ||
          type === 'color'
        ) {
          continue;
        }
        if (el.value.length > 0) return true;
      } else if (el instanceof HTMLTextAreaElement) {
        if (el.value.length > 0) return true;
      } else if (el.isContentEditable && (el.textContent || '').trim().length > 0) {
        return true;
      }
    }
  }

  for (const type of ['session', 'local'] as const) {
    const storage = getStorage(type);
    if (!storage) continue;
    try {
      for (let i = 0; i < storage.length; i += 1) {
        const fullKey = storage.key(i);
        if (!fullKey || !fullKey.startsWith(DRAFT_PREFIX)) continue;
        const shortKey = fullKey.slice(DRAFT_PREFIX.length);
        const isInProgressKey =
          type === 'session' ||
          IN_PROGRESS_DRAFT_PREFIXES.some((prefix) => shortKey.startsWith(prefix));
        if (!isInProgressKey) continue;
        const raw = storage.getItem(fullKey);
        if (!raw) continue;
        try {
          if (hasMeaningfulValue(JSON.parse(raw))) {
            return true;
          }
        } catch {
          if (raw.length > 0) return true;
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }

  return false;
}
