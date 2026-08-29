import { Layout, Routes, Route } from 'hasi-elektronic';

// Layout is the page shell every route renders into: fixed Header, an <Outlet />
// for the page body under a 4rem offset, Footer, and the three floating pieces
// (ScrollToTop, WhatsAppButton, CookieBanner). It only makes sense with a route
// underneath it, so the preview mounts a realistic page section as that route's
// element. The Router itself comes from the DS bundle's provider — see
// .design-sync/ds-entry.ts on why previews must not import react-router directly.
function Seiteninhalt() {
  return (
    <section className="max-w-7xl mx-auto px-8 py-16">
      <span className="section-label">Dienstleistungen</span>
      <h2 className="section-title">Alles aus einer Hand</h2>
      <div className="section-divider" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
        {[
          ['Datenrettung', 'Wiederherstellung von Festplatten, SSDs und RAID-Systemen.'],
          ['Digital Hausmeister', 'Feste monatliche IT-Betreuung für Ihr Unternehmen.'],
          ['Hasi Cloud', 'DSGVO-konformer Speicher auf Servern in Deutschland.'],
        ].map(([titel, text]) => (
          <div key={titel} className="card p-6">
            <h3 className="text-white font-bold text-lg mb-2">{titel}</h3>
            <p className="text-gray-400 text-sm leading-relaxed">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export const Seitengeruest = () => (
  <div style={{ transform: 'translateZ(0)', width: 1280, height: 900, overflow: 'hidden' }}>
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Seiteninhalt />} />
      </Route>
    </Routes>
  </div>
);
