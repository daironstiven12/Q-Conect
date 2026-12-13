import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function safeMatch(query: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  } catch {
    return false;
  }
}

/** Reactive `prefers-reduced-motion`. Cross-browser (addEventListener OR legacy addListener). */
export function usePrefersReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => safeMatch(QUERY));

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    let mediaQueryList: MediaQueryList;
    try {
      mediaQueryList = window.matchMedia(QUERY);
    } catch {
      return;
    }
    const handleChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);

    try {
      // modern
      if (typeof mediaQueryList.addEventListener === 'function') {
        mediaQueryList.addEventListener('change', handleChange);
        return () => mediaQueryList.removeEventListener('change', handleChange);
      }
      // legacy Safari / older Firefox
      type LegacyMQL = MediaQueryList & {
        addListener?: (l: (e: MediaQueryListEvent) => void) => void;
        removeListener?: (l: (e: MediaQueryListEvent) => void) => void;
      };
      const legacy = mediaQueryList as LegacyMQL;
      legacy.addListener?.(handleChange);
      return () => legacy.removeListener?.(handleChange);
    } catch {
      return undefined;
    }
  }, []);

  return prefersReducedMotion;
}
