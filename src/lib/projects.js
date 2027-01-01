// Single source for the project rows and the stack matrix. Stacks were read from each repo's
// package.json / composer.json on 2026-12-31; update here when a product's stack changes.
export const projects = [
  {
    id: 'stockmachine',
    name: 'StockMachine',
    short: 'Stock',
    url: 'https://stockmachine.online',
    status: 'Live with paid plans',
    what: 'Inventory for small businesses. A team tracks products, shelves and suppliers across locations, and every stock movement is kept in a history.',
    platforms: 'Web, Windows, Linux, Android',
    highlight: 'Camera barcode scanning on Android. Subscriptions run through Stripe.',
    stack: {
      Server: ['NestJS', 'TypeScript', 'Drizzle ORM', 'SQLite', 'Stripe', 'Resend'],
      Apps: ['Vue 3', 'Vuetify', 'Pinia', 'Electron', 'React Native', 'Expo', 'Tailwind CSS'],
      Shipping: ['Docker', 'nginx', 'GitHub Releases'],
      Tests: ['Jest', 'Vitest'],
    },
  },
  {
    id: 'merchantgo',
    name: 'MerchantGo',
    short: 'Merchant',
    url: 'https://merchantgo.store',
    status: 'Live, in beta',
    what: 'Point of sale for small restaurants: menus, orders, staff sign-in and an end-of-day report.',
    platforms: 'Web, Windows, Linux, Android',
    highlight: 'Staff share a till: each restaurant has a station code and each person a 4-digit PIN.',
    stack: {
      Server: ['NestJS', 'TypeScript', 'SQLite', 'Socket.IO', 'Stripe'],
      Apps: ['React', 'Electron', 'Capacitor'],
      Shipping: ['Docker', 'nginx', 'GitHub Releases'],
      Tests: ['Vitest'],
    },
  },
  {
    id: 'quiromedic',
    name: 'QuiroMedic',
    short: 'Quiro',
    url: 'https://quiromedic.site',
    status: 'Live, free plans open',
    what: 'Patient records for chiropractors and physiotherapists. Practitioners log body measurements by zone and follow-up checkups, so progress is easy to see over time.',
    platforms: 'Web',
    highlight: 'Multi-tenant, with separate plans for individual practitioners and clinics.',
    stack: {
      Server: ['Laravel', 'PHP', 'SQLite', 'Spatie Permission'],
      Apps: ['Inertia', 'Vue 3', 'TypeScript', 'Tailwind CSS'],
      Shipping: ['Docker', 'nginx'],
      Tests: ['Pest'],
    },
  },
  {
    id: 'cpm',
    name: 'Comet Pocket Machinery',
    short: 'CPM',
    url: 'https://cometpocketmachinery.online',
    status: 'Live',
    what: 'The studio site that presents the three products above, in five languages.',
    platforms: 'Web',
    highlight: null,
    stack: {
      Site: ['React', 'Vite'],
      Shipping: ['GitHub Pages'],
      Tests: ['Vitest'],
    },
  },
];

// Each matrix row is marked for a project when that project's stack contains any of `match`.
export const matrixRows = [
  { label: 'TypeScript', match: ['TypeScript'] },
  { label: 'Vue 3', match: ['Vue 3'] },
  { label: 'React', match: ['React', 'React Native'] },
  { label: 'NestJS', match: ['NestJS'] },
  { label: 'Laravel and PHP', match: ['Laravel', 'PHP'] },
  { label: 'SQLite', match: ['SQLite'] },
  { label: 'Electron', match: ['Electron'] },
  { label: 'React Native and Expo', match: ['React Native', 'Expo'] },
  { label: 'Capacitor', match: ['Capacitor'] },
  { label: 'Tailwind CSS', match: ['Tailwind CSS'] },
  { label: 'Stripe payments', match: ['Stripe'] },
  { label: 'Docker and nginx', match: ['Docker', 'nginx'] },
  { label: 'Automated tests', match: ['Jest', 'Vitest', 'Pest'] },
];

export const uses = (project, row) => Object.values(project.stack).some((list) => list.some((t) => row.match.includes(t)));
