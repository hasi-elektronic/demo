import { WhatsAppButton } from 'hasi-elektronic';

// WhatsAppButton is `position: fixed` — on the live site it pins to the bottom
// right of the viewport. A preview card is not the viewport, so the wrapper
// below carries `transform: translateZ(0)`, which makes it the containing block
// for fixed descendants. The button is the real, unmodified component; only the
// frame it resolves against changes.
function Viewport({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="bg-dark relative rounded-xl border border-gray-700 overflow-hidden"
      style={{ transform: 'translateZ(0)', width: 220, height: 150 }}
    >
      {children}
    </div>
  );
}

export const AufDunklerFlaeche = () => (
  <Viewport>
    <WhatsAppButton />
  </Viewport>
);
