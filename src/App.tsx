import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Crown,
  Dumbbell,
  ExternalLink,
  Heart,
  MapPin,
  Minus,
  Phone,
  Plus,
  QrCode,
  ReceiptIndianRupee,
  Search,
  ShoppingBag,
  Smile,
  Star,
  Truck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {
  CartSelection,
  CategorySummary,
  MenuItem,
  Order,
  RestaurantInfo,
  Review,
  SavedAddress,
} from './types';
import { AccountModal, type AccountTab } from './components/AccountModal';
import { BottomNav } from './components/BottomNav';
import { CartDrawer } from './components/CartDrawer';
import { BrandStudioModal } from './components/BrandStudioModal';
import { DietMark } from './components/DietMark';
import { DishCustomizeModal } from './components/DishCustomizeModal';
import { DishImage } from './components/DishImage';
import { Footer } from './components/Footer';
import { GymStatsBar } from './components/GymStatsBar';
import { Header, type AppView } from './components/Header';
import { PartnerPortalView } from './components/PartnerPortalView';
import { PromoCarousel, type AdSlide } from './components/PromoCarousel';
import { ReserveModal } from './components/ReserveModal';
import { TableQrModal } from './components/TableQrModal';
import { TrackOrderView } from './components/TrackOrderView';
import { getDishNutrition, matchesGymGoal, type GymGoalTag } from './utils/gymNutrition';
import {
  applyThemePreset,
  loadBrandConfig,
  saveBrandConfig,
  type BrandConfig,
} from './utils/brandConfig';

const HERO_DINING_IMAGE = '/src/assets/images/hero_minimal_dining_1798566068545.jpg';
const HERO_PLATING_IMAGE = '/src/assets/images/hero_minimal_plating_1798566069056.jpg';
const HERO_LOUNGE_IMAGE = '/src/assets/images/hero_minimal_lounge_1798566068455.jpg';

const STORAGE_CART_KEY = 'universal_restro_cart_v1';
const STORAGE_FAVS_KEY = 'universal_restro_favs_v1';
const STORAGE_ADDRS_KEY = 'universal_restro_addresses_v1';
const STORAGE_HISTORY_KEY = 'universal_restro_history_v1';
const STORAGE_GOLD_KEY = 'universal_restro_gold_v1';
const STORAGE_LOCATION_KEY = 'universal_restro_location_v1';

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [trackedOrderId, setTrackedOrderId] = useState<string>('TD-1041');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [restaurant, setRestaurant] = useState<RestaurantInfo | null>(null);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'non-veg' | 'egg'>('all');
  const [gymMode, setGymMode] = useState(false);
  const [gymGoal, setGymGoal] = useState<GymGoalTag>('all');
  const [under200Only, setUnder200Only] = useState(false);
  const [bestsellersOnly, setBestsellersOnly] = useState(false);
  const [showFavsOnly, setShowFavsOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'popular' | 'rating' | 'price_asc' | 'price_desc' | 'protein_desc' | 'calories_asc'>('popular');
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [filteredVisibleCount, setFilteredVisibleCount] = useState<number>(48);

  // Persisted consumer state
  const [cart, setCart] = useState<CartSelection[]>(() =>
    readStoredJson<CartSelection[]>(STORAGE_CART_KEY, [])
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    readStoredJson<string[]>(STORAGE_FAVS_KEY, [])
  );
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>(() =>
    readStoredJson<SavedAddress[]>(STORAGE_ADDRS_KEY, [])
  );
  const [orderHistory, setOrderHistory] = useState<Order[]>(() =>
    readStoredJson<Order[]>(STORAGE_HISTORY_KEY, [])
  );
  const [goldMember, setGoldMember] = useState<boolean>(() =>
    readStoredJson<boolean>(STORAGE_GOLD_KEY, false)
  );
  const [brand, setBrand] = useState<BrandConfig>(() => loadBrandConfig());
  const [brandStudioOpen, setBrandStudioOpen] = useState(false);

  const [customerLocation, setCustomerLocation] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_LOCATION_KEY) || 'City Center';
    } catch {
      return 'City Center';
    }
  });

  useEffect(() => {
    applyThemePreset(brand.themeId);
    saveBrandConfig(brand);
  }, [brand]);

  // Overlays & modals
  const [promoCode, setPromoCode] = useState<string>('');
  const [cartOpen, setCartOpen] = useState(false);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [tableQrOpen, setTableQrOpen] = useState(false);
  const [tableQrTab, setTableQrTab] = useState<'generate' | 'simulate'>('generate');
  const [activeTable, setActiveTable] = useState<string | null>(() => {
    try {
      const param = new URLSearchParams(window.location.search).get('table');
      const clean = param ? param.replace(/[^a-zA-Z0-9\s-]/g, '').trim().slice(0, 20) : '';
      return clean || null;
    } catch {
      return null;
    }
  });
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<AccountTab>('orders');
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Review form
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [revName, setRevName] = useState('');
  const [revDish, setRevDish] = useState('Chicken Handi');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revError, setRevError] = useState<string | null>(null);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const handleStartTableOrder = useCallback((tableNum: string) => {
    setActiveTable(tableNum);
    setActiveView('home');
    setToast(`Table ${tableNum} active — browse & order directly to your table`);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('table', tableNum);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history API restrictions
    }
    window.setTimeout(() => {
      document.getElementById('menu-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }, []);

  const handleClearActiveTable = useCallback(() => {
    setActiveTable(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('table');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history API restrictions
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore quota
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FAVS_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore quota
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ADDRS_KEY, JSON.stringify(savedAddresses));
    } catch {
      // Ignore quota
    }
  }, [savedAddresses]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(orderHistory));
    } catch {
      // Ignore quota
    }
  }, [orderHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_GOLD_KEY, JSON.stringify(goldMember));
    } catch {
      // Ignore quota
    }
  }, [goldMember]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LOCATION_KEY, customerLocation);
    } catch {
      // Ignore quota
    }
  }, [customerLocation]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2600);
  }, []);

  const loadStorefront = useCallback(async () => {
    setLoadingMenu(true);
    setMenuError(null);
    try {
      const [restRes, catRes, menuRes, revRes] = await Promise.all([
        fetch('/api/restaurant'),
        fetch('/api/categories'),
        fetch('/api/menu'),
        fetch('/api/reviews'),
      ]);
      if (!restRes.ok || !menuRes.ok) {
        throw new Error('Could not load restaurant menu');
      }
      const [restData, catData, menuData, revData] = await Promise.all([
        restRes.json(),
        catRes.json(),
        menuRes.json(),
        revRes.json(),
      ]);
      setRestaurant(restData as RestaurantInfo);
      setCategories((catData.categories || []) as CategorySummary[]);
      setMenu((menuData.items || []) as MenuItem[]);
      setReviews((revData.reviews || []) as Review[]);
    } catch {
      setMenuError('Unable to load menu from the server. Please refresh.');
    } finally {
      setLoadingMenu(false);
    }
  }, []);

  useEffect(() => {
    loadStorefront();
  }, [loadStorefront]);

  const favoriteItems = useMemo(
    () => menu.filter((item) => favorites.includes(item.id)),
    [menu, favorites]
  );

  const filteredMenu = useMemo(() => {
    let items = [...menu];
    if (showFavsOnly) {
      items = items.filter((item) => favorites.includes(item.id));
    }
    if (selectedCategory !== 'All') {
      items = items.filter((item) => item.category === selectedCategory);
    }
    if (dietFilter !== 'all') {
      items = items.filter((item) => item.diet === dietFilter);
    }
    if (gymMode) {
      items = items.filter((item) => matchesGymGoal(getDishNutrition(item), gymGoal));
    }
    if (under200Only) {
      items = items.filter((item) => item.price < 200);
    }
    if (bestsellersOnly) {
      items = items.filter((item) => item.isPopular);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      );
    }
    switch (sortBy) {
      case 'price_asc':
        items.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        items.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        items.sort((a, b) => b.rating - a.rating);
        break;
      case 'protein_desc':
        items.sort(
          (a, b) =>
            getDishNutrition(b).protein - getDishNutrition(a).protein ||
            getDishNutrition(b).score - getDishNutrition(a).score
        );
        break;
      case 'calories_asc':
        items.sort(
          (a, b) =>
            getDishNutrition(a).calories - getDishNutrition(b).calories ||
            getDishNutrition(b).protein - getDishNutrition(a).protein
        );
        break;
      default:
        items.sort(
          (a, b) => Number(b.isPopular) - Number(a.isPopular) || b.reviewsCount - a.reviewsCount
        );
        break;
    }
    return items;
  }, [
    menu,
    selectedCategory,
    dietFilter,
    gymMode,
    gymGoal,
    under200Only,
    bestsellersOnly,
    showFavsOnly,
    favorites,
    searchQuery,
    sortBy,
  ]);

  const gymStats = useMemo(() => {
    if (!gymMode || filteredMenu.length === 0) {
      return { avgProtein: 0, avgCalories: 0 };
    }
    let totalP = 0;
    let totalCal = 0;
    for (const item of filteredMenu) {
      const n = getDishNutrition(item);
      totalP += n.protein;
      totalCal += n.calories;
    }
    return {
      avgProtein: Math.round(totalP / filteredMenu.length),
      avgCalories: Math.round(totalCal / filteredMenu.length),
    };
  }, [gymMode, filteredMenu]);

  const cartMacros = useMemo(() => {
    if (cart.length === 0) return { protein: 0, calories: 0 };
    const byId = new Map(menu.map((m) => [m.id, m]));
    let protein = 0;
    let calories = 0;
    for (const entry of cart) {
      const item = byId.get(entry.itemId);
      if (!item) continue;
      const n = getDishNutrition(item);
      protein += n.protein * entry.quantity;
      calories += n.calories * entry.quantity;
    }
    return { protein: Math.round(protein), calories: Math.round(calories) };
  }, [cart, menu]);

  const totalCartCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const prevCartCountRef = useRef(totalCartCount);
  const [cartBarPulseActive, setCartBarPulseActive] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    if (prevCartCountRef.current === 0 && totalCartCount > 0) {
      setCartBarPulseActive(true);
      timer = window.setTimeout(() => setCartBarPulseActive(false), 780);
    } else if (totalCartCount === 0) {
      setCartBarPulseActive(false);
    }
    prevCartCountRef.current = totalCartCount;
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [totalCartCount]);

  const estimatedCartSubtotal = useMemo(() => {
    const byId = new Map(menu.map((m) => [m.id, m]));
    return cart.reduce((sum, entry) => {
      const item = byId.get(entry.itemId);
      if (!item) return sum;
      let unit = item.price;
      if (entry.portionId && item.portions) {
        unit += item.portions.find((p) => p.id === entry.portionId)?.priceDelta ?? 0;
      }
      if (entry.addonIds?.length && item.addons) {
        for (const aid of entry.addonIds) {
          unit += item.addons.find((a) => a.id === aid)?.price ?? 0;
        }
      }
      return sum + unit * entry.quantity;
    }, 0);
  }, [cart, menu]);

  const cartQtyByItemId = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of cart) {
      map.set(entry.itemId, (map.get(entry.itemId) ?? 0) + entry.quantity);
    }
    return map;
  }, [cart]);

  const handleDecrementItem = (itemId: string) => {
    setCart((prev) => {
      const idx = [...prev].reverse().findIndex((entry) => entry.itemId === itemId);
      if (idx === -1) return prev;
      const realIdx = prev.length - 1 - idx;
      const target = prev[realIdx];
      if (target.quantity <= 1) {
        return prev.filter((_, i) => i !== realIdx);
      }
      return prev.map((entry, i) =>
        i === realIdx ? { ...entry, quantity: entry.quantity - 1 } : entry
      );
    });
  };

  const popularDishes = useMemo(
    () =>
      [...menu]
        .filter((item) => item.isPopular)
        .sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount)
        .slice(0, 32),
    [menu]
  );

  useEffect(() => {
    setFilteredVisibleCount(48);
  }, [selectedCategory, dietFilter, gymMode, gymGoal, under200Only, bestsellersOnly, showFavsOnly, searchQuery, sortBy]);

  const popularScrollRef = useRef<HTMLDivElement | null>(null);
  const popularPausedRef = useRef(false);
  const popularPosRef = useRef(0);
  const popularResumeTimerRef = useRef<number | null>(null);

  const pausePopularScroll = useCallback(() => {
    if (popularResumeTimerRef.current !== null) {
      window.clearTimeout(popularResumeTimerRef.current);
      popularResumeTimerRef.current = null;
    }
    popularPausedRef.current = true;
  }, []);

  const resumePopularScroll = useCallback((delayMs = 0) => {
    if (popularResumeTimerRef.current !== null) {
      window.clearTimeout(popularResumeTimerRef.current);
      popularResumeTimerRef.current = null;
    }
    if (delayMs > 0) {
      popularResumeTimerRef.current = window.setTimeout(() => {
        if (popularScrollRef.current) {
          popularPosRef.current = popularScrollRef.current.scrollLeft;
        }
        popularPausedRef.current = false;
        popularResumeTimerRef.current = null;
      }, delayMs);
    } else {
      if (popularScrollRef.current) {
        popularPosRef.current = popularScrollRef.current.scrollLeft;
      }
      popularPausedRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (activeView !== 'home' || loadingMenu || popularDishes.length === 0) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let lastTs = 0;
    const speedPxPerSec = 34;

    const tick = (ts: number) => {
      const el = popularScrollRef.current;
      if (el && !popularPausedRef.current) {
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth > el.clientWidth * 0.5) {
          const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
          if (Math.abs(el.scrollLeft - popularPosRef.current) > 2) {
            popularPosRef.current = el.scrollLeft;
          }
          popularPosRef.current += speedPxPerSec * dt;
          if (popularPosRef.current >= halfWidth) {
            popularPosRef.current -= halfWidth;
          }
          el.scrollLeft = popularPosRef.current;
        }
      }
      lastTs = ts;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (popularResumeTimerRef.current !== null) {
        window.clearTimeout(popularResumeTimerRef.current);
        popularResumeTimerRef.current = null;
      }
    };
  }, [activeView, loadingMenu, popularDishes.length]);

  const showGroupedFullMenu =
    selectedCategory === 'All' &&
    !searchQuery.trim() &&
    !showFavsOnly &&
    !gymMode &&
    !under200Only &&
    !bestsellersOnly &&
    sortBy === 'popular';

  const groupedFullMenu = useMemo(() => {
    if (!showGroupedFullMenu) return [];
    return categories
      .map((cat) => ({
        category: cat,
        items: filteredMenu.filter((item) => item.category === cat.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [showGroupedFullMenu, categories, filteredMenu]);

  const handleNavigate = (view: AppView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'home' && sectionId) {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenAccount = (tab: AccountTab) => {
    setAccountTab(tab);
    setAccountOpen(true);
  };

  const handleQuickAdd = (item: MenuItem) => {
    if (!item.available) return;
    const defaultPortion = item.portions && item.portions.length > 0 ? item.portions[0].id : undefined;
    const cartKey = `${item.id}::${defaultPortion || 'std'}::::`;
    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === cartKey);
      if (existing) {
        return prev.map((c) =>
          c.cartKey === cartKey ? { ...c, quantity: Math.min(25, c.quantity + 1) } : c
        );
      }
      return [
        ...prev,
        { cartKey, itemId: item.id, quantity: 1, portionId: defaultPortion, addonIds: [] },
      ];
    });
    showToast(`${item.name} added to cart`);
  };

  const handleAddCustomized = (selection: CartSelection) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === selection.cartKey);
      if (existing) {
        return prev.map((c) =>
          c.cartKey === selection.cartKey
            ? { ...c, quantity: Math.min(25, c.quantity + selection.quantity) }
            : c
        );
      }
      return [...prev, selection];
    });
    const dishName = menu.find((m) => m.id === selection.itemId)?.name || 'Dish';
    showToast(`${dishName} added to cart`);
  };

  const handleUpdateQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.cartKey === cartKey ? { ...entry, quantity: entry.quantity + delta } : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  };

  const handleRemoveItem = (cartKey: string) => {
    setCart((prev) => prev.filter((entry) => entry.cartKey !== cartKey));
  };

  const handleToggleFavorite = (itemId: string) => {
    setFavorites((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const handleSaveAddress = (addr: Omit<SavedAddress, 'id'>) => {
    setSavedAddresses((prev) => [{ ...addr, id: `addr-${Date.now()}` }, ...prev]);
    showToast(`${addr.label} address saved`);
  };

  const handleDeleteAddress = (id: string) => {
    setSavedAddresses((prev) => prev.filter((a) => a.id !== id));
  };

  const handleReorder = (order: Order) => {
    const rebuilt: CartSelection[] = order.items.map((line) => ({
      cartKey: line.cartKey,
      itemId: line.itemId,
      quantity: line.quantity,
      addonIds: [],
      instructions: line.instructions,
    }));
    setCart(rebuilt);
    showToast(`Loaded items from ${order.id}`);
    setCartOpen(true);
  };

  const handleApplyPromoBanner = (code: string) => {
    setPromoCode(code);
    showToast(`Promo code ${code} ready in your cart`);
    setCartOpen(true);
  };

  const handleOrderPlaced = (order: Order) => {
    setOrderHistory((prev) => [order, ...prev.filter((o) => o.id !== order.id)].slice(0, 20));
    setCartOpen(false);
    setTrackedOrderId(order.id);
    setActiveView('track');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategorySelect = (categoryName: string) => {
    setSelectedCategory(categoryName);
    setShowFavsOnly(false);
    document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
  };

  const adSlides = useMemo<AdSlide[]>(
    () => [
      {
        id: 'signature-ordering',
        eyebrow: brand.name.trim() ? `${brand.name.trim()} · ${brand.city}` : brand.city,
        title: 'Freshly Crafted,',
        highlight: 'Delivered',
        subtitle:
          'Online ordering, live delivery tracking, and table reservations — customize this storefront live for any client.',
        ctaLabel: 'Explore Menu',
        image: HERO_DINING_IMAGE,
        bgClass: 'bg-[#141413]',
        onAction: () => handleCategorySelect('All'),
      },
      {
        id: 'first-order',
        eyebrow: 'Welcome Offer',
        title: 'Get 20% Off',
        highlight: 'First Order',
        subtitle: 'Apply code WELCOME20 on delivery and pickup orders above ₹299.',
        ctaLabel: 'Apply WELCOME20',
        image: HERO_PLATING_IMAGE,
        bgClass: 'bg-[#141413]',
        onAction: () => handleApplyPromoBanner('WELCOME20'),
      },
      {
        id: 'reservations',
        eyebrow: 'Hospitality & Dining',
        title: 'Reserve a Table',
        highlight: 'In Seconds',
        subtitle: 'Instant table bookings, dining bill pay, and loyalty perks in one clean interface.',
        ctaLabel: 'Reserve Now',
        image: HERO_LOUNGE_IMAGE,
        bgClass: 'bg-[#141413]',
        onAction: () => setReserveOpen(true),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [brand.name, brand.city, goldMember]
  );

  const renderDishCard = (item: MenuItem, isHorizontal = false, keyOverride?: string) => {
    const isFav = favorites.includes(item.id);
    const qty = cartQtyByItemId.get(item.id) ?? 0;
    const nutrition = gymMode && !isHorizontal ? getDishNutrition(item) : null;
    return (
      <article
        key={keyOverride ?? item.id}
        className={`group bg-white border border-[#E6E6E2] overflow-hidden flex flex-col transition-colors hover:border-[var(--accent)]/50 rounded-xl ${
          isHorizontal ? 'w-[126px] sm:w-[138px] lg:w-[148px] shrink-0' : ''
        }`}
      >
        <div
          className={`relative bg-[#F2F2EF] overflow-hidden ${
            isHorizontal ? 'aspect-[4/3]' : 'aspect-[16/10]'
          }`}
        >
          <button
            type="button"
            onClick={() => setCustomizingItem(item)}
            className="w-full h-full block text-left"
            aria-label={`Open ${item.name}`}
          >
            <DishImage
              src={item.image}
              alt={item.name}
              className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                !item.available ? 'grayscale opacity-70' : ''
              }`}
            />
          </button>
          <button
            type="button"
            onClick={() => handleToggleFavorite(item.id)}
            aria-label={
              isFav ? `Remove ${item.name} from favorites` : `Save ${item.name} to favorites`
            }
            className="w-6 h-6 top-1.5 right-1.5 rounded-full bg-black/45 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/65 transition-colors absolute"
          >
            <Heart
              className={`w-3 h-3 ${
                isFav ? 'fill-[var(--accent)] text-[var(--accent)]' : 'text-white'
              }`}
            />
          </button>
          {!item.available && (
            <div className="absolute inset-x-0 bottom-0 bg-[#111111]/85 text-white text-[9px] py-0.5 font-semibold text-center">
              Out of Stock
            </div>
          )}
          {item.available && nutrition && (
            <div className="absolute left-1.5 bottom-1.5 px-1.5 py-0.5 rounded bg-[#0F4C46]/92 backdrop-blur-sm text-white text-[9px] font-semibold tracking-tight tabular-nums leading-none">
              {nutrition.calories} kcal · {nutrition.timing}
            </div>
          )}
        </div>

        <div className={isHorizontal ? 'p-1.5 flex-1 flex flex-col' : 'p-2 flex-1 flex flex-col'}>
          <div className="flex items-center justify-between gap-1 text-[#6E6E6A] text-[10px] mb-0.5 leading-none">
            <span className="inline-flex items-center gap-1 min-w-0">
              <span className="scale-75 origin-left -mr-0.5 shrink-0">
                <DietMark diet={item.diet} />
              </span>
              <span className="truncate">{item.category}</span>
            </span>
            <span className="inline-flex items-center gap-0.5 font-semibold text-[#111111] tabular-nums shrink-0">
              <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
              {item.rating.toFixed(1)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCustomizingItem(item)}
            className="text-left focus-visible:outline-none"
            title={item.name}
          >
            <h3
              className={`font-semibold text-[#111111] group-hover:text-[var(--accent)] transition-colors leading-snug line-clamp-1 ${
                isHorizontal ? 'text-[11px]' : 'text-[12px]'
              }`}
            >
              {item.name}
            </h3>
          </button>

          {nutrition && (
            <div className="mt-1 space-y-1">
              <div className="flex items-center justify-between gap-1 text-[10px] tabular-nums leading-none">
                <span className="font-extrabold text-[#0F4C46]">{nutrition.protein}g P</span>
                <span className="text-[#5B6865]">{nutrition.carbs}g C</span>
                <span className="text-[#5B6865]">{nutrition.fat}g F</span>
              </div>
              <div className="h-[3px] rounded-full overflow-hidden flex bg-[#ECECE8]" aria-hidden="true">
                <div style={{ width: `${nutrition.macroSplit.proteinPct}%` }} className="h-full bg-[#0F766E]" />
                <div style={{ width: `${nutrition.macroSplit.carbsPct}%` }} className="h-full bg-amber-600" />
                <div style={{ width: `${nutrition.macroSplit.fatPct}%` }} className="h-full bg-[#64748B]" />
              </div>
              <p className="text-[10px] text-[#5B6865] leading-none truncate">
                {nutrition.benefit}
              </p>
            </div>
          )}

          {!isHorizontal && !gymMode && item.specialTags && item.specialTags.length > 0 && (
            <p className="text-[9px] font-semibold tracking-wide text-[var(--accent)] truncate mt-0.5 leading-none">
              {item.specialTags.slice(0, 2).join(' · ')}
            </p>
          )}

          <div className="mt-auto pt-1.5 mt-1.5 border-t border-[#EFEFEC] flex items-center justify-between gap-1">
            <span className={`font-bold text-[#111111] tabular-nums ${isHorizontal ? 'text-[11px]' : 'text-[13px]'}`}>
              ₹{item.price}
            </span>
            <div className="flex items-center gap-1">
              {qty > 0 ? (
                <div
                  className={`inline-flex items-center bg-[var(--accent)] text-white overflow-hidden shrink-0 rounded-lg ${
                    isHorizontal ? 'h-6' : 'h-7'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleDecrementItem(item.id)}
                    aria-label={`Remove one ${item.name}`}
                    className={`${isHorizontal ? 'w-5' : 'w-6'} h-full flex items-center justify-center hover:bg-[var(--accent-hover)] transition-colors`}
                  >
                    <Minus className="w-3 h-3 stroke-[2.5]" />
                  </button>
                  <span className="min-w-[14px] text-[10px] text-center font-extrabold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    disabled={!item.available}
                    onClick={() => handleQuickAdd(item)}
                    aria-label={`Add one more ${item.name}`}
                    className={`${isHorizontal ? 'w-5' : 'w-6'} h-full flex items-center justify-center hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-40`}
                  >
                    <Plus className="w-3 h-3 stroke-[2.5]" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!item.available}
                  onClick={() => handleQuickAdd(item)}
                  aria-label={`Add ${item.name} to cart`}
                  className={`bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white flex items-center justify-center transition-colors disabled:opacity-40 shrink-0 rounded-lg ${
                    isHorizontal ? 'w-6 h-6' : 'w-7 h-7'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    setRevSubmitting(true);
    setRevError(null);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: revName,
          dishOrdered: revDish,
          rating: revRating,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRevError(data.error || 'Could not submit your review.');
      } else {
        setReviews((prev) => [data.review as Review, ...prev]);
        setShowReviewForm(false);
        setRevName('');
        setRevComment('');
        setRevRating(5);
        showToast('Thanks for sharing your review!');
      }
    } catch {
      setRevError('Network error while posting review.');
    } finally {
      setRevSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#111111]">
      {/* Non-blocking Google Maps Demo Key Quota Banner (§8 Case A) */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <div className="relative flex-1 flex flex-col">
        <Header
          brand={brand}
          restaurant={restaurant}
          activeView={activeView}
          cartCount={totalCartCount}
          goldMember={goldMember}
          overlay={activeView === 'home'}
          customerLocation={customerLocation}
          savedAddresses={savedAddresses}
          onLocationChange={(loc) => {
            setCustomerLocation(loc);
            showToast(`Location set to ${loc}`);
          }}
          onNavigate={handleNavigate}
          onOpenCart={() => setCartOpen(true)}
          onOpenReserve={() => setReserveOpen(true)}
          onOpenAccount={handleOpenAccount}
          onOpenBrandStudio={() => setBrandStudioOpen(true)}
        />

        <main className="flex-1">
        {activeView === 'track' && (
          <TrackOrderView
            initialOrderId={trackedOrderId}
            recentOrderIds={orderHistory.map((o) => o.id)}
            googleMapsUrl={restaurant?.googleMapsUrl}
          />
        )}

        {activeView === 'partner' && <PartnerPortalView onMenuUpdated={loadStorefront} />}

        {activeView === 'home' && (
          <>
            {/* FULL-BLEED MINIMALIST AUTO-SLIDING CAROUSEL (pauses on hover/focus/touch) */}
            <PromoCarousel slides={adSlides} />

            {/* QUIET METADATA BAR */}
            <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F5F5F3] border border-[#E6E6E2] text-xs text-[#555552]">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#111111] tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#111111] text-[#111111]" />
                    {restaurant?.googleRating.toFixed(1) ?? '4.8'}
                  </span>
                  <span className="text-[#767672] hidden sm:inline">
                    ({restaurant?.googleReviewCount ?? '1.2K+'} Reviews)
                  </span>
                  <span aria-hidden="true" className="text-[#C9C9C4]">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Truck className="w-3.5 h-3.5 text-[#111111]" />
                    {restaurant?.deliveryTimeRange ?? '30–35 mins'}
                  </span>
                  <span aria-hidden="true" className="text-[#C9C9C4]">
                    ·
                  </span>
                  <span className="tabular-nums">~₹{restaurant?.costForTwo ?? 450} for two</span>
                  <span aria-hidden="true" className="text-[#C9C9C4] hidden md:inline">
                    ·
                  </span>
                  <span className="hidden md:inline truncate">{brand.address}</span>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => setBrandStudioOpen(true)}
                    className="text-xs font-medium text-[#555552] hover:text-[#111111] whitespace-nowrap"
                  >
                    Customize Theme
                  </button>
                  <button
                    type="button"
                    onClick={() => setReserveOpen(true)}
                    className="text-xs font-semibold text-[#111111] hover:underline whitespace-nowrap"
                  >
                    Reserve Table →
                  </button>
                </div>
              </div>
            </section>

            {/* CATEGORIES — compact circular photo avatars with minimal gap */}
            <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-3">
              <div className="flex items-end justify-between gap-2 mb-1.5">
                <h2 className="text-base sm:text-xl font-bold text-[#111111] tracking-tight">
                  Categories
                </h2>
                <button
                  type="button"
                  onClick={() => handleCategorySelect('All')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#555552] hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Full menu</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-start gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
                {categories.map((cat) => {
                  const active = selectedCategory === cat.id && !showFavsOnly;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategorySelect(cat.id)}
                      className="group flex flex-col items-center gap-1 shrink-0 w-[56px] sm:w-[66px] focus:outline-none"
                    >
                      <span
                        className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden bg-[#F2F2EF] p-[2px] transition-all duration-200 ${
                          active
                            ? 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[#FFFFFF]'
                            : 'ring-1 ring-[#E6E6E2] group-hover:ring-[var(--accent)]/60'
                        }`}
                      >
                        <DishImage
                          src={cat.image}
                          alt={cat.name}
                          className="w-full h-full rounded-full object-cover transition-transform duration-300 group-hover:scale-110"
                        />
                      </span>
                      <span
                        className={`text-[9.5px] sm:text-[10.5px] font-medium text-center leading-tight line-clamp-2 transition-colors ${
                          active
                            ? 'text-[var(--accent)] font-semibold'
                            : 'text-[#333330] group-hover:text-[#111111]'
                        }`}
                      >
                        {cat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* POPULAR DISHES — compact cards with continuous horizontal auto-scroll */}
            {!loadingMenu && popularDishes.length > 0 && (
              <section
                id="popular"
                className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-2.5 scroll-mt-16"
              >
                <div className="flex items-end justify-between gap-2 mb-1">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#111111] tracking-tight">
                      Popular Dishes
                    </h2>
                    <p className="text-[10px] sm:text-[11px] text-[#6E6E6A]">
                      {popularDishes.length} guest favorites · hover or swipe to pause
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCategorySelect('All')}
                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#555552] hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>See all {menu.length}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                <div
                  ref={popularScrollRef}
                  onMouseEnter={pausePopularScroll}
                  onMouseLeave={() => resumePopularScroll(0)}
                  onPointerDown={pausePopularScroll}
                  onPointerUp={() => resumePopularScroll(1200)}
                  onTouchStart={pausePopularScroll}
                  onTouchEnd={() => resumePopularScroll(1500)}
                  onFocusCapture={pausePopularScroll}
                  onBlurCapture={() => resumePopularScroll(400)}
                  onWheel={() => {
                    pausePopularScroll();
                    resumePopularScroll(1400);
                  }}
                  aria-label="Popular dishes scrolling gallery"
                  className="flex overflow-x-auto no-scrollbar gap-2 pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 select-none"
                >
                  {[0, 1].map((copyIdx) =>
                    popularDishes.map((item) =>
                      renderDishCard(item, true, `${item.id}-pop-${copyIdx}`)
                    )
                  )}
                </div>
              </section>
            )}

            {/* FULL MENU */}
            <section
              id="menu"
              className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-3.5 scroll-mt-16"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-1.5">
                <div>
                  <h2 className="text-base sm:text-xl font-bold text-[#111111] tracking-tight">
                    Full Menu &amp; Authentic Recipes
                  </h2>
                  <p className="text-[11px] sm:text-xs text-[#6E6E6A]">
                    {menu.length} dishes across {categories.length} categories — restaurants, regional kitchens, cafes &amp; bakeries.
                  </p>
                </div>

                <div className="relative w-full md:w-64">
                  <Search className="w-3.5 h-3.5 text-[#767672] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Dosa, Croissant, Biryani..."
                    aria-label="Search menu dishes"
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#DCDCD7] bg-white text-xs text-[#111111] placeholder:text-[#767672] focus:outline-none focus:border-[#111111]"
                  />
                </div>
              </div>

              {/* Minimal-Gap Filter Tabs */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-1 mb-2 pb-1.5 border-b border-[#E6E6E2]">
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 -mx-4 px-4 sm:mx-0 sm:px-0">
                  {['All', ...categories.map((c) => c.id)].map((catName) => (
                    <button
                      key={catName}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(catName);
                        setShowFavsOnly(false);
                      }}
                      className={`h-8 px-2.5 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        selectedCategory === catName && !showFavsOnly
                          ? 'bg-[#111111] text-white'
                          : 'bg-white border border-[#E6E6E2] text-[#444441] hover:border-[#111111]/40'
                      }`}
                    >
                      {catName}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowFavsOnly((prev) => !prev)}
                    className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      showFavsOnly
                        ? 'bg-[var(--accent)] text-white'
                        : 'bg-white border border-[#E6E6E2] text-[#444441] hover:border-[#111111]/40'
                    }`}
                  >
                    <Heart className={`w-3 h-3 ${showFavsOnly ? 'fill-white' : ''}`} />
                    <span>Saved ({favorites.length})</span>
                  </button>
                </div>

                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar sm:overflow-visible shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={dietFilter === 'veg'}
                    onClick={() => setDietFilter((prev) => (prev === 'veg' ? 'all' : 'veg'))}
                    className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      dietFilter === 'veg'
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                        : 'border-[#DCDCD7] bg-white text-[#444441] hover:border-emerald-700/50'
                    }`}
                  >
                    <DietMark diet="veg" />
                    <span>Veg</span>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={gymMode}
                    onClick={() => {
                      setGymMode((prev) => {
                        const next = !prev;
                        if (next) {
                          setSortBy('protein_desc');
                          setGymGoal('all');
                        } else if (sortBy === 'protein_desc' || sortBy === 'calories_asc') {
                          setSortBy('popular');
                        }
                        return next;
                      });
                    }}
                    className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      gymMode
                        ? 'border-[#0F4C46] bg-[#0F4C46] text-white'
                        : 'border-[#DCDCD7] bg-white text-[#444441] hover:border-[#0F4C46]/60'
                    }`}
                  >
                    <Dumbbell className="w-3.5 h-3.5" />
                    <span>Gym</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setUnder200Only((prev) => !prev)}
                    className={`inline-flex items-center h-8 px-2.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      under200Only
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[#111111]'
                        : 'border-[#DCDCD7] bg-white text-[#444441] hover:border-[#111111]/50'
                    }`}
                  >
                    Under ₹200
                  </button>

                  <button
                    type="button"
                    onClick={() => setBestsellersOnly((prev) => !prev)}
                    className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      bestsellersOnly
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : 'border-[#DCDCD7] bg-white text-[#444441] hover:border-[#111111]/50'
                    }`}
                  >
                    <Star className={`w-3 h-3 ${bestsellersOnly ? 'fill-white text-white' : 'text-[#555552]'}`} />
                    <span>Top</span>
                  </button>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    aria-label="Sort dishes"
                    className="h-8 px-2 rounded-lg border border-[#DCDCD7] bg-white text-[11px] font-medium text-[#444441] focus:outline-none focus:border-[#111111] shrink-0"
                  >
                    {gymMode && <option value="protein_desc">High Protein</option>}
                    {gymMode && <option value="calories_asc">Low Calories</option>}
                    <option value="popular">Popular</option>
                    <option value="rating">Top Rated</option>
                    <option value="price_asc">Low–High</option>
                    <option value="price_desc">High–Low</option>
                  </select>
                </div>
              </div>

              {gymMode && (
                <GymStatsBar
                  activeGoal={gymGoal}
                  onSelectGoal={setGymGoal}
                  dishCount={filteredMenu.length}
                  avgProtein={gymStats.avgProtein}
                  avgCalories={gymStats.avgCalories}
                  vegActive={dietFilter === 'veg'}
                  onToggleVeg={() => setDietFilter((prev) => (prev === 'veg' ? 'all' : 'veg'))}
                  cartProtein={cartMacros.protein}
                  cartCalories={cartMacros.calories}
                  cartCount={totalCartCount}
                  onOpenCart={() => setCartOpen(true)}
                />
              )}

              {loadingMenu && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="rounded-xl border border-[#E6E6E2] bg-[#F2F2EF] h-40 animate-pulse"
                    />
                  ))}
                </div>
              )}

              {menuError && (
                <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm text-center">
                  {menuError}
                </div>
              )}

              {!loadingMenu && !menuError && filteredMenu.length === 0 && (
                <div className="py-12 px-4 text-center rounded-2xl border border-[#E6E6E2] bg-white">
                  <p className="text-base font-bold text-[#111111]">
                    {showFavsOnly ? 'No favorite dishes saved yet' : 'No dishes match your filter'}
                  </p>
                  <p className="text-xs sm:text-sm text-[#6E6E6A] mt-1">
                    {showFavsOnly
                      ? 'Tap the heart on any dish card to bookmark it here.'
                      : 'Try clearing your search or switching back to all categories.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setDietFilter('all');
                      setGymMode(false);
                      setGymGoal('all');
                      setUnder200Only(false);
                      setBestsellersOnly(false);
                      setShowFavsOnly(false);
                      setSearchQuery('');
                      setSortBy('popular');
                    }}
                    className="mt-4 h-10 px-5 rounded-full bg-[var(--accent)] text-white text-xs font-bold hover:bg-[var(--accent-hover)] transition-colors"
                  >
                    Reset Filters
                  </button>
                </div>
              )}

              {!loadingMenu && !menuError && filteredMenu.length > 0 && showGroupedFullMenu && (
                <div className="space-y-3">
                  {groupedFullMenu.map(({ category, items }) => {
                    const isExpanded = Boolean(expandedCategories[category.id]);
                    const visibleItems = isExpanded ? items : items.slice(0, 12);
                    const hiddenCount = items.length - visibleItems.length;
                    return (
                      <div key={category.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 border-b border-[#E6E6E2] pb-1">
                          <div className="flex items-center gap-1.5">
                            <span className="w-5 h-5 rounded-full overflow-hidden ring-1 ring-[#E6E6E2] shrink-0">
                              <DishImage
                                src={category.image}
                                alt={category.name}
                                className="w-full h-full object-cover"
                              />
                            </span>
                            <h3 className="text-xs sm:text-sm font-bold text-[#111111] tracking-tight">
                              {category.name}
                            </h3>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] font-medium text-[#6E6E6A] tabular-nums">
                              {items.length} {items.length === 1 ? 'dish' : 'dishes'}
                            </span>
                            {items.length > 12 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedCategories((prev) => ({
                                    ...prev,
                                    [category.id]: !prev[category.id],
                                  }))
                                }
                                className="text-[10px] font-semibold text-[var(--accent)] hover:underline whitespace-nowrap"
                              >
                                {isExpanded ? 'Show less' : `View all`}
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
                          {visibleItems.map((item) => renderDishCard(item))}
                        </div>
                        {hiddenCount > 0 && (
                          <div className="pt-0.5 flex justify-center">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedCategories((prev) => ({
                                  ...prev,
                                  [category.id]: true,
                                }))
                              }
                              className="h-7 px-3.5 rounded-full border border-[#DCDCD7] bg-white hover:border-[#111111] text-[10px] font-semibold text-[#111111] transition-colors"
                            >
                              Show {hiddenCount} more in {category.name}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {!loadingMenu && !menuError && filteredMenu.length > 0 && !showGroupedFullMenu && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
                    {filteredMenu.slice(0, filteredVisibleCount).map((item) => renderDishCard(item))}
                  </div>
                  {filteredMenu.length > filteredVisibleCount && (
                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        onClick={() => setFilteredVisibleCount((c) => c + 48)}
                        className="h-9 px-5 rounded-full bg-[#111111] hover:bg-[#2B2B29] text-white text-xs font-semibold transition-colors"
                      >
                        Load more dishes ({filteredMenu.length - filteredVisibleCount} remaining)
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* MINIMALIST PROMO BANNER + MEMBERSHIP & BILL PAY */}
            <section id="offers" className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 scroll-mt-20 space-y-3 sm:space-y-4">
              <div className="relative rounded-2xl bg-[#111111] text-white overflow-hidden px-5 py-8 sm:px-10 sm:py-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-8">
                <div className="lg:col-span-5">
                  <p className="text-xs font-medium text-white/65 tracking-wide">
                    First order offer
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight mt-1.5 leading-tight text-white">
                    Get 20% Off Your First Order
                  </h2>
                  <p className="text-xs sm:text-sm text-white/70 mt-2">
                    Valid on Delivery &amp; Pickup orders above ₹299.
                  </p>
                </div>

                <div className="lg:col-span-4 flex flex-col items-start lg:items-center">
                  <button
                    type="button"
                    onClick={() => handleApplyPromoBanner('WELCOME20')}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl border border-dashed border-white/35 bg-white/5 hover:bg-white/10 transition-colors text-center"
                  >
                    <span className="text-[11px] text-white/70 block">Tap to apply in bag</span>
                    <span className="text-lg font-bold tracking-wider text-white">
                      {restaurant?.activePromos?.[0]?.code ?? 'WELCOME20'}
                    </span>
                  </button>
                  <p className="text-[11px] text-white/55 mt-2">
                    Codes:{' '}
                    {(restaurant?.activePromos || [])
                      .slice(0, 3)
                      .map((p) => p.code)
                      .join(' · ')}
                  </p>
                </div>

                <div className="hidden lg:flex lg:col-span-3 justify-end">
                  <div className="w-36 h-36 rounded-full overflow-hidden ring-1 ring-white/20">
                    <DishImage
                      src={HERO_PLATING_IMAGE}
                      alt="Featured plated dish offer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                <div className="rounded-2xl border border-[#E6E6E2] bg-[#F5F5F3] p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#555552]">
                      <Crown className="w-3.5 h-3.5 text-[#111111]" />
                      {brand.membershipName}
                    </p>
                    <h3 className="text-base sm:text-lg font-semibold text-[#111111] mt-1">
                      {goldMember ? 'Membership Active' : 'Extra 5% Off + Free Delivery ₹199+'}
                    </h3>
                    <p className="text-xs text-[#6E6E6A] mt-1 leading-relaxed">
                      Priority kitchen prep plus extra savings on every dine-in table bill.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenAccount('gold')}
                    className="h-10 px-4 rounded-lg text-white text-xs font-medium hover:opacity-90 transition-opacity shrink-0 whitespace-nowrap self-start"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    {goldMember ? 'Manage Pass' : 'Activate Pass'}
                  </button>
                </div>

                <div className="rounded-2xl border border-[#E6E6E2] bg-white p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent)]">
                      <ReceiptIndianRupee className="w-3.5 h-3.5" />
                      Dine-In Perk
                    </p>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#111111] mt-1">
                      Flat 10% Off Your Table Bill
                    </h3>
                    <p className="text-xs text-[#555552] mt-1 leading-relaxed">
                      Pay instantly at your table via UPI or card and stack Gold perks.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenAccount('bill')}
                    className="h-10 px-4 rounded-xl bg-[var(--accent)] text-white text-xs font-bold hover:bg-[var(--accent-hover)] transition-colors shrink-0 whitespace-nowrap self-start"
                  >
                    Pay Bill
                  </button>
                </div>

                <div className="rounded-2xl border border-[#E6E6E2] bg-white p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111111]">
                      <QrCode className="w-3.5 h-3.5 text-[var(--accent)]" />
                      Table QR Self-Order
                    </p>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#111111] mt-1">
                      {activeTable ? `Ordering at Table ${activeTable}` : 'Scan & Order at Your Table'}
                    </h3>
                    <p className="text-xs text-[#555552] mt-1 leading-relaxed">
                      Generate printable table QR codes or simulate scanning right from a phone.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTableQrTab('simulate');
                        setTableQrOpen(true);
                      }}
                      className="h-10 px-4 rounded-xl bg-[#111111] text-white text-xs font-bold hover:bg-[var(--accent)] transition-colors shrink-0 whitespace-nowrap"
                    >
                      Simulate Scan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTableQrTab('generate');
                        setTableQrOpen(true);
                      }}
                      className="h-10 px-3.5 rounded-xl border border-[#DCDCD7] text-[#111111] text-xs font-semibold hover:border-[#111111] transition-colors shrink-0 whitespace-nowrap"
                    >
                      Generate QR
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* HOW IT WORKS */}
            <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
              <div className="sm:text-center mb-3.5 sm:mb-5">
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#111111] tracking-tight">
                  How It Works
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
                {[
                  {
                    icon: Search,
                    title: 'Choose Your Food',
                    desc: 'Browse North Indian, Tandoor, Biryani, Breads, Drinks, and Combos.',
                  },
                  {
                    icon: ShoppingBag,
                    title: 'Customize & Save',
                    desc: 'Add sides, apply promos or Gold perks, and pick saved addresses.',
                  },
                  {
                    icon: Truck,
                    title: 'Track on Live Map',
                    desc: 'Follow live delivery status from kitchen to doorstep.',
                  },
                  {
                    icon: Smile,
                    title: 'Reorder Anytime',
                    desc: 'Save favorite dishes and repeat past meals in one tap.',
                  },
                ].map((step, idx) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.title} className="relative flex items-start gap-3.5 sm:gap-4">
                      <span className="w-11 h-11 rounded-2xl border border-[#E6E6E2] bg-white text-[var(--accent)] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#948679] tabular-nums">
                          0{idx + 1}.
                        </p>
                        <h3 className="text-sm font-bold text-[#111111] mt-0.5">{step.title}</h3>
                        <p className="text-xs text-[#6E6E6A] mt-1 leading-relaxed">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* REVIEWS & VISIT US */}
            <section id="reviews" className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 scroll-mt-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
                <div className="lg:col-span-7 flex flex-col">
                  <div className="flex items-end justify-between gap-4 mb-4 sm:mb-5">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-extrabold text-[#111111] tracking-tight">
                        Guest Reviews
                      </h2>
                      <p className="text-xs text-[#6E6E6A] mt-1">
                        Praised for Chicken Handi, Biryani, and Paneer Malai Tikka.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowReviewForm((prev) => !prev)}
                      className="text-xs font-bold text-[var(--accent)] hover:underline whitespace-nowrap shrink-0"
                    >
                      {showReviewForm ? 'Cancel' : 'Write Review'}
                    </button>
                  </div>

                  {showReviewForm && (
                    <form
                      onSubmit={handleSubmitReview}
                      className="mb-4 p-4 sm:p-5 rounded-2xl border border-[#E6E6E2] bg-[#F2F2EF] space-y-3"
                    >
                      {revError && <p className="text-xs text-red-700">{revError}</p>}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                        <input
                          required
                          type="text"
                          value={revName}
                          onChange={(e) => setRevName(e.target.value)}
                          placeholder="Your name"
                          className="h-10 px-3 rounded-xl bg-white border border-[#DCDCD7] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                        />
                        <input
                          type="text"
                          value={revDish}
                          onChange={(e) => setRevDish(e.target.value)}
                          placeholder="Dish tried"
                          className="h-10 px-3 rounded-xl bg-white border border-[#DCDCD7] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                        />
                        <select
                          value={revRating}
                          onChange={(e) => setRevRating(Number(e.target.value))}
                          aria-label="Star rating"
                          className="h-10 px-3 rounded-xl bg-white border border-[#DCDCD7] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                        >
                          {[5, 4, 3, 2, 1].map((r) => (
                            <option key={r} value={r}>
                              {r} Star{r > 1 ? 's' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <textarea
                        required
                        rows={2}
                        value={revComment}
                        onChange={(e) => setRevComment(e.target.value)}
                        placeholder="Share what you loved about your order or visit..."
                        className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#DCDCD7] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      />
                      <button
                        type="submit"
                        disabled={revSubmitting}
                        className="h-10 px-5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold transition-colors disabled:opacity-60"
                      >
                        {revSubmitting ? 'Posting...' : 'Post Review'}
                      </button>
                    </form>
                  )}

                  <div className="space-y-3 flex-1">
                    {reviews.slice(0, 4).map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-2xl border border-[#E6E6E2] bg-white p-4 sm:p-5"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#111111] truncate">{rev.authorName}</p>
                            <p className="text-xs text-[#6E6E6A]">Ordered {rev.dishOrdered}</p>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${
                                  i < rev.rating
                                    ? 'fill-amber-500 text-amber-500'
                                    : 'text-[#E3DBD0]'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-xs sm:text-sm text-[#444441] leading-relaxed">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-[#F3EDE2] border border-[#E2D9CB] p-5 sm:p-6 flex flex-col justify-between">
                  <div>
                    <p className="font-accent italic text-base text-[var(--accent)]">
                      Visit Us
                    </p>
                    <h3 className="text-xl font-extrabold text-[#111111] mt-1">
                      Main Location
                    </h3>

                    <div className="mt-5 space-y-3.5 text-sm text-[#444441]">
                      <div className="flex items-start gap-3">
                        <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0 mt-1" />
                        <p className="leading-relaxed">
                          {restaurant?.address ??
                            brand.address}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Phone className="w-4 h-4 text-[var(--accent)] shrink-0" />
                        <a
                          href={restaurant?.phoneHref ?? brand.phoneHref}
                          className="font-semibold text-[#111111] hover:text-[var(--accent)] transition-colors tabular-nums"
                        >
                          {restaurant?.phone ?? brand.phone}
                        </a>
                      </div>
                      <div className="flex items-start gap-3">
                        <Clock className="w-4 h-4 text-[var(--accent)] shrink-0 mt-1" />
                        <div className="text-xs space-y-1 flex-1">
                          {(restaurant?.operatingHours || []).map((row) => (
                            <div key={row.day} className="flex justify-between gap-4">
                              <span className="font-medium text-[#111111]">{row.day}</span>
                              <span className="text-[#555552] tabular-nums">{row.hours}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#555552] mt-5 pt-4 border-t border-[#E0D6C6]">
                      Dine-in · Takeaway · Delivery · Outdoor seating · Wheelchair-accessible seating
                    </p>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() => setReserveOpen(true)}
                      className="flex-1 h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold transition-colors"
                    >
                      Book a Table
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTableQrTab('generate');
                        setTableQrOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl bg-white border border-[#D4D4D0] text-sm font-semibold text-[#111111] hover:border-[var(--accent)] transition-colors shrink-0"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>Table QR</span>
                    </button>
                    <a
                      href={restaurant?.googleMapsUrl ?? 'https://maps.google.com'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl bg-white border border-[#D4D4D0] text-sm font-semibold text-[#111111] hover:border-[var(--accent)] transition-colors shrink-0"
                    >
                      <span>Directions</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
        </main>
      </div>

      <Footer
        brand={brand}
        restaurant={restaurant}
        onNavigate={handleNavigate}
        onOpenReserve={() => setReserveOpen(true)}
        onOpenBrandStudio={() => setBrandStudioOpen(true)}
      />

      <BrandStudioModal
        isOpen={brandStudioOpen}
        config={brand}
        onChange={setBrand}
        onClose={() => setBrandStudioOpen(false)}
      />

      {customizingItem && (
        <DishCustomizeModal
          item={customizingItem}
          defaultTab={gymMode ? 'nutrition' : undefined}
          onClose={() => setCustomizingItem(null)}
          onAdd={handleAddCustomized}
        />
      )}

      <CartDrawer
        isOpen={cartOpen}
        restaurant={restaurant}
        menu={menu}
        cart={cart}
        promoCode={promoCode}
        goldMember={goldMember}
        onToggleGold={setGoldMember}
        savedAddresses={savedAddresses}
        onSaveAddress={handleSaveAddress}
        onPromoChange={setPromoCode}
        onQuickAdd={handleQuickAdd}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => {
          setCart([]);
          setPromoCode('');
        }}
        onOrderPlaced={handleOrderPlaced}
        activeTable={activeTable}
        onOpenTableQr={() => {
          setCartOpen(false);
          setTableQrTab('simulate');
          setTableQrOpen(true);
        }}
      />

      <AccountModal
        isOpen={accountOpen}
        initialTab={accountTab}
        goldMember={goldMember}
        onToggleGold={setGoldMember}
        orderHistory={orderHistory}
        savedAddresses={savedAddresses}
        onSaveAddress={handleSaveAddress}
        onDeleteAddress={handleDeleteAddress}
        favorites={favoriteItems}
        onQuickAdd={handleQuickAdd}
        onToggleFavorite={handleToggleFavorite}
        onReorder={handleReorder}
        onTrackOrder={(orderId) => {
          setTrackedOrderId(orderId);
          setActiveView('track');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onClose={() => setAccountOpen(false)}
      />

      <ReserveModal isOpen={reserveOpen} onClose={() => setReserveOpen(false)} />

      <TableQrModal
        isOpen={tableQrOpen}
        brandName={brand.name}
        initialTable={activeTable || 'T4'}
        initialTab={tableQrTab}
        onClose={() => setTableQrOpen(false)}
        onStartTableOrder={handleStartTableOrder}
      />

      {/* Active Table QR Session Pill (Bottom Top-Right when seated) */}
      {activeTable && activeView === 'home' && !cartOpen && (
        <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-40 px-3 py-1.5 rounded-full bg-[#111111] text-white shadow-lg border border-white/10 inline-flex items-center gap-2 text-xs whitespace-nowrap">
          <UtensilsCrossed className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="font-semibold">Table {activeTable}</span>
          <span aria-hidden="true" className="text-white/30">·</span>
          <button
            type="button"
            onClick={() => handleOpenAccount('bill')}
            className="text-white/85 hover:text-white underline underline-offset-2 text-[11px]"
          >
            Pay Bill
          </button>
          <button
            type="button"
            onClick={handleClearActiveTable}
            aria-label={`Leave Table ${activeTable}`}
            className="w-5 h-5 rounded-full hover:bg-white/15 inline-flex items-center justify-center text-white/75 hover:text-white"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      <BottomNav
        activeView={activeView}
        cartCount={totalCartCount}
        onNavigate={handleNavigate}
        onOpenCart={() => setCartOpen(true)}
        onOpenBillPay={() => handleOpenAccount('bill')}
      />

      {/* Sticky Floating Cart Summary Bar */}
      {totalCartCount > 0 && !cartOpen && activeView === 'home' && (
        <div className="fixed bottom-[70px] md:bottom-5 inset-x-0 z-40 px-4 pointer-events-none flex justify-center">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className={`pointer-events-auto w-full max-w-[460px] h-12 sm:h-13 px-4 rounded-2xl bg-[#111111] hover:bg-[#2B2B29] text-white shadow-xl border border-white/10 flex items-center justify-between gap-3 transition-transform active:scale-[0.99] ${
              cartBarPulseActive ? 'animate-cart-bar-enter' : ''
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-7 h-7 rounded-lg bg-[var(--accent)] flex items-center justify-center shrink-0 ${
                  cartBarPulseActive ? 'animate-cart-icon-pulse' : ''
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
              </span>
              <div className="text-left leading-tight">
                <p className="text-xs font-extrabold tabular-nums">
                  {totalCartCount} {totalCartCount === 1 ? 'item' : 'items'} · ₹{estimatedCartSubtotal}
                  {gymMode && cartMacros.protein > 0 && (
                    <span className="text-emerald-300 font-semibold"> · {cartMacros.protein}g P</span>
                  )}
                </p>
                <p className="text-[10px] text-[#C9C9C4]">
                  {gymMode && cartMacros.calories > 0
                    ? `Est. ${cartMacros.calories} kcal total in bag`
                    : estimatedCartSubtotal >= (goldMember ? 199 : 299)
                    ? 'Free delivery unlocked'
                    : 'Plus taxes & delivery at checkout'}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#D4D4D0] whitespace-nowrap shrink-0">
              <span>View Cart</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 -translate-x-1/2 z-50 px-4 sm:px-5 py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold shadow-lg whitespace-nowrap max-w-[90vw] truncate ${
            totalCartCount > 0 && activeView === 'home'
              ? 'bottom-[130px] md:bottom-20'
              : 'bottom-20 md:bottom-6'
          }`}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
