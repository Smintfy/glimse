/** True also where the page has no matchMedia, so a movement runs only for a user who is known to accept it. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
}
