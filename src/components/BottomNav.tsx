import { Home, MapPin, ReceiptIndianRupee, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import type { AppView } from './Header';

interface BottomNavProps {
  activeView: AppView;
  cartCount: number;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onOpenCart: () => void;
  onOpenBillPay: () => void;
}

export function BottomNav({
  activeView,
  cartCount,
  onNavigate,
  onOpenCart,
  onOpenBillPay,
}: BottomNavProps) {
  const itemBase =
    'flex flex-col items-center justify-center gap-0.5 min-h-[48px] px-1 text-[10px] font-medium tracking-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-lg';

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E6E6E2] pb-safe"
    >
      <div className="grid grid-cols-5 items-center h-14 px-1">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`${itemBase} ${activeView === 'home' ? 'text-[#111111]' : 'text-[#767672]'}`}
        >
          <Home className="w-[18px] h-[18px]" strokeWidth={activeView === 'home' ? 2.2 : 1.7} />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('home', 'menu')}
          className={`${itemBase} text-[#767672] active:text-[#111111]`}
        >
          <UtensilsCrossed className="w-[18px] h-[18px]" strokeWidth={1.7} />
          <span>Menu</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('track')}
          className={`${itemBase} ${activeView === 'track' ? 'text-[#111111]' : 'text-[#767672]'}`}
        >
          <MapPin className="w-[18px] h-[18px]" strokeWidth={activeView === 'track' ? 2.2 : 1.7} />
          <span>Track</span>
        </button>

        <button
          type="button"
          onClick={onOpenBillPay}
          className={`${itemBase} text-[#767672] active:text-[#111111]`}
        >
          <ReceiptIndianRupee className="w-[18px] h-[18px]" strokeWidth={1.7} />
          <span>Pay Bill</span>
        </button>

        <button
          type="button"
          onClick={onOpenCart}
          className={`${itemBase} relative text-[#111111]`}
          aria-label={`Open bag with ${cartCount} items`}
        >
          <span className="relative inline-flex">
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.9} />
            {cartCount > 0 && (
              <span
                className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full text-white text-[9px] font-semibold flex items-center justify-center tabular-nums"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                {cartCount}
              </span>
            )}
          </span>
          <span>Bag</span>
        </button>
      </div>
    </nav>
  );
}
