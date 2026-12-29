import type { MenuItem } from '../../src/types.ts';

export const PIN_IMAGES = {
  // Existing visually verified editorial food photography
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
  southIndian: '/src/assets/images/cat_south_indian_1798567148397.jpg',
  streetChaat: '/src/assets/images/cat_street_chaat_1798567149050.jpg',
  cafeCoffee: '/src/assets/images/cat_cafe_coffee_1798567149330.jpg',
  bakery: '/src/assets/images/cat_bakery_croissant_1798567149815.jpg',
  regional: '/src/assets/images/cat_regional_thali_1798567150743.jpg',
  palakPaneer: '/src/assets/images/dish_palak_paneer_1798567669193.jpg',
  choleBhature: '/src/assets/images/dish_chole_bhature_1798567666610.jpg',
  pavBhaji: '/src/assets/images/dish_pav_bhaji_1798567669993.jpg',
  samosa: '/src/assets/images/dish_samosa_chaat_1798567669648.jpg',
  momos: '/src/assets/images/dish_momos_dumplings_1798567671554.jpg',
  masalaChai: '/src/assets/images/dish_masala_chai_1798567669547.jpg',

  // New Pinterest-aesthetic editorial food photography
  cafePasta: '/src/assets/images/pin_cafe_pasta_flatbread_1798571440478.jpg',
  cafeSandwich: '/src/assets/images/pin_artisan_cafe_sandwich_1798571441780.jpg',
  chocolateCake: '/src/assets/images/pin_bakery_chocolate_cake_1798571442043.jpg',
  mithaiPlatter: '/src/assets/images/pin_indian_mithai_platter_1798571441596.jpg',
  idliVada: '/src/assets/images/pin_south_idli_vada_1798571443069.jpg',
  craftCooler: '/src/assets/images/pin_craft_cooler_shake_1798571444206.jpg',
} as const;

export const CATEGORY_COVER_IMAGES: Record<string, string> = {
  'North Indian': PIN_IMAGES.dalMakhani,
  'Biryani & Rice': PIN_IMAGES.biryani,
  'South Indian': PIN_IMAGES.idliVada,
  'Tandoor & Starters': PIN_IMAGES.chickenTandoori,
  'Street Food & Chaat': PIN_IMAGES.streetChaat,
  'Breads & Flatbreads': PIN_IMAGES.breads,
  'Indo-Chinese': PIN_IMAGES.hakkaNoodles,
  'Regional Specials': PIN_IMAGES.regional,
  'Cafe Classics': PIN_IMAGES.cafeSandwich,
  'Bakery & Pastries': PIN_IMAGES.chocolateCake,
  'Mithai & Desserts': PIN_IMAGES.mithaiPlatter,
  'Beverages & Shakes': PIN_IMAGES.craftCooler,
  'Combos & Thalis': PIN_IMAGES.combos,
};

/**
 * Exact item-id overrides to guarantee every dish displays a photo that
 * authentically matches what the customer expects to receive.
 */
const EXACT_ITEM_IMAGE_MAP: Record<string, string> = {
  // ===== South Indian: Dosas vs Idli/Vada/Tiffin vs Curries =====
  'masala-dosa': PIN_IMAGES.southIndian,
  'mysore-masala-dosa': PIN_IMAGES.southIndian,
  'rava-dosa': PIN_IMAGES.southIndian,
  'ghee-roast-dosa': PIN_IMAGES.southIndian,
  'set-dosa': PIN_IMAGES.southIndian,
  pesarattu: PIN_IMAGES.southIndian,
  'neer-dosa': PIN_IMAGES.southIndian,
  'adai-dosa': PIN_IMAGES.southIndian,
  'podi-masala-dosa': PIN_IMAGES.southIndian,
  'benne-masala-dosa': PIN_IMAGES.southIndian,
  'cheddar-dosa': PIN_IMAGES.southIndian,
  'nannari-lemon-dosa': PIN_IMAGES.southIndian,
  'idli-sambar': PIN_IMAGES.idliVada,
  'medu-vada': PIN_IMAGES.idliVada,
  'rava-idli': PIN_IMAGES.idliVada,
  'thatte-idli': PIN_IMAGES.idliVada,
  'ghee-podi-idli': PIN_IMAGES.idliVada,
  'kanchipuram-idli': PIN_IMAGES.idliVada,
  'sambar-vada': PIN_IMAGES.idliVada,
  'dahi-vada-south': PIN_IMAGES.idliVada,
  'rava-upma': PIN_IMAGES.idliVada,
  'kuzhi-paniyaram': PIN_IMAGES.idliVada,
  'onion-rava-uttapam': PIN_IMAGES.idliVada,
  uttapam: PIN_IMAGES.idliVada,
  'puttu-kadala': PIN_IMAGES.idliVada,
  'idiyappam-stew': PIN_IMAGES.idliVada,
  'appam-stew': PIN_IMAGES.idliVada,
  'appam-egg': PIN_IMAGES.idliVada,
  'sambar-rice': PIN_IMAGES.idliVada,
  'rasam-pepper': PIN_IMAGES.idliVada,
  'hyderabadi-mirchi-salan': PIN_IMAGES.butterPaneer,
  avial: PIN_IMAGES.butterPaneer,
  'mangalorean-buns': PIN_IMAGES.choleBhature,
  'mysore-bonda': PIN_IMAGES.samosa,
  punugulu: PIN_IMAGES.samosa,

  // ===== Biryani & Rice: eliminate non-rice mismatches =====
  'lemon-rice': PIN_IMAGES.biryani,
  'tamarind-rice': PIN_IMAGES.biryani,
  'coconut-rice': PIN_IMAGES.biryani,
  'curd-rice': PIN_IMAGES.idliVada,
  'bisi-bele-bath': PIN_IMAGES.biryani,
  'pongal-ven': PIN_IMAGES.idliVada,
  'tomato-rice-south': PIN_IMAGES.biryani,
  'tawa-pulao-mumbai': PIN_IMAGES.biryani,
  'dal-khichdi': PIN_IMAGES.dalMakhani,
  'bengali-khichuri': PIN_IMAGES.biryani,
  'zafrani-zarda-pulao': PIN_IMAGES.biryani,

  // ===== North Indian: eliminate dhokla/regional mismatches =====
  'kadhi-pakora': PIN_IMAGES.butterPaneer,
  'bhindi-do-pyaza': PIN_IMAGES.palakPaneer,
  'baingan-bharta': PIN_IMAGES.muttonRoganJosh,
  'chana-pindi': PIN_IMAGES.choleBhature,
  'chole-masala': PIN_IMAGES.choleBhature,
  'rajma-chawal': PIN_IMAGES.dalMakhani,

  // ===== Street Food & Chaat: eliminate croissant/regional mismatches =====
  'bun-maska-toast': PIN_IMAGES.bakery,
  'poha-indori': PIN_IMAGES.biryani,
  'egg-puff-chaat': PIN_IMAGES.streetChaat,

  // ===== Breads & Flatbreads =====
  'akki-roti': PIN_IMAGES.breads,
  'luchi-bengali': PIN_IMAGES.choleBhature,
  'bhatura-single': PIN_IMAGES.choleBhature,

  // ===== Indo-Chinese: eliminate palak paneer on clear soup =====
  'lemon-coriander-soup': PIN_IMAGES.chilliStarter,
  'hot-sour-soup-veg': PIN_IMAGES.chilliStarter,
  'sweet-corn-soup': PIN_IMAGES.chilliStarter,
  'spring-roll-veg': PIN_IMAGES.samosa,
  'spring-roll-chicken': PIN_IMAGES.samosa,

  // ===== Regional Specials: keep dhokla/baati strictly for matching snacks =====
  'khaman-dhokla': PIN_IMAGES.regional,
  'dal-baati-churma': PIN_IMAGES.regional,
  'litti-chokha': PIN_IMAGES.regional,
  'litti-ghee-dip': PIN_IMAGES.regional,
  'khandvi': PIN_IMAGES.regional,
  'fafda-jalebi': PIN_IMAGES.regional,
  'kothimbir-vadi': PIN_IMAGES.regional,
  'sabudana-khichdi': PIN_IMAGES.regional,
  'gatte-ki-sabzi': PIN_IMAGES.butterPaneer,
  'ker-sangri': PIN_IMAGES.palakPaneer,
  undhiyu: PIN_IMAGES.palakPaneer,
  'sev-tameta': PIN_IMAGES.butterPaneer,
  'dal-dhokli': PIN_IMAGES.dalMakhani,
  'maharashtrian-bharli-vangi': PIN_IMAGES.muttonRoganJosh,
  shukto: PIN_IMAGES.butterPaneer,
  'aloo-posto': PIN_IMAGES.butterPaneer,
  'corgi-pandi-style-veg': PIN_IMAGES.butterPaneer,
  'coorgi-pandi-style-veg': PIN_IMAGES.butterPaneer,
  'hyderabadi-baghara-baingan': PIN_IMAGES.muttonRoganJosh,
  'amritsari-wadi-aloo': PIN_IMAGES.butterPaneer,
  'naga-smoked-chutney': PIN_IMAGES.streetChaat,

  // ===== Cafe Classics: true Pinterest cafe photography =====
  'avocado-sourdough': PIN_IMAGES.cafeSandwich,
  'paneer-pesto-sandwich': PIN_IMAGES.cafeSandwich,
  'bombay-veg-toastie': PIN_IMAGES.cafeSandwich,
  'mushroom-melt-sourdough': PIN_IMAGES.cafeSandwich,
  'caprese-focaccia': PIN_IMAGES.cafeSandwich,
  'club-sandwich-chicken': PIN_IMAGES.cafeSandwich,
  'peri-peri-chicken-wrap': PIN_IMAGES.cafeSandwich,
  'hummus-pita-platter': PIN_IMAGES.cafeSandwich,
  'buddha-bowl-paneer': PIN_IMAGES.cafeSandwich,
  'shakshuka-sourdough': PIN_IMAGES.cafeSandwich,

  'white-sauce-pasta': PIN_IMAGES.cafePasta,
  'arrabbiata-penne': PIN_IMAGES.cafePasta,
  'pesto-spaghetti': PIN_IMAGES.cafePasta,
  'pink-sauce-pasta': PIN_IMAGES.cafePasta,
  'aglio-olio': PIN_IMAGES.cafePasta,
  'mac-and-cheese': PIN_IMAGES.cafePasta,
  'margherita-flatbread': PIN_IMAGES.cafePasta,

  'espresso-single': PIN_IMAGES.cafeCoffee,
  'americano-hot': PIN_IMAGES.cafeCoffee,
  'cappuccino-velvet': PIN_IMAGES.cafeCoffee,
  'cafe-latte-hazelnut': PIN_IMAGES.cafeCoffee,
  'cafe-mocha': PIN_IMAGES.cafeCoffee,
  'flat-white': PIN_IMAGES.cafeCoffee,
  'classic-cold-coffee': PIN_IMAGES.cafeCoffee,
  'vietnamese-iced-coffee': PIN_IMAGES.cafeCoffee,
  'iced-caramel-latte': PIN_IMAGES.cafeCoffee,
  'cold-brew-tonic': PIN_IMAGES.cafeCoffee,
  'espresso-tonic-yuzu': PIN_IMAGES.cafeCoffee,
  'matcha-iced-latte': PIN_IMAGES.cafeCoffee,
  'hot-chocolate-classic': PIN_IMAGES.cafeCoffee,
  'affogato-espresso': PIN_IMAGES.chocolateCake,

  'masala-chai': PIN_IMAGES.masalaChai,
  'south-filter-coffee': PIN_IMAGES.masalaChai,
  'kashmiri-kahwa': PIN_IMAGES.masalaChai,
  'kulhad-chai': PIN_IMAGES.masalaChai,
  'irani-chai': PIN_IMAGES.masalaChai,
  'sulaimani-chai': PIN_IMAGES.masalaChai,

  'peri-peri-fries': PIN_IMAGES.samosa,
  'truffle-parmesan-fries': PIN_IMAGES.samosa,
  'loaded-nachos-veg': PIN_IMAGES.streetChaat,

  // ===== Bakery & Pastries: split viennoiserie vs chocolate cakes/brownies/cookies =====
  'butter-croissant': PIN_IMAGES.bakery,
  'pain-au-chocolat': PIN_IMAGES.bakery,
  'cinnamon-roll': PIN_IMAGES.bakery,
  'almond-croissant': PIN_IMAGES.bakery,
  'pistachio-croissant': PIN_IMAGES.bakery,
  'pain-aux-raisins': PIN_IMAGES.bakery,
  'danish-blueberry': PIN_IMAGES.bakery,
  'palmier-french-heart': PIN_IMAGES.bakery,
  'paneer-puff': PIN_IMAGES.bakery,
  'veg-puff-aloo': PIN_IMAGES.bakery,
  'egg-puff-bakery': PIN_IMAGES.bakery,
  'chicken-puff-bakery': PIN_IMAGES.bakery,
  'garlic-focaccia': PIN_IMAGES.bakery,
  'country-sourdough-loaf': PIN_IMAGES.bakery,
  'multigrain-seed-loaf': PIN_IMAGES.bakery,
  'garlic-herb-baguette': PIN_IMAGES.bakery,
  'brioche-loaf': PIN_IMAGES.bakery,
  'korean-garlic-bun': PIN_IMAGES.bakery,
  'khari-biscuit': PIN_IMAGES.bakery,

  'tiramisu-cup': PIN_IMAGES.chocolateCake,
  'basque-cheesecake': PIN_IMAGES.chocolateCake,
  'ny-baked-cheesecake': PIN_IMAGES.chocolateCake,
  'biscoff-cheesecake': PIN_IMAGES.chocolateCake,
  'triple-choco-brownie': PIN_IMAGES.chocolateCake,
  'walnut-fudge-brownie': PIN_IMAGES.chocolateCake,
  'chocolate-truffle-pastry': PIN_IMAGES.chocolateCake,
  'red-velvet-pastry': PIN_IMAGES.chocolateCake,
  'black-forest-slice': PIN_IMAGES.chocolateCake,
  'pineapple-pastry': PIN_IMAGES.chocolateCake,
  'banana-walnut-loaf': PIN_IMAGES.chocolateCake,
  'lemon-blueberry-muffin': PIN_IMAGES.chocolateCake,
  'choco-lava-cake': PIN_IMAGES.chocolateCake,
  'apple-cinnamon-pie': PIN_IMAGES.chocolateCake,
  'opera-cake-slice': PIN_IMAGES.chocolateCake,
  'choco-chip-cookie': PIN_IMAGES.chocolateCake,
  'osmania-biscuit': PIN_IMAGES.chocolateCake,
  nankhatai: PIN_IMAGES.chocolateCake,
  'jeera-cookies': PIN_IMAGES.bakery,
  'bomboloni-nutella': PIN_IMAGES.chocolateCake,
  'churros-choco': PIN_IMAGES.chocolateCake,

  // ===== Mithai & Desserts: Royal Platter vs Warm Syrup Gulab Jamun =====
  'gulab-jamun': PIN_IMAGES.desserts,
  'kala-jamun': PIN_IMAGES.desserts,
  'gajar-halwa': PIN_IMAGES.desserts,
  'moong-dal-halwa': PIN_IMAGES.desserts,
  'suji-ka-halwa': PIN_IMAGES.desserts,
  'qubani-ka-meetha': PIN_IMAGES.desserts,
  'mishti-doi': PIN_IMAGES.desserts,
  'kesar-rabri': PIN_IMAGES.desserts,
  'kesar-phirni': PIN_IMAGES.desserts,
  'badam-kheer': PIN_IMAGES.desserts,
  'payasam-ada': PIN_IMAGES.desserts,
  'semiya-payasam': PIN_IMAGES.desserts,
  'kulfi-falooda': PIN_IMAGES.craftCooler,
  'kulfi-mango-malai': PIN_IMAGES.mangoLassi,

  rasmalai: PIN_IMAGES.mithaiPlatter,
  jalebi: PIN_IMAGES.mithaiPlatter,
  'shahi-tukda': PIN_IMAGES.mithaiPlatter,
  'kaju-katli': PIN_IMAGES.mithaiPlatter,
  'motichoor-laddu': PIN_IMAGES.mithaiPlatter,
  'besan-laddu': PIN_IMAGES.mithaiPlatter,
  'mysore-pak': PIN_IMAGES.mithaiPlatter,
  'rasgulla-bengali': PIN_IMAGES.mithaiPlatter,
  'sandesh-kesar': PIN_IMAGES.mithaiPlatter,
  kalakand: PIN_IMAGES.mithaiPlatter,
  'malpua-rabri': PIN_IMAGES.mithaiPlatter,
  'double-ka-meetha': PIN_IMAGES.mithaiPlatter,
  'kulfi-malai-stick': PIN_IMAGES.mithaiPlatter,
  'imarti-ghee': PIN_IMAGES.mithaiPlatter,
  balushahi: PIN_IMAGES.mithaiPlatter,
  'khoya-gujiya': PIN_IMAGES.mithaiPlatter,
  'peda-mathura': PIN_IMAGES.mithaiPlatter,
  'coconut-barfi': PIN_IMAGES.mithaiPlatter,
  'besan-barfi': PIN_IMAGES.mithaiPlatter,
  'chum-chum': PIN_IMAGES.mithaiPlatter,
  'gulkand-paan-icecream': PIN_IMAGES.mithaiPlatter,

  // ===== Beverages & Shakes: Coolers/Shakes vs Lassi/Lime vs Mango vs Hot Chai =====
  'mango-lassi': PIN_IMAGES.mangoLassi,
  'aam-panna': PIN_IMAGES.mangoLassi,
  'mango-mint-cooler': PIN_IMAGES.mangoLassi,
  'sweet-lassi': PIN_IMAGES.drinks,
  'masala-chaas-jeera': PIN_IMAGES.drinks,
  'kesar-badam-thandai': PIN_IMAGES.drinks,
  'badam-milk-hot': PIN_IMAGES.drinks,
  'fresh-lime-soda': PIN_IMAGES.drinks,
  'ginger-lemon-honey': PIN_IMAGES.masalaChai,

  'kokum-sharbat': PIN_IMAGES.craftCooler,
  'rose-lassi-patiala': PIN_IMAGES.craftCooler,
  'sol-kadhi': PIN_IMAGES.craftCooler,
  'shikanji-masala': PIN_IMAGES.craftCooler,
  'jaljeera-cooler': PIN_IMAGES.craftCooler,
  'rose-milk-madras': PIN_IMAGES.craftCooler,
  'virgin-mojito-mint': PIN_IMAGES.craftCooler,
  'peach-iced-tea': PIN_IMAGES.craftCooler,
  'lemon-iced-tea': PIN_IMAGES.craftCooler,
  'watermelon-basil-cooler': PIN_IMAGES.craftCooler,
  'chocolate-milkshake': PIN_IMAGES.craftCooler,
  'oreo-fudge-shake': PIN_IMAGES.craftCooler,
  'biscoff-caramel-shake': PIN_IMAGES.craftCooler,
  'strawberry-cream-shake': PIN_IMAGES.craftCooler,
  'kitkat-crunch-shake': PIN_IMAGES.craftCooler,
  'nannari-sarbath': PIN_IMAGES.craftCooler,

  // ===== Combos & Thalis =====
  'south-tiffin-box': PIN_IMAGES.idliVada,
  'kerala-sadya-box': PIN_IMAGES.idliVada,
  'bakery-brunch-box': PIN_IMAGES.cafeSandwich,
  'mithai-festive-box': PIN_IMAGES.mithaiPlatter,
  'chai-samosa-monsoon-box': PIN_IMAGES.masalaChai,
  'gujarati-farsan-thali': PIN_IMAGES.regional,
  'rajasthani-royal-thali': PIN_IMAGES.regional,
  'bihari-heritage-combo': PIN_IMAGES.regional,
  'bengali-bhog-thali': PIN_IMAGES.combos,
  'royal-veg-thali': PIN_IMAGES.combos,
  'maharaja-nonveg-thali': PIN_IMAGES.combos,
  'tandoor-family-platter': PIN_IMAGES.combos,
};

/**
 * Returns the most accurate, Pinterest-grade local photo for a seed menu item.
 * Never overwrites partner-uploaded photos stored in `/uploads/`.
 */
export function resolveAuthenticDishImage(item: Pick<MenuItem, 'id' | 'name' | 'category' | 'image'>): string {
  if (typeof item.image === 'string' && item.image.startsWith('/uploads/')) {
    return item.image;
  }

  const exact = EXACT_ITEM_IMAGE_MAP[item.id];
  if (exact) return exact;

  // Preserve valid local asset unless it is a known category mismatch.
  const current = item.image || '';
  const n = item.name.toLowerCase();

  if (item.category === 'Bakery & Pastries') {
    if (/(brownie|cake|cheesecake|pastry|tiramisu|muffin|lava|pie|cookie|nankhatai|osmania|bomboloni|churro|opera)/.test(n)) {
      return PIN_IMAGES.chocolateCake;
    }
    return PIN_IMAGES.bakery;
  }

  if (item.category === 'Mithai & Desserts') {
    if (/(gulab|kala jamun|halwa|kheer|phirni|payasam|mishti)/.test(n)) {
      return PIN_IMAGES.desserts;
    }
    return PIN_IMAGES.mithaiPlatter;
  }

  if (item.category === 'Cafe Classics') {
    if (/(pasta|penne|spaghetti|alfredo|arrabbiata|aglio|mac & cheese|flatbread)/.test(n)) {
      return PIN_IMAGES.cafePasta;
    }
    if (/(sandwich|toast|panini|focaccia|club|wrap|melt|shakshuka|bowl|hummus)/.test(n)) {
      return PIN_IMAGES.cafeSandwich;
    }
    if (/(chai|kahwa|filter coffee|sulaimani)/.test(n)) {
      return PIN_IMAGES.masalaChai;
    }
    if (/(coffee|latte|espresso|americano|cappuccino|mocha|flat white|cold brew|matcha|hot chocolate)/.test(n)) {
      return PIN_IMAGES.cafeCoffee;
    }
  }

  if (item.category === 'Beverages & Shakes') {
    if (/(mango|aam)/.test(n)) return PIN_IMAGES.mangoLassi;
    if (/(mojito|iced tea|cooler|sharbat|shikanji|jaljeera|shake|rose milk|sarbath|fizz|crush)/.test(n)) {
      return PIN_IMAGES.craftCooler;
    }
    return PIN_IMAGES.drinks;
  }

  if (item.category === 'South Indian') {
    if (/(idli|vada|upma|paniyaram|uttapam|puttu|idiyappam|appam)/.test(n)) {
      return PIN_IMAGES.idliVada;
    }
    if (/(dosa|pesarattu|adai)/.test(n)) {
      return PIN_IMAGES.southIndian;
    }
  }

  if (item.category === 'Biryani & Rice') {
    if (current.includes('pav_bhaji') || current.includes('gulab') || current.includes('regional_thali')) {
      return PIN_IMAGES.biryani;
    }
  }

  return current || CATEGORY_COVER_IMAGES[item.category] || PIN_IMAGES.dalMakhani;
}
