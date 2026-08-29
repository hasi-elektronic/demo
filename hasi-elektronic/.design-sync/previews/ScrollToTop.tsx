import { useEffect } from 'react';
import { ScrollToTop } from 'hasi-elektronic';

// ScrollToTop renders nothing until the page is scrolled past 400px, so an
// untouched preview is legitimately empty. Rather than fake the button, the
// wrapper reproduces the scrolled state the component reacts to: it pins
// window.scrollY and fires the same scroll event ScrollToTop subscribes to.
// This runs in useEffect, not useLayoutEffect, so it lands AFTER the child has
// registered its listener (React flushes child passive effects first).
// The `transform` also makes the wrapper the containing block for the
// component's `position: fixed` root (see the WhatsAppButton preview).
function ScrolledViewport({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const original = Object.getOwnPropertyDescriptor(window, 'scrollY');
    Object.defineProperty(window, 'scrollY', { value: 900, configurable: true });
    window.dispatchEvent(new Event('scroll'));
    return () => {
      if (original) Object.defineProperty(window, 'scrollY', original);
    };
  }, []);
  return (
    <div
      className="bg-dark relative rounded-xl border border-gray-700 overflow-hidden"
      style={{ transform: 'translateZ(0)', width: 220, height: 200 }}
    >
      {children}
    </div>
  );
}

export const NachDemScrollen = () => (
  <ScrolledViewport>
    <ScrollToTop />
  </ScrolledViewport>
);
