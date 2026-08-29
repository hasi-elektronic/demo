import { Header } from 'hasi-elektronic';

// Header is `position: fixed` and full-bleed: a top utility bar (both phone
// numbers + the legal links), the HASI wordmark, the primary nav with the
// Dienstleistungen dropdown and the active-route highlight, and the
// "Jetzt anrufen" CTA. The wrapper is the containing block for the fixed root
// and holds the dark page ground the header is designed to sit on.
export const Standard = () => (
  <div
    className="bg-dark relative overflow-hidden"
    style={{ transform: 'translateZ(0)', width: 1280, height: 150 }}
  >
    <Header />
  </div>
);
