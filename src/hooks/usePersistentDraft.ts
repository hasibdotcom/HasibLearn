import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DraftStorageType,
  readDraft,
  removeDraft,
  writeDraft,
} from '../utils/draftStorage';

export interface UsePersistentDraftOptions {
  storage?: DraftStorageType;
  enabled?: boolean;
}

function resolveDefault<T>(defaultValue: T | (() => T)): T {
  return typeof defaultValue === 'function'
    ? (defaultValue as () => T)()
    : defaultValue;
}

/**
 * React state hook that persists user-typed values to localStorage or sessionStorage
 * until explicitly cleared or deleted by the user.
 */
export function usePersistentDraft<T>(
  key: string,
  defaultValue: T | (() => T),
  options?: UsePersistentDraftOptions
) {
  const storageType: DraftStorageType = options?.storage ?? 'local';
  const enabled = options?.enabled ?? true;
  const defaultRef = useRef(defaultValue);
  defaultRef.current = defaultValue;

  const [value, setValueRaw] = useState<T>(() => {
    if (enabled && key) {
      const saved = readDraft<T>(key, storageType);
      if (saved.found && saved.value !== undefined) {
        return saved.value;
      }
    }
    return resolveDefault(defaultValue);
  });

  const valueRef = useRef(value);
  valueRef.current = value;

  const prevIdentityRef = useRef<string>(`${storageType}:${enabled ? '1' : '0'}:${key}`);

  useEffect(() => {
    const nextIdentity = `${storageType}:${enabled ? '1' : '0'}:${key}`;
    if (prevIdentityRef.current !== nextIdentity) {
      prevIdentityRef.current = nextIdentity;
      if (enabled && key) {
        const saved = readDraft<T>(key, storageType);
        if (saved.found && saved.value !== undefined) {
          valueRef.current = saved.value;
          setValueRaw(saved.value);
          return;
        }
      }
      const fallback = resolveDefault(defaultRef.current);
      valueRef.current = fallback;
      setValueRaw(fallback);
    }
  }, [key, storageType, enabled]);

  const setValue = useCallback(
    (updater: T | ((prev: T) => T)) => {
      setValueRaw((prev) => {
        const next =
          typeof updater === 'function'
            ? (updater as (p: T) => T)(prev)
            : updater;
        valueRef.current = next;
        if (enabled && key) {
          writeDraft(key, next, storageType);
        }
        return next;
      });
    },
    [key, storageType, enabled]
  );

  const clearDraft = useCallback(
    (resetValue?: T) => {
      if (key) {
        removeDraft(key, storageType);
      }
      if (resetValue !== undefined) {
        valueRef.current = resetValue;
        setValueRaw(resetValue);
      }
    },
    [key, storageType]
  );

  return [value, setValue, clearDraft] as const;
}
