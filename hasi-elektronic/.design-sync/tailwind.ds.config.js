// Tailwind config for the /design-sync stylesheet.
//
// It extends the site's own config (same theme = same brand) but widens what
// gets emitted. The app build purges to the classes the 13 existing pages
// happen to use; that is right for the site and wrong for a design system,
// because the Claude Design agent composes NEW pages and would silently get
// nothing for a scale step this site never used (e.g. `pt-28`).
//
// So: content also covers the preview files, and the safelist below pins the
// standard scales of the utility families the Hasi look is actually built from.
// Everything here resolves against the site's own theme — no new design
// decisions, only the full range of the existing ones.
import base from '../tailwind.config.js';

const scale = ['0','0.5','1','1.5','2','2.5','3','3.5','4','5','6','7','8','9','10','11','12','14','16','20','24','28','32','36','40','48','56','64','72','80','96'];
const brand = ['primary','primary-dark','accent','accent-light','dark','success','warning','danger','white','black','transparent'];
const grays = ['50','100','200','300','400','500','600','700','800','900','950'].map((s) => `gray-${s}`);
const colors = [...brand, ...grays];
const responsive = ['sm','md','lg','xl'];

const spacingFamilies = ['p','px','py','pt','pb','pl','pr','m','mx','my','mt','mb','ml','mr','gap','gap-x','gap-y','space-x','space-y'];

const safelist = [
  // Spacing scales — the family the agent reaches for most and the one the
  // site's own usage covers most sparsely.
  ...spacingFamilies.flatMap((f) => scale.map((s) => `${f}-${s}`)),
  // Type scale, weights, alignment.
  ...['xs','sm','base','lg','xl','2xl','3xl','4xl','5xl','6xl','7xl'].map((s) => `text-${s}`),
  ...['light','normal','medium','semibold','bold','extrabold','black'].map((w) => `font-${w}`),
  ...['left','center','right'].map((a) => `text-${a}`),
  ...['sans','jakarta','mono'].map((f) => `font-${f}`),
  // Colour — background, text, border, plus the accent-tinted hovers the
  // components use.
  ...colors.flatMap((c) => [`bg-${c}`, `text-${c}`, `border-${c}`, `hover:bg-${c}`, `hover:text-${c}`, `hover:border-${c}`]),
  // Layout primitives.
  'flex','inline-flex','grid','block','inline-block','hidden','relative','absolute','fixed','sticky',
  'flex-col','flex-row','flex-wrap','flex-1','flex-shrink-0','items-start','items-center','items-end',
  'justify-start','justify-center','justify-between','justify-end','mx-auto','w-full','h-full','min-h-screen',
  ...['1','2','3','4','5','6','12'].map((n) => `grid-cols-${n}`),
  ...['none','sm','','md','lg','xl','2xl','3xl','full','card'].map((r) => (r ? `rounded-${r}` : 'rounded')),
  ...['sm','','md','lg','xl','2xl'].map((s) => (s ? `shadow-${s}` : 'shadow')),
  ...['xs','sm','md','lg','xl','2xl','3xl','4xl','5xl','6xl','7xl','full','none','prose'].map((w) => `max-w-${w}`),
  // Theme extensions declared in tailwind.config.js that the 13 existing pages
  // never happened to use — they are part of the design language, so the
  // stylesheet must carry them even though purge would drop them.
  'bg-gradient-primary','bg-gradient-accent','bg-gradient-dark',
  'animate-fade-in-up','animate-grid-move','animate-float','animate-float-delay',
  // The component classes declared in src/index.css @layer components.
  'btn-primary','btn-outline','section-label','section-title','section-divider','card','glass','gradient-text','nav-link','fade-in-up','reveal','visible',
  // Responsive variants of the families above — the agent lays out in columns.
  ...responsive.flatMap((bp) => [
    ...['1','2','3','4','5','6'].map((n) => `${bp}:grid-cols-${n}`),
    ...['flex','grid','hidden','block','flex-row','flex-col'].map((d) => `${bp}:${d}`),
    ...scale.slice(0, 20).flatMap((s) => [`${bp}:p-${s}`, `${bp}:px-${s}`, `${bp}:py-${s}`, `${bp}:gap-${s}`, `${bp}:mt-${s}`, `${bp}:mb-${s}`]),
    ...['sm','base','lg','xl','2xl','3xl','4xl','5xl','6xl'].map((s) => `${bp}:text-${s}`),
  ]),
];

export default {
  ...base,
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}', './.design-sync/previews/**/*.tsx'],
  safelist,
};
