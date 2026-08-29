// Design-system entry for /design-sync.
//
// This repo is a Vite application, not a published component library, so it
// has no `dist/` library build to point the converter at. This file is that
// entry: it re-exports the site's shared, reusable components — the ones a new
// Hasi Elektronic page is actually built from — plus the react-router pieces a
// preview needs.
//
// The router re-exports matter for correctness, not convenience: Header,
// Footer, CookieBanner and Layout read react-router context, so a preview must
// take its Router from THIS bundle. Importing `react-router-dom` directly in a
// preview would bundle a second copy of the library with its own context, and
// every <Link> would throw.

export { default as Layout } from '../src/components/Layout';
export { default as Header } from '../src/components/Header';
export { default as Footer } from '../src/components/Footer';
export { default as CookieBanner } from '../src/components/CookieBanner';
export { default as ScrollToTop } from '../src/components/ScrollToTop';
export { default as WhatsAppButton } from '../src/components/WhatsAppButton';

// Scroll-reveal helpers used by every page section.
export { useScrollReveal, useCounter } from '../src/hooks/useScrollReveal';

// Router primitives — previews must source these from the bundle (see above).
export { MemoryRouter, Routes, Route, Outlet, Link, NavLink } from 'react-router-dom';
