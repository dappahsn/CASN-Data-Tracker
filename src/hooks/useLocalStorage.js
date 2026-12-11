import { useEffect, useState } from 'react';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function safeJsonParse(raw) {
  return JSON.parse(raw, (key, val) => (FORBIDDEN_KEYS.has(key) ? undefined : val));
}

/**
 * useState tersinkron ke localStorage dengan proteksi Prototype Pollution & validasi skema.
 */
export function useLocalStorage(key, initialValue, validate) {
  const resolveInitial = () => (typeof initialValue === 'function' ? initialValue() : initialValue);

  const [value, setValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return resolveInitial();
      const parsed = safeJsonParse(raw);
      if (typeof validate === 'function' && !validate(parsed)) {
        return resolveInitial();
      }
      return parsed;
    } catch {
      return resolveInitial();
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* kuota penyimpanan penuh atau mode privat */
    }
  }, [key, value]);

  return [value, setValue];
}
