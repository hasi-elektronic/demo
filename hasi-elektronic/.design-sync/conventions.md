# Hasi Elektronic — how to build with this system

A dark-first, Tailwind-based marketing system: near-black grounds, a single blue
accent, Inter for text, and a small set of component classes that carry the look.
Six shared React components plus the full utility vocabulary the site is built
from.

## Wrapping: every tree needs a Router

`Header`, `Footer`, `CookieBanner` and `Layout` render react-router `<Link>`s.
Without a Router above them they throw — this is the one setup mistake that
breaks a page outright. Take the Router from this bundle, never from a separate
`react-router-dom` import: a second copy of the library carries its own context
and the links fail exactly as if no Router were there.

```jsx
const { MemoryRouter, Routes, Route, Layout } = window.HasiElektronic;

<MemoryRouter initialEntries={['/']}>
  <Routes>
    <Route element={<Layout />}>
      <Route path="/" element={<Startseite />} />
    </Route>
  </Routes>
</MemoryRouter>
```

`Layout` is the page shell: fixed `Header`, an `<Outlet />` for the page body,
`Footer`, and the three floating pieces (`ScrollToTop`, `WhatsAppButton`,
`CookieBanner`). It only renders a body when it sits above a `<Route>` that
supplies one — that is why the snippet nests a route inside it. Reach for the
individual components only when building something that is not a normal page.

Also exported for page work: `Link`, `NavLink`, `Outlet`, and the scroll hooks
`useScrollReveal` (adds `visible` to a `reveal` element when it enters the
viewport) and `useCounter` (counts a number up on first view).

Two components are self-hiding by design and will look absent until their
condition is met: `ScrollToTop` appears past 400px of scroll, `CookieBanner`
one second after mount when no `cookie-consent` key is in `localStorage`.
Nothing is wrong when they render nothing.

## The styling idiom: Tailwind utilities + a small class vocabulary

Style with Tailwind utility classes. Do not invent class names — anything not
in the shipped stylesheet silently does nothing.

**Brand colours** (use as `bg-`, `text-`, `border-`, and their `hover:` forms):
`primary` `#1e3a8a`, `primary-dark` `#1e40af`, `accent` `#3b82f6`,
`accent-light` `#60a5fa`, `dark` `#1f2937`, `success`, `warning`, `danger`.
The same values are also CSS custom properties — `var(--accent)`,
`var(--primary)`, `var(--dark)`, and so on. Neutrals are Tailwind's `gray-*`
scale; `bg-gray-800` with `border-gray-700` is the standard raised surface, and
`bg-gray-900` is the deepest ground.

**Fonts**: `font-sans` (Inter — the default), `font-jakarta` (Plus Jakarta
Sans, display), `font-mono` (JetBrains Mono).

**Component classes** — prefer these over rebuilding their look from utilities:

| Class | What it is |
|---|---|
| `btn-primary` | Filled accent button with glow and lift on hover |
| `btn-outline` | Accent-bordered button that fills on hover |
| `card` | Raised `gray-800` panel, rounded, lifts and turns accent on hover |
| `glass` | Translucent blurred surface with hairline border |
| `section-label` | Small uppercase accent eyebrow above a heading |
| `section-title` | The standard extrabold white section heading |
| `section-divider` | Short accent underline bar |
| `gradient-text` | Accent gradient clipped to the text |
| `nav-link` | Muted nav item that turns accent on hover |
| `reveal` / `visible` | Scroll-reveal pair, driven by `useScrollReveal` |

**Gradients and motion**: `bg-gradient-primary`, `bg-gradient-accent`,
`bg-gradient-dark`; `animate-fade-in-up`, `animate-float`,
`animate-float-delay`, `animate-pulse-glow`, `animate-grid-move`.
Card radius token: `rounded-card` (12px).

**Page rhythm**: sections are `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8` with
`py-16`; `Layout`'s `main` already offsets the fixed header.

## Where the truth lives

- `_ds/<folder>/styles.css` and the `_ds_bundle.css` it imports — the complete
  class and custom-property vocabulary. Read it before styling; it is
  authoritative and this page is only a summary.
- `components/<group>/<Name>/<Name>.prompt.md` and `<Name>.d.ts` — per-component
  usage and props. All six components take no props; they are composed, not
  configured.

## An idiomatic section

```jsx
const { useScrollReveal } = window.HasiElektronic;

function Leistungen() {
  const ref = useScrollReveal();
  return (
    <section ref={ref} className="reveal max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <span className="section-label">Dienstleistungen</span>
      <h2 className="section-title">Alles aus einer Hand</h2>
      <div className="section-divider" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
        {leistungen.map((l) => (
          <div key={l.titel} className="card p-6">
            <h3 className="text-white font-bold text-lg mb-2">{l.titel}</h3>
            <p className="text-gray-400 text-sm leading-relaxed">{l.text}</p>
          </div>
        ))}
      </div>
      <a href="tel:+4907042163916" className="btn-primary mt-8">Jetzt anrufen</a>
    </section>
  );
}
```
