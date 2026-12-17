import { useCallback, useEffect, useState } from 'react';

export type ColorSchemePref = 'light dark' | 'light' | 'dark';
export type ResolvedScheme = 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';

export function getStoredSchemePref(): ColorSchemePref {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // Ignore restricted storage
  }
  return 'light dark';
}

export function getSystemScheme(): ResolvedScheme {
  if (typeof window === 'undefined') return 'dark';
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function resolveScheme(pref: ColorSchemePref): ResolvedScheme {
  return pref === 'light dark' ? getSystemScheme() : pref;
}

function applySchemeMeta(pref: ColorSchemePref) {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) meta.content = pref;

  const resolved = resolveScheme(pref);
  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.content = resolved === 'light' ? '#F5F2ED' : '#090807';
  }
}

export function useColorScheme() {
  const [pref, setPref] = useState<ColorSchemePref>(() => getStoredSchemePref());
  const [systemScheme, setSystemScheme] = useState<ResolvedScheme>(() => getSystemScheme());

  const resolved: ResolvedScheme = pref === 'light dark' ? systemScheme : pref;

  useEffect(() => {
    applySchemeMeta(pref);
  }, [pref, systemScheme]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onMqChange = () => setSystemScheme(mq.matches ? 'light' : 'dark');
    mq.addEventListener('change', onMqChange);

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setPref(getStoredSchemePref());
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      mq.removeEventListener('change', onMqChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setSchemePreference = useCallback((next: ColorSchemePref) => {
    try {
      if (next === 'light dark') {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, next);
      }
    } catch {
      // Ignore storage errors
    }
    setPref(next);
  }, []);

  // Two-state toggle logic per Modern Web Guidance:
  // stores override when it differs from system, removes override when returning to system
  const toggleScheme = useCallback(() => {
    const currentResolved = pref === 'light dark' ? getSystemScheme() : pref;
    const target: ResolvedScheme = currentResolved === 'dark' ? 'light' : 'dark';
    if (target === getSystemScheme()) {
      setSchemePreference('light dark');
    } else {
      setSchemePreference(target);
    }
  }, [pref, setSchemePreference]);

  return {
    pref,
    resolved,
    systemScheme,
    toggleScheme,
    setSchemePreference,
  };
}
