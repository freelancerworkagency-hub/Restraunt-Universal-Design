import type { MenuItem } from '../types';

export type GymGoalTag =
  | 'all'
  | 'high_protein'
  | 'fat_loss'
  | 'muscle_gain'
  | 'pre_workout'
  | 'post_workout'
  | 'low_carb';

export interface GymGoalMeta {
  id: GymGoalTag;
  label: string;
  shortLabel: string;
  hint: string;
}

export const GYM_GOAL_TABS: GymGoalMeta[] = [
  { id: 'all', label: 'All Gym Fuel', shortLabel: 'All Fuel', hint: 'Balanced fitness picks' },
  { id: 'high_protein', label: 'High Protein', shortLabel: '22g+ Protein', hint: '22g+ protein per serving' },
  { id: 'fat_loss', label: 'Fat Loss', shortLabel: 'Cut / Lean', hint: 'High protein, ≤ 390 kcal' },
  { id: 'muscle_gain', label: 'Muscle Gain', shortLabel: 'Bulk / Build', hint: 'Protein + clean energy fuel' },
  { id: 'pre_workout', label: 'Pre-Workout', shortLabel: 'Pre-Workout', hint: 'Light carbs or clean caffeine' },
  { id: 'post_workout', label: 'Post-Workout', shortLabel: 'Post-Workout', hint: 'Protein + glycogen recovery' },
  { id: 'low_carb', label: 'Low Carb', shortLabel: 'Low Carb', hint: '≤ 18g carbs per serving' },
];

export interface DishNutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  proteinPer100Cal: number;
  isGymFriendly: boolean;
  goals: Exclude<GymGoalTag, 'all'>[];
  timing: 'Pre-Workout' | 'Post-Workout' | 'Cutting Meal' | 'Lean Bulk' | 'Recovery Fuel' | 'Anytime Fuel';
  score: number;
  tier: 'Elite' | 'Strong' | 'Lean' | 'Fuel';
  benefit: string;
  highlights: string[];
  macroSplit: {
    proteinPct: number;
    carbsPct: number;
    fatPct: number;
  };
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function jitter(seed: string, spread: number): number {
  return (hashSeed(seed) % (spread * 2 + 1)) - spread;
}

function roundTo(val: number, step = 1): number {
  return Math.max(0, Math.round(val / step) * step);
}

function buildMacroSplit(protein: number, carbs: number, fat: number) {
  const pCal = protein * 4;
  const cCal = carbs * 4;
  const fCal = fat * 9;
  const sum = pCal + cCal + fCal;
  if (sum <= 0) return { proteinPct: 0, carbsPct: 0, fatPct: 0 };
  const proteinPct = Math.round((pCal / sum) * 100);
  const carbsPct = Math.round((cCal / sum) * 100);
  const fatPct = Math.max(0, 100 - proteinPct - carbsPct);
  return { proteinPct, carbsPct, fatPct };
}

const EXCLUDE_REGEX =
  /(gulab jamun|kala jamun|jalebi|imarti|laddu|barfi|katli|halwa|rasmalai|rasgulla|sandesh|rabri|phirni|kheer|payasam|shahi tukda|double ka meetha|qubani|malpua|balushahi|gujiya|peda|kalakand|mysore pak|chum chum|kulfi|falooda|mishti doi|brownie|truffle pastry|red velvet|black forest|pineapple pastry|cheesecake|opera cake|lava cake|muffin|donut|bomboloni|churro|cookie|nankhatai|osmania|khari|palmier|danish|pain au|croissant|cinnamon roll|apple.*pie|banana.*loaf|zarda|oreo|kitkat|biscoff.*shake|strawberry.*shake|chocolate milkshake|hot chocolate|mocha|tiramisu|vada pav|bhatura|luchi|kachori|samosa|pakora|mirchi vada|bread pakora|bonda|punugulu|jalebi|fafda|fries|nachos|spring roll|chopsuey|chinese bhel|kurkure momo|lollipop|koliwada|bhel puri|sev puri|dahi puri|papdi chaat|raj kachori|pani puri|pastry)/i;

const CLEAN_COFFEE_REGEX = /(espresso|americano|cold brew|filter coffee|black coffee|kahwa|sulaimani|ginger lemon honey|lemon honey)/i;

const nutritionCache = new Map<string, DishNutrition>();

export function getDishNutrition(item: MenuItem): DishNutrition {
  const cacheKey = `${item.id}|${item.name}|${item.category}|${item.diet}`;
  const cached = nutritionCache.get(cacheKey);
  if (cached) return cached;

  const n = item.name.toLowerCase();
  const cat = item.category;

  // Base heuristic calibration by dish archetype (per standard restaurant serving)
  let protein = 12;
  let carbs = 32;
  let fat = 12;
  let fiber = 4;
  let isGymFriendly = true;
  let benefit = 'Balanced macronutrients for steady daily training energy.';
  let highlights: string[] = [
    'Freshly prepared whole-food ingredients',
    'Balanced energy curve without heavy sugar spikes',
  ];

  // 1. Clean caffeinated pre-workout & herbal drinks
  if (CLEAN_COFFEE_REGEX.test(n)) {
    protein = n.includes('filter') ? 4 : 1;
    carbs = n.includes('honey') ? 9 : n.includes('tonic') ? 10 : n.includes('filter') ? 6 : 1;
    fat = n.includes('filter') ? 2 : 0;
    fiber = 0;
    benefit = 'Zero-heavy-fat natural caffeine & antioxidants for pre-workout focus.';
    highlights = [
      'Clean stimulant boost 25–35 min before training',
      'Ultra-low calories ideal for fasted or cut phases',
      'Supports alertness, endurance & fat oxidation',
    ];
  }
  // 2. Probiotic dairy drinks (chaas, lassi, badam milk, thandai)
  else if (cat === 'Beverages & Shakes') {
    if (/(chaas|buttermilk|sol kadhi|jaljeera|shikanji|lime soda|nannari|coconut)/.test(n)) {
      protein = /(chaas|buttermilk)/.test(n) ? 6 : 2;
      carbs = /(chaas|jaljeera)/.test(n) ? 8 : 16;
      fat = /(chaas|buttermilk)/.test(n) ? 2 : 0;
      fiber = 1;
      benefit = 'Hydrating electrolytes & digestion support between heavy sessions.';
      highlights = [
        'Replenishes sodium & fluids lost through sweat',
        'Light on the stomach pre- or post-cardio',
        /(chaas|buttermilk)/.test(n)
          ? 'Live yogurt cultures aid gut health & protein absorption'
          : 'Refreshing citrus-spice hydration boost',
      ];
    } else if (/(sweet lassi|mango lassi|rose lassi|thandai|badam milk)/.test(n)) {
      protein = 11 + jitter(item.id, 2);
      carbs = 28 + jitter(item.id, 4);
      fat = 8 + jitter(item.id, 2);
      fiber = 1;
      benefit = 'Fast dairy protein & carbs ideal for post-workout glycogen refill.';
      highlights = [
        'Natural casein + whey blend for sustained recovery',
        'Calcium & potassium support muscle contraction',
        'Works best right after high-volume leg or strength days',
      ];
      isGymFriendly = !/(rose lassi|thandai)/.test(n);
    } else {
      protein = 6;
      carbs = 38;
      fat = 14;
      fiber = 1;
      isGymFriendly = false;
    }
  }
  // 3. Tandoori / Grilled Chicken, Mutton, Fish & Prawns (Elite Lean Protein)
  else if (cat === 'Tandoor & Starters' && item.diet === 'non-veg') {
    if (/(prawn|shrimp|fish tikka)/.test(n)) {
      protein = 33 + jitter(item.id, 3);
      carbs = 5 + jitter(item.id, 2);
      fat = 7 + jitter(item.id, 2);
      fiber = 1;
      benefit = 'Ultra-lean seafood protein with minimal carbs for rapid cutting.';
      highlights = [
        'Exceptional protein-to-calorie ratio for lean definition',
        'Omega-3 fatty acids aid joint & inflammation recovery',
        'Charcoal-grilled with no heavy batter or cream',
      ];
    } else if (/(tangri|kalmi|afghani|malai|reshmi|seekh|mutton|galouti|kakori|shami)/.test(n)) {
      protein = 31 + jitter(item.id, 4);
      carbs = 6 + jitter(item.id, 2);
      fat = 14 + jitter(item.id, 3);
      fiber = 1;
      benefit = 'Dense bioavailable animal protein driving muscle hypertrophy.';
      highlights = [
        'Rich in complete amino acids & leucine for MPS',
        'Natural iron, zinc & vitamin B12 support strength output',
        'Low-carb marinade keeps blood sugar steady',
      ];
    } else {
      protein = 36 + jitter(item.id, 3);
      carbs = 5 + jitter(item.id, 2);
      fat = 9 + jitter(item.id, 2);
      fiber = 1;
      benefit = 'Lean charcoal-roasted protein built for muscle repair & cutting.';
      highlights = [
        'High complete protein with very low carbohydrate load',
        'Yogurt-spice marinade tenderizes without deep frying',
        'Keeps you full for hours during a calorie deficit',
      ];
    }
  }
  // 4. Veg Tandoor / Paneer Tikka / Soya Chaap / Broccoli / Mushroom
  else if (cat === 'Tandoor & Starters' && item.diet === 'veg') {
    if (/(soya|chaap)/.test(n)) {
      protein = 28 + jitter(item.id, 3);
      carbs = 12 + jitter(item.id, 3);
      fat = 10 + jitter(item.id, 2);
      fiber = 5;
      benefit = 'High plant protein & fiber powerhouse for vegetarian lifters.';
      highlights = [
        'Complete soy amino profile rivaling lean meat',
        'High fiber supports digestion & prolonged satiety',
        'Charcoal-grilled flavor with controlled calories',
      ];
    } else if (/(paneer)/.test(n)) {
      protein = 24 + jitter(item.id, 3);
      carbs = 7 + jitter(item.id, 2);
      fat = 17 + jitter(item.id, 3);
      fiber = 2;
      benefit = 'Slow-digesting casein protein ideal for sustained muscle recovery.';
      highlights = [
        'Rich in calcium for bone density under heavy loads',
        'Low-carb grilled prep suitable for keto or cut plans',
        'Slow amino release prevents overnight muscle breakdown',
      ];
    } else if (/(broccoli|mushroom|gobi|corn|lotus|hara bhara|beetroot)/.test(n)) {
      protein = 11 + jitter(item.id, 3);
      carbs = 14 + jitter(item.id, 3);
      fat = 7 + jitter(item.id, 2);
      fiber = 5;
      benefit = 'Micronutrient-dense veggie starter for volume eating on cuts.';
      highlights = [
        'High fiber & water content curb post-workout cravings',
        'Packed with antioxidants, potassium & folate',
        'Light on calories to pair with a main protein bowl',
      ];
    } else {
      protein = 13 + jitter(item.id, 2);
      carbs = 19 + jitter(item.id, 3);
      fat = 11 + jitter(item.id, 2);
      fiber = 4;
    }
  }
  // 5. Egg Dishes across categories
  else if (item.diet === 'egg' && !EXCLUDE_REGEX.test(n)) {
    if (/(egg curry|egg appam|bhurji|egg roll|kothu parotta-egg|egg.*fried)/.test(n)) {
      protein = 21 + jitter(item.id, 3);
      carbs = /(roll|parotta|pav|rice|pulao)/.test(n) ? 34 + jitter(item.id, 4) : 9 + jitter(item.id, 2);
      fat = 13 + jitter(item.id, 3);
      fiber = 3;
      benefit = 'Bioavailable whole-egg protein packed with choline & B vitamins.';
      highlights = [
        'Gold-standard PDCAAS protein score for muscle building',
        'Healthy fats & choline support neuromuscular focus',
        'Ideal quick recovery meal after morning sessions',
      ];
    } else {
      protein = 18;
      carbs = 22;
      fat = 12;
      fiber = 2;
      isGymFriendly = !/(cake|puff|tiramisu|cheesecake|croissant|brioche|opera)/.test(n);
    }
  }
  // 6. North Indian / Regional / South Indian Meat & Seafood Curries
  else if (item.diet === 'non-veg' && /(chicken|mutton|lamb|fish|prawn|kingfish|beef|korma|rogan|handi|kadhai|saag|tikka masala|pepper|fry|moilee|xacuti|cafreal|chettinad|malabar|nihari|keema|haleem|pollichathu|ghee roast|kodi)/.test(n)) {
    if (/(fish|prawn|kingfish|maach|machher|ilish|chingri|moilee|pollichathu|tenga)/.test(n)) {
      protein = 30 + jitter(item.id, 3);
      carbs = 9 + jitter(item.id, 2);
      fat = 13 + jitter(item.id, 3);
      fiber = 2;
      benefit = 'Lean omega-rich seafood protein aiding joint & muscle recovery.';
      highlights = [
        'High complete protein with gentle digestibility',
        'Anti-inflammatory omega-3s protect hard-trained joints',
        'Naturally rich in vitamin D, selenium & iodine',
      ];
    } else if (/(saagwala|saag|pepper|fry|roast|cafreal|bhuna|kadhai|chettinad|xacuti|tawa)/.test(n)) {
      protein = 32 + jitter(item.id, 4);
      carbs = 10 + jitter(item.id, 2);
      fat = 14 + jitter(item.id, 3);
      fiber = 3;
      benefit = 'Spiced lean protein curry delivering strong protein per calorie.';
      highlights = [
        'Low-sugar masala gravy keeps macro targets crisp',
        'Iron-rich spices & greens boost oxygen transport',
        'Pair with plain roti or jeera rice post-training',
      ];
    } else if (/(butter|makhani|malai|lababdar|korma|nihari|haleem|kosha|laal maas|champaran|rogan)/.test(n)) {
      protein = 29 + jitter(item.id, 3);
      carbs = 13 + jitter(item.id, 3);
      fat = 20 + jitter(item.id, 3);
      fiber = 2;
      benefit = 'Calorie-dense high-protein main built for strength & bulk phases.';
      highlights = [
        'Serious protein & calorie load for hardgainers',
        'Sustained energy release across heavy training weeks',
        'Rich in iron, zinc & collagen-supporting bone stock',
      ];
    } else {
      protein = 30 + jitter(item.id, 3);
      carbs = 11 + jitter(item.id, 2);
      fat = 15 + jitter(item.id, 3);
      fiber = 2;
      benefit = 'Classic protein-forward entree for muscle repair & satiety.';
      highlights = [
        'Dense complete amino acids for strength gains',
        'Whole spices like turmeric & ginger aid recovery',
      ];
    }
  }
  // 7. Paneer, Soya, Saag, Dal, Chana, Rajma (Veg Protein Heroes)
  else if (item.diet === 'veg' && /(palak paneer|saag|kafuli|haak|paneer|dal|rajma|chana|chole|madra|dhansak|soya|kadhi|sattu|sprouts|litti|dalma|khichdi)/.test(n) && !EXCLUDE_REGEX.test(n)) {
    if (/(soya|sattu)/.test(n)) {
      protein = 23 + jitter(item.id, 3);
      carbs = 29 + jitter(item.id, 4);
      fat = 9 + jitter(item.id, 2);
      fiber = 7;
      benefit = 'Plant-based protein & slow carbs engineered for vegan/veg strength.';
      highlights = [
        'Exceptional fiber keeps digestion & blood sugar stable',
        'Strong plant protein without cholesterol',
        'Budget-friendly muscle fuel rich in magnesium',
      ];
    } else if (/(palak paneer|saag|kafuli)/.test(n)) {
      protein = 21 + jitter(item.id, 3);
      carbs = 11 + jitter(item.id, 2);
      fat = 16 + jitter(item.id, 3);
      fiber = 5;
      benefit = 'Iron-packed leafy greens + slow-digesting casein paneer protein.';
      highlights = [
        'Nitrates in spinach support blood flow & pump',
        'Calcium & casein sustain recovery for hours',
        'Balanced low-carb profile for clean recomp',
      ];
    } else if (/(paneer)/.test(n)) {
      protein = 22 + jitter(item.id, 2);
      carbs = 14 + jitter(item.id, 3);
      fat = 20 + jitter(item.id, 3);
      fiber = 2;
      benefit = 'Vegetarian slow-release protein & healthy fats for lean bulk.';
      highlights = [
        'Rich in casein protein and muscle-supporting calcium',
        'Keeps energy steady during long training days',
      ];
    } else {
      protein = 15 + jitter(item.id, 3);
      carbs = 34 + jitter(item.id, 5);
      fat = 7 + jitter(item.id, 2);
      fiber = 8;
      benefit = 'High-fiber lentil & legume protein for clean gut-friendly gains.';
      highlights = [
        'Complex low-GI carbs fuel sustained endurance',
        'Rich in plant iron, folate & soluble fiber',
        'Pairs with rice or roti for a complete amino profile',
      ];
    }
  }
  // 8. South Indian Fermented & Light Fuel (Dosa, Idli, Pesarattu, Appam, Puttu, Upma, Rasam)
  else if (cat === 'South Indian' && !EXCLUDE_REGEX.test(n)) {
    if (/(pesarattu|adai|kothu parotta-chicken)/.test(n)) {
      protein = /(chicken)/.test(n) ? 28 : 17 + jitter(item.id, 2);
      carbs = 36 + jitter(item.id, 4);
      fat = 8 + jitter(item.id, 2);
      fiber = 7;
      benefit = 'Protein-rich lentil/moong fuel offering clean pre-workout energy.';
      highlights = [
        'Higher protein than regular rice dosas thanks to whole dals',
        'Steady glucose release powers intense sessions',
        'Naturally rich in plant minerals & fiber',
      ];
    } else if (/(idli|rasam|upma|puttu|idiyappam|appam|neer dosa|set dosa|sambar)/.test(n)) {
      protein = /(sambar|idli|vada)/.test(n) ? 11 + jitter(item.id, 2) : 8 + jitter(item.id, 2);
      carbs = 38 + jitter(item.id, 5);
      fat = 5 + jitter(item.id, 2);
      fiber = 5;
      benefit = 'Light fermented carbs—easy to digest before morning workouts.';
      highlights = [
        'Fermentation boosts nutrient bioavailability & gut comfort',
        'Low fat keeps gastric emptying fast pre-training',
        'Pair with sambar or egg side for a complete meal',
      ];
    } else {
      protein = 10 + jitter(item.id, 2);
      carbs = 42 + jitter(item.id, 4);
      fat = 9 + jitter(item.id, 2);
      fiber = 4;
      benefit = 'Crisp fermented carbs delivering clean energy for cardio & lifts.';
      highlights = [
        'Balanced glycogen replenishment without heavy cream',
        'Gluten-free rice & urad dal base',
      ];
    }
  }
  // 9. Cafe Healthy Plates (Avocado toast, Grain Bowl, Hummus, Pesto, Club, Panini, Shakshuka, Matcha)
  else if (cat === 'Cafe Classics' && !EXCLUDE_REGEX.test(n)) {
    if (/(buddha|bowl|club|chicken|panini|peri-peri|shakshuka)/.test(n)) {
      protein = /(chicken|club|peri-peri)/.test(n) ? 31 + jitter(item.id, 3) : 21 + jitter(item.id, 3);
      carbs = 31 + jitter(item.id, 4);
      fat = 13 + jitter(item.id, 3);
      fiber = 6;
      benefit = 'Modern macro-balanced bistro plate built for clean daily nutrition.';
      highlights = [
        'Solid protein-to-carb ratio for post-workout recovery',
        'Packed with colorful veggies, herbs & healthy fats',
        'Sustained fullness without mid-day energy crash',
      ];
    } else if (/(avocado|hummus|pesto|caprese|mushroom|focaccia|sourdough)/.test(n)) {
      protein = 14 + jitter(item.id, 3);
      carbs = 33 + jitter(item.id, 4);
      fat = 15 + jitter(item.id, 3);
      fiber = 7;
      benefit = 'Heart-healthy fats & slow sourdough carbs for sustained focus.';
      highlights = [
        'Monounsaturated fats support hormone & joint health',
        'Fermented sourdough improves digestibility',
        'High fiber & potassium help prevent cramping',
      ];
    } else if (/(matcha|chai|tea)/.test(n)) {
      protein = n.includes('matcha') ? 5 : 3;
      carbs = 12;
      fat = 3;
      fiber = 1;
      benefit = 'Calm L-theanine + gentle caffeine for dialed-in training focus.';
      highlights = [
        'Smooth energy lift with zero harsh jitters',
        'Rich in catechins & recovery antioxidants',
      ];
    } else if (/(pasta|penne|spaghetti|mac)/.test(n)) {
      protein = 14 + jitter(item.id, 2);
      carbs = 52 + jitter(item.id, 5);
      fat = 16 + jitter(item.id, 3);
      fiber = 4;
      benefit = 'High-carb glycogen fuel suited for endurance & heavy leg days.';
      highlights = [
        'Loads muscle glycogen prior to long runs or volume blocks',
        'Best paired with grilled chicken or paneer extra',
      ];
      isGymFriendly = !/(mac-and-cheese)/.test(item.id);
    } else if (/(latte|cappuccino|flat white|cold coffee|iced)/.test(n)) {
      protein = 7;
      carbs = 18;
      fat = 6;
      fiber = 0;
      benefit = 'Light espresso kick + milk protein for quick pre-gym drive.';
      highlights = [
        'Combines caffeine focus with a touch of dairy protein',
        'Ask for unsweetened prep to keep calories lean',
      ];
    } else {
      isGymFriendly = false;
    }
  }
  // 10. Biryani & Rice (Carb-loading & Lean Bulk Fuel)
  else if (cat === 'Biryani & Rice' && !EXCLUDE_REGEX.test(n)) {
    if (/(chicken|mutton|fish|prawn|keema)/.test(n)) {
      protein = 29 + jitter(item.id, 3);
      carbs = 52 + jitter(item.id, 5);
      fat = 14 + jitter(item.id, 3);
      fiber = 3;
      benefit = 'Complete lean-bulk powerhouse combining protein & glycogen carbs.';
      highlights = [
        'Ideal high-output post-workout meal for muscle growth',
        'Saffron, ginger & cardamom soothe digestion',
        'Replenishes glycogen depleted by heavy compound lifts',
      ];
    } else if (/(egg|paneer|soya)/.test(n)) {
      protein = 21 + jitter(item.id, 3);
      carbs = 50 + jitter(item.id, 5);
      fat = 12 + jitter(item.id, 2);
      fiber = 4;
      benefit = 'Balanced protein-carb bowl built for recovery & lean mass.';
      highlights = [
        'Sustained energy for athletes & high-step days',
        'Combines rice aminos with dense protein add-ins',
      ];
    } else {
      protein = 7 + jitter(item.id, 2);
      carbs = 46 + jitter(item.id, 5);
      fat = 6 + jitter(item.id, 2);
      fiber = 3;
      benefit = 'Fast-digesting clean rice carbs for pre- or post-workout fuel.';
      highlights = [
        'Gentle starch refills muscle glycogen rapidly',
        'Easy to pair with grilled tandoori protein',
      ];
    }
  }
  // 11. Indo-Chinese (Wok bowls, soups, stir-fries)
  else if (cat === 'Indo-Chinese' && !EXCLUDE_REGEX.test(n)) {
    if (/(soup)/.test(n)) {
      protein = n.includes('chicken') ? 16 : 6;
      carbs = 12;
      fat = 4;
      fiber = 3;
      benefit = 'Warm low-calorie starter that primes digestion & keeps cuts easy.';
      highlights = [
        'High volume & hydration with minimal caloric impact',
        'Light ginger-garlic broth aids immunity & recovery',
      ];
    } else if (/(chicken|egg|prawn)/.test(n) && /(chilli|manchurian|garlic pepper|dragon|fried rice)/.test(n)) {
      protein = 26 + jitter(item.id, 3);
      carbs = /(rice|noodle)/.test(n) ? 48 : 16;
      fat = 13 + jitter(item.id, 3);
      fiber = 3;
      benefit = 'High-protein savory wok dish powering heavy training recovery.';
      highlights = [
        'Strong protein serving with bold appetite appeal',
        'Quick carbs replenish post-lift energy reserves',
      ];
    } else if (/(paneer|mushroom|babycorn)/.test(n)) {
      protein = n.includes('paneer') ? 19 : 7;
      carbs = 18;
      fat = 13;
      fiber = 4;
      benefit = 'Satisfying savory protein/veggie bite for active lifestyles.';
      highlights = ['Fresh peppers & scallions add vitamin C & antioxidants'];
    } else {
      protein = 9;
      carbs = 50;
      fat = 13;
      fiber = 4;
      isGymFriendly = /(hakka|burnt|garlic)/.test(n);
      benefit = 'Carb-rich wok bowl best timed around intense cardio or strength work.';
      highlights = ['High energy density for active volume days'];
    }
  }
  // 12. Breads & Healthy Rotis
  else if (cat === 'Breads & Flatbreads' && !EXCLUDE_REGEX.test(n)) {
    if (/(bajra|makki|missi|sattu|akki|phulka|tandoori roti|rumali)/.test(n)) {
      protein = /(sattu|missi)/.test(n) ? 11 : 6;
      carbs = 32 + jitter(item.id, 3);
      fat = 4 + jitter(item.id, 2);
      fiber = 6;
      benefit = 'Whole-grain complex flatbread carbs for steady workout fuel.';
      highlights = [
        'High fiber & slow glycemic release prevent crashes',
        'Millets & roasted gram deliver magnesium & iron',
      ];
    } else if (/(keema|paneer paratha|paneer kulcha)/.test(n)) {
      protein = n.includes('keema') ? 22 : 15;
      carbs = 36;
      fat = 14;
      fiber = 4;
      benefit = 'Stuffed high-protein flatbread fueling big bulking appetites.';
      highlights = ['Packs hearty calories and protein in one portable plate'];
    } else {
      protein = 7;
      carbs = 38;
      fat = 8;
      fiber = 3;
      isGymFriendly = !/(peshawari|cheese garlic)/.test(n);
      benefit = 'Clean starch pairing alongside tandoori meats or rich dal.';
      highlights = ['Simple carb base to top up glycogen post-workout'];
    }
  }
  // 13. Momos & Healthy Steamed Street Bites / Combos
  else if (/(steamed.*momo|chicken momo|paneer momo|jhol momo|poha|sprout|dal pitha|kathi roll|thali|tiffin|sadya|bhog)/.test(n) && !EXCLUDE_REGEX.test(n)) {
    if (/(thali|platter|box|feast|combo)/.test(n)) {
      protein = /(nonveg|non-veg|chicken|biryani|family)/.test(n) ? 38 + jitter(item.id, 5) : 24 + jitter(item.id, 4);
      carbs = 62 + jitter(item.id, 8);
      fat = 18 + jitter(item.id, 4);
      fiber = 8;
      benefit = 'Full-spectrum recovery platter with balanced protein, carbs & fiber.';
      highlights = [
        'Complete meal diversity supporting micronutrients & gains',
        'Strong total protein load ideal after marathon or leg sessions',
      ];
    } else if (/(kathi roll)/.test(n)) {
      protein = /(chicken|mutton)/.test(n) ? 26 : /(egg|paneer)/.test(n) ? 19 : 14;
      carbs = 36;
      fat = 13;
      fiber = 3;
      benefit = 'Grab-and-go protein wrap engineered for post-gym convenience.';
      highlights = ['Easy macros to eat on the move right after leaving the gym'];
    } else if (/(momo|pitha)/.test(n)) {
      protein = /(chicken)/.test(n) ? 19 : /(paneer)/.test(n) ? 16 : 9;
      carbs = 34;
      fat = 5;
      fiber = 3;
      benefit = 'Steamed, low-fat energy bites with zero deep-frying oil.';
      highlights = ['Steaming locks in moisture while slashing excess calories'];
    } else {
      protein = 8;
      carbs = 36;
      fat = 6;
      fiber = 4;
      benefit = 'Light morning complex carbs to fuel training cleanly.';
      highlights = ['Iron-rich flattened rice topped with fresh herbs & lime'];
    }
  }
  // 14. Explicit Bakery / Mithai / Fried Snacks (Indulgences — excluded from default Gym tab)
  else {
    protein = 5;
    carbs = 44;
    fat = 16;
    fiber = 1;
    isGymFriendly = false;
    benefit = 'Better enjoyed as a planned cheat meal or refeed treat.';
    highlights = ['Higher refined sugar or fat density relative to protein'];
  }

  // Hard guard against obvious desserts/deep-fried snacks sneaking in
  const isDeepFriedSnack = /(koliwada|lollipop|kurkure momo|pakora|bonda|punugulu|samosa|kachori|spring roll|chopsuey|chinese bhel|vada pav|bhatura|luchi)/i.test(n);
  if (
    isDeepFriedSnack ||
    (EXCLUDE_REGEX.test(n) && !/(soya|paneer tik|sprout|avocado|espresso|americano)/.test(n))
  ) {
    isGymFriendly = false;
  }

  // Special check for Bakery & Mithai items (exclude except plain sourdough/multigrain bread)
  if (cat === 'Mithai & Desserts') {
    isGymFriendly = false;
  }
  if (cat === 'Bakery & Pastries' && !/(sourdough|multigrain|baguette)/.test(n)) {
    isGymFriendly = false;
  }
  if (cat === 'Bakery & Pastries' && /(sourdough|multigrain)/.test(n)) {
    isGymFriendly = true;
    protein = 11;
    carbs = 38;
    fat = 3;
    fiber = 6;
    benefit = 'Artisanal slow-fermented bread with fiber for clean carb-loading.';
    highlights = ['Low fat & zero refined icing', 'Sustained energy for endurance athletes'];
  }

  // Final macro math
  protein = roundTo(protein);
  carbs = roundTo(carbs);
  fat = roundTo(fat);
  fiber = roundTo(fiber);
  const calories = Math.max(5, roundTo(protein * 4 + carbs * 4 + fat * 9, 5));
  const proteinPer100Cal = Number(((protein / Math.max(1, calories)) * 100).toFixed(1));

  const goals: Exclude<GymGoalTag, 'all'>[] = [];
  if (isGymFriendly) {
    if (protein >= 22) goals.push('high_protein');
    if (calories <= 390 && (proteinPer100Cal >= 5.5 || calories <= 90)) goals.push('fat_loss');
    if (protein >= 20 && calories >= 280) goals.push('muscle_gain');
    if (
      CLEAN_COFFEE_REGEX.test(n) ||
      /(matcha|idli|pesarattu|dosa|poha|upma|puttu|sourdough|multigrain|momo|bajra|banana|rice|chaas|coconut|toast)/.test(n) ||
      (carbs >= 24 && carbs <= 52 && fat <= 12)
    ) {
      goals.push('pre_workout');
    }
    if (protein >= 18 && carbs >= 14) goals.push('post_workout');
    if (carbs <= 18 && (protein >= 10 || calories <= 90)) goals.push('low_carb');
  }

  // Timing label
  let timing: DishNutrition['timing'] = 'Anytime Fuel';
  if (CLEAN_COFFEE_REGEX.test(n) || /(matcha)/.test(n)) timing = 'Pre-Workout';
  else if (goals.includes('fat_loss') && protein >= 24) timing = 'Cutting Meal';
  else if (goals.includes('high_protein') && carbs >= 22) timing = 'Post-Workout';
  else if (goals.includes('muscle_gain') && calories >= 360) timing = 'Lean Bulk';
  else if (goals.includes('pre_workout')) timing = 'Pre-Workout';
  else if (goals.includes('post_workout')) timing = 'Recovery Fuel';

  // Composite Fitness Score (0-100)
  const rawScore = isGymFriendly
    ? Math.min(100, Math.round(protein * 1.9 + proteinPer100Cal * 3.2 + fiber * 1.8 - Math.max(0, fat - 16) * 1.1))
    : Math.max(10, Math.round(protein * 1.2));

  const tier: DishNutrition['tier'] =
    rawScore >= 76 ? 'Elite' : rawScore >= 56 ? 'Strong' : rawScore >= 38 ? 'Lean' : 'Fuel';

  const result: DishNutrition = {
    calories,
    protein,
    carbs,
    fat,
    fiber,
    proteinPer100Cal,
    isGymFriendly,
    goals,
    timing,
    score: rawScore,
    tier,
    benefit,
    highlights,
    macroSplit: buildMacroSplit(protein, carbs, fat),
  };

  nutritionCache.set(cacheKey, result);
  return result;
}

export function getGoalLabel(goal: GymGoalTag): string {
  return GYM_GOAL_TABS.find((g) => g.id === goal)?.label || 'All Gym Fuel';
}

export function formatMacroSummary(n: DishNutrition): string {
  return `${n.calories} kcal · P ${n.protein}g · C ${n.carbs}g · F ${n.fat}g`;
}

// Keep unused `text` avoided cleanly by checking description accents
export function matchesGymGoal(n: DishNutrition, goal: GymGoalTag): boolean {
  if (!n.isGymFriendly) return false;
  if (goal === 'all') return true;
  return n.goals.includes(goal);
}
