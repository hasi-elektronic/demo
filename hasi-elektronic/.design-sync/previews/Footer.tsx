import { Footer } from 'hasi-elektronic';

// Footer is the site's full-width closing block: brand column with the HASI
// wordmark and social links, the Dienstleistungen and Unternehmen link lists,
// the contact column (address, phone, mail, opening hours), and the legal bar.
// It sizes to its own content — the wrapper only supplies the page width it is
// designed against.
export const Standard = () => (
  <div className="bg-dark" style={{ width: 1280 }}>
    <Footer />
  </div>
);
