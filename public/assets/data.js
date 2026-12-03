// Every figure on the site, with the checked source it came from.
// The chatbot uses the same sources (lib/knowledge.js). Update both together.
window.FC = window.FC || {};

FC.SOURCES = [
  { id: 'modelY', title: 'Electrek - Tesla Model Y US lineup, Nov 13, 2026', url: 'https://electrek.co/2026/11/13/tesla-kills-41990-model-y-awd-configurator/' },
  { id: 'model3', title: 'Motor1 - Model 3 prices with destination and order fees', url: 'https://www.motor1.com/news/775005/tesla-model-3-standard/' },
  { id: 'model3Specs', title: 'Kelley Blue Book - 2026 Model 3 trims', url: 'https://www.kbb.com/tesla/model_3/2026/' },
  { id: 'prices', title: 'Deseret News - Model 3 and Model Y Standard prices', url: 'https://www.deseret.com/business/2025/10/08/elon-musk-donald-trump-tesla-electric-vehicle-price-cuts-tax-credit-ev' },
  { id: 'cybertruck', title: 'electrive - Cybertruck prices, Aug 26, 2026', url: 'https://electrive.com/2026/08/26/tesla-raises-cybertruck-prices-again-in-the-us' },
  { id: 'cybertruckSpecs', title: 'Cars.com - 2026 Cybertruck pricing and range', url: 'https://www.cars.com/research/tesla-cybertruck-2026/' },
  { id: 'cybertruckEnd', title: 'Reuters via NST - Cybertruck wind-down, Nov 9, 2026', url: 'https://www.nst.com.my/amp/news-cars-bikes-trucks/2026/11/1574002/tesla-refund-many-cybertruck-deposits-demand-exceeds' },
  { id: 'modelSX', title: 'Cars.com - Discontinued Model S and Model X prices', url: 'https://www.cars.com/articles/discontinued-tesla-model-s-model-x-now-significantly-more-expensive-523441/' },
  { id: 'loanRates', title: 'Experian - Average auto loan rates, Q2 2026', url: 'https://www.experian.com/blogs/ask-experian/auto-loan-rates-financing/' },
  { id: 'electricity', title: 'Utility Dive (EIA) - 2026 average home electricity price', url: 'https://www.utilitydive.com/news/customers-should-not-expect-electric-bill-relief-in-2026-the-cake-is-bake/810450/' },
  { id: 'efficiency', title: 'Cars.com - Most efficient EVs (kWh per 100 miles)', url: 'https://www.cars.com/articles/top-10-most-efficient-electric-cars-447501' },
  { id: 'insuranceAvg', title: 'Compare.com - Tesla insurance costs, 2026', url: 'https://www.compare.com/electric-cars/guides/tesla-roadside-assistance' },
  { id: 'gas', title: 'AAA - National average gas price, Nov 2026', url: 'https://gasprices.aaa.com/' },
  { id: 'superchargerPrice', title: 'InsideEVs - Supercharger prices, Q3 2026', url: 'https://insideevs.com/news/811797/tesla-supercharging-prices-increase-2026/' },
  { id: 'dot', title: 'U.S. DOT - Charger types and speeds', url: 'https://www.transportation.gov/rural/ev/toolkit/ev-basics/charging-speeds' },
  { id: 'feg', title: 'FuelEconomy.gov - Charging your EV', url: 'https://fueleconomy.gov/feg/charging.shtml' },
  { id: 'aaa', title: 'InsideEVs - AAA cold-weather range study, 2026', url: 'https://insideevs.com/news/794917/ev-hybrid-efficiency-range-drop-cold/' },
  { id: 'warranty', title: 'Tesla - Vehicle warranty', url: 'https://www.tesla.com/support/vehicle-warranty-M3' },
];
FC.cite = (id) => {
  const n = FC.SOURCES.findIndex((s) => s.id === id) + 1;
  return n ? `<sup class="fn"><a href="/#sources" title="${FC.SOURCES[n - 1].title}">${n}</a></sup>` : '';
};

// Fees Tesla adds to Model 3 and Model Y prices: $1,390 destination + $250 order fee (Motor1).
FC.FEES = 1640;

// price = before destination and order fees unless incl: true. null = not published in our sources.
FC.MODELS = {
  model3: {
    name: 'Model 3', type: 'sedan', body: 'Sedan', seats: 5, src: ['model3', 'model3Specs'], estimate: true,
    tagline: 'The lowest-priced new Tesla', feeNote: 'Before $1,640 destination and order fees',
    trims: [
      { id: 'std', name: 'Rear-Wheel Drive', price: 36990, range: 321, zero60: 5.8, drive: 'RWD' },
      { id: 'prwd', name: 'Premium Rear-Wheel Drive', price: 42490, range: 363, zero60: 4.9, drive: 'RWD' },
      { id: 'pawd', name: 'Premium All-Wheel Drive', price: 47490, range: 346, zero60: 4.2, drive: 'AWD' },
      { id: 'perf', name: 'Performance', price: 54990, range: 309, zero60: 2.9, drive: 'AWD' },
    ],
    insurance: 357,
  },
  modelY: {
    name: 'Model Y', type: 'crossover', body: 'Midsize SUV', seats: 5, src: ['modelY'], estimate: true,
    tagline: 'Room for friends, family and gear', feeNote: 'Before $1,640 destination and order fees',
    trims: [
      { id: 'rwd', name: 'Rear-Wheel Drive', price: 39990, range: 348, zero60: 6.8, drive: 'RWD' },
      { id: 'prwd', name: 'Premium Rear-Wheel Drive', price: 45990, range: 355, zero60: 5.4, drive: 'RWD' },
      { id: 'pawd', name: 'Premium All-Wheel Drive', price: 49990, range: 327, zero60: 4.3, drive: 'AWD' },
      { id: 'perf', name: 'Performance', price: 57990, range: null, zero60: null, drive: 'AWD' },
      { id: 'yl', name: 'Model Y L Premium (6 seats)', price: 61990, range: null, zero60: null, drive: 'AWD', seats: 6 },
    ],
    insurance: 332,
  },
  cybertruck: {
    name: 'Cybertruck', type: 'pickup', body: 'Pickup truck', seats: 5, src: ['cybertruck', 'cybertruckSpecs', 'cybertruckEnd'],
    tagline: 'Production ends around mid-2027', feeNote: 'Before destination fee',
    trims: [
      { id: 'awd', name: 'Dual Motor All-Wheel Drive', price: 74990, range: 325, zero60: null, drive: 'AWD' },
      { id: 'pawd', name: 'Premium All-Wheel Drive', price: 84990, range: 325, zero60: null, drive: 'AWD' },
      { id: 'beast', name: 'Cyberbeast', price: 99990, range: 320, zero60: null, drive: 'AWD' },
    ],
  },
  modelS: {
    name: 'Model S', type: 'bigsedan', body: 'Large sedan', seats: 5, src: ['modelSX'], discontinued: true,
    tagline: 'Discontinued: remaining cars only', feeNote: 'Price includes destination',
    trims: [
      { id: 'awd', name: 'All-Wheel Drive', price: 111380, incl: true, range: 410, zero60: 3.1, drive: 'AWD' },
      { id: 'plaid', name: 'Plaid', price: 126380, incl: true, range: 368, zero60: 1.99, drive: 'AWD' },
    ],
  },
  modelX: {
    name: 'Model X', type: 'suv', body: 'Large SUV', seats: 7, src: ['modelSX'], discontinued: true,
    tagline: 'Discontinued: remaining cars only', feeNote: 'Price includes destination',
    trims: [
      { id: 'awd', name: 'All-Wheel Drive', price: 116380, incl: true, range: 352, zero60: 3.8, drive: 'AWD', seats: 7 },
      { id: 'plaid', name: 'Plaid', price: 131380, incl: true, range: 335, zero60: 2.5, drive: 'AWD', seats: 6 },
    ],
  },
};

// Monthly cost assumptions (all sourced).
FC.ASSUME = {
  aprNew: 6.35,       // Experian Q2 2026 average, new cars
  homeRate: 0.18,     // EIA 2026 average, $ per kWh
  kwhPer100: 24,      // Cars.com: Model 3 and Model Y RWD, 18-inch wheels
  gasPrice: 4.02,     // AAA, Nov 8, 2026
  gasMpg: 30,
  superMin: 0.396, superMax: 0.569, // InsideEVs/Paren Q3 2026, member and non-member averages
};

FC.money = (n, d = 0) => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
FC.fromPrice = (m) => Math.min(...m.trims.map((t) => t.price));
FC.maxRange = (m) => Math.max(...m.trims.map((t) => t.range || 0));
