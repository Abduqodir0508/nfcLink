'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminLang, translateBatch } from '@/lib/translateClient';

export function useAdminTranslation<T extends Record<string, string>>(
  baseStrings: T,
  slug?: string
) {
  const [lang, setLang] = useState<AdminLang>('ru');
  const [strings, setStrings] = useState<T>(baseStrings);
  const [translatingUi, setTranslatingUi] = useState(false);
  const baseRef = useRef(baseStrings);

  const applyLanguage = useCallback(
    async (targetLang: AdminLang) => {
      setLang(targetLang);
      try {
        window.localStorage.setItem('nfc_admin_lang', targetLang);
      } catch {
        // Ignore storage errors
      }

      if (targetLang === 'ru') {
        setStrings(baseRef.current);
        return;
      }

      setTranslatingUi(true);
      try {
        const keys = Object.keys(baseRef.current) as (keyof T)[];
        const values = keys.map((k) => baseRef.current[k]);
        const translated = await translateBatch(values, targetLang, slug);
        const next = { ...baseRef.current };
        keys.forEach((k, idx) => {
          next[k] = (translated[idx] || baseRef.current[k]) as T[keyof T];
        });
        setStrings(next);
      } finally {
        setTranslatingUi(false);
      }
    },
    [slug]
  );

  useEffect(() => {
    let cancelled = false;
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem('nfc_admin_lang');
    } catch {
      return;
    }
    if (saved !== 'uz') return;

    const keys = Object.keys(baseRef.current) as (keyof T)[];
    const values = keys.map((k) => baseRef.current[k]);
    translateBatch(values, 'uz', slug).then((translated) => {
      if (cancelled) return;
      const next = { ...baseRef.current };
      keys.forEach((k, idx) => {
        next[k] = (translated[idx] || baseRef.current[k]) as T[keyof T];
      });
      setLang('uz');
      setStrings(next);
    });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  return { lang, setLang: applyLanguage, t: strings, translatingUi };
}
