// What the site is called, whom to write to, and what it offers. Edit here, then
// "npm run build:landing" (the landing page is committed already built, see landing/publish.mjs).

export const PRODUCT_NAME = 'Trois points';
export const TAGLINE = 'Deux chiffres, trois points.';

// Address or e-mail shown on /aide and /confidentialite. TO BE FILLED IN:
// "npm run build:site" refuses to build for production while this is empty.
export const CONTACT = '';

// The scenarios the site offers, or 'all' for the hundred. Nothing is removed from the
// repository: the others are only left out of what is built and of what the API grades.
//   12  under the bonnet (outdoor gesture), the landing page's full example
//   15  a warning lamp (indoor gesture), the landing page's first question
//   01  a control at the wheel (indoor gesture), the one in the app screenshots
export const OPEN_SCENARIOS = ['01', '12', '15'];

export const isOpen = (id, setting = OPEN_SCENARIOS) => setting === 'all' || setting.includes(id);
