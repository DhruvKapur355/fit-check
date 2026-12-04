// =====================================================================
//  FIT CHECK - Dialogflow ES agent definition (the rule-based brain)
// =====================================================================
// Every reply below is hard-coded. Dialogflow only decides WHICH intent
// matches; the words come from this file. The Fit Check is a decision tree
// built with Dialogflow input/output contexts: up to four questions
// (where the car sleeps, a Supercharger nearby, who rides along, monthly
// budget) leading to Good fit, Good fit if..., or Not yet.
//
//   npm run build:agent   -> writes dialogflow-agent/ and FitCheck-Dialogflow-ES.zip
//
// Facts checked November 2026. Sources are listed below and are also used
// by the optional AI polish to verify answers.
// =====================================================================

export const AGENT = {
  displayName: 'FitCheck',
  description: 'Fit Check: a rule-based assistant (student prototype, not Tesla) that tells first-time car buyers honestly whether a Tesla fits their life, which one, and what it would cost each month.',
  timezone: 'America/Indiana/Indianapolis',
};

// ---------------------------------------------------------------- sources
export const SOURCES = {
  dot: {
    title: 'Charger Types and Speeds - U.S. Department of Transportation',
    url: 'https://www.transportation.gov/rural/ev/toolkit/ev-basics/charging-speeds',
    excerpt: 'Level 1 (120 V AC, home) adds about 2-5 miles of range per hour of charging. Level 2 (208-240 V AC; home, workplace and public) adds about 10-20 miles per hour. DC fast charging (public) adds about 180-240 miles per hour and reaches 80% in about 20 minutes to 1 hour.',
  },
  feg: {
    title: 'Charging Your Plug-in Electric Car - FuelEconomy.gov',
    url: 'https://fueleconomy.gov/feg/charging.shtml',
    excerpt: 'A Level 2 home charging unit generally costs about $400 to $1,000 plus installation, which varies with the electrician, the job and permits. Some public chargers are free; others charge per session, per kWh, by time, or by subscription, and rates vary by region and network.',
  },
  afdcHome: {
    title: 'Charging Electric Vehicles at Home - U.S. Department of Energy AFDC',
    url: 'https://afdc.energy.gov/fuels/electricity-charging-home',
    excerpt: 'Most EV drivers charge overnight at home with Level 1 or Level 2 equipment. Example: if electricity costs 10.7 cents per kWh and the vehicle uses 27 kWh to travel 100 miles, the cost is about $0.03 per mile.',
  },
  aaa: {
    title: 'AAA study: EVs lose range in cold and hot weather (2026) - InsideEVs',
    url: 'https://insideevs.com/news/794917/ev-hybrid-efficiency-range-drop-cold/',
    excerpt: 'In AAA testing at a constant 20°F with climate control at 72°F, the three EVs tested (including a 2025 Tesla Model Y) averaged a 35.6% efficiency drop and a 39% loss in calculated range. Driving an EV 1,000 miles cost about $55.64 at moderate temperatures and $87.75 at 20°F at home charging rates.',
  },
  taxCredit: {
    title: 'How the EV Tax Credit Works - Kiplinger',
    url: 'https://www.kiplinger.com/taxes/ev-tax-credit-gets-complicated',
    excerpt: 'The federal clean-vehicle tax credit, worth up to $7,500 for new EVs and $4,000 for used EVs, expired for vehicles purchased or leased after September 30, 2025.',
  },
  chargerCredit: {
    title: 'Federal EV Tax Credits Have Ended - EVlife',
    url: 'https://help.evlife.co/en/articles/8500995-federal-ev-tax-credits-have-ended-as-of-september-30-2025',
    excerpt: 'Federal tax credits for new and used EVs ended September 30, 2025. The federal credit for home EV charging equipment remained available only through June 30, 2026.',
  },
  prices: {
    title: 'Tesla Model 3 and Model Y Standard prices - Deseret News',
    url: 'https://www.deseret.com/business/2025/10/08/elon-musk-donald-trump-tesla-electric-vehicle-price-cuts-tax-credit-ev',
    excerpt: 'Tesla launched the Model Y Standard at $39,990, $5,000 less than the Model Y Premium ($44,990), and the Model 3 Standard at $36,990, $5,500 less than the Model 3 Premium ($42,490).',
  },
  pricesWithFees: {
    title: 'Standard Model Y and Model 3: all the features Tesla cut - InsideEVs',
    url: 'https://insideevs.com/news/775109/tesla-model-y-standard-model-3-standard-gutted-features/',
    excerpt: 'The Model 3 Standard costs $38,630 including fees, $5,500 less than the next trim, the Premium Rear-Wheel Drive. It is one of the cheapest new Tesla models ever.',
  },
  range: {
    title: "Tesla's new Standard models - Kelley Blue Book",
    url: 'https://www.kbb.com/car-news/teslas-new-standard-models-lower-prices-fewer-features',
    excerpt: 'The Model Y Standard achieves up to 321 miles of range, down from 357 in the Premium. The Model 3 Standard also travels up to 321 miles, down from 363 in the Premium version.',
  },
  standardCuts: {
    title: 'Tesla Model 3 and Model Y Standard - Carscoops',
    url: 'https://www.carscoops.com/?p=3296153',
    excerpt: 'Tesla introduced Standard trims of the Model 3 and Model Y; Autosteer and AM/FM radio are gone and shock absorbers are downgraded. The former Long Range models were renamed Premium.',
  },
  warranty: {
    title: 'Vehicle Warranty - Tesla',
    url: 'https://www.tesla.com/support/vehicle-warranty-M3',
    excerpt: 'Battery and Drive Unit Limited Warranty: Model 3 RWD, Model Y RWD and Model Y AWD are covered for 8 years or 100,000 miles; Model 3 and Model Y Premium and Performance trims for 8 years or 120,000 miles, with minimum 70% retention of battery capacity over the warranty period.',
  },
  usedWarranty: {
    title: 'Used Vehicle Limited Warranty - Tesla',
    url: 'https://digitalassets.tesla.com/tesla-contents/image/upload/tesla-used-vehicle-limited-warranty-en-us.pdf',
    excerpt: 'Tesla used vehicles are covered by the Used Vehicle Limited Warranty for 1 year or 10,000 miles, starting when the original 4-year/50,000-mile Basic Vehicle Limited Warranty expires, or at delivery if it has already expired.',
  },
  maintenance: {
    title: 'Quick Facts About Tesla Maintenance - Kelley Blue Book',
    url: 'https://www.kbb.com/car-advice/maintaining-your-tesla',
    excerpt: 'Replace the cabin air filter every 2 years (Model 3, Model Y), rotate tires every 6,250 miles, and test brake fluid every 4 years. Tesla mobile service can come to where the car is parked for routine maintenance.',
  },
  demoDrive: {
    title: 'Demo Drive - Tesla Support',
    url: 'https://www.tesla.com/support/test-drive',
    excerpt: 'Schedule a demo drive online. Standard demo drives of Model 3 and Model Y require age 18 and a valid license; overnight and self-serve demo drives require age 21. Arrive about 10 minutes early, and the email used to book must match your Tesla app login. When using FSD (Supervised), drivers must remain attentive.',
  },
  insurance: {
    title: 'EV Insurance Discounts - AutoInsurance.com',
    url: 'https://www.autoinsurance.com/articles/ev-insurance-discounts',
    excerpt: 'Common discounts for EV drivers include bundling, good driver, new vehicle, and good student. Good student discounts are available from most insurers for full-time students with a good academic record, usually at least a B average.',
  },
  insuranceTesla: {
    title: 'How much does electric car insurance cost - CarInsurance.com',
    url: 'https://carinsurance.com/how-much-does-electric-car-insurance-cost',
    excerpt: 'The cost to insure Tesla vehicles is higher than for other EVs or hybrids. Major carriers offer EV insurance, and discounts for good drivers, safe vehicles and students apply regardless of fuel type.',
  },
};

// New sources added in the November 2026 rebuild (monthly cost cards, glossary, charging away from home)
Object.assign(SOURCES, {
  cybertruck: {
    title: 'Tesla raises Cybertruck prices again in the US (August 2026) - electrive',
    url: 'https://electrive.com/2026/08/26/tesla-raises-cybertruck-prices-again-in-the-us',
    excerpt: 'In August 2026 Tesla raised the Cybertruck Dual-Motor AWD from $69,990 to $74,990 and the Premium AWD from $79,990 to $84,990. The range-topping Cyberbeast stayed at $99,990.',
  },
  cybertruckSpecs: {
    title: '2026 Tesla Cybertruck pricing and range - Cars.com',
    url: 'https://www.cars.com/research/tesla-cybertruck-2026/',
    excerpt: 'The 2026 Cybertruck comes in three trims: Dual Motor All-Wheel Drive and Premium All-Wheel Drive, each with 325 miles of range, and the Cyberbeast with 320 miles.',
  },
  cybertruckEnd: {
    title: 'Tesla to refund many Cybertruck deposits (November 2026) - Reuters via NST',
    url: 'https://www.nst.com.my/amp/news-cars-bikes-trucks/2026/11/1574002/tesla-refund-many-cybertruck-deposits-demand-exceeds',
    excerpt: 'In November 2026 Tesla said it will wind down Cybertruck production at its Texas factory around mid-2027 to make room for Cybercab production, and will refund deposits for many customers whose orders cannot be built before the line closes.',
  },
  modelSX: {
    title: 'Discontinued Tesla Model S and Model X now more expensive - Cars.com',
    url: 'https://www.cars.com/articles/discontinued-tesla-model-s-model-x-now-significantly-more-expensive-523441/',
    excerpt: 'The Model S and Model X have been discontinued, and the remaining cars cost $15,000 more. Prices include destination. Model S: $111,380, 410 miles, 0-60 mph in 3.1 seconds; Model S Plaid: $126,380, 368 miles, 1.99 seconds. Model X: $116,380, 352 miles, 3.8 seconds, seats 7; Model X Plaid: $131,380, 335 miles, 2.5 seconds, seats 6.',
  },
  modelY: {
    title: 'Tesla Model Y US lineup, November 2026 - Electrek',
    url: 'https://electrek.co/2026/11/13/tesla-kills-41990-model-y-awd-configurator/',
    excerpt: "As of November 13, 2026, Tesla's US Model Y lineup (prices before destination fee): Model Y Rear-Wheel Drive $39,990, 348 miles EPA range, 0-60 mph in 6.8 seconds; Premium Rear-Wheel Drive $45,990, 355 miles, 5.4 seconds; Premium All-Wheel Drive $49,990, 327 miles, 4.3 seconds; Performance $57,990; Model Y L Premium (six seats) $61,990. The $41,990 base all-wheel-drive Model Y was removed.",
  },
  usedM3: {
    title: 'Used Tesla Model 3 prices, November 2026 - CarWhere',
    url: 'https://www.carwhere.com/used-car-prices/tesla/model-3',
    excerpt: 'The median asking price for a used Tesla Model 3 is $26,495, and the middle half of listings sit between $21,858 and $31,280 (US dealer listings, November 2026).',
  },
  usedMY: {
    title: 'Tesla Model Y market, August 2026 - CarWhere',
    url: 'https://www.carwhere.com/market/tesla/model-y',
    excerpt: 'As of August 2026, the median advertised asking price for a used Tesla Model Y is $32,588 across 7,321 U.S. dealer listings.',
  },
  loanRates: {
    title: 'Auto Loan Rates and Financing for 2026 - Experian',
    url: 'https://www.experian.com/blogs/ask-experian/auto-loan-rates-financing/',
    excerpt: 'The average car loan interest rate is 6.35% for new cars and 11.19% for used cars (Experian, Q2 2026). The average monthly payment for a new vehicle lease was $148 less than the average new vehicle loan payment in Q2 2026.',
  },
  insuranceAvg: {
    title: 'Tesla Car Insurance Quotes in 2026 - Compare.com',
    url: 'https://www.compare.com/electric-cars/guides/tesla-roadside-assistance',
    excerpt: 'Average Tesla Model 3 full-coverage premium: $357 per month. Average Tesla Model Y full-coverage premium: $332 per month.',
  },
  insuranceCom: {
    title: 'Best car insurance for a Tesla - Insurance.com',
    url: 'https://www.insurance.com/auto-insurance/tesla-insurance/best-car-insurance-for-tesla/',
    excerpt: 'Tesla Model 3 insurance costs an average of $323 per month; Tesla Model Y insurance averages $320 per month.',
  },
  electricity: {
    title: 'Customers should not expect electric bill relief in 2026 - Utility Dive (EIA)',
    url: 'https://www.utilitydive.com/news/customers-should-not-expect-electric-bill-relief-in-2026-the-cake-is-bake/810450/',
    excerpt: 'The Energy Information Administration puts the national average residential price per kilowatt hour in 2026 at 18 cents.',
  },
  gas: {
    title: 'AAA national average gas price, November 2026 - AAA',
    url: 'https://gasprices.aaa.com/',
    excerpt: 'The AAA national average for a gallon of regular gasoline was about $4.02 on November 8, 2026.',
  },
  superchargerPrice: {
    title: 'Tesla Supercharging prices have jumped 15% in a year - InsideEVs',
    url: 'https://insideevs.com/news/811797/tesla-supercharging-prices-increase-2026/',
    excerpt: 'Tesla charges non-members an average of $0.569 per kWh at Superchargers; members pay an average of $0.396 per kWh (Paren data, Q3 2026).',
  },
  efficiency: {
    title: 'Top 10 most efficient electric cars - Cars.com',
    url: 'https://www.cars.com/articles/top-10-most-efficient-electric-cars-447501',
    excerpt: 'The 2026 Tesla Model 3 Rear-Wheel Drive and 2026 Tesla Model Y Rear-Wheel Drive with 18-inch wheels both use 24 kWh per 100 miles; range for the Model 3 version is 321 miles.',
  },
});

// ---------------------------------------------------------------- helpers
const START = 'Start the Fit Check';
const MENU_CHIPS = [START, 'Learn the EV basics first', 'Talk to a person'];
const MORE_CHIPS = [START, 'What will it cost each month?', 'Compare models', 'Talk to a person'];

const QUIZ_CONTEXTS = [
  'quiz-q1', 'quiz-q1b', 'quiz-q2-home', 'quiz-q2-fast',
  'quiz-q3-home-m3', 'quiz-q3-home-my', 'quiz-q3-fast-m3', 'quiz-q3-fast-my',
];
const clearOthers = (keep = []) => QUIZ_CONTEXTS.filter((c) => !keep.includes(c)).map((name) => ({ name, lifespan: 0 }));

function faq(name, phrases, messages, { suggestions = [], sources = [], action = '' } = {}) {
  return { name, phrases, messages: [].concat(messages), suggestions, sources, action, inputContexts: [], outputContexts: [] };
}

// ---------------------------------------------------------------- general intents
const general = [
  {
    name: 'Default Welcome Intent',
    action: 'input.welcome',
    events: ['WELCOME'],
    phrases: ['hi', 'hello', 'hey', 'hey there', 'hi fit check', 'good morning', 'good evening', "what's up", 'yo', 'start', 'get started', 'hello, I need help buying a car', 'hi, I want an electric car'],
    messages: [
      "Hi! I'm Fit Check, a student prototype (not Tesla). I help first-time buyers find out, honestly, whether a Tesla fits their life, which one, and what it would cost each month.",
      'How do you want to start?',
    ],
    suggestions: MENU_CHIPS,
    polish: false,
    inputContexts: [],
    outputContexts: clearOthers(),
  },
  {
    name: 'Default Fallback Intent',
    action: 'input.unknown',
    fallback: true,
    phrases: [],
    messages: [
      "Sorry, I didn't catch that. I work best with buttons or short questions about cost, charging, range, models, buying used, insurance or test drives. You can also tap a word in the glossary.",
    ],
    suggestions: [START, 'Learn the EV basics first', 'Glossary', 'Talk to a person'],
    polish: false,
    inputContexts: [],
    outputContexts: [],
  },
  faq('menu.help', ['menu', 'help', 'main menu', 'what can you do', 'what can I ask you', 'options', 'show me the options', 'topics', 'how does this work', 'what are you', 'list topics'], [
    'Here is what I can help with:\n- The Fit Check: up to four questions, one honest answer and a monthly cost\n- EV basics and a plain-English glossary\n- Monthly cost, charging at home and away, range and winter driving',
    '- Model 3 vs. Model Y, buying used and a used-Tesla checklist\n- Insurance, financing, maintenance, test drives and ordering\n- A real person whenever you want one\nWhat do you want to start with?',
  ], { suggestions: MENU_CHIPS }),
  faq('smalltalk.thanks_bye', ['thanks', 'thank you', 'thanks so much', 'that helps', 'bye', 'goodbye', 'see you', "that's all", "I'm done", 'cool thanks', 'appreciate it', 'perfect, thanks'], [
    'Anytime! Good luck with your first car. Type "menu" whenever you want to pick things back up.',
  ]),
  faq('human.handoff', ['talk to a person', 'talk to a human', 'real person', 'can I speak to someone', 'customer service', 'contact Tesla', 'I want to talk to an agent', 'speak to a representative', 'call someone', 'are you a bot', 'talk to an advisor'], [
    "Fit Check is a student prototype, not Tesla, so I can't put you through to someone myself. For a real person, a Tesla Advisor can help through tesla.com/support, or you can book a demo drive and ask your questions in person.",
  ], { suggestions: ['Book a test drive', START, 'menu'] }),
];

// ---------------------------------------------------------------- EV basics and glossary
const GLOSSARY_CHIPS = ['kWh', 'Range (EPA)', 'Level 2 charger', 'Supercharger', 'APR', 'Lease'];
const basics = [
  faq('ev.basics', ['learn the EV basics first', 'EV basics', 'teach me about electric cars', 'how do electric cars work', "I'm new to EVs", 'explain EVs to me', 'beginner guide', 'what should I know about EVs', 'basics'], [
    'Three things to know first:\n1. Charging: most owners charge at home overnight. A regular outlet adds about 2-5 miles of range per hour; a 240-volt charger adds about 10-20.\n2. Range: the base Model 3 is EPA-rated at up to 321 miles and the base Model Y at up to 348, and cold weather can cut that by over a third.\n3. Cost: think monthly, with payment, charging and insurance together.',
    'If a word sounds like jargon, tap the glossary. When you are ready, start the Fit Check.',
  ], { suggestions: ['Glossary', START, 'Charging at home', 'Compare models'], sources: ['dot', 'range', 'modelY', 'aaa'] }),
  faq('glossary.menu', ['glossary', 'what does that word mean', 'explain a word', 'jargon', 'I do not understand the terms', 'define a term', 'word list', 'what do these words mean'], [
    'Tap a word and I will explain it in plain English.',
  ], { suggestions: GLOSSARY_CHIPS }),
  faq('glossary.kwh', ['kWh', 'what is a kWh', 'what does kWh mean', 'kilowatt hour', 'kilowatt-hour', 'what is a kilowatt hour', 'kWh per 100 miles'], [
    'A kWh (kilowatt-hour) is a unit of energy, like a gallon for electricity. A 2026 Model 3 or Model Y Standard uses about 24 kWh to drive 100 miles. At the 2026 average home price of about 18 cents per kWh, 100 miles costs about $4.30.',
  ], { suggestions: ['Glossary', 'What will it cost each month?'], sources: ['efficiency', 'electricity'] }),
  faq('glossary.range', ['Range (EPA)', 'what is EPA range', 'what does range mean', 'EPA rating', 'what is range', 'is the EPA range real', 'WLTP'], [
    'Range is how far a full battery goes. The EPA rating is the official U.S. test number: up to 321 miles for the base Model 3 and 348 for the base Model Y. Real range is lower at highway speeds and in the cold.',
  ], { suggestions: ['Glossary', 'Winter range'], sources: ['range', 'modelY', 'aaa'] }),
  faq('glossary.level2', ['Level 2 charger', 'what is Level 2', 'what is Level 1', 'what is a Level 2 charger', 'difference between Level 1 and Level 2', '240 volt charger', 'wall charger'], [
    'A Level 2 charger runs on 240 volts, like a dryer outlet, and adds about 10-20 miles of range per hour. A regular 120-volt outlet (Level 1) adds about 2-5. A home Level 2 unit usually costs about $400 to $1,000 plus installation.',
  ], { suggestions: ['Glossary', 'Charging at home'], sources: ['dot', 'feg'] }),
  faq('glossary.supercharger', ['Supercharger', 'what is a Supercharger', 'what does Supercharger mean', 'fast charger', 'DC fast charging', 'how much does a Supercharger cost'], [
    "A Supercharger is Tesla's fast charger. DC fast charging adds roughly 180-240 miles of range per hour. It costs more than charging at home: about 40 to 57 cents per kWh on average in 2026, depending on the rate plan, versus about 18 cents at home.",
  ], { suggestions: ['Glossary', 'Road trips'], sources: ['dot', 'superchargerPrice', 'electricity'] }),
  faq('glossary.apr', ['APR', 'what is APR', 'what does APR mean', 'interest rate', 'what interest rate will I get', 'annual percentage rate'], [
    'APR (annual percentage rate) is the yearly cost of a loan, including fees. In 2026 the average was about 6.35% for new-car loans and 11.19% for used, and a lower credit score means a higher APR.',
  ], { suggestions: ['Glossary', 'Financing with no credit'], sources: ['loanRates'] }),
  faq('glossary.lease', ['Lease', 'what is a lease', 'what does leasing mean', 'how does leasing work', 'lease vs buy', 'leasing'], [
    "A lease is a long rental: you pay each month to use a new car for a set time and mileage, then give it back. In 2026 the average new-car lease payment was $148 a month below the average new-car loan payment, but you don't own the car and extra miles cost money.",
  ], { suggestions: ['Glossary', 'Financing with no credit'], sources: ['loanRates'] }),
];

// ---------------------------------------------------------------- customer-journey FAQ
const journey = [
  faq('ev.why', ['should I get an EV', 'why buy an electric car', 'is an electric car worth it', 'pros and cons of EVs', 'does an electric car make sense for me', 'why should I go electric', 'is a Tesla worth it', 'benefits of an electric car', 'downsides of electric cars', 'EV vs gas car', 'should I buy electric or gas'], [
    "Here's the honest version.\nPros: charging at home costs far less per mile than gas, there are no oil changes, and EVs are quick and quiet.\nCons: the upfront price is higher than a cheap used gas car, insurance often costs more, and cold weather cuts range.",
    'The biggest deciding factor is whether you can plug in where you live. The Fit Check tells you in up to four questions.',
  ], { suggestions: [START, 'What will it cost each month?'], sources: ['afdcHome', 'insuranceTesla', 'aaa'] }),

  faq('cost.monthly', ['what will it cost each month', 'monthly cost', 'how much per month', 'total cost per month', 'what is the monthly payment', 'how much will a Tesla cost me a month', 'all in cost', 'cost per month with insurance', 'monthly budget'], [
    'Fit Check turns a Tesla into one monthly figure: payment, charging and insurance. Examples for 1,000 miles a month with home charging: a new Model 3 Standard is about $1,045-1,085 a month, and a used Model 3 about $885-925. A 30-mpg gas car uses about $135 a month in gas alone.',
    'These assume 10% down and a 60-month loan at 2026 average rates, before sales tax. Take the Fit Check to get the card for your own situation.',
  ], { suggestions: [START, 'Insurance tips', 'Glossary'], sources: ['pricesWithFees', 'usedM3', 'loanRates', 'insuranceAvg', 'electricity', 'gas', 'efficiency'] }),

  faq('cost.overview', ['how much does a Tesla cost', 'how much is a Tesla', 'price of a Model 3', 'how expensive is an EV', 'what is the cheapest Tesla', 'can I afford a Tesla', 'Tesla price', 'cost of an electric car', 'how much is a Model Y', 'cheapest electric car', 'is a Tesla affordable', 'what does an EV cost'], [
    "For the 2026 model year, Tesla's cheapest new cars are the Standard trims. The Model 3 Standard launched at $36,990 and the Model Y Standard at $39,990, before fees. With fees, the Model 3 Standard came to about $38,630. Prices change often, so check tesla.com for today's number.",
    'Used is cheaper: the median used Model 3 listing was $26,495 in November 2026. Want to see it as a monthly cost?',
  ], { suggestions: ['What will it cost each month?', 'Buying a used Tesla', 'Is there a tax credit?'], sources: ['prices', 'pricesWithFees', 'usedM3'] }),

  faq('cost.tax_credit', ['is there a tax credit', 'EV tax credit', 'can I get $7,500 back', 'federal tax credit for electric cars', 'are there any rebates', 'EV incentives', 'used EV tax credit', 'government incentive for EVs', 'do I get money back for buying an EV', 'tax credit for home charger'], [
    "Unfortunately, no. The federal EV tax credit (up to $7,500 new, $4,000 used) ended for cars bought after September 30, 2025, and the federal credit for home chargers ran only through June 30, 2026.",
    "Some states, cities and electric utilities still offer their own rebates, so check with your utility and the Department of Energy's incentive search at afdc.energy.gov/laws before you buy.",
  ], { suggestions: ['What will it cost each month?', 'Charging vs. gas cost'], sources: ['taxCredit', 'chargerCredit'] }),

  faq('cost.charging_vs_gas', ['is charging cheaper than gas', 'how much does it cost to charge', 'charging vs gas cost', 'how much will I save on gas', 'cost per mile of an EV', 'electricity cost to charge a Tesla', 'is it cheaper to run an EV', 'how much does charging add to my electric bill', 'fuel savings', 'how much does a full charge cost'], [
    'At home, yes. At the 2026 average of about 18 cents per kWh, 1,000 miles in a Model 3 costs about $45. The same miles in a 30-mpg gas car cost about $135 at early-November 2026 gas prices.',
    'Superchargers cost about 40 to 57 cents per kWh, so charging only there costs about as much as gas. Where you charge decides the savings.',
  ], { suggestions: ['Charging at home', 'Charging away from home', START], sources: ['electricity', 'gas', 'superchargerPrice', 'efficiency'] }),

  faq('charging.basics', ['charging at home', 'where would I charge', 'how does charging work', 'how do I charge an EV', 'what are Level 1 and Level 2', 'how long does it take to charge', 'charging speeds', 'can I plug into a normal outlet', 'do I need a special charger', 'how fast does a Tesla charge', 'charging options'], [
    'There are three ways to charge (U.S. DOT figures):\n- Level 1, a regular 120V outlet: about 2-5 miles of range per hour. Slow, but overnight it covers a normal commute.\n- Level 2, a 240V charger (like a dryer outlet): about 10-20 miles per hour.\n- DC fast charging, like Tesla Superchargers: about 180-240 miles per hour, for trips.',
    'A home Level 2 unit usually costs about $400 to $1,000 plus installation. Do you have a place to plug in where you park at night?',
  ], { suggestions: ['No plug where I live', 'Charging away from home', START], sources: ['dot', 'feg'] }),

  faq('charging.no_home', ['no plug where I live', 'no home charging', 'No home charging?', 'I live in an apartment', "I don't have a garage", 'can I own an EV without home charging', 'no place to charge at home', 'apartment charging', 'how do I charge if I rent', 'street parking only', 'my landlord does not have chargers', 'I rent with no parking'], [
    "You can own an EV without a garage, but it takes planning:\n1. Ask your landlord if there's an outlet or charger you can use. Even a regular 120V outlet helps.\n2. Look for chargers at work or school.\n3. Use public Level 2 chargers while you shop or work out.\n4. Use Superchargers for quick top-ups, but they cost about as much as gas.",
    'The Fit Check asks about this first, because it decides most of the answer.',
  ], { suggestions: [START, 'Charging away from home'], sources: ['dot', 'superchargerPrice'] }),

  faq('charging.away_from_home', ['charging away from home', 'can I charge at work', 'public chargers', 'where can I charge besides home', 'charging stations near me', 'workplace charging', 'public charging cost', 'charging on campus', 'does my office have chargers', 'where are the chargers'], [
    'Away from home you have three options:\n- Work or campus chargers: often Level 2, sometimes free or cheap. Ask your employer or parking office.\n- Public Level 2 chargers at stores and garages: good while you shop or work.\n- Superchargers: fastest, but about 40 to 57 cents per kWh on average in 2026, two to three times the home average of about 18 cents.',
    'To see what is near you, use the station locator at afdc.energy.gov/stations or the map in the Tesla app.',
  ], { suggestions: ['Road trips', START], sources: ['superchargerPrice', 'electricity', 'dot'] }),

  faq('charging.road_trip', ['road trips', 'road trip', 'can I drive home on weekends', 'long distance driving', 'how do road trips work in a Tesla', 'driving to another state', 'charging on the highway', 'can I drive 300 miles', 'weekend trips', 'driving to the mountains'], [
    "Road trips are where Tesla's Supercharger network helps. DC fast charging adds roughly 180-240 miles of range per hour, and the U.S. DOT puts a fast charge to 80% at about 20 minutes to an hour. Tesla's navigation can plan charging stops along your route.",
    'Tips: leave with a full charge from home, plan an extra stop in winter, and expect to pay more per mile than at home.',
  ], { suggestions: ['How far can I drive?', 'Winter range'], sources: ['dot', 'superchargerPrice'] }),

  faq('range.basics', ['range and battery', 'how far can I drive', 'how far can I drive on one charge', 'what is the range', 'range of a Model 3', 'how many miles per charge', 'range of a Model Y', 'will I run out of battery', 'range anxiety', 'miles on a full charge'], [
    'The base Model 3 is EPA-rated at up to 321 miles and, as of November 2026, the base Model Y at up to 348. Premium versions go further: up to 363 miles for the Model 3 and 355 for the Model Y Premium Rear-Wheel Drive.',
    'Most people drive far less than that in a day, so range mostly matters for road trips and cold weather.',
  ], { suggestions: ['Winter range', 'Battery warranty', 'Compare models'], sources: ['range', 'modelY'] }),

  faq('range.winter', ['winter range', 'does cold weather affect range', 'how do EVs do in winter', 'snow and electric cars', 'range in the cold', 'does the battery drain in winter', 'cold weather', 'EVs in snow', 'winter driving tips'], [
    "Cold weather is the biggest range hit. In AAA's 2026 testing at 20°F with the heat set to 72°F, the EVs tested lost about 39% of their range on average. A car rated for 321 miles might go roughly 200 in a deep freeze.",
    'Tips: warm the car up while it is still plugged in, use seat heaters instead of blasting cabin heat, and keep a bigger buffer on winter trips.',
  ], { suggestions: ['Road trips', START], sources: ['aaa', 'range'] }),

  faq('models.compare', ['compare models', 'Model 3 vs Model Y', 'which Tesla should I get', 'difference between Model 3 and Model Y', 'Model 3 or Model Y', 'which model is best for me', 'compare Tesla models', 'what is the Standard trim', 'Standard vs Premium', 'tell me about the Model 3', 'tell me about the Model Y'], [
    'Model 3 vs. Model Y (base prices before fees, November 2026):\n- Model 3 Standard: sedan, $36,990, up to 321 miles. The cheapest new Tesla.\n- Model Y: small SUV, $39,990, up to 348 miles. More room for friends, family or gear.\n- Premium trims cost $5,500 to $6,000 more and add range and features.',
    'The Fit Check picks between them by asking who usually rides with you.',
  ], { suggestions: [START, 'Buying a used Tesla', 'What will it cost each month?'], sources: ['prices', 'modelY', 'range'] }),

  faq('models.cybertruck', ['tell me about the Cybertruck', 'is the Cybertruck still being made', 'how much is a Cybertruck', 'Cybertruck price', 'should I get a Cybertruck', 'is the Cybertruck discontinued', 'Cybertruck range', 'what about the Cybertruck', 'Cyberbeast'], [
    'Cybertruck (prices before fees, August 2026): Dual Motor All-Wheel Drive $74,990, Premium All-Wheel Drive $84,990 and Cyberbeast $99,990, with up to 325 miles of range.',
    'In November 2026 Tesla said it will wind down Cybertruck production around mid-2027, and many deposits will be refunded. For most first-time buyers a Model 3 or Model Y costs far less.',
  ], { suggestions: [START, 'Compare models', 'What will it cost each month?'], sources: ['cybertruck', 'cybertruckSpecs', 'cybertruckEnd'] }),

  faq('models.s_x', ['tell me about the Model S', 'tell me about the Model X', 'is the Model S still sold', 'is the Model X still sold', 'Model S price', 'Model X price', 'is the Model S discontinued', 'is the Model X discontinued', 'what about the Model X', 'Model S Plaid', 'Model X Plaid', 'seven seat Tesla'], [
    'The Model S and Model X have been discontinued, and the remaining cars cost $15,000 more. Prices including destination: Model S from $111,380 (410 miles) and Model X from $116,380 (352 miles, seats 7).',
    'For a first car, a Model 3 or Model Y costs far less each month. The Fit Check can tell you which one fits.',
  ], { suggestions: [START, 'Compare models', 'What will it cost each month?'], sources: ['modelSX'] }),

  faq('buy.used', ['buying a used Tesla', 'should I buy used', 'used Tesla', 'used Model 3', 'is a used EV a good idea', 'where can I buy a used Tesla', 'certified pre-owned Tesla', 'used electric car', 'used Tesla warranty', 'used Model Y'], [
    'Used is the best value for many first-time buyers. In 2026 the median used listing was $26,495 for a Model 3 (November) and $32,588 for a Model Y (August). Tesla also sells used cars on tesla.com.',
    'Buy from Tesla and you get what is left of the original 4-year/50,000-mile basic warranty, then a 1-year/10,000-mile used vehicle warranty. The 8-year battery and drive unit warranty stays with the car.',
  ], { suggestions: ['Used-Tesla checklist', 'Battery warranty', 'What will it cost each month?'], sources: ['usedM3', 'usedMY', 'usedWarranty', 'warranty'] }),

  faq('used.checklist', ['used-Tesla checklist', 'used Tesla checklist', 'what should I check on a used Tesla', 'what to inspect on a used EV', 'how do I check a used Tesla', 'hidden defects', 'tampered odometer', 'checklist for buying used', 'what to look for in a used Tesla'], [
    'Used-Tesla checklist:\n1. Battery warranty left: 8 years, up to 100,000 or 120,000 miles depending on trim.\n2. Battery health: compare the range shown at full charge with the original rating.\n3. History report: check accidents, title problems and odometer records.\n4. Tires and suspension: look for uneven wear or curb damage.\n5. Test drive it, and try a fast charge if you can.',
    'Fit Check gives a checklist only. It cannot judge one specific car, so for a big purchase consider an independent inspection.',
  ], { suggestions: ['Battery warranty', 'Buying a used Tesla', 'Talk to a person'], sources: ['warranty', 'usedWarranty'] }),

  faq('battery.warranty', ['battery warranty', 'how long does the battery last', 'battery degradation', 'what if the battery dies', 'Tesla warranty', 'is the battery covered', 'battery replacement', 'how many years is the battery warranty', 'does the battery wear out', 'drive unit warranty'], [
    "Tesla's battery and drive unit warranty lasts 8 years. The mileage limit is 100,000 miles for the Model 3 RWD (including the Standard) and the Model Y RWD and AWD, and 120,000 miles for Premium and Performance trims.",
    'Tesla guarantees at least 70% of battery capacity over that period, and the coverage stays with the car if you buy used.',
  ], { suggestions: ['Used-Tesla checklist', 'Maintenance'], sources: ['warranty'] }),

  faq('insurance.tips', ['insurance tips', 'how much is insurance for a Tesla', 'is EV insurance expensive', 'insurance for young drivers', 'how do I lower my insurance', 'car insurance', 'student insurance discount', 'is a Tesla expensive to insure', 'good student discount', 'insurance cost'], [
    'Full coverage on a Tesla averaged about $320-360 a month in 2026, and drivers under 25 often pay more. Ways to keep it down:\n- Get quotes for the exact model and trim before you buy.\n- Ask about a good-student discount if you are in school (usually a B average or better).\n- See if you can stay on a family policy.',
    '- Ask about safe-driving (telematics) programs and bundling.\n- Compare a higher deductible against the savings.',
  ], { suggestions: ['What will it cost each month?', 'Financing with no credit'], sources: ['insuranceAvg', 'insuranceCom', 'insurance', 'insuranceTesla'] }),

  faq('financing.no_credit', ['financing with no credit', 'can I get a car loan', 'I have no credit', 'how do I finance a Tesla', 'should I lease or buy', 'car loan', 'leasing a Tesla', 'monthly payment', 'do I need a cosigner', 'low credit score car loan', 'first car loan'], [
    'Thin credit is common for first-time buyers. Your options:\n- Get pre-approved at a credit union first so you have a rate to compare.\n- Apply with a co-signer to qualify for a better rate.\n- Tesla lets you apply for a loan or lease when you order, so compare its offer with your pre-approval.',
    "- Leasing usually means a lower monthly payment, but you don't own the car and there are mileage limits.\nTip: budget for insurance and charging, not just the payment.",
  ], { suggestions: ['APR', 'Lease', 'What will it cost each month?'], sources: ['loanRates'] }),

  faq('maintenance.basics', ['maintenance', 'what maintenance does a Tesla need', 'do EVs need oil changes', 'how often do I service a Tesla', 'maintenance cost', 'tire rotation', 'where do I get it serviced', 'Tesla service', 'is an EV cheaper to maintain', 'repairs', 'reliability'], [
    'EVs need a lot less maintenance: no oil changes, spark plugs or transmission fluid. For the Model 3 and Model Y, the recommended schedule includes tire rotations every 6,250 miles, a new cabin air filter every 2 years, and a brake fluid check every 4 years.',
    "You schedule service in the Tesla app, and Tesla's mobile service can do many jobs wherever your car is parked.",
  ], { suggestions: ['Battery warranty', 'Book a test drive'], sources: ['maintenance'] }),

  faq('testdrive.book', ['book a test drive', 'test drive', 'demo drive', 'can I test drive a Tesla', 'schedule a test drive', 'how old do I have to be to test drive', 'where can I drive a Tesla', 'I want to try one', 'self-serve demo drive', 'test drive age requirement'], [
    "Book a demo drive at tesla.com/drive. Good to know for younger buyers:\n- A regular demo drive of a Model 3 or Model Y requires you to be 18 or older with a valid driver's license.\n- Overnight and self-serve demo drives require you to be 21 or older.",
    '- Arrive about 10 minutes early, and book with the same email as your Tesla app login.\nTip: ask the advisor how charging would work at your home or work.',
  ], { suggestions: ['How does ordering work?', 'Insurance tips'], sources: ['demoDrive'] }),

  faq('buy.process', ['buying and ownership', 'how does ordering work', 'how do I buy a Tesla', 'how to order a Tesla', 'buying process', 'what happens after I order', 'delivery', 'are there extra fees', 'how do I purchase', 'do I go to a dealership', 'next steps to buy'], [
    'Buying a Tesla happens online:\n1. Pick a model and trim on tesla.com and place your order.\n2. Choose cash, a loan or a lease. You can also bring your own lender.\n3. Set up insurance before delivery.\n4. Take delivery and finish setup in the Tesla app.',
    'The advertised price does not include fees. At launch, the Model 3 Standard went from $36,990 to about $38,630 with fees.',
  ], { suggestions: ['Financing with no credit', 'Insurance tips', 'Book a test drive'], sources: ['prices', 'pricesWithFees'] }),

  faq('fsd.autopilot', ['does a Tesla drive itself', 'self driving', 'Full Self-Driving', 'what is FSD', 'Autopilot', 'is Autopilot included', 'is FSD included', 'can the car drive for me', 'is FSD worth it', 'does the Standard have Autosteer'], [
    'Teslas offer driver-assistance features, but none of them drive themselves. Full Self-Driving (Supervised) is an optional extra and still requires you to pay attention and be ready to take over at all times.',
    'The 2026 Standard trims dropped Autosteer, so check exactly what a trim includes before you buy. On a first-car budget, this is an easy extra to skip.',
  ], { suggestions: ['Compare models', 'What will it cost each month?'], sources: ['demoDrive', 'standardCuts'] }),
];

// ---------------------------------------------------------------- the Fit Check (decision tree)
const Q1 = 'Where does the car sleep at night?\nA) Somewhere I can plug in (a garage, driveway or spot with an outlet)\nB) No plug where I live';
const Q1B = 'Is there a Tesla Supercharger within about 10 minutes of your home or work?\nA) Yes\nB) No\nNot sure? Check the map in the Tesla app or at tesla.com/findus.';
const Q2 = 'Who usually rides with you?\nA) Mostly just me\nB) Family, friends or lots of gear';
const Q3 = {
  m3: 'Which monthly car payment fits your budget?\nA) About $520 a month: a used Model 3\nB) About $680 a month: a new Model 3 Standard\n(10% down, 60-month loan at 2026 average rates)',
  my: 'Which monthly car payment fits your budget?\nA) About $640 a month: a used Model Y\nB) About $730 a month: a new Model Y Standard\n(10% down, 60-month loan at 2026 average rates)',
};
const CH = {
  q1: ['I can plug in at home', 'No plug where I live'],
  q1b: ['Yes, a Supercharger is close', 'No Supercharger nearby'],
  q2: ['Mostly just me', 'Family, friends or gear'],
  q3: ['Used, lower payment', 'New, higher payment'],
};

const P = {
  home: ['A', 'option A', 'a)', 'I can plug in at home', 'somewhere I can plug in', 'garage', 'driveway', 'I have a garage', 'I have a driveway', "there's an outlet where I park", 'my spot has a charger', 'yes I can plug in', 'I live in a house', 'home charging',
    'I park in my garage', 'I have an outlet', 'there is a plug', 'I can charge at home', 'we have a garage', 'my parents have a garage', 'I have a parking spot with an outlet', 'my building has chargers', 'I can install a charger', 'yes', 'yeah I can plug in', 'plug in at home', 'at home in a garage'],
  none: ['B', 'option B', 'b)', 'no plug where I live', 'no plug', 'no parking', 'I rent with no parking', 'street parking', 'I park on the street', 'no garage', 'apartment with no charger', "I can't charge at home", 'no home charging',
    "I don't have a plug", "I don't have a garage", 'I live in an apartment', 'I live in a dorm', 'dorm', 'apartment', 'parking lot', 'I park outside', 'no outlet', "there's no outlet", 'I cannot plug in', "I can't plug in", 'no', 'nope', 'not at home', 'shared parking lot'],
  fastYes: ['A', 'option A', 'a)', 'yes', 'yes, a Supercharger is close', "there's a Supercharger nearby", "yes there's one near work", 'close by', 'yeah', 'yep', 'there is one near me',
    'there is a supercharger near my work', 'one near my school', 'one near campus', 'yes it is close', 'a few minutes away', 'about 5 minutes away', 'near my house', 'sure'],
  fastNo: ['B', 'option B', 'b)', 'no', 'no Supercharger nearby', 'none nearby', 'nothing close', 'not near me', 'nope', 'there are none',
    "I don't think so", 'not really', 'it is far', 'too far', 'the closest is far away', "I don't know of any", 'no superchargers around me', 'nah'],
  m3: ['A', 'option A', 'a)', 'mostly just me', 'just me', 'me alone', 'me and maybe one friend', 'I commute alone', 'solo', 'only me',
    'mostly me', 'I drive alone', 'just me and my partner', 'me and one other person', 'usually alone', 'nobody', 'no one', 'by myself', 'it is just me', 'one person', 'two people', 'me and my girlfriend', 'me and my boyfriend'],
  my: ['B', 'option B', 'b)', 'family, friends or gear', 'family', 'my friends', 'lots of gear', 'kids', 'I carry a lot of stuff', 'roommates', 'road trips with friends', 'my dog',
    'a lot of people', 'lots of people', 'I have a lot of people with me', 'many people', 'a bunch of friends', 'friends', 'my family', 'my kids', 'my dogs', 'pets', 'a lot of stuff', 'sports gear', 'luggage', 'groups', 'carpool', 'I carpool', 'four or five people', 'a full car', 'I drive my friends around', 'teammates'],
  used: ['A', 'option A', 'a)', 'used', 'used, lower payment', 'used is fine', 'the lower payment', 'cheaper', 'tight budget', 'the first one', 'about $520 a month', 'about $640 a month',
    'lower', 'the cheaper one', 'I want to spend less', 'I am on a budget', "I'm a student on a budget", 'pre-owned', 'second hand', 'used is ok', 'save money', 'as cheap as possible', 'less money'],
  new: ['B', 'option B', 'b)', 'new', 'new, higher payment', 'brand new', 'I want new', 'the higher payment', 'I can afford new', 'the second one', 'about $680 a month', 'about $730 a month',
    'higher', 'I want a new car', 'new car', 'I can pay more', 'money is not a problem', 'I want the newest', 'with warranty', 'a new one', 'more money is fine'],
};

const quizStart = {
  name: 'quiz.start',
  phrases: [START, 'start the Fit Check', 'take the Fit Check quiz', 'start the quiz', 'quiz', 'fit check', 'is an EV right for me', 'is a Tesla right for me', 'which Tesla fits me', 'help me decide', 'retake the Fit Check', 'retake the quiz', 'restart the quiz', 'start over', 'give me a recommendation', 'will a Tesla fit my life'],
  messages: ["Let's do it: up to four quick questions, then one honest answer with a monthly cost.", Q1],
  suggestions: CH.q1,
  polish: false,
  inputContexts: [],
  outputContexts: [{ name: 'quiz-q1', lifespan: 2 }, ...clearOthers(['quiz-q1'])],
};

function step(name, input, phrases, messages, next, chips) {
  return {
    name, phrases, messages, suggestions: chips, polish: false,
    inputContexts: [input],
    outputContexts: [{ name: next, lifespan: 2 }, ...clearOthers([next])],
  };
}

function reask(name, input, question, chips) {
  return {
    name, fallback: true, phrases: [], polish: false,
    messages: ["I didn't catch that answer. Pick A or B, or type \"menu\" to leave the Fit Check.", question],
    suggestions: chips,
    inputContexts: [input],
    outputContexts: [{ name: input, lifespan: 2 }],
  };
}

// Monthly cost inputs (see Sources): payment = 10% down, 60 months, Experian 2026 average APR
// (6.35% new / 11.19% used) on $38,630 / $41,630 new (with fees) and $26,495 / $32,588 used (median listings).
// Charging = 1,000 miles a month at 25 (Model 3) or 27 (Model Y) kWh per 100 miles, 18 cents at home,
// 39.6-56.9 cents at Superchargers. Insurance = 2026 full-coverage averages. Gas = 1,000 miles / 30 mpg x $4.02.
const CARDS = {
  'm3-new': { label: 'Model 3 Standard, new', pay: '$680', home: '$45', fast: '$100-140', totalHome: '$1,045-1,085', totalFast: '$1,100-1,180', why: 'it is mostly just you and your budget fits a new car, so the smaller, more efficient Model 3 makes sense' },
  'm3-used': { label: 'Model 3, used', pay: '$520', home: '$45', fast: '$100-140', totalHome: '$885-925', totalFast: '$940-1,020', why: 'it is mostly just you and a used Model 3 keeps the payment lowest' },
  'my-new': { label: 'Model Y Standard, new', pay: '$730', home: '$50', fast: '$110-155', totalHome: '$1,100-1,140', totalFast: '$1,160-1,245', why: 'you carry people or gear, and the Model Y adds seats and cargo space' },
  'my-used': { label: 'Model Y, used', pay: '$640', home: '$50', fast: '$110-155', totalHome: '$1,010-1,050', totalFast: '$1,070-1,155', why: 'you carry people or gear, and a used Model Y gives you the space for less' },
};
const ASSUME = 'Estimates assume 1,000 miles a month, 10% down and a 60-month loan at 2026 average rates, before sales tax. Insurance is the 2026 full-coverage average; drivers under 25 often pay more.';

function card(where, key) {
  const c = CARDS[key];
  const used = key.endsWith('used');
  if (where === 'home') {
    return [
      `Your Fit Check: GOOD FIT\nYour match: ${c.label}\nAbout ${c.totalHome} a month, all in:\n- Payment about ${c.pay}\n- Charging at home about ${c.home}\n- Insurance about $320-360\nThe same miles in a 30-mpg gas car cost about $135 a month in gas alone.`,
      `Why: you can plug in at home, and ${c.why}. ${ASSUME}`,
      used
        ? 'Next: run through the used-Tesla checklist, get an insurance quote, and book a test drive.'
        : "Next: check today's price on tesla.com, get an insurance quote, and book a test drive.",
    ];
  }
  return [
    `Your Fit Check: GOOD FIT IF you are OK charging at a Supercharger\nYour match: ${c.label}\nAbout ${c.totalFast} a month, all in:\n- Payment about ${c.pay}\n- Supercharging about ${c.fast}\n- Insurance about $320-360\nSupercharger-only charging costs about as much as gas (about $135 a month for a 30-mpg car).`,
    `Why: there is no plug where you live, but a Supercharger is close, so it works if you charge there about once a week. A charger at work or a home with a plug would cut charging to about ${c.home}. ${ASSUME}`,
    used
      ? 'Next: run through the used-Tesla checklist, get an insurance quote, and book a test drive.'
      : "Next: check today's price on tesla.com, get an insurance quote, and book a test drive.",
  ];
}

const RESULT_SOURCES = ['pricesWithFees', 'prices', 'usedM3', 'usedMY', 'loanRates', 'insuranceAvg', 'insuranceCom', 'electricity', 'superchargerPrice', 'gas', 'efficiency'];
const AFTER = (used) => (used
  ? ['Used-Tesla checklist', 'Book a test drive', 'Talk to a person', 'Retake the Fit Check']
  : ['Book a test drive', 'Insurance tips', 'Talk to a person', 'Retake the Fit Check']);

const quiz = [quizStart];
quiz.push(reask('quiz.q1.fallback', 'quiz-q1', Q1, CH.q1));
quiz.push(step('quiz.q1.home', 'quiz-q1', P.home, ['Great: a plug where you park is the single biggest thing that makes an EV easy.', Q2], 'quiz-q2-home', CH.q2));
quiz.push(step('quiz.q1.none', 'quiz-q1', P.none, ['Got it. Then it depends on fast charging near you.', Q1B], 'quiz-q1b', CH.q1b));
quiz.push(reask('quiz.q1b.fallback', 'quiz-q1b', Q1B, CH.q1b));
quiz.push(step('quiz.q1b.yes', 'quiz-q1b', P.fastYes, ['Good, that gives you a weekly charging stop.', Q2], 'quiz-q2-fast', CH.q2));
quiz.push({
  name: 'quiz.result.not_yet',
  phrases: P.fastNo,
  messages: [
    'Your Fit Check: NOT YET\nWith no plug where you live and no Supercharger nearby, every charge becomes an errand, and public fast charging costs about as much as gas. A Tesla would be hard to live with right now.',
    'What would change the answer: a charger at work, a home where you can plug in, or a Supercharger opening near you. If any of those changes, retake the Fit Check. Until then, a used gas or hybrid car may be the more honest choice.',
  ],
  suggestions: ['Learn the EV basics first', 'Talk to a person', 'Retake the Fit Check'],
  sources: ['superchargerPrice', 'gas'],
  polish: false,
  inputContexts: ['quiz-q1b'],
  outputContexts: clearOthers(),
});

for (const where of ['home', 'fast']) {
  const ctx2 = `quiz-q2-${where}`;
  quiz.push(reask(`quiz.q2.${where}.fallback`, ctx2, Q2, CH.q2));
  quiz.push(step(`quiz.q2.${where}.m3`, ctx2, P.m3, ['Then the Model 3 sedan fits.', Q3.m3], `quiz-q3-${where}-m3`, CH.q3));
  quiz.push(step(`quiz.q2.${where}.my`, ctx2, P.my, ['Then the Model Y, with more seats and cargo space, fits.', Q3.my], `quiz-q3-${where}-my`, CH.q3));
  for (const model of ['m3', 'my']) {
    const ctx3 = `quiz-q3-${where}-${model}`;
    quiz.push(reask(`quiz.q3.${where}.${model}.fallback`, ctx3, Q3[model], CH.q3));
    for (const budget of ['used', 'new']) {
      const key = `${model}-${budget}`;
      quiz.push({
        name: `quiz.result.${where}.${key}`,
        phrases: P[budget],
        messages: card(where, key),
        suggestions: AFTER(budget === 'used'),
        sources: RESULT_SOURCES,
        polish: false,
        inputContexts: [ctx3],
        outputContexts: clearOthers(),
      });
    }
  }
}

export const INTENTS = [...general, ...basics, ...journey, ...quiz].map((i) => ({
  events: [], fallback: false, action: '', sources: [], suggestions: [], polish: true, ...i,
}));

// Custom payload Dialogflow returns with each reply (quick-reply buttons + polish switch).
export function payloadFor(i) {
  const p = {};
  if (i.suggestions.length) p.suggestions = i.suggestions;
  if (i.polish === false) p.polish = false;
  return Object.keys(p).length ? p : null;
}

// Map of intent name -> source objects, used by the website's verification step.
export const SOURCE_MAP = Object.fromEntries(
  INTENTS.filter((i) => i.sources.length).map((i) => [i.name, i.sources.map((k) => SOURCES[k])])
);
