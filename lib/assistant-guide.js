'use strict';

const TRY_URL = 'https://plan2photo-app-production.up.railway.app/try';
const SIGNIN_URL = 'https://plan2photo-app-production.up.railway.app/signin';

const PROMPTS = [
  { id: 'how', label: 'How does Plan2Photo™ work?' },
  { id: 'render', label: 'Render my plans or photo' },
  { id: 'house-pool', label: 'Explore House & Pool Plans' },
  { id: 'shelters', label: 'Free Adopt-a-Dog Shelter Tool' },
  { id: 'catalog', label: 'Verified Partner Catalog & Pricing' },
];

const TOPICS = [
  {
    id: 'how',
    prompts: ['How does Plan2Photo™ work?', 'how does plan2photo work', 'how it works'],
    keywords: ['how does', 'how it works', 'what is plan2photo', 'what does plan2photo', 'explain', 'overview', 'get started'],
    answer: 'Plan2Photo™ turns architectural plans or an ordinary photo of a room, house, or yard into a photorealistic rendering. You start from a floor plan, sketch, or photo, describe the shots you want in your own words, and review the result before you build or remodel. Regular customers can try Free Everyday Preview with no credit card: a limited number of clean, unwatermarked standard-resolution renders you can save. The Verified Partner Catalog is opening as partner feeds go live, so the public site does not show placeholder products or guessed prices.',
    links: [
      { href: '/homeowners-designers#how-it-works', label: 'How it works' },
      { href: TRY_URL, label: 'Try it free' },
      { href: '/about', label: 'About & FAQ' },
    ],
  },
  {
    id: 'render',
    prompts: ['Render my plans or photo', 'render my plans', 'render a photo'],
    keywords: ['render', 'rendering', 'upload', 'floor plan', 'plans', 'photo', 'picture of my', 'try it', 'try free', 'app'],
    answer: 'To render a plan or photo, open the live Plan2Photo™ app from Try it free. You can start from architectural plans or a photo of an existing room, house, or yard, then describe the view you want. Free Everyday Preview is open now: no credit card and no account required, with a limited number of clean, unwatermarked standard-resolution renders you can save (960×540 for 3D renderings, up to 960 pixels on the long side for photo edits). Upgrade only if you want full high-resolution renders, more renders, or Pro/Trade plans.',
    links: [
      { href: TRY_URL, label: 'Open Try it free' },
      { href: '/guide', label: 'Want to make your renderings even better? Read this.' },
      { href: '/homeowners-designers#try-free', label: 'Free Everyday Preview terms' },
      { href: '/gallery', label: 'See sample renderings' },
    ],
  },
  {
    id: 'house-pool',
    prompts: ['Explore House & Pool Plans', 'house and pool plans', 'house & pool'],
    keywords: ['house', 'exterior', 'pool', 'backyard', 'patio', 'outdoor', 'curb appeal', 'new build', 'landscap'],
    answer: 'Plan2Photo™ can render house exteriors, backyards, and pools from plans or photos, so you can see a home or outdoor space before it is built. The Gallery includes original house exteriors and backyard pool renderings, with before-and-after comparisons. There is no separate house-plan store on this site. Start a free render in the live app, or browse the Gallery first.',
    links: [
      { href: '/gallery', label: 'Browse house and pool renderings' },
      { href: '/#luxury-exteriors', label: 'Luxury exteriors on the home page' },
      { href: TRY_URL, label: 'Render a house or pool' },
    ],
  },
  {
    id: 'shelters',
    prompts: ['Free Adopt-a-Dog Shelter Tool', 'adopt a dog', 'adopt-a-dog'],
    keywords: ['adopt', 'dog', 'shelter', 'rescue', 'puppy', 'animal'],
    answer: 'Adopt-a-Dog is a planned, optional feature for preliminary renders only. Once the live adoption feed is connected, a generic staged dog may appear in a preliminary room picture, with a one-click hide button, and visitors can meet adoptable dogs from local shelters and rescues. Strictly local shelter and rescue adoptions only — never breeders and never dogs for sale. The live adoption feed is not connected yet, so no adoptable dogs are shown on Plan2Photo™ today. Showing dogs is free for shelters and rescues.',
    links: [
      { href: '/shelters', label: 'For Shelters & Rescues' },
      { href: '/shelters#contact', label: 'Contact us about a shelter' },
      { href: '/#adopt-a-dog', label: 'Adopt-a-Dog on the home page' },
    ],
  },
  {
    id: 'catalog',
    prompts: ['Verified Partner Catalog & Pricing', 'verified partner catalog', 'catalog and pricing'],
    keywords: ['catalog', 'partner', 'pricing', 'price', 'cost', 'furniture', 'shop', 'shopping', 'sku', 'collection', 'luxury', 'upgrade', 'waitlist', 'waiting list'],
    answer: 'Regular customers can use Plan2Photo™ for free: a limited number of clean, unwatermarked standard-resolution renders you can save, with no credit card required. Optional upgrades use early pricing, subject to change: Room set $39, Exterior set $59, Realtor pack $99–149, Trade $89/month, and Team $249/month. The Verified Partner Catalog is opening soon as partner feeds go live. Until then it is a preview only — no placeholder products, no guessed prices, and no live lender or affiliate shopping feeds. Plan2Photo™ holds no inventory. Join the waiting list for high-resolution upgrades and catalog news.',
    links: [
      { href: '/pricing', label: 'Pricing' },
      { href: '/designer-luxury-collection', label: 'Verified Partner Catalog preview' },
      { href: '/pricing#waitlist', label: 'Join the waiting list' },
    ],
  },
  {
    id: 'free',
    prompts: ['is it free', 'free everyday preview'],
    keywords: ['free', 'no credit card', 'save render', 'watermark', 'standard-resolution', 'standard resolution'],
    answer: 'Yes. Regular customers can use Plan2Photo™ for free, with no credit card and no account required. Free Everyday Preview includes a limited number of clean, unwatermarked standard-resolution renders you can save: 960×540 for 3D renderings, up to 960 pixels on the long side for photo edits. Pay only if you want full high-resolution renders, more renders, or Pro/Trade plans.',
    links: [
      { href: '/pricing', label: 'See Free Everyday Preview' },
      { href: TRY_URL, label: 'Try it free' },
      { href: '/homeowners-designers#try-free', label: 'Free preview terms' },
    ],
  },
  {
    id: 'paint',
    prompts: ['paint colors'],
    keywords: ['paint', 'color', 'colour', 'swatch'],
    answer: 'Plan2Photo™ can look up a paint color by code or name and compare up to three colors at morning, noon, and sunset. Plan2Photo™ is not affiliated with paint manufacturers. Screen colors are close but not exact, so check a real paint chip before buying.',
    links: [
      { href: '/#paint', label: 'Paint colors on the home page' },
      { href: '/about', label: 'Paint FAQ' },
      { href: TRY_URL, label: 'Try it free' },
    ],
  },
  {
    id: 'shoppable',
    prompts: ['shoppable rooms', 'my room board'],
    keywords: ['shoppable', 'shopping list', 'my room', 'hotspot', 'pin'],
    answer: 'The home page includes a sample shoppable kitchen. Hover a circle for the architectural name of a piece, then click to add it to My Room Shopping List. The names are labels on a rendering, not a live catalog. Verified Partner Pricing — Coming Soon. Plan2Photo™ does not hold inventory, sell the pieces, or show placeholder products or guessed prices.',
    links: [
      { href: '/#shoppable', label: 'Sample shoppable kitchen' },
      { href: '/homeowners-designers#shoppable-rooms', label: 'Shoppable rooms' },
      { href: '/designer-luxury-collection', label: 'Catalog preview' },
    ],
  },
  {
    id: 'showrooms',
    prompts: ['showrooms and dealers'],
    keywords: ['showroom', 'dealer', 'retailer', 'lumber', 'license', 'licensing', 'demo'],
    answer: 'The Showrooms & Dealers path is for lumber yards, kitchen and bath shops, furniture dealers, lighting showrooms, and retailers that want customers to see their own products in a real room. Demo requests go through the contact form for now. Licensing terms are shared when you request a demo; no licensing prices are published yet. The Verified Partner Catalog is still opening as partner feeds go live.',
    links: [
      { href: '/showrooms-dealers', label: 'Showrooms & Dealers' },
      { href: '/showrooms-dealers#request-demo', label: 'Request a showroom demo' },
      { href: '/designer-luxury-collection', label: 'Catalog preview' },
    ],
  },
  {
    id: 'regions',
    prompts: ['zip code', 'showrooms by region'],
    keywords: ['zip', 'region', 'regional', 'near me'],
    answer: 'You can enter a ZIP code on the regional matching page to see which U.S. region you are in. The ZIP code stays in your browser. Regional showroom listings are not connected yet, and the Verified Partner Catalog launches as partner feeds go live.',
    links: [
      { href: '/designer-luxury-collection/regions', label: 'Showrooms by region' },
      { href: '/designer-luxury-collection', label: 'Verified Partner Catalog' },
    ],
  },
  {
    id: 'signin',
    prompts: ['sign in'],
    keywords: ['sign in', 'signin', 'log in', 'login', 'account', 'tester'],
    answer: 'Free Everyday Preview does not require an account. People with access can sign in to the live Plan2Photo™ app. Anyone can also join the waiting list for full high-resolution renders, more volume, and Pro plans.',
    links: [
      { href: SIGNIN_URL, label: 'Sign in' },
      { href: TRY_URL, label: 'Try it free' },
      { href: '/pricing#waitlist', label: 'Join the waiting list' },
    ],
  },
];

const FALLBACK = {
  id: 'fallback',
  answer: 'I can help with Plan2Photo™ as it works today: turning plans or photos into photorealistic renderings, Free Everyday Preview, house and pool examples, the Adopt-a-Dog shelter page, and the Verified Partner Catalog preview. Regular customers get a limited number of free, unwatermarked standard-resolution renders they can save, and upgrade only for high-resolution or print. Connected lenders, live partner prices, and the live adoption feed are not available yet.',
  links: [
    { href: TRY_URL, label: 'Try it free' },
    { href: '/pricing', label: 'Pricing' },
    { href: '/about', label: 'About & FAQ' },
  ],
};

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/plan2photo™/g, 'plan2photo')
    .replace(/[^a-z0-9&+]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreTopic(topic, query) {
  if (!query) return 0;
  let score = 0;
  for (const prompt of topic.prompts) {
    const p = normalize(prompt);
    if (query === p) score += 20;
    else if (query.includes(p) || p.includes(query)) score += 10;
  }
  for (const keyword of topic.keywords) {
    const k = normalize(keyword);
    if (k && query.includes(k)) score += k.includes(' ') ? 4 : 2;
  }
  return score;
}

function answerQuestion(question, lang, history) {
  const prior = Array.isArray(history) ? history.map(h => String((h && (h.text || h.question)) || '')).join(' ') : '';
  const asked = [prior, question].filter(Boolean).join(' ');
  if (lang === 'es') {
    /* GitHub site guide is English-only; keep the English answer rather than inventing a translation. */
  }
  const query = normalize(asked || question);
  let best = null;
  let bestScore = 0;
  for (const topic of TOPICS) {
    const score = scoreTopic(topic, query) + scoreTopic(topic, normalize(question));
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  }
  const chosen = bestScore > 0 ? best : FALLBACK;
  return {
    ok: true,
    topic: chosen.id,
    answer: chosen.answer,
    links: chosen.links,
    prompts: PROMPTS,
  };
}

module.exports = { TRY_URL, SIGNIN_URL, PROMPTS, TOPICS, answerQuestion, normalize };
