/** Smoothly scroll to an in-page section, honoring reduced motion. */
export function scrollToSection(targetId: string): void {
  const element = document.getElementById(targetId);
  if (!element) return;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  element.scrollIntoView({
    behavior: prefersReducedMotion ? 'auto' : 'smooth',
    block: 'start',
  });
}
