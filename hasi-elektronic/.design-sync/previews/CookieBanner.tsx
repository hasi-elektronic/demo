import { useEffect, useLayoutEffect } from 'react';
import { CookieBanner } from 'hasi-elektronic';

// CookieBanner reveals itself on a 1s timer, and only when no consent is
// stored. A screenshot is taken before that timer fires, so the preview does
// two things — neither of which changes the component:
//   1. clears the consent key, so it takes the first-time-visitor branch;
//   2. collapses its own reveal delay to 0 by clamping setTimeout for the one
//      render pass, so the card shows the state a real visitor sees a second
//      later instead of the empty pre-reveal frame.
// Both run in useLayoutEffect, which React flushes before the child's
// useEffect; the restore runs in useEffect, after it.
function FreshVisitor({ children }: { children: React.ReactNode }) {
  useLayoutEffect(() => {
    try {
      localStorage.removeItem('cookie-consent');
    } catch {
      /* storage blocked — the banner still mounts on its own timer */
    }
    const real = window.setTimeout;
    (window as unknown as { setTimeout: typeof setTimeout }).setTimeout = ((
      fn: TimerHandler,
      _delay?: number,
      ...rest: unknown[]
    ) => real(fn, 0, ...(rest as []))) as typeof setTimeout;
    return () => {
      (window as unknown as { setTimeout: typeof setTimeout }).setTimeout = real;
    };
  }, []);
  useEffect(() => () => undefined, []);
  return (
    <div
      className="bg-dark relative rounded-xl border border-gray-700 overflow-hidden"
      style={{ transform: 'translateZ(0)', width: 900, height: 240 }}
    >
      {children}
    </div>
  );
}

export const ErstbesucherHinweis = () => (
  <FreshVisitor>
    <CookieBanner />
  </FreshVisitor>
);
