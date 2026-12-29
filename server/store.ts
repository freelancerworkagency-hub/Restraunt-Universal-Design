import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AddonOption,
  BillPayment,
  CategoryRecord,
  CategorySummary,
  CrmCustomerProfile,
  CrmCustomerSummary,
  CrmOverview,
  CrmSegment,
  DietaryType,
  FulfillmentType,
  MenuItem,
  OperatingHour,
  Order,
  OrderQuote,
  OrderStatus,
  PartnerAnalytics,
  PaymentMethod,
  PortionOption,
  PromoRecord,
  QuotedLineItem,
  Reservation,
  RestaurantInfo,
  Review,
} from '../src/types.ts';
import { PAN_INDIA_CATEGORIES, PART_1_MENU } from './panIndiaMenuPart1.ts';
import { PART_2_MENU } from './panIndiaMenuPart2.ts';
import { NORTH_INDIAN_AND_BIRYANI } from './catalog/northIndianAndBiryani.ts';
import { SOUTH_INDIAN_AND_TANDOOR } from './catalog/southIndianAndTandoor.ts';
import { STREET_AND_BREADS } from './catalog/streetAndBreads.ts';
import { CHINESE_AND_REGIONAL } from './catalog/chineseAndRegional.ts';
import { CAFE_AND_BAKERY } from './catalog/cafeAndBakery.ts';
import { DESSERTS_DRINKS_COMBOS } from './catalog/dessertsDrinksCombos.ts';
import { CATEGORY_COVER_IMAGES, resolveAuthenticDishImage } from './catalog/imageAudit.ts';

const PAN_INDIA_SEED_MENU: MenuItem[] = [
  ...PART_1_MENU,
  ...PART_2_MENU,
  ...NORTH_INDIAN_AND_BIRYANI,
  ...SOUTH_INDIAN_AND_TANDOOR,
  ...STREET_AND_BREADS,
  ...CHINESE_AND_REGIONAL,
  ...CAFE_AND_BAKERY,
  ...DESSERTS_DRINKS_COMBOS,
].map((item) => ({
  ...item,
  image: resolveAuthenticDishImage(item),
}));

const IMAGES = {
  biryani: '/src/assets/images/cat_biryani_1798555976709.jpg',
  paneerTikka: '/src/assets/images/cat_paneer_tikka_1798555975215.jpg',
  chickenHandi: '/src/assets/images/cat_chicken_handi_1798555974525.jpg',
  chickenTandoori: '/src/assets/images/cat_chicken_tandoori_1798555976278.jpg',
  chilliStarter: '/src/assets/images/cat_chilli_starter_1798555975713.jpg',
  breads: '/src/assets/images/cat_breads_naan_1798560427606.jpg',
  drinks: '/src/assets/images/cat_drinks_lassi_1798560426650.jpg',
  combos: '/src/assets/images/cat_combos_thali_1798560425766.jpg',
  desserts: '/src/assets/images/cat_desserts_gulab_1798560426843.jpg',
  dalMakhani: '/src/assets/images/dish_dal_makhani_1798561610121.jpg',
  butterPaneer: '/src/assets/images/dish_butter_paneer_1798561610566.jpg',
  chickenLollipop: '/src/assets/images/dish_chicken_lollipop_1798561610331.jpg',
  hakkaNoodles: '/src/assets/images/dish_hakka_noodles_1798561610891.jpg',
  mangoLassi: '/src/assets/images/dish_mango_lassi_1798561610909.jpg',
  muttonRoganJosh: '/src/assets/images/dish_mutton_rogan_josh_1798561610803.jpg',
};

export const GOLD_FREE_DELIVERY_ABOVE = 199;
export const STANDARD_FREE_DELIVERY_ABOVE = 299;
export const GOLD_DISCOUNT_PERCENT = 5;
export const GOLD_MAX_DISCOUNT = 100;
export const DINING_INSTANT_DISCOUNT_PERCENT = 10;

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email?: string;
  message: string;
  createdAt: string;
}

export interface NewsletterSubscriber {
  email: string;
  subscribedAt: string;
}

export interface StoreData {
  catalogVersion?: number;
  nextOrderNum: number;
  partnerAuth: {
    salt: string;
    hash: string;
    claimedAt: string;
  } | null;
  categories: CategoryRecord[];
  deletedSeedIds: string[];
  menu: MenuItem[];
  promos: PromoRecord[];
  orders: Order[];
  reviews: Review[];
  reservations: Reservation[];
  billPayments: BillPayment[];
  newsletter: NewsletterSubscriber[];
  contacts: ContactMessage[];
  crmProfiles: CrmCustomerProfile[];
}

export const OPERATING_HOURS: OperatingHour[] = [
  { day: 'Monday', hours: '10:30 AM – 10:30 PM' },
  { day: 'Tuesday', hours: '10:30 AM – 10:30 PM' },
  { day: 'Wednesday', hours: '10:30 AM – 10:30 PM' },
  { day: 'Thursday', hours: '10:30 AM – 10:30 PM' },
  { day: 'Friday', hours: '10:30 AM – 10:30 PM' },
  { day: 'Saturday', hours: '10:30 AM – 10:00 PM' },
  { day: 'Sunday', hours: '10:30 AM – 10:30 PM' },
];

export const SEED_PROMOS: PromoRecord[] = [
  {
    code: 'WELCOME20',
    title: '20% OFF First Order',
    description: 'Save up to ₹150 on orders above ₹299',
    type: 'percent',
    value: 20,
    maxDiscount: 150,
    minOrder: 299,
    active: true,
  },
  {
    code: 'SAVE50',
    title: 'Flat ₹50 OFF',
    description: 'Valid on orders above ₹399',
    type: 'flat',
    value: 50,
    maxDiscount: 50,
    minOrder: 399,
    active: true,
  },
  {
    code: 'FEAST100',
    title: 'Flat ₹100 OFF Family Order',
    description: 'Save ₹100 on orders above ₹799',
    type: 'flat',
    value: 100,
    maxDiscount: 100,
    minOrder: 799,
    active: true,
  },
];

export const CATEGORY_DEFINITIONS: Array<{
  id: string;
  name: string;
  description: string;
  image: string;
}> = PAN_INDIA_CATEGORIES;

const STANDARD_PORTIONS: PortionOption[] = [
  { id: 'regular', label: 'Regular', priceDelta: 0 },
  { id: 'large', label: 'Large (Serves 2)', priceDelta: 110 },
];

const CURRY_ADDONS: AddonOption[] = [
  { id: 'butter_naan', name: 'Butter Naan (1 pc)', price: 45 },
  { id: 'garlic_naan', name: 'Garlic Naan (1 pc)', price: 55 },
  { id: 'mint_chutney', name: 'Extra Mint Chutney', price: 20 },
  { id: 'onion_salad', name: 'Masala Onion Salad', price: 25 },
];

const STARTER_ADDONS: AddonOption[] = [
  { id: 'mint_chutney', name: 'Extra Mint Chutney', price: 20 },
  { id: 'schezwan_dip', name: 'Schezwan Dip', price: 25 },
  { id: 'rumali_roti', name: 'Rumali Roti (1 pc)', price: 30 },
];

const BIRYANI_ADDONS: AddonOption[] = [
  { id: 'cucumber_raita', name: 'Boondi / Cucumber Raita', price: 40 },
  { id: 'mirchi_salan', name: 'Extra Mirchi Salan', price: 35 },
  { id: 'boiled_egg', name: 'Add Boiled Egg', price: 25 },
];

const SEED_MENU: MenuItem[] = [
  {
    id: 'paneer-chilli',
    name: 'Paneer Chilli',
    category: 'Chinese',
    diet: 'veg',
    price: 135,
    description:
      'Golden-fried cottage cheese cubes tossed with crunchy bell peppers, onions, garlic, and glossy soy-chilli glaze.',
    image: IMAGES.chilliStarter,
    rating: 4.3,
    reviewsCount: 184,
    isPopular: true,
    available: true,
    prepTimeMins: 18,
    portions: [
      { id: 'dry', label: 'Dry Starter', priceDelta: 0 },
      { id: 'gravy', label: 'With Gravy', priceDelta: 15 },
    ],
    addons: STARTER_ADDONS,
  },
  {
    id: 'chicken-chilli-boneless',
    name: 'Chicken Chilli Boneless',
    category: 'Chinese',
    diet: 'non-veg',
    price: 135,
    description:
      'Tender boneless chicken bites wok-tossed in fiery green chilli, roasted garlic, and capsicum sauce.',
    image: IMAGES.chilliStarter,
    rating: 4.4,
    reviewsCount: 212,
    isPopular: true,
    available: true,
    prepTimeMins: 20,
    portions: [
      { id: 'dry', label: 'Dry Starter', priceDelta: 0 },
      { id: 'gravy', label: 'With Gravy', priceDelta: 20 },
    ],
    addons: STARTER_ADDONS,
  },
  {
    id: 'paneer-kadai',
    name: 'Paneer Kadai',
    category: 'Main Course',
    diet: 'veg',
    price: 225,
    description:
      'Fresh paneer cooked with crushed coriander seeds, roasted red chillies, capsicum, and rich tomato-onion gravy.',
    image: IMAGES.chickenHandi,
    rating: 4.2,
    reviewsCount: 156,
    isPopular: false,
    available: true,
    prepTimeMins: 22,
    portions: STANDARD_PORTIONS,
    addons: CURRY_ADDONS,
  },
  {
    id: 'chicken-dum-biryani',
    name: 'Chicken Dum Biryani',
    category: 'Biryani & Rice',
    diet: 'non-veg',
    price: 240,
    description:
      'Fragrant long-grain basmati rice layered with spiced chicken, caramelized onions, saffron, and fresh mint, served with raita.',
    image: IMAGES.biryani,
    rating: 4.6,
    reviewsCount: 418,
    isPopular: true,
    available: true,
    prepTimeMins: 20,
    portions: [
      { id: 'regular', label: 'Single Handi', priceDelta: 0 },
      { id: 'family', label: 'Double Handi (Serves 2)', priceDelta: 190 },
    ],
    addons: BIRYANI_ADDONS,
  },
  {
    id: 'paneer-malai-tikka',
    name: 'Paneer Malai Tikka (8 pcs)',
    category: 'Starters',
    diet: 'veg',
    price: 280,
    description:
      'Velvety cream and cashew-marinated paneer skewers roasted over charcoal till lightly charred, served with mint chutney.',
    image: IMAGES.paneerTikka,
    rating: 4.7,
    reviewsCount: 309,
    isPopular: true,
    available: true,
    prepTimeMins: 22,
    portions: [
      { id: 'half', label: '8 Pieces', priceDelta: 0 },
      { id: 'full', label: '12 Pieces Platter', priceDelta: 120 },
    ],
    addons: STARTER_ADDONS,
  },
  {
    id: 'chicken-lollipop',
    name: 'Chicken Lollipop (6 pcs)',
    category: 'Starters',
    diet: 'non-veg',
    price: 295,
    description:
      'Crispy frenched chicken drumettes marinated in ginger-garlic spices and served piping hot with spicy dipping sauce.',
    image: IMAGES.chickenLollipop,
    rating: 4.5,
    reviewsCount: 247,
    isPopular: true,
    available: true,
    prepTimeMins: 20,
    portions: [
      { id: '6pcs', label: '6 Pieces', priceDelta: 0 },
      { id: '10pcs', label: '10 Pieces', priceDelta: 165 },
    ],
    addons: STARTER_ADDONS,
  },
  {
    id: 'chicken-tandoori',
    name: 'Chicken Tandoori',
    category: 'Tandoor',
    diet: 'non-veg',
    price: 320,
    description:
      'Whole bone-in chicken marinated overnight in yogurt and Kashmiri spices, flame-roasted in our clay tandoor.',
    image: IMAGES.chickenTandoori,
    rating: 4.5,
    reviewsCount: 276,
    isPopular: true,
    available: true,
    prepTimeMins: 25,
    portions: [
      { id: 'half', label: 'Half (4 pcs)', priceDelta: 0 },
      { id: 'full', label: 'Full (8 pcs)', priceDelta: 240 },
    ],
    addons: STARTER_ADDONS,
  },
  {
    id: 'chicken-handi',
    name: 'Chicken Handi',
    category: 'Main Course',
    diet: 'non-veg',
    price: 365,
    description:
      'House signature slow-simmered chicken curry in a silky spiced gravy finished with cream, ginger juliennes, and fresh cilantro.',
    image: IMAGES.chickenHandi,
    rating: 4.7,
    reviewsCount: 512,
    isPopular: true,
    available: true,
    prepTimeMins: 25,
    portions: STANDARD_PORTIONS,
    addons: CURRY_ADDONS,
  },
  {
    id: 'chicken-tikka-masala',
    name: 'Chicken Tikka Masala',
    category: 'Main Course',
    diet: 'non-veg',
    price: 385,
    description:
      'Char-grilled tandoori chicken tikka simmered in a velvety roasted tomato, butter, and aromatic garam masala gravy.',
    image: IMAGES.chickenHandi,
    rating: 4.6,
    reviewsCount: 294,
    isPopular: true,
    available: true,
    prepTimeMins: 25,
    portions: STANDARD_PORTIONS,
    addons: CURRY_ADDONS,
  },
  {
    id: 'veg-dum-biryani',
    name: 'Subz Dum Biryani',
    category: 'Biryani & Rice',
    diet: 'veg',
    price: 195,
    description:
      'Aromatic saffron basmati rice layered with marinated seasonal vegetables, paneer cubes, brown onions, and whole spices.',
    image: IMAGES.biryani,
    rating: 4.3,
    reviewsCount: 141,
    isPopular: false,
    available: true,
    prepTimeMins: 18,
    portions: [
      { id: 'regular', label: 'Single Handi', priceDelta: 0 },
      { id: 'family', label: 'Double Handi', priceDelta: 155 },
    ],
    addons: BIRYANI_ADDONS,
  },
  {
    id: 'egg-dum-biryani',
    name: 'Egg Dum Biryani',
    category: 'Biryani & Rice',
    diet: 'egg',
    price: 210,
    description:
      'Spiced golden boiled eggs nestled in fragrant long-grain basmati dum biryani with crispy shallots and mint raita.',
    image: IMAGES.biryani,
    rating: 4.2,
    reviewsCount: 118,
    isPopular: false,
    available: true,
    prepTimeMins: 18,
    addons: BIRYANI_ADDONS,
  },
  {
    id: 'tandoori-paneer-tikka',
    name: 'Achari Paneer Tikka (8 pcs)',
    category: 'Tandoor',
    diet: 'veg',
    price: 265,
    description:
      'Tangy pickled-spice marinated cottage cheese cubes grilled alongside onions and peppers in the clay oven.',
    image: IMAGES.paneerTikka,
    rating: 4.4,
    reviewsCount: 162,
    isPopular: false,
    available: true,
    prepTimeMins: 22,
    addons: STARTER_ADDONS,
  },
  {
    id: 'butter-paneer-masala',
    name: 'Paneer Butter Masala',
    category: 'Main Course',
    diet: 'veg',
    price: 235,
    description:
      'Soft paneer cubes steeped in a classic creamy cashew-tomato makhani sauce with a hint of roasted kasuri methi.',
    image: IMAGES.butterPaneer,
    rating: 4.5,
    reviewsCount: 289,
    isPopular: false,
    available: true,
    prepTimeMins: 20,
    portions: STANDARD_PORTIONS,
    addons: CURRY_ADDONS,
  },
  {
    id: 'veg-manchurian-chilli',
    name: 'Veg Manchurian Chilli',
    category: 'Chinese',
    diet: 'veg',
    price: 165,
    description:
      'Crisp vegetable dumplings glazed in savory garlic-soy sauce with spring onions and green chillies.',
    image: IMAGES.chilliStarter,
    rating: 4.1,
    reviewsCount: 129,
    isPopular: false,
    available: true,
    prepTimeMins: 18,
    portions: [
      { id: 'dry', label: 'Dry', priceDelta: 0 },
      { id: 'gravy', label: 'With Gravy', priceDelta: 15 },
    ],
    addons: STARTER_ADDONS,
  },
  {
    id: 'chicken-malai-kebab',
    name: 'Chicken Malai Tikka (8 pcs)',
    category: 'Tandoor',
    diet: 'non-veg',
    price: 310,
    description:
      'Melt-in-the-mouth boneless chicken marinated in cheese, fresh cream, cardamom, and green chilli, grilled over live coals.',
    image: IMAGES.paneerTikka,
    rating: 4.6,
    reviewsCount: 173,
    isPopular: false,
    available: true,
    prepTimeMins: 24,
    addons: STARTER_ADDONS,
  },
  // ---------- Breads ----------
  {
    id: 'butter-naan',
    name: 'Butter Naan',
    category: 'Breads',
    diet: 'veg',
    price: 45,
    description: 'Soft leavened clay-oven flatbread brushed generously with melted butter.',
    image: IMAGES.breads,
    rating: 4.6,
    reviewsCount: 312,
    isPopular: true,
    available: true,
    prepTimeMins: 10,
    portions: [
      { id: '1pc', label: '1 Piece', priceDelta: 0 },
      { id: '3pcs', label: 'Basket of 3', priceDelta: 85 },
    ],
  },
  {
    id: 'garlic-naan',
    name: 'Garlic Butter Naan',
    category: 'Breads',
    diet: 'veg',
    price: 55,
    description: 'Blistered tandoor naan topped with roasted minced garlic, coriander, and butter.',
    image: IMAGES.breads,
    rating: 4.7,
    reviewsCount: 284,
    isPopular: true,
    available: true,
    prepTimeMins: 10,
    portions: [
      { id: '1pc', label: '1 Piece', priceDelta: 0 },
      { id: '3pcs', label: 'Basket of 3', priceDelta: 105 },
    ],
  },
  {
    id: 'tandoori-roti',
    name: 'Butter Tandoori Roti',
    category: 'Breads',
    diet: 'veg',
    price: 25,
    description: 'Wholesome whole-wheat roti crisped in the clay tandoor with a light butter sheen.',
    image: IMAGES.breads,
    rating: 4.3,
    reviewsCount: 198,
    isPopular: false,
    available: true,
    prepTimeMins: 8,
    portions: [
      { id: '1pc', label: '1 Piece', priceDelta: 0 },
      { id: '4pcs', label: 'Set of 4', priceDelta: 70 },
    ],
  },
  {
    id: 'laccha-paratha',
    name: 'Laccha Paratha',
    category: 'Breads',
    diet: 'veg',
    price: 50,
    description: 'Multi-layered flaky whole-wheat paratha roasted golden in the clay oven with ghee.',
    image: IMAGES.breads,
    rating: 4.5,
    reviewsCount: 154,
    isPopular: false,
    available: true,
    prepTimeMins: 10,
  },
  {
    id: 'cheese-garlic-naan',
    name: 'Stuffed Cheese Garlic Naan',
    category: 'Breads',
    diet: 'veg',
    price: 85,
    description: 'Soft tandoori naan stuffed with melted spiced cheese and topped with roasted garlic.',
    image: IMAGES.breads,
    rating: 4.7,
    reviewsCount: 138,
    isPopular: false,
    available: true,
    prepTimeMins: 12,
  },
  // ---------- Drinks ----------
  {
    id: 'sweet-punjabi-lassi',
    name: 'Sweet Punjabi Lassi',
    category: 'Drinks',
    diet: 'veg',
    price: 85,
    description: 'Thick churned yogurt cooler crowned with malai, cardamom, and crushed pistachios.',
    image: IMAGES.drinks,
    rating: 4.6,
    reviewsCount: 164,
    isPopular: true,
    available: true,
    prepTimeMins: 6,
  },
  {
    id: 'masala-chaas',
    name: 'Roasted Jeera Masala Chaas',
    category: 'Drinks',
    diet: 'veg',
    price: 55,
    description: 'Refreshing spiced buttermilk tempered with roasted cumin, mint, and black salt.',
    image: IMAGES.drinks,
    rating: 4.4,
    reviewsCount: 132,
    isPopular: false,
    available: true,
    prepTimeMins: 5,
  },
  {
    id: 'fresh-lime-soda',
    name: 'Fresh Lime Soda',
    category: 'Drinks',
    diet: 'veg',
    price: 60,
    description: 'Chilled sparkling lime cooler — choose sweet, salted, or mixed masala.',
    image: IMAGES.drinks,
    rating: 4.3,
    reviewsCount: 95,
    isPopular: false,
    available: true,
    prepTimeMins: 5,
    portions: [
      { id: 'mixed', label: 'Sweet & Salted', priceDelta: 0 },
      { id: 'sweet', label: 'Sweet', priceDelta: 0 },
      { id: 'salted', label: 'Salted', priceDelta: 0 },
    ],
  },
  {
    id: 'mango-lassi',
    name: 'Alphonso Mango Lassi',
    category: 'Drinks',
    diet: 'veg',
    price: 99,
    description: 'Silky sweet yogurt blended with ripe mango pulp and saffron strands.',
    image: IMAGES.mangoLassi,
    rating: 4.7,
    reviewsCount: 112,
    isPopular: false,
    available: true,
    prepTimeMins: 6,
  },
  {
    id: 'cold-coffee',
    name: 'Cafe Style Cold Coffee',
    category: 'Drinks',
    diet: 'veg',
    price: 110,
    description: 'Creamy iced espresso shake topped with cocoa dust and chilled foam.',
    image: IMAGES.drinks,
    rating: 4.4,
    reviewsCount: 89,
    isPopular: false,
    available: true,
    prepTimeMins: 6,
  },
  // ---------- Desserts ----------
  {
    id: 'gulab-jamun',
    name: 'Hot Gulab Jamun (2 pcs)',
    category: 'Desserts',
    diet: 'veg',
    price: 65,
    description: 'Soft khoya dumplings dipped in warm cardamom-saffron rose syrup with pistachios.',
    image: IMAGES.desserts,
    rating: 4.8,
    reviewsCount: 224,
    isPopular: true,
    available: true,
    prepTimeMins: 8,
    portions: [
      { id: '2pcs', label: '2 Pieces', priceDelta: 0 },
      { id: '4pcs', label: '4 Pieces Family Box', priceDelta: 55 },
    ],
  },
  {
    id: 'kesariya-kheer',
    name: 'Kesariya Badam Kheer',
    category: 'Desserts',
    diet: 'veg',
    price: 95,
    description: 'Slow-reduced basmati rice pudding infused with saffron, green cardamom, and roasted almonds.',
    image: IMAGES.desserts,
    rating: 4.6,
    reviewsCount: 108,
    isPopular: false,
    available: true,
    prepTimeMins: 8,
  },
  // ---------- Additional Starters, Rice, Mains, Tandoor, Chinese ----------
  {
    id: 'crispy-corn-pepper',
    name: 'Crispy Corn Salt & Pepper',
    category: 'Starters',
    diet: 'veg',
    price: 175,
    description: 'Crunchy golden sweet corn kernels tossed with cracked pepper, garlic, and spring onion.',
    image: IMAGES.chilliStarter,
    rating: 4.4,
    reviewsCount: 119,
    isPopular: false,
    available: true,
    prepTimeMins: 16,
    addons: STARTER_ADDONS,
  },
  {
    id: 'honey-chilli-potato',
    name: 'Honey Chilli Potato',
    category: 'Starters',
    diet: 'veg',
    price: 155,
    description: 'Crisp potato fingers glazed with toasted sesame, honey, garlic, and sweet chilli sauce.',
    image: IMAGES.chilliStarter,
    rating: 4.5,
    reviewsCount: 168,
    isPopular: false,
    available: true,
    prepTimeMins: 16,
    addons: STARTER_ADDONS,
  },
  {
    id: 'jeera-rice',
    name: 'Jeera Basmati Rice',
    category: 'Biryani & Rice',
    diet: 'veg',
    price: 130,
    description: 'Fluffy long-grain basmati tempered with golden roasted cumin seeds, ghee, and coriander.',
    image: IMAGES.biryani,
    rating: 4.3,
    reviewsCount: 144,
    isPopular: false,
    available: true,
    prepTimeMins: 12,
    addons: BIRYANI_ADDONS,
  },
  {
    id: 'dal-tadka',
    name: 'Yellow Dal Tadka',
    category: 'Main Course',
    diet: 'veg',
    price: 165,
    description: 'Comforting slow-cooked yellow lentils finished with sizzling desi ghee, garlic, and red chilli tadka.',
    image: IMAGES.chickenHandi,
    rating: 4.5,
    reviewsCount: 231,
    isPopular: false,
    available: true,
    prepTimeMins: 18,
    portions: STANDARD_PORTIONS,
    addons: CURRY_ADDONS,
  },
  {
    id: 'dal-makhani',
    name: 'Dal Makhani',
    category: 'Main Course',
    diet: 'veg',
    price: 215,
    description: 'Overnight-simmered black urad lentils enriched with white butter, fresh cream, and roasted spices.',
    image: IMAGES.dalMakhani,
    rating: 4.7,
    reviewsCount: 267,
    isPopular: true,
    available: true,
    prepTimeMins: 22,
    portions: STANDARD_PORTIONS,
    addons: CURRY_ADDONS,
  },
  {
    id: 'mutton-rogan-josh',
    name: 'Mutton Rogan Josh',
    category: 'Main Course',
    diet: 'non-veg',
    price: 445,
    description: 'Tender bone-in mutton braised slowly in aromatic Kashmiri red chilli, fennel, and yogurt gravy.',
    image: IMAGES.muttonRoganJosh,
    rating: 4.6,
    reviewsCount: 188,
    isPopular: false,
    available: true,
    prepTimeMins: 30,
    portions: STANDARD_PORTIONS,
    addons: CURRY_ADDONS,
  },
  {
    id: 'chicken-seekh-kebab',
    name: 'Chicken Seekh Kebab (6 pcs)',
    category: 'Tandoor',
    diet: 'non-veg',
    price: 275,
    description: 'Hand-minced spiced chicken skewers roasted over glowing charcoal, served with onion rings and mint dip.',
    image: IMAGES.chickenTandoori,
    rating: 4.5,
    reviewsCount: 146,
    isPopular: false,
    available: true,
    prepTimeMins: 22,
    addons: STARTER_ADDONS,
  },
  {
    id: 'veg-hakka-noodles',
    name: 'Veg Hakka Noodles',
    category: 'Chinese',
    diet: 'veg',
    price: 145,
    description: 'Wok-tossed noodles with crisp cabbage, carrots, bell peppers, soy sauce, and charred garlic.',
    image: IMAGES.hakkaNoodles,
    rating: 4.3,
    reviewsCount: 174,
    isPopular: false,
    available: true,
    prepTimeMins: 16,
    addons: STARTER_ADDONS,
  },
  {
    id: 'chicken-fried-rice',
    name: 'Chicken Schezwan Fried Rice',
    category: 'Chinese',
    diet: 'non-veg',
    price: 195,
    description: 'Smoky wok-fried rice with diced chicken, scrambled egg, crunchy veggies, and house schezwan sauce.',
    image: IMAGES.biryani,
    rating: 4.4,
    reviewsCount: 152,
    isPopular: false,
    available: true,
    prepTimeMins: 18,
    addons: STARTER_ADDONS,
  },
  // ---------- Combos ----------
  {
    id: 'biryani-chilli-combo',
    name: 'Biryani & Chilli Solo Combo',
    category: 'Combos',
    diet: 'non-veg',
    price: 349,
    description:
      'Chicken Dum Biryani + half Chicken Chilli Boneless + cucumber raita + chilled Masala Chaas.',
    image: IMAGES.combos,
    rating: 4.8,
    reviewsCount: 221,
    isPopular: true,
    available: true,
    prepTimeMins: 24,
    addons: BIRYANI_ADDONS,
  },
  {
    id: 'paneer-feast-combo',
    name: 'Royal Paneer Veg Combo',
    category: 'Combos',
    diet: 'veg',
    price: 399,
    description:
      'Paneer Butter Masala + Paneer Malai Tikka (4 pcs) + 2 Butter Naan + Sweet Punjabi Lassi.',
    image: IMAGES.combos,
    rating: 4.7,
    reviewsCount: 176,
    isPopular: true,
    available: true,
    prepTimeMins: 24,
    addons: CURRY_ADDONS,
  },
  {
    id: 'tandoor-family-platter',
    name: 'Signature Family Feast (Serves 4)',
    category: 'Combos',
    diet: 'non-veg',
    price: 899,
    description:
      'Chicken Handi + Double Chicken Dum Biryani + Half Chicken Tandoori + 4 Butter Naan + Raita.',
    image: IMAGES.combos,
    rating: 4.9,
    reviewsCount: 148,
    isPopular: true,
    available: true,
    prepTimeMins: 30,
    addons: CURRY_ADDONS,
  },
];

const nowIso = () => new Date().toISOString();

const SEED_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    authorName: 'Ankit M.',
    rating: 5,
    dishOrdered: 'Chicken Handi',
    comment:
      'The Chicken Handi and butter naan never disappoint. Rich gravy, generous portion, and delivered piping hot right on time.',
    createdAt: '2026-12-21T14:20:00.000Z',
  },
  {
    id: 'rev-2',
    authorName: 'Priya J.',
    rating: 5,
    dishOrdered: 'Paneer Malai Tikka (8 pcs)',
    comment:
      'Best smoky Paneer Malai Tikka in the neighborhood. Clean packaging, fast tracking, and genuinely fair prices.',
    createdAt: '2026-12-18T19:05:00.000Z',
  },
  {
    id: 'rev-3',
    authorName: 'Rohan Verma',
    rating: 4,
    dishOrdered: 'Chicken Dum Biryani',
    comment:
      'Aromatic rice and tender chicken with great spice balance. Weekend evenings can get busy, so ordering ahead works best.',
    createdAt: '2026-12-14T20:15:00.000Z',
  },
];

const daysAgoIso = (days: number, hoursAgo = 2) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000 - hoursAgo * 60 * 60 * 1000).toISOString();

const SEED_ORDERS: Order[] = [
  {
    id: 'TD-1041',
    customerName: 'Vikash Kumar',
    customerPhone: '9835012489',
    fulfillmentType: 'delivery',
    address: '42 Park Avenue, Central District',
    landmark: 'Opposite Central Park Gate',
    paymentMethod: 'upi',
    status: 'out_for_delivery',
    estimatedPrepMins: 28,
    riderName: 'Sandeep Y.',
    riderPhone: '+1 (000) 000-0102',
    items: [
      {
        cartKey: 'chicken-handi::regular',
        itemId: 'chicken-handi',
        name: 'Chicken Handi',
        diet: 'non-veg',
        image: IMAGES.chickenHandi,
        quantity: 1,
        portionLabel: 'Regular',
        addonNames: ['Butter Naan (1 pc)'],
        unitPrice: 410,
        lineTotal: 410,
        available: true,
      },
      {
        cartKey: 'chicken-dum-biryani::regular',
        itemId: 'chicken-dum-biryani',
        name: 'Chicken Dum Biryani',
        diet: 'non-veg',
        image: IMAGES.biryani,
        quantity: 1,
        portionLabel: 'Single Handi',
        addonNames: [],
        unitPrice: 240,
        lineTotal: 240,
        available: true,
      },
    ],
    subtotal: 650,
    discount: 130,
    goldDiscount: 0,
    goldApplied: false,
    appliedPromoCode: 'WELCOME20',
    packagingFee: 20,
    deliveryFee: 0,
    tax: 26,
    tip: 20,
    total: 586,
    createdAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    timeline: [
      {
        status: 'confirmed',
        timestamp: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
        note: 'Order received by kitchen.',
      },
      {
        status: 'preparing',
        timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
        note: 'Chef is freshly preparing your Chicken Handi and Biryani.',
      },
      {
        status: 'ready',
        timestamp: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
        note: 'Packed hot and handed over to courier.',
      },
      {
        status: 'out_for_delivery',
        timestamp: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
        note: 'Delivery partner is on the way toward Park Avenue.',
      },
    ],
  },
  {
    id: 'TD-1040',
    customerName: 'Neha S.',
    customerPhone: '9431098212',
    fulfillmentType: 'takeaway',
    address: 'Pickup at Main Counter',
    paymentMethod: 'card',
    status: 'delivered',
    estimatedPrepMins: 20,
    items: [
      {
        cartKey: 'paneer-malai-tikka::half',
        itemId: 'paneer-malai-tikka',
        name: 'Paneer Malai Tikka (8 pcs)',
        diet: 'veg',
        image: IMAGES.paneerTikka,
        quantity: 1,
        portionLabel: '8 Pieces',
        addonNames: ['Extra Mint Chutney'],
        unitPrice: 300,
        lineTotal: 300,
        available: true,
      },
      {
        cartKey: 'paneer-chilli::dry',
        itemId: 'paneer-chilli',
        name: 'Paneer Chilli',
        diet: 'veg',
        image: IMAGES.chilliStarter,
        quantity: 1,
        portionLabel: 'Dry Starter',
        addonNames: [],
        unitPrice: 135,
        lineTotal: 135,
        available: true,
      },
    ],
    subtotal: 435,
    discount: 0,
    goldDiscount: 0,
    goldApplied: false,
    appliedPromoCode: null,
    packagingFee: 15,
    deliveryFee: 0,
    tax: 22,
    tip: 0,
    total: 472,
    createdAt: daysAgoIso(1, 3),
    updatedAt: daysAgoIso(1, 2),
    timeline: [
      {
        status: 'confirmed',
        timestamp: daysAgoIso(1, 3),
        note: 'Order confirmed for counter takeaway.',
      },
      {
        status: 'delivered',
        timestamp: daysAgoIso(1, 2),
        note: 'Handed over to guest. Enjoy your meal!',
      },
    ],
  },
  {
    id: 'TD-1039',
    customerName: 'Amit Jha',
    customerPhone: '9835044123',
    fulfillmentType: 'delivery',
    address: 'West End Boulevard',
    paymentMethod: 'upi',
    status: 'delivered',
    estimatedPrepMins: 32,
    items: [
      {
        cartKey: 'tandoor-family-platter::std',
        itemId: 'tandoor-family-platter',
        name: 'Signature Family Feast (Serves 4)',
        diet: 'non-veg',
        image: IMAGES.chickenTandoori,
        quantity: 1,
        addonNames: [],
        unitPrice: 899,
        lineTotal: 899,
        available: true,
      },
    ],
    subtotal: 899,
    discount: 100,
    goldDiscount: 45,
    goldApplied: true,
    appliedPromoCode: 'FEAST100',
    packagingFee: 25,
    deliveryFee: 0,
    tax: 38,
    tip: 30,
    total: 847,
    createdAt: daysAgoIso(2, 1),
    updatedAt: daysAgoIso(2, 0),
    timeline: [
      { status: 'confirmed', timestamp: daysAgoIso(2, 1), note: 'Family feast order confirmed.' },
      { status: 'delivered', timestamp: daysAgoIso(2, 0), note: 'Delivered to West End.' },
    ],
  },
  {
    id: 'TD-1038',
    customerName: 'Ritika K.',
    customerPhone: '9934188210',
    fulfillmentType: 'delivery',
    address: 'Riverside Avenue',
    paymentMethod: 'cod',
    status: 'delivered',
    estimatedPrepMins: 26,
    items: [
      {
        cartKey: 'paneer-feast-combo::std',
        itemId: 'paneer-feast-combo',
        name: 'Royal Paneer Veg Combo',
        diet: 'veg',
        image: IMAGES.paneerTikka,
        quantity: 1,
        addonNames: [],
        unitPrice: 399,
        lineTotal: 399,
        available: true,
      },
    ],
    subtotal: 399,
    discount: 0,
    goldDiscount: 0,
    goldApplied: false,
    appliedPromoCode: null,
    packagingFee: 15,
    deliveryFee: 0,
    tax: 20,
    tip: 0,
    total: 434,
    createdAt: daysAgoIso(4, 2),
    updatedAt: daysAgoIso(4, 1),
    timeline: [
      { status: 'confirmed', timestamp: daysAgoIso(4, 2), note: 'Order confirmed.' },
      { status: 'delivered', timestamp: daysAgoIso(4, 1), note: 'Delivered cleanly.' },
    ],
  },
];

const SEED_RESERVATIONS: Reservation[] = [
  {
    id: 'RES-201',
    guestName: 'Saurabh Thakur',
    guestPhone: '9835099811',
    partySize: 4,
    date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    timeSlot: '7:30 PM',
    seatingPreference: 'Outdoor',
    notes: 'Family dinner table',
    status: 'Confirmed',
    createdAt: nowIso(),
  },
];

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

function buildSeedCategories(): CategoryRecord[] {
  return PAN_INDIA_CATEGORIES.map((c, idx) => ({
    ...c,
    order: idx,
  }));
}

function buildSeedStore(): StoreData {
  return {
    catalogVersion: 3,
    nextOrderNum: 1042,
    partnerAuth: null,
    categories: buildSeedCategories(),
    deletedSeedIds: [],
    menu: PAN_INDIA_SEED_MENU,
    promos: SEED_PROMOS,
    orders: SEED_ORDERS,
    reviews: SEED_REVIEWS,
    reservations: SEED_RESERVATIONS,
    billPayments: [],
    newsletter: [],
    contacts: [],
    crmProfiles: [],
  };
}

function hydrateStore(raw: Partial<StoreData>): StoreData {
  const seed = buildSeedStore();
  const isV2 = raw.catalogVersion === 2;
  const isV3 = raw.catalogVersion === 3;
  const deletedSeedIds = Array.isArray(raw.deletedSeedIds)
    ? raw.deletedSeedIds.filter((id): id is string => typeof id === 'string')
    : [];
  const deletedSet = new Set(deletedSeedIds);

  const categories: CategoryRecord[] =
    Array.isArray(raw.categories) && raw.categories.length > 0
      ? raw.categories.map((c, idx) => {
          const id = String(c.id || c.name).trim();
          const currentImg = typeof c.image === 'string' ? c.image : '';
          const shouldUpgradeCover = !isV3 && !currentImg.startsWith('/uploads/') && CATEGORY_COVER_IMAGES[id];
          return {
            id,
            name: String(c.name || c.id).trim(),
            description: typeof c.description === 'string' ? c.description : '',
            image: shouldUpgradeCover ? CATEGORY_COVER_IMAGES[id] : currentImg,
            order: typeof c.order === 'number' ? c.order : idx,
          };
        })
      : buildSeedCategories();

  const existingMenu = Array.isArray(raw.menu) ? raw.menu : [];
  let mergedMenu: MenuItem[];

  if ((isV2 || isV3) && existingMenu.length > 0) {
    // Source of truth is the partner-editable store once migrated to v2+.
    // On one-time upgrade to v3, audit dish images while preserving all custom edits and /uploads/ photos.
    mergedMenu = existingMenu.map((item) => ({
      ...item,
      image: !isV3 ? resolveAuthenticDishImage(item) : item.image,
      specialTags: Array.isArray(item.specialTags) ? item.specialTags : undefined,
    }));
    const existingIds = new Set(mergedMenu.map((m) => m.id));
    const categoryIds = new Set(categories.map((c) => c.id));
    for (const seedItem of PAN_INDIA_SEED_MENU) {
      if (
        !existingIds.has(seedItem.id) &&
        !deletedSet.has(seedItem.id) &&
        categoryIds.has(seedItem.category)
      ) {
        mergedMenu.push(seedItem);
      }
    }
  } else {
    const validCategories = new Set(categories.map((c) => c.id));
    const existingById = new Map(existingMenu.map((m) => [m.id, m]));
    mergedMenu = PAN_INDIA_SEED_MENU.filter((s) => !deletedSet.has(s.id)).map((seedItem) => {
      const existing = existingById.get(seedItem.id);
      if (existing) {
        return {
          ...seedItem,
          available: existing.available,
          price: existing.price || seedItem.price,
          specialTags: Array.isArray(existing.specialTags) ? existing.specialTags : undefined,
          recipe: seedItem.recipe,
          image: existing.image?.startsWith('/uploads/') ? existing.image : seedItem.image,
          category: seedItem.category,
        };
      }
      return seedItem;
    });
    for (const m of existingMenu) {
      if (
        !mergedMenu.some((item) => item.id === m.id) &&
        validCategories.has(m.category)
      ) {
        mergedMenu.push(m);
      }
    }
  }

  const orders = (Array.isArray(raw.orders) ? raw.orders : seed.orders).map((o) => ({
    ...o,
    goldDiscount: typeof o.goldDiscount === 'number' ? o.goldDiscount : 0,
    goldApplied: Boolean(o.goldApplied),
  }));

  return {
    catalogVersion: 3,
    nextOrderNum: typeof raw.nextOrderNum === 'number' ? raw.nextOrderNum : seed.nextOrderNum,
    partnerAuth: raw.partnerAuth ?? null,
    categories,
    deletedSeedIds,
    menu: mergedMenu.length > 0 ? mergedMenu : seed.menu,
    promos: Array.isArray(raw.promos) && raw.promos.length > 0 ? raw.promos : seed.promos,
    orders,
    reviews: Array.isArray(raw.reviews) ? raw.reviews : seed.reviews,
    reservations: Array.isArray(raw.reservations) ? raw.reservations : seed.reservations,
    billPayments: Array.isArray(raw.billPayments) ? raw.billPayments : [],
    newsletter: Array.isArray(raw.newsletter) ? raw.newsletter : [],
    contacts: Array.isArray(raw.contacts) ? raw.contacts : [],
    crmProfiles: Array.isArray(raw.crmProfiles) ? raw.crmProfiles : [],
  };
}

function ensureSeedStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seed = buildSeedStore();
    saveStore(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    if (!Array.isArray(parsed.menu) || !Array.isArray(parsed.orders)) {
      throw new Error('Malformed store structure');
    }
    const hydrated = hydrateStore(parsed);
    saveStore(hydrated);
    return hydrated;
  } catch {
    const seed = buildSeedStore();
    saveStore(seed);
    return seed;
  }
}

export function saveStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `store.${process.pid}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

const storeCache: StoreData = ensureSeedStore();

export function getStore(): StoreData {
  return storeCache;
}

export function updateStore(mutator: (draft: StoreData) => void): StoreData {
  mutator(storeCache);
  saveStore(storeCache);
  return storeCache;
}

export function getOpenStatusNow(): { isOpenNow: boolean; currentDayHours: string } {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istDate = new Date(now.getTime() + istOffsetMs);
  const jsDay = istDate.getUTCDay();
  const mappedIndex = jsDay === 0 ? 6 : jsDay - 1;
  const entry = OPERATING_HOURS[mappedIndex];
  const minutes = istDate.getUTCHours() * 60 + istDate.getUTCMinutes();
  const openMin = 10 * 60 + 30;
  const closeMin = jsDay === 6 ? 22 * 60 : 22 * 60 + 30;
  return {
    isOpenNow: minutes >= openMin && minutes < closeMin,
    currentDayHours: entry.hours,
  };
}

export function getRestaurantInfo(): RestaurantInfo {
  const { isOpenNow, currentDayHours } = getOpenStatusNow();
  const activePromos = getStore()
    .promos.filter((p) => p.active)
    .map((p) => ({
      code: p.code,
      title: p.title,
      description: p.description,
      minOrder: p.minOrder,
    }));

  return {
    name: 'Your Restaurant',
    tagline: 'Modern dining, online ordering, live delivery tracking & table reservations.',
    cuisines: ['Signature Mains', 'Wood-Fired', 'Small Plates', 'Artisan Drinks'],
    address: '120 Main Street, City Center',
    phone: '+1 (000) 000-0000',
    phoneHref: 'tel:+10000000000',
    googleRating: 4.8,
    googleReviewCount: '1.2K+',
    googleMapsUrl: 'https://maps.google.com',
    costForTwo: 450,
    deliveryTimeRange: '30–35 mins',
    freeDeliveryAbove: STANDARD_FREE_DELIVERY_ABOVE,
    goldFreeDeliveryAbove: GOLD_FREE_DELIVERY_ABOVE,
    goldDiscountPercent: GOLD_DISCOUNT_PERCENT,
    diningInstantDiscountPercent: DINING_INSTANT_DISCOUNT_PERCENT,
    services: ['Dine-in', 'Takeaway', 'Home Delivery'],
    amenities: ['Outdoor seating', 'Wheelchair-accessible seating', 'Family-friendly dining'],
    operatingHours: OPERATING_HOURS,
    isOpenNow,
    currentDayHours,
    activePromos,
  };
}

export function getCategories(): CategorySummary[] {
  const store = getStore();
  const menu = store.menu;
  const sorted = [...store.categories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return sorted.map((cat) => ({
    ...cat,
    itemCount: menu.filter((item) => item.category === cat.id).length,
  }));
}

export function isSeedMenuItemId(itemId: string): boolean {
  return PAN_INDIA_SEED_MENU.some((s) => s.id === itemId);
}

export function filterMenu(params: {
  category?: string;
  diet?: string;
  search?: string;
  sort?: string;
}): MenuItem[] {
  let items = [...getStore().menu];

  if (params.category && params.category !== 'All') {
    items = items.filter((item) => item.category.toLowerCase() === params.category!.toLowerCase());
  }

  if (params.diet && params.diet !== 'all') {
    const allowed: DietaryType[] = ['veg', 'non-veg', 'egg'];
    if (allowed.includes(params.diet as DietaryType)) {
      items = items.filter((item) => item.diet === params.diet);
    }
  }

  if (params.search && params.search.trim().length > 0) {
    const q = params.search.trim().toLowerCase();
    items = items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.specialTags || []).some((t) => t.toLowerCase().includes(q))
    );
  }

  switch (params.sort) {
    case 'price_asc':
      items.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      items.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      items.sort((a, b) => b.rating - a.rating);
      break;
    default:
      items.sort(
        (a, b) => Number(b.isPopular) - Number(a.isPopular) || b.reviewsCount - a.reviewsCount
      );
      break;
  }

  return items;
}

export interface IncomingCartItem {
  cartKey?: string;
  itemId: string;
  quantity: number;
  portionId?: string;
  addonIds?: string[];
  instructions?: string;
}

export function computeOrderQuote(params: {
  items: IncomingCartItem[];
  promoCode?: string;
  fulfillmentType?: FulfillmentType;
  tip?: number;
  goldMember?: boolean;
}): { quote?: OrderQuote; error?: string } {
  const store = getStore();
  const menu = store.menu;
  const fulfillmentType: FulfillmentType =
    params.fulfillmentType === 'takeaway' || params.fulfillmentType === 'dine_in'
      ? params.fulfillmentType
      : 'delivery';
  const goldApplied = Boolean(params.goldMember);
  const freeDeliveryThreshold = goldApplied
    ? GOLD_FREE_DELIVERY_ABOVE
    : STANDARD_FREE_DELIVERY_ABOVE;
  const tipValue =
    typeof params.tip === 'number' && Number.isFinite(params.tip)
      ? Math.max(0, Math.min(500, Math.round(params.tip)))
      : 0;

  if (!Array.isArray(params.items) || params.items.length === 0) {
    return {
      quote: {
        items: [],
        subtotal: 0,
        discount: 0,
        goldDiscount: 0,
        appliedPromoCode: null,
        promoMessage: null,
        packagingFee: 0,
        deliveryFee: 0,
        tax: 0,
        tip: 0,
        total: 0,
        freeDeliveryGap: freeDeliveryThreshold,
        freeDeliveryThreshold,
        fulfillmentType,
        goldApplied,
      },
    };
  }

  const quotedItems: QuotedLineItem[] = [];
  let subtotal = 0;

  for (const raw of params.items.slice(0, 40)) {
    if (!raw || typeof raw.itemId !== 'string') {
      return { error: 'Invalid cart item payload.' };
    }
    const qty = Number(raw.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 25) {
      return { error: 'Item quantity must be between 1 and 25.' };
    }
    const menuItem = menu.find((m) => m.id === raw.itemId);
    if (!menuItem) {
      return { error: `Unknown menu item: ${raw.itemId}` };
    }

    let unitPrice = menuItem.price;
    let portionLabel: string | undefined;
    if (raw.portionId && menuItem.portions) {
      const foundPortion = menuItem.portions.find((p) => p.id === raw.portionId);
      if (foundPortion) {
        unitPrice += foundPortion.priceDelta;
        portionLabel = foundPortion.label;
      }
    }

    const addonNames: string[] = [];
    if (Array.isArray(raw.addonIds) && menuItem.addons) {
      const uniqueAddonIds = [...new Set(raw.addonIds.filter((x) => typeof x === 'string'))];
      for (const aid of uniqueAddonIds) {
        const foundAddon = menuItem.addons.find((a) => a.id === aid);
        if (foundAddon) {
          unitPrice += foundAddon.price;
          addonNames.push(foundAddon.name);
        }
      }
    }

    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;

    const cleanInstructions =
      typeof raw.instructions === 'string' ? raw.instructions.trim().slice(0, 140) : undefined;

    quotedItems.push({
      cartKey:
        typeof raw.cartKey === 'string' && raw.cartKey.length > 0
          ? raw.cartKey.slice(0, 140)
          : `${menuItem.id}::${raw.portionId || 'std'}::${addonNames.join(',')}`,
      itemId: menuItem.id,
      name: menuItem.name,
      diet: menuItem.diet,
      image: menuItem.image,
      quantity: qty,
      portionLabel,
      addonNames,
      unitPrice,
      lineTotal,
      instructions: cleanInstructions || undefined,
      available: menuItem.available,
    });
  }

  let discount = 0;
  let appliedPromoCode: string | null = null;
  let promoMessage: string | null = null;

  if (typeof params.promoCode === 'string' && params.promoCode.trim().length > 0) {
    const codeUpper = params.promoCode.trim().toUpperCase();
    const promo = store.promos.find((p) => p.code === codeUpper && p.active);
    if (!promo) {
      promoMessage = 'Promo code is invalid or currently paused.';
    } else if (subtotal < promo.minOrder) {
      promoMessage = `Add ₹${promo.minOrder - subtotal} more to unlock ${promo.code}.`;
    } else {
      const rawDiscount =
        promo.type === 'percent' ? Math.round((subtotal * promo.value) / 100) : promo.value;
      discount = Math.min(rawDiscount, promo.maxDiscount, subtotal);
      appliedPromoCode = promo.code;
      promoMessage = `${promo.code} applied — you saved ₹${discount}.`;
    }
  }

  const goldDiscount = goldApplied
    ? Math.min(GOLD_MAX_DISCOUNT, Math.round((subtotal * GOLD_DISCOUNT_PERCENT) / 100))
    : 0;

  const freeDeliveryGap = Math.max(0, freeDeliveryThreshold - subtotal);
  const packagingFee =
    fulfillmentType === 'dine_in'
      ? 0
      : Math.min(35, 10 + Math.floor(quotedItems.reduce((s, i) => s + i.quantity, 0) * 5));
  const deliveryFee =
    fulfillmentType === 'takeaway' || fulfillmentType === 'dine_in'
      ? 0
      : subtotal >= freeDeliveryThreshold
      ? 0
      : 35;
  const taxableAmount = Math.max(0, subtotal - discount - goldDiscount);
  const tax = Math.round(taxableAmount * 0.05);
  const effectiveTip = fulfillmentType === 'delivery' ? tipValue : 0;
  const total = Math.max(0, taxableAmount + packagingFee + deliveryFee + tax + effectiveTip);

  return {
    quote: {
      items: quotedItems,
      subtotal,
      discount,
      goldDiscount,
      appliedPromoCode,
      promoMessage,
      packagingFee,
      deliveryFee,
      tax,
      tip: effectiveTip,
      total,
      freeDeliveryGap,
      freeDeliveryThreshold,
      fulfillmentType,
      goldApplied,
    },
  };
}

export function createOrder(params: {
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  tableNumber?: string;
  address: string;
  landmark?: string;
  deliveryInstructions?: string;
  deliveryTags?: string[];
  scheduledSlot?: string;
  paymentMethod: PaymentMethod;
  upiHandle?: string;
  items: IncomingCartItem[];
  promoCode?: string;
  tip?: number;
  goldMember?: boolean;
}): { order?: Order; error?: string } {
  const quoteResult = computeOrderQuote({
    items: params.items,
    promoCode: params.promoCode,
    fulfillmentType: params.fulfillmentType,
    tip: params.tip,
    goldMember: params.goldMember,
  });
  if (quoteResult.error || !quoteResult.quote) {
    return { error: quoteResult.error || 'Could not compute order quote.' };
  }
  const quote = quoteResult.quote;
  if (quote.items.length === 0) {
    return { error: 'Your cart is empty.' };
  }
  const unavailable = quote.items.find((i) => !i.available);
  if (unavailable) {
    return { error: `${unavailable.name} is currently out of stock. Please remove it from cart.` };
  }

  let createdOrder: Order | undefined;
  updateStore((draft) => {
    const orderId = `TD-${draft.nextOrderNum}`;
    draft.nextOrderNum += 1;
    const timestamp = nowIso();
    const maxPrep = quote.items.reduce((acc, qi) => {
      const m = draft.menu.find((item) => item.id === qi.itemId);
      return Math.max(acc, m ? m.prepTimeMins : 20);
    }, 20);

    const priorityReduction = quote.goldApplied ? 4 : 0;
    const tableLabel = params.tableNumber?.trim();
    const newOrder: Order = {
      id: orderId,
      customerName: params.customerName,
      customerPhone: params.customerPhone,
      fulfillmentType: params.fulfillmentType,
      tableNumber: params.fulfillmentType === 'dine_in' && tableLabel ? tableLabel : undefined,
      address:
        params.fulfillmentType === 'dine_in'
          ? `Dine-In · Table ${tableLabel || 'Walk-in'}`
          : params.fulfillmentType === 'takeaway'
          ? 'Self Pickup — Main Counter'
          : params.address,
      landmark: params.landmark,
      deliveryInstructions: params.deliveryInstructions,
      deliveryTags: params.deliveryTags && params.deliveryTags.length > 0 ? params.deliveryTags : undefined,
      scheduledSlot: params.scheduledSlot || undefined,
      paymentMethod: params.paymentMethod,
      upiHandle: params.upiHandle,
      status: 'confirmed',
      estimatedPrepMins: Math.max(
        10,
        maxPrep - priorityReduction + (params.fulfillmentType === 'delivery' ? 12 : 0)
      ),
      riderName: params.fulfillmentType === 'delivery' ? 'Courier Assigned' : undefined,
      riderPhone: params.fulfillmentType === 'delivery' ? '+1 (000) 000-0199' : undefined,
      items: quote.items,
      subtotal: quote.subtotal,
      discount: quote.discount,
      goldDiscount: quote.goldDiscount,
      goldApplied: quote.goldApplied,
      appliedPromoCode: quote.appliedPromoCode,
      packagingFee: quote.packagingFee,
      deliveryFee: quote.deliveryFee,
      tax: quote.tax,
      tip: quote.tip,
      total: quote.total,
      createdAt: timestamp,
      updatedAt: timestamp,
      timeline: [
        {
          status: 'confirmed',
          timestamp,
          note:
            params.fulfillmentType === 'dine_in'
              ? `Table self-order received for Table ${tableLabel || 'Walk-in'}.`
              : params.scheduledSlot
              ? `Scheduled ${params.fulfillmentType} order confirmed for ${params.scheduledSlot}.`
              : params.fulfillmentType === 'takeaway'
              ? 'Order confirmed for counter pickup.'
              : quote.goldApplied
              ? 'Priority member order confirmed by kitchen.'
              : 'Order received and confirmed by kitchen.',
        },
      ],
    };

    draft.orders.unshift(newOrder);
    createdOrder = newOrder;
  });

  return { order: createdOrder };
}

const STATUS_NOTES: Record<OrderStatus, string> = {
  confirmed: 'Order confirmed by restaurant.',
  preparing: 'Freshly cooking your dishes in the kitchen.',
  ready: 'Packed and ready for pickup / rider handoff.',
  out_for_delivery: 'Delivery partner is on the way to your location.',
  delivered: 'Order completed. Hope you enjoyed your meal!',
  rejected: 'Order could not be fulfilled.',
};

export function updateOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
  rejectionReason?: string
): { order?: Order; error?: string } {
  let updated: Order | undefined;
  let error: string | undefined;
  updateStore((draft) => {
    const target = draft.orders.find((o) => o.id.toUpperCase() === orderId.toUpperCase());
    if (!target) {
      error = 'Order not found.';
      return;
    }
    target.status = nextStatus;
    target.updatedAt = nowIso();
    if (nextStatus === 'rejected' && rejectionReason) {
      target.rejectionReason = rejectionReason.slice(0, 160);
    }
    target.timeline.push({
      status: nextStatus,
      timestamp: target.updatedAt,
      note:
        nextStatus === 'rejected' && rejectionReason
          ? `Rejected: ${rejectionReason.slice(0, 160)}`
          : STATUS_NOTES[nextStatus],
    });
    updated = { ...target };
  });
  return { order: updated, error };
}

export function getPartnerAnalytics(): PartnerAnalytics {
  const store = getStore();
  const nonRejected = store.orders.filter((o) => o.status !== 'rejected');
  const activeOrders = nonRejected.filter((o) => o.status !== 'delivered').length;
  const deliveredOrders = nonRejected.filter((o) => o.status === 'delivered').length;
  const totalOrderRevenue = nonRejected.reduce((sum, o) => sum + o.total, 0);
  const billPaymentsTotal = store.billPayments.reduce((sum, b) => sum + b.finalAmount, 0);
  const totalRevenue = totalOrderRevenue + billPaymentsTotal;
  const averageOrderValue =
    nonRejected.length > 0 ? Math.round(totalOrderRevenue / nonRejected.length) : 0;

  const avgRating =
    store.reviews.length > 0
      ? Number(
          (
            store.reviews.reduce((sum, r) => sum + r.rating, 0) / store.reviews.length
          ).toFixed(1)
        )
      : 4.0;

  const dishStats = new Map<string, { name: string; count: number; revenue: number }>();
  for (const order of nonRejected) {
    for (const item of order.items) {
      const existing = dishStats.get(item.itemId) || { name: item.name, count: 0, revenue: 0 };
      existing.count += item.quantity;
      existing.revenue += item.lineTotal;
      dishStats.set(item.itemId, existing);
    }
  }
  const topDishes = [...dishStats.values()].sort((a, b) => b.count - a.count).slice(0, 5);

  // Build 7-day daily sales series
  const dailySales: Array<{ date: string; label: string; orders: number; revenue: number }> = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const isoDay = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
    const dayOrders = nonRejected.filter((o) => o.createdAt.slice(0, 10) === isoDay);
    const dayBills = store.billPayments.filter((b) => b.createdAt.slice(0, 10) === isoDay);
    const revenue =
      dayOrders.reduce((s, o) => s + o.total, 0) +
      dayBills.reduce((s, b) => s + b.finalAmount, 0);
    dailySales.push({
      date: isoDay,
      label,
      orders: dayOrders.length,
      revenue,
    });
  }

  const pendingReservations = store.reservations.filter((r) => r.status === 'Confirmed').length;

  return {
    totalOrders: store.orders.length,
    activeOrders,
    deliveredOrders,
    totalRevenue,
    billPaymentsTotal,
    averageOrderValue,
    averageRating: avgRating,
    topDishes,
    dailySales,
    pendingReservations,
  };
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  // Neutralize spreadsheet formula injection characters
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPasswordHash(password: string, salt: string, storedHash: string): boolean {
  const computed = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

export function normalizeCustomerKey(input: { phone?: string; email?: string; name?: string }): string {
  const digits = (input.phone || '').replace(/\D/g, '');
  if (digits.length >= 10) return `p:${digits.slice(-10)}`;
  if (digits.length >= 6) return `p:${digits}`;
  const email = (input.email || '').trim().toLowerCase();
  if (email.includes('@')) return `e:${email}`;
  const name = (input.name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return name ? `n:${name}` : `id:${Date.now()}`;
}

export function getCrmOverview(): CrmOverview {
  const store = getStore();
  const byKey = new Map<string, CrmCustomerSummary>();

  const touchTimestamp = (existing: CrmCustomerSummary, ts: string) => {
    if (!ts) return;
    if (!existing.firstSeenAt || ts < existing.firstSeenAt) existing.firstSeenAt = ts;
    if (!existing.lastActivityAt || ts > existing.lastActivityAt) existing.lastActivityAt = ts;
  };

  const ensureCustomer = (
    key: string,
    seed: { name?: string; phone?: string; email?: string; timestamp?: string }
  ): CrmCustomerSummary => {
    let rec = byKey.get(key);
    if (!rec) {
      const nowIso = seed.timestamp || new Date().toISOString();
      rec = {
        key,
        name: (seed.name || '').trim() || 'Guest Customer',
        phone: (seed.phone || '').trim(),
        email: (seed.email || '').trim(),
        tags: [],
        notes: '',
        followUpStatus: 'none',
        segment: 'Lead',
        sources: [],
        totalOrders: 0,
        totalSpend: 0,
        billSpend: 0,
        lifetimeValue: 0,
        avgOrderValue: 0,
        reservationsCount: 0,
        billPaymentsCount: 0,
        reviewsCount: 0,
        contactsCount: 0,
        avgRating: null,
        goldMember: false,
        newsletterSubscribed: false,
        favoriteDishes: [],
        lastActivityAt: nowIso,
        firstSeenAt: nowIso,
        lastOrderAt: null,
        orders: [],
        reservations: [],
        billPayments: [],
        reviews: [],
        contacts: [],
        hasProfile: false,
      };
      byKey.set(key, rec);
    } else {
      if ((rec.name === 'Guest Customer' || !rec.name) && seed.name?.trim()) {
        rec.name = seed.name.trim();
      }
      if (!rec.phone && seed.phone?.trim()) rec.phone = seed.phone.trim();
      if (!rec.email && seed.email?.trim()) rec.email = seed.email.trim();
      if (seed.timestamp) touchTimestamp(rec, seed.timestamp);
    }
    return rec;
  };

  const findExistingKeyByEmail = (email: string): string | null => {
    const clean = email.trim().toLowerCase();
    if (!clean) return null;
    for (const [k, c] of byKey.entries()) {
      if (c.email.trim().toLowerCase() === clean) return k;
    }
    return null;
  };

  const findExistingKeyByName = (name: string): string | null => {
    const clean = name.trim().toLowerCase();
    if (!clean) return null;
    for (const [k, c] of byKey.entries()) {
      if (c.name.trim().toLowerCase() === clean) return k;
    }
    return null;
  };

  for (const prof of store.crmProfiles || []) {
    const rec = ensureCustomer(prof.key, {
      name: prof.name,
      phone: prof.phone,
      email: prof.email,
      timestamp: prof.createdAt,
    });
    rec.hasProfile = true;
    if (prof.name) rec.name = prof.name;
    if (prof.phone) rec.phone = prof.phone;
    if (prof.email) rec.email = prof.email;
    rec.tags = Array.isArray(prof.tags) ? [...prof.tags] : [];
    rec.notes = prof.notes || '';
    rec.birthday = prof.birthday;
    rec.anniversary = prof.anniversary;
    rec.followUpStatus = prof.followUpStatus || 'none';
    if (prof.updatedAt) touchTimestamp(rec, prof.updatedAt);
  }

  const dishCountsByKey = new Map<string, Map<string, number>>();
  for (const order of store.orders) {
    const key = normalizeCustomerKey({ phone: order.customerPhone, name: order.customerName });
    const rec = ensureCustomer(key, {
      name: order.customerName,
      phone: order.customerPhone,
      timestamp: order.createdAt,
    });
    rec.orders.push(order);
    if (!rec.sources.includes('Orders')) rec.sources.push('Orders');
    if (order.status !== 'rejected') {
      rec.totalOrders += 1;
      rec.totalSpend += order.total;
      if (!rec.lastOrderAt || order.createdAt > rec.lastOrderAt) {
        rec.lastOrderAt = order.createdAt;
      }
      if (!dishCountsByKey.has(key)) dishCountsByKey.set(key, new Map());
      const dMap = dishCountsByKey.get(key)!;
      for (const line of order.items) {
        dMap.set(line.name, (dMap.get(line.name) || 0) + line.quantity);
      }
    }
    if (order.goldApplied) rec.goldMember = true;
    touchTimestamp(rec, order.createdAt);
  }

  for (const resv of store.reservations) {
    const key = normalizeCustomerKey({ phone: resv.guestPhone, name: resv.guestName });
    const rec = ensureCustomer(key, {
      name: resv.guestName,
      phone: resv.guestPhone,
      timestamp: resv.createdAt,
    });
    rec.reservations.push(resv);
    rec.reservationsCount += 1;
    if (!rec.sources.includes('Reservations')) rec.sources.push('Reservations');
    touchTimestamp(rec, resv.createdAt);
  }

  for (const bill of store.billPayments) {
    const key = normalizeCustomerKey({ phone: bill.guestPhone, name: bill.guestName });
    const rec = ensureCustomer(key, {
      name: bill.guestName,
      phone: bill.guestPhone,
      timestamp: bill.createdAt,
    });
    rec.billPayments.push(bill);
    rec.billPaymentsCount += 1;
    rec.billSpend += bill.finalAmount;
    if (bill.goldApplied) rec.goldMember = true;
    if (!rec.sources.includes('Dining Bills')) rec.sources.push('Dining Bills');
    touchTimestamp(rec, bill.createdAt);
  }

  for (const contact of store.contacts) {
    const key = normalizeCustomerKey({
      phone: contact.phone,
      email: contact.email,
      name: contact.name,
    });
    const rec = ensureCustomer(key, {
      name: contact.name,
      phone: contact.phone,
      email: contact.email,
      timestamp: contact.createdAt,
    });
    rec.contacts.push(contact);
    rec.contactsCount += 1;
    if (!rec.sources.includes('Inquiry')) rec.sources.push('Inquiry');
    if (rec.followUpStatus === 'none' && !rec.hasProfile) {
      rec.followUpStatus = 'pending';
    }
    touchTimestamp(rec, contact.createdAt);
  }

  for (const sub of store.newsletter) {
    const matchedKey = findExistingKeyByEmail(sub.email);
    const key = matchedKey || normalizeCustomerKey({ email: sub.email });
    const rec = ensureCustomer(key, {
      name: matchedKey ? undefined : sub.email.split('@')[0],
      email: sub.email,
      timestamp: sub.subscribedAt,
    });
    rec.newsletterSubscribed = true;
    if (!rec.sources.includes('Newsletter')) rec.sources.push('Newsletter');
    touchTimestamp(rec, sub.subscribedAt);
  }

  for (const rev of store.reviews) {
    const matchedKey = findExistingKeyByName(rev.authorName);
    const key = matchedKey || normalizeCustomerKey({ name: rev.authorName });
    const rec = ensureCustomer(key, {
      name: rev.authorName,
      timestamp: rev.createdAt,
    });
    rec.reviews.push(rev);
    rec.reviewsCount += 1;
    if (!rec.sources.includes('Reviews')) rec.sources.push('Reviews');
    touchTimestamp(rec, rev.createdAt);
  }

  const nowMs = Date.now();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const customers: CrmCustomerSummary[] = Array.from(byKey.values()).map((c) => {
    c.lifetimeValue = c.totalSpend + c.billSpend;
    c.avgOrderValue = c.totalOrders > 0 ? Math.round(c.totalSpend / c.totalOrders) : 0;
    if (c.reviews.length > 0) {
      const sum = c.reviews.reduce((s, r) => s + r.rating, 0);
      c.avgRating = Number((sum / c.reviews.length).toFixed(1));
    }
    const dMap = dishCountsByKey.get(c.key);
    if (dMap) {
      c.favoriteDishes = Array.from(dMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([name, count]) => ({ name, count }));
    }

    const lastOrderMs = c.lastOrderAt ? new Date(c.lastOrderAt).getTime() : 0;
    const totalInteractions = c.totalOrders + c.reservationsCount + c.billPaymentsCount;
    let segment: CrmSegment = 'Lead';
    if (c.tags.some((t) => t.toLowerCase() === 'vip') || c.lifetimeValue >= 2000 || c.totalOrders >= 3) {
      segment = 'VIP';
    } else if (c.totalOrders > 0 && lastOrderMs > 0 && nowMs - lastOrderMs > thirtyDaysMs) {
      segment = 'At Risk';
    } else if (totalInteractions >= 2) {
      segment = 'Repeat';
    } else if (totalInteractions === 1) {
      segment = 'New';
    }
    c.segment = segment;

    c.orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    c.reservations.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    c.billPayments.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    c.reviews.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    c.contacts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return c;
  });

  customers.sort((a, b) => b.lifetimeValue - a.lifetimeValue || b.lastActivityAt.localeCompare(a.lastActivityAt));

  const orderingCustomers = customers.filter((c) => c.totalOrders > 0 || c.billPaymentsCount > 0);
  const repeatCount = customers.filter((c) => c.segment === 'Repeat' || c.segment === 'VIP').length;
  const vipCount = customers.filter((c) => c.segment === 'VIP').length;
  const atRiskCount = customers.filter((c) => c.segment === 'At Risk').length;
  const totalLtv = customers.reduce((s, c) => s + c.lifetimeValue, 0);
  const pendingFollowUps = customers.filter((c) => c.followUpStatus === 'pending').length;

  return {
    summary: {
      totalCustomers: customers.length,
      vipCount,
      repeatCount,
      atRiskCount,
      repeatRate:
        orderingCustomers.length > 0
          ? Math.round((repeatCount / Math.max(customers.length, 1)) * 100)
          : 0,
      totalLtv,
      pendingFollowUps,
      inquiriesCount: store.contacts.length,
      newsletterCount: store.newsletter.length,
    },
    customers,
    contacts: [...store.contacts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    newsletter: [...store.newsletter].sort((a, b) => b.subscribedAt.localeCompare(a.subscribedAt)),
  };
}

