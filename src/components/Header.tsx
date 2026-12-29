import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  ChevronDown,
  Crown,
  Home,
  LocateFixed,
  MapPin,
  ReceiptIndianRupee,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  Truck,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import type { RestaurantInfo, SavedAddress } from '../types';
import type { BrandConfig } from '../utils/brandConfig';
import type { AccountTab } from './AccountModal';
import { BrandMark } from './BrandMark';

export type AppView = 'home' | 'track' | 'partner';

interface HeaderProps {
  brand: BrandConfig;
  restaurant: RestaurantInfo | null;
  activeView: AppView;
  cartCount: number;
  goldMember: boolean;
  overlay?: boolean;
  customerLocation: string;
  savedAddresses: SavedAddress[];
  onLocationChange: (location: string) => void;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onOpenCart: () => void;
  onOpenReserve: () => void;
  onOpenAccount: (tab: AccountTab) => void;
  onOpenBrandStudio: () => void;
}

const DEFAULT_LOCALITIES = [
  'City Center',
  'Downtown',
  'West End',
  'Park Avenue',
  'Riverside',
  'Harbor District',
];

export function Header({
  brand,
  restaurant,
  activeView,
  cartCount,
  goldMember,
  overlay = false,
  customerLocation,
  savedAddresses,
  onLocationChange,
  onNavigate,
  onOpenCart,
  onOpenReserve,
  onOpenAccount,
  onOpenBrandStudio,
}: HeaderProps) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const [customLocInput, setCustomLocInput] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);

  const rightControlsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (rightControlsRef.current && !rightControlsRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
        setLocationOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        setLocationOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleLink = (view: AppView, sectionId?: string) => {
    setUserMenuOpen(false);
    setLocationOpen(false);
    onNavigate(view, sectionId);
  };

  const handleSelectLocation = (loc: string) => {
    const trimmed = loc.trim();
    if (!trimmed) return;
    onLocationChange(trimmed);
    setCustomLocInput('');
    setDetectError(null);
    setLocationOpen(false);
  };

  const handleCustomLocationSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (customLocInput.trim().length < 2) return;
    handleSelectLocation(customLocInput.trim());
  };

  const handleDetectLocation = () => {
    setDetectError(null);
    if (!navigator.geolocation) {
      setDetectError('Location access is not supported in this browser.');
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const w = window as unknown as {
            google?: {
              maps?: {
                Geocoder?: new () => {
                  geocode: (
                    req: { location: { lat: number; lng: number } },
                    cb: (
                      results: Array<{
                        formatted_address?: string;
                        address_components?: Array<{ short_name: string; types: string[] }>;
                      }> | null,
                      status: string
                    ) => void
                  ) => void;
                };
              };
            };
          };
          if (w.google?.maps?.Geocoder) {
            const geocoder = new w.google.maps.Geocoder();
            geocoder.geocode({ location: { lat: latitude, lng: longitude } }, (results, status) => {
              setDetecting(false);
              if (status === 'OK' && results && results[0]) {
                const comps = results[0].address_components || [];
                const area =
                  comps.find(
                    (c) => c.types.includes('sublocality_level_1') || c.types.includes('sublocality')
                  )?.short_name || comps.find((c) => c.types.includes('locality'))?.short_name;
                const city = comps.find((c) => c.types.includes('locality'))?.short_name;
                const label =
                  area && city && area !== city
                    ? `${area}, ${city}`
                    : area ||
                      results[0].formatted_address?.split(',').slice(0, 2).join(',') ||
                      `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
                handleSelectLocation(label);
              } else {
                handleSelectLocation(`${latitude.toFixed(3)}, ${longitude.toFixed(3)}`);
              }
            });
            return;
          }
        } catch {
          // Fall back to coordinate label
        }
        setDetecting(false);
        handleSelectLocation(`${latitude.toFixed(3)}, ${longitude.toFixed(3)}`);
      },
      () => {
        setDetecting(false);
        setDetectError('Permission denied. Choose an area below or type your location.');
      },
      { enableHighAccuracy: false, timeout: 7000 }
    );
  };

  const trimmedName = brand.name.trim();
  const shortLocation =
    customerLocation.length > 20 ? `${customerLocation.slice(0, 20).trim()}…` : customerLocation;

  return (
    <header
      className={
        overlay
          ? 'absolute top-0 inset-x-0 z-40'
          : 'sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E6E6E2]'
      }
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Minimalist Emblem (nameless by default, or shows live client name) */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          aria-label={trimmedName || 'Home'}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-full"
        >
          <BrandMark className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" inverted={overlay} />
          {trimmedName && (
            <span
              className={`font-display text-[17px] sm:text-[19px] font-semibold tracking-tight ${
                overlay ? 'text-white' : 'text-[#111111]'
              }`}
            >
              {trimmedName}
            </span>
          )}
        </button>

        {/* Right: Customer Location + Cart (md+) + Circular User Menu */}
        <div
          ref={rightControlsRef}
          className="relative flex items-center gap-2 shrink-0 min-w-0"
        >
          {/* Customer Location Picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setLocationOpen((prev) => !prev);
                setUserMenuOpen(false);
              }}
              aria-expanded={locationOpen}
              aria-label={`Location: ${customerLocation}. Tap to change.`}
              className={`inline-flex items-center gap-1.5 h-9 sm:h-10 pl-3 pr-2.5 rounded-full text-xs font-medium transition-colors max-w-[148px] sm:max-w-[210px] ${
                overlay
                  ? 'bg-black/35 hover:bg-black/55 text-white backdrop-blur-md border border-white/25'
                  : 'bg-[#F5F5F3] hover:bg-[#ECECE8] text-[#111111] border border-[#E6E6E2]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0 opacity-85" />
              <span className="truncate">{shortLocation}</span>
              <ChevronDown className="w-3 h-3 shrink-0 opacity-70" />
            </button>

            {locationOpen && (
              <div
                role="dialog"
                aria-label="Choose delivery location"
                className="fixed sm:absolute right-4 sm:right-0 top-16 sm:top-12 w-[calc(100vw-2rem)] sm:w-80 rounded-2xl bg-white text-[#111111] border border-[#E6E6E2] shadow-xl p-4 z-50 space-y-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[#111111]">Your Location</p>
                  <p className="text-[11px] text-[#6E6E6A]">
                    Used for delivery estimates and live route preview.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={detecting}
                  className="w-full h-9 px-3 rounded-lg border border-[#DCDCD7] bg-[#F5F5F3] hover:bg-[#ECECE8] text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
                >
                  <LocateFixed className={`w-3.5 h-3.5 ${detecting ? 'animate-pulse' : ''}`} />
                  <span>{detecting ? 'Detecting location...' : 'Use Current Location'}</span>
                </button>
                {detectError && <p className="text-[11px] text-amber-800">{detectError}</p>}

                <form onSubmit={handleCustomLocationSubmit} className="flex gap-1.5">
                  <input
                    type="text"
                    value={customLocInput}
                    onChange={(e) => setCustomLocInput(e.target.value)}
                    placeholder="Enter street or neighborhood..."
                    className="flex-1 h-9 px-3 rounded-lg border border-[#DCDCD7] text-xs focus:outline-none focus:border-[#111111]"
                  />
                  <button
                    type="submit"
                    className="h-9 px-3.5 rounded-lg text-white text-xs font-medium transition-colors shrink-0"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    Set
                  </button>
                </form>

                {savedAddresses.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[11px] font-medium text-[#6E6E6A]">Saved Addresses</p>
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleSelectLocation(`${addr.label} · ${addr.address}`)}
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#F5F5F3] text-xs flex items-start gap-2"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#6E6E6A] shrink-0 mt-0.5" />
                        <span className="min-w-0">
                          <span className="font-semibold block">{addr.label}</span>
                          <span className="text-[#6E6E6A] truncate block">{addr.address}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-[#6E6E6A]">Suggested Areas</p>
                  <div className="flex flex-wrap gap-1.5">
                    {DEFAULT_LOCALITIES.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => handleSelectLocation(loc)}
                        className={`h-7 px-2.5 rounded-full text-[11px] font-medium border transition-colors ${
                          customerLocation === loc
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : 'border-[#E6E6E2] bg-[#F5F5F3] text-[#444441] hover:border-[#9A9A95]'
                        }`}
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Desktop/Tablet Minimal Cart Trigger */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Open bag"
            className={`hidden md:inline-flex items-center gap-2 h-10 px-4 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              overlay
                ? 'bg-white text-[#111111] hover:bg-white/90'
                : 'text-white hover:opacity-90'
            }`}
            style={overlay ? undefined : { backgroundColor: 'var(--accent)' }}
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>Bag</span>
            {cartCount > 0 && (
              <span
                className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-semibold tabular-nums ${
                  overlay ? 'bg-[#111111] text-white' : 'bg-white text-[#111111]'
                }`}
              >
                {cartCount}
              </span>
            )}
          </button>

          {/* Circular User Profile Button (all site links + live Brand Studio) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setUserMenuOpen((prev) => !prev);
                setLocationOpen(false);
              }}
              aria-expanded={userMenuOpen}
              aria-label="Open navigation and account menu"
              className={`relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-colors shrink-0 ${
                overlay
                  ? 'bg-black/35 hover:bg-black/55 text-white backdrop-blur-md border border-white/25'
                  : 'bg-[#F5F5F3] hover:bg-[#ECECE8] text-[#111111] border border-[#E6E6E2]'
              }`}
            >
              <User className="w-4 h-4 sm:w-[17px] sm:h-[17px]" strokeWidth={1.9} />
            </button>

            {userMenuOpen && (
              <nav
                aria-label="Site navigation and account"
                className="absolute right-0 top-12 w-64 rounded-2xl bg-white text-[#111111] border border-[#E6E6E2] shadow-xl p-2 z-50"
              >
                <div className="px-3 py-2.5 border-b border-[#EFEFEC] mb-1">
                  <p className="text-xs font-semibold text-[#111111]">
                    {goldMember ? brand.membershipName : trimmedName || 'Guest Navigation'}
                  </p>
                  <p className="text-[11px] text-[#6E6E6A] truncate">
                    {restaurant
                      ? restaurant.isOpenNow
                        ? `Open now · ${restaurant.currentDayHours}`
                        : `Hours · ${restaurant.currentDayHours}`
                      : '10:30 AM – 10:30 PM'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleLink('home')}
                  className={`w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-lg text-[13px] transition-colors text-left ${
                    activeView === 'home'
                      ? 'bg-[#F5F5F3] text-[#111111] font-semibold'
                      : 'text-[#444441] hover:bg-[#F5F5F3] hover:text-[#111111]'
                  }`}
                >
                  <Home className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>Overview</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleLink('home', 'menu')}
                  className="w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-lg text-[13px] text-[#444441] hover:bg-[#F5F5F3] hover:text-[#111111] transition-colors text-left"
                >
                  <UtensilsCrossed className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>Full Menu</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleLink('track')}
                  className={`w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-lg text-[13px] transition-colors text-left ${
                    activeView === 'track'
                      ? 'bg-[#F5F5F3] text-[#111111] font-semibold'
                      : 'text-[#444441] hover:bg-[#F5F5F3] hover:text-[#111111]'
                  }`}
                >
                  <Truck className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>Track Order</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onOpenAccount('bill');
                  }}
                  className="w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-lg text-[13px] text-[#444441] hover:bg-[#F5F5F3] hover:text-[#111111] transition-colors text-left"
                >
                  <ReceiptIndianRupee className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>Table Bill Pay</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onOpenReserve();
                  }}
                  className="w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-lg text-[13px] text-[#444441] hover:bg-[#F5F5F3] hover:text-[#111111] transition-colors text-left"
                >
                  <CalendarClock className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>Reserve Table</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onOpenAccount('orders');
                  }}
                  className="w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-lg text-[13px] text-[#444441] hover:bg-[#F5F5F3] hover:text-[#111111] transition-colors text-left"
                >
                  <Crown className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>Orders &amp; {brand.membershipName}</span>
                </button>

                <div className="my-1 border-t border-[#EFEFEC]" />

                <button
                  type="button"
                  onClick={() => handleLink('partner')}
                  className={`w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-lg text-[13px] transition-colors text-left ${
                    activeView === 'partner'
                      ? 'bg-[#F5F5F3] text-[#111111] font-semibold'
                      : 'text-[#444441] hover:bg-[#F5F5F3] hover:text-[#111111]'
                  }`}
                >
                  <Store className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>Partner Portal</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onOpenBrandStudio();
                  }}
                  className="w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-lg text-[13px] font-medium text-[#111111] bg-[#F5F5F3] hover:bg-[#ECECE8] transition-colors text-left mt-1"
                >
                  <SlidersHorizontal className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>Customize Brand &amp; Theme</span>
                </button>

                <div className="px-3 pt-2 pb-1 mt-1 border-t border-[#EFEFEC] text-[11px] text-[#6E6E6A] flex items-center justify-between gap-2">
                  <span>
                    Free del. ₹
                    {goldMember
                      ? restaurant?.goldFreeDeliveryAbove ?? 199
                      : restaurant?.freeDeliveryAbove ?? 299}
                    +
                  </span>
                  <a
                    href={brand.phoneHref}
                    className="font-medium text-[#111111] hover:underline tabular-nums"
                  >
                    Call
                  </a>
                </div>
              </nav>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
