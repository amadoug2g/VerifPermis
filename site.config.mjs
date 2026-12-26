// What the site is called, whom to write to, and what it offers. Edit here, then
// "npm run build:landing" (the landing page is committed already built, see landing/publish.mjs).

export const PRODUCT_NAME = '100 Vérifs';
// One sentence. The no-break space keeps « jour J » on one line.
export const TAGLINE = 'Révise les questions de vérification pour assurer le jour\u00a0J.';

// Public address shown on /aide and /confidentialite, and nowhere else.
// "npm run build:site" refuses to build for production while this is empty.
export const CONTACT = 'amadoug.uk@gmail.com';

// The scenarios the site offers: 'all', or a list of numbers. Nothing is removed from the
// repository: those left out are only left out of what is built and of what the API grades.
// All hundred until the app is on the App Store. To offer three examples, use instead:
//   export const OPEN_SCENARIOS = ['01', '12', '15'];
//   (12: under the bonnet, the landing page's full example; 15: a warning lamp, its first
//   question; 01: a control at the wheel, the one in the app screenshots.)
export const OPEN_SCENARIOS = 'all';

export const isOpen = (id, setting = OPEN_SCENARIOS) => setting === 'all' || setting.includes(id);
