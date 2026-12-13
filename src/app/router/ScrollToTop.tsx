import { useEffect } from 'react';
import { useLocation } from 'react-router';

/** Start at top on every page change. */
export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
