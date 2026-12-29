import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Crown,
  Download,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {
  CartSelection,
  FulfillmentType,
  MenuItem,
  Order,
  OrderQuote,
  PaymentMethod,
  RestaurantInfo,
  SavedAddress,
} from '../types';
import { downloadGstInvoice } from '../utils/invoice';
import { DietMark } from './DietMark';
import { DishImage } from './DishImage';

const DELIVERY_TAG_OPTIONS = [
  'Leave at door',
  'Call on arrival',
  'Avoid ringing bell',
  'Extra chutney & tissue',
  'No cutlery',
];

function buildUpcomingSlots(): string[] {
  const slots: string[] = [];
  const now = new Date();
  const base = new Date(now.getTime() + 45 * 60 * 1000);
  const roundedMins = Math.ceil(base.getMinutes() / 30) * 30;
  base.setMinutes(roundedMins, 0, 0);
  for (let i = 0; i < 4; i += 1) {
    const start = new Date(base.getTime() + i * 30 * 60 * 1000);
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    const fmt = (d: Date) =>
      d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
    slots.push(`${fmt(start)} – ${fmt(end)}`);
  }
  return slots;
}

interface CartDrawerProps {
  isOpen: boolean;
  restaurant: RestaurantInfo | null;
  menu: MenuItem[];
  cart: CartSelection[];
  promoCode: string;
  goldMember: boolean;
  onToggleGold: (enabled: boolean) => void;
  savedAddresses: SavedAddress[];
  onSaveAddress: (addr: Omit<SavedAddress, 'id'>) => void;
  onPromoChange: (code: string) => void;
  onQuickAdd: (item: MenuItem) => void;
  onClose: () => void;
  onUpdateQuantity: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onClearCart: () => void;
  onOrderPlaced: (order: Order) => void;
  activeTable?: string | null;
  onOpenTableQr?: () => void;
}

export function CartDrawer({
  isOpen,
  restaurant,
  menu,
  cart,
  promoCode,
  goldMember,
  onToggleGold,
  savedAddresses,
  onSaveAddress,
  onPromoChange,
  onQuickAdd,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderPlaced,
  activeTable,
  onOpenTableQr,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>(
    activeTable ? 'dine_in' : 'delivery'
  );
  const [tableNumber, setTableNumber] = useState<string>(activeTable || 'T1');
  const [promoInput, setPromoInput] = useState(promoCode);
  const [tip, setTip] = useState(0);
  const [quote, setQuote] = useState<OrderQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  // Checkout form fields
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [deliveryTags, setDeliveryTags] = useState<string[]>([]);
  const [scheduledSlot, setScheduledSlot] = useState<string>('ASAP');
  const [saveNewAddress, setSaveNewAddress] = useState(false);
  const [newAddressLabel, setNewAddressLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiHandle, setUpiHandle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const upcomingSlots = useMemo(() => buildUpcomingSlots(), [isOpen]);

  useEffect(() => {
    setPromoInput(promoCode);
  }, [promoCode]);

  useEffect(() => {
    if (activeTable) {
      setFulfillmentType('dine_in');
      setTableNumber(activeTable);
    }
  }, [activeTable]);

  useEffect(() => {
    if (!isOpen) return;
    if (step === 'success' && cart.length === 0) return;

    let cancelled = false;
    const fetchQuote = async () => {
      setQuoteLoading(true);
      setQuoteError(null);
      try {
        const res = await fetch('/api/cart/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cart,
            promoCode,
            fulfillmentType,
            tip,
            goldMember,
          }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setQuoteError(data.error || 'Could not calculate totals.');
        } else {
          setQuote(data as OrderQuote);
        }
      } catch {
        if (!cancelled) setQuoteError('Unable to reach server for pricing.');
      } finally {
        if (!cancelled) setQuoteLoading(false);
      }
    };
    fetchQuote();
    return () => {
      cancelled = true;
    };
  }, [isOpen, cart, promoCode, fulfillmentType, tip, goldMember, step]);

  // Suggest Breads, Drinks, Desserts, or popular starters not already in cart
  const upsellItems = useMemo(() => {
    const inCartIds = new Set(cart.map((c) => c.itemId));
    return menu
      .filter(
        (m) =>
          m.available &&
          !inCartIds.has(m.id) &&
          (m.category === 'Desserts' ||
            m.category === 'Drinks' ||
            m.category === 'Breads' ||
            m.id === 'paneer-chilli')
      )
      .slice(0, 5);
  }, [menu, cart]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (step === 'success') setStep('cart');
    onClose();
  };

  const handleApplyPromo = (e: FormEvent) => {
    e.preventDefault();
    onPromoChange(promoInput.trim().toUpperCase());
  };

  const handleUseSavedAddress = (saved: SavedAddress) => {
    setAddress(saved.address);
    setLandmark(saved.landmark || '');
    setDeliveryInstructions(saved.instructions || '');
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          fulfillmentType,
          tableNumber: fulfillmentType === 'dine_in' ? tableNumber.trim() : undefined,
          address,
          landmark,
          deliveryInstructions,
          deliveryTags,
          scheduledSlot: fulfillmentType === 'dine_in' ? 'ASAP' : scheduledSlot,
          paymentMethod,
          upiHandle: paymentMethod === 'upi' ? upiHandle : undefined,
          items: cart,
          promoCode,
          tip: fulfillmentType === 'delivery' ? tip : 0,
          goldMember,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Could not place your order.');
      } else {
        if (fulfillmentType === 'delivery' && saveNewAddress && address.trim().length >= 8) {
          onSaveAddress({
            label: newAddressLabel,
            address: address.trim(),
            landmark: landmark.trim() || undefined,
            instructions: deliveryInstructions.trim() || undefined,
          });
        }
        setPlacedOrder(data.order as Order);
        setStep('success');
        onClearCart();
        setTip(0);
        setDeliveryTags([]);
        setScheduledSlot('ASAP');
        setSaveNewAddress(false);
      }
    } catch {
      setSubmitError('Network error while placing your order. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const hasUnavailable = quote?.items.some((i) => !i.available) ?? false;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111111]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart and checkout"
      onClick={handleClose}
    >
      <div
        className="w-full sm:max-w-md bg-white h-[100dvh] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 h-14 sm:h-16 border-b border-[#E6E6E2] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                aria-label="Back to cart"
                className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center text-neutral-700"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="text-base font-bold text-[#111111]">
              {step === 'cart'
                ? 'Your Order'
                : step === 'checkout'
                ? 'Checkout Details'
                : 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close cart"
            className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center text-neutral-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Success View */}
        {step === 'success' && placedOrder && (
          <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center text-center justify-center">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Order {placedOrder.id} Confirmed
            </p>
            <h3 className="text-2xl font-extrabold text-[#111111] mt-1">
              Thank you, {placedOrder.customerName.split(' ')[0]}!
            </h3>
            <p className="text-sm text-neutral-600 mt-2 max-w-xs">
              The kitchen has received your order. Estimated time:{' '}
              <span className="font-semibold text-[#111111]">
                {placedOrder.estimatedPrepMins} mins
              </span>
              .
            </p>
            <div className="w-full mt-6 p-4 rounded-xl bg-[#F8F5EF] text-left space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-600">Fulfillment</span>
                <span className="font-semibold capitalize">
                  {placedOrder.fulfillmentType === 'dine_in'
                    ? `Dine-In${placedOrder.tableNumber ? ` · Table ${placedOrder.tableNumber}` : ''}`
                    : placedOrder.fulfillmentType}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Payment</span>
                <span className="font-semibold uppercase">{placedOrder.paymentMethod}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-2">
                <span className="text-neutral-700 font-semibold">Amount Total</span>
                <span className="font-extrabold text-[var(--accent)] tabular-nums">
                  ₹{placedOrder.total}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep('cart');
                onOrderPlaced(placedOrder);
              }}
              className="w-full mt-6 h-11 rounded-xl bg-[var(--accent)] hover:bg-[#d45812] text-white text-sm font-bold transition-colors"
            >
              Track Live Route &amp; Status
            </button>
            <button
              type="button"
              onClick={() => downloadGstInvoice(placedOrder)}
              className="w-full mt-2.5 h-10 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent-hover)] text-sm font-semibold hover:bg-[#ECECE8] transition-colors inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Download GST Invoice</span>
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="w-full mt-2.5 h-10 rounded-xl border border-neutral-200 text-neutral-700 text-sm font-medium hover:bg-neutral-50 transition-colors"
            >
              Continue Browsing
            </button>
          </div>
        )}

        {/* Empty Cart State */}
        {step !== 'success' && cart.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#F5F5F3] text-[var(--accent)] flex items-center justify-center mb-4">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-[#111111]">Your cart is empty</h3>
            <p className="text-sm text-neutral-500 mt-1.5 max-w-xs">
              Add Chicken Handi, Paneer Malai Tikka, or Dum Biryani from our menu to get started.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-6 h-10 px-6 rounded-full bg-[var(--accent)] hover:bg-[#d45812] text-white text-sm font-semibold transition-colors"
            >
              Browse Menu
            </button>
          </div>
        )}

        {/* Cart Step */}
        {step === 'cart' && cart.length > 0 && (
          <>
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Fulfillment Toggle */}
              <div className="grid grid-cols-3 p-1 bg-neutral-100 rounded-xl gap-0.5">
                <button
                  type="button"
                  onClick={() => setFulfillmentType('delivery')}
                  className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                    fulfillmentType === 'delivery'
                      ? 'bg-white text-[#111111] shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillmentType('takeaway')}
                  className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                    fulfillmentType === 'takeaway'
                      ? 'bg-white text-[#111111] shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  Pickup
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillmentType('dine_in')}
                  className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                    fulfillmentType === 'dine_in'
                      ? 'bg-white text-[#111111] shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  Table QR
                </button>
              </div>

              {/* Dine-In Table Banner */}
              {fulfillmentType === 'dine_in' && (
                <div className="p-3 rounded-xl bg-[#F5F5F3] border border-[#E6E6E2] flex items-center justify-between gap-2.5 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <UtensilsCrossed className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <div className="min-w-0">
                      <p className="font-bold text-[#111111] truncate">
                        Serving at Table {tableNumber || '—'}
                      </p>
                      <p className="text-[11px] text-[#6E6E6A]">
                        ₹0 delivery &amp; ₹0 packaging charges
                      </p>
                    </div>
                  </div>
                  {onOpenTableQr && (
                    <button
                      type="button"
                      onClick={onOpenTableQr}
                      className="h-7 px-2.5 rounded-lg border border-[#DCDCD7] bg-white text-[11px] font-semibold text-[#111111] hover:border-[#111111] inline-flex items-center gap-1 shrink-0"
                    >
                      <QrCode className="w-3 h-3" />
                      <span>Scan</span>
                    </button>
                  )}
                </div>
              )}

              {/* Free Delivery Progress */}
              {fulfillmentType === 'delivery' && quote && (
                <div className="p-3 rounded-xl bg-[#F5F5F3] flex items-center gap-2.5 text-xs text-[#8D3609]">
                  <Truck className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  {quote.freeDeliveryGap === 0 ? (
                    <span className="font-semibold">
                      Free delivery unlocked{goldMember ? ' with Gold' : ''}!
                    </span>
                  ) : (
                    <span>
                      Add <span className="font-bold tabular-nums">₹{quote.freeDeliveryGap}</span>{' '}
                      more for <span className="font-semibold">free delivery</span> (above ₹
                      {quote.freeDeliveryThreshold}).
                    </span>
                  )}
                </div>
              )}

              {/* Items List */}
              {quoteError && (
                <p className="text-xs text-red-700 bg-red-50 p-3 rounded-lg">{quoteError}</p>
              )}

              <div className="divide-y divide-neutral-100">
                {(quote?.items || []).map((line) => (
                  <div key={line.cartKey} className="py-3.5 flex gap-3">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#F8F5EF] shrink-0">
                      <DishImage
                        src={line.image}
                        alt={line.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <DietMark diet={line.diet} />
                            <h4 className="text-sm font-bold text-[#111111] truncate">
                              {line.name}
                            </h4>
                          </div>
                          {(line.portionLabel || line.addonNames.length > 0) && (
                            <p className="text-[11px] text-neutral-500 mt-0.5 leading-snug">
                              {[line.portionLabel, ...line.addonNames].filter(Boolean).join(' · ')}
                            </p>
                          )}
                          {line.instructions && (
                            <p className="text-[11px] text-neutral-500 italic mt-0.5 truncate">
                              Note: {line.instructions}
                            </p>
                          )}
                          {!line.available && (
                            <p className="text-[11px] text-red-600 font-semibold mt-0.5">
                              Currently out of stock — remove to continue
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(line.cartKey)}
                          aria-label={`Remove ${line.name}`}
                          className="text-neutral-400 hover:text-red-600 transition-colors p-1 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-neutral-200 h-7">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(line.cartKey, -1)}
                            aria-label={`Decrease quantity of ${line.name}`}
                            className="w-7 h-full flex items-center justify-center text-neutral-600 hover:text-[var(--accent)]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold tabular-nums">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(line.cartKey, 1)}
                            aria-label={`Increase quantity of ${line.name}`}
                            className="w-7 h-full flex items-center justify-center text-neutral-600 hover:text-[var(--accent)]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-[#111111] tabular-nums">
                          ₹{line.lineTotal}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cart Upsells: Complete Your Meal */}
              {upsellItems.length > 0 && (
                <div className="border-t border-neutral-100 pt-4">
                  <p className="text-xs font-bold text-[#111111] mb-2.5">Complete Your Meal</p>
                  <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                    {upsellItems.map((u) => (
                      <div
                        key={u.id}
                        className="w-40 shrink-0 rounded-xl border border-neutral-200 p-2.5 flex flex-col justify-between bg-neutral-50/50"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <DietMark diet={u.diet} />
                            <p className="text-xs font-bold text-[#111111] truncate">{u.name}</p>
                          </div>
                          <p className="text-[11px] text-neutral-500 mt-0.5">{u.category}</p>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="text-xs font-bold tabular-nums">₹{u.price}</span>
                          <button
                            type="button"
                            onClick={() => onQuickAdd(u)}
                            className="h-6 px-2.5 rounded-md bg-white border border-[var(--accent)] text-[var(--accent)] text-[11px] font-bold hover:bg-[var(--accent)] hover:text-white transition-colors"
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Gold Toggle */}
              <div className="border-t border-neutral-100 pt-4">
                <button
                  type="button"
                  onClick={() => onToggleGold(!goldMember)}
                  className={`w-full rounded-xl p-3 flex items-center justify-between border text-left transition-colors ${
                    goldMember
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : 'bg-white border-neutral-200 text-neutral-800 hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Crown
                      className={`w-4 h-4 shrink-0 ${
                        goldMember ? 'text-amber-600' : 'text-neutral-400'
                      }`}
                    />
                    <div>
                      <p className="text-xs font-bold">Member Pass</p>
                      <p className="text-[11px] text-neutral-600">
                        Extra 5% off + free delivery above ₹199
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-md ${
                      goldMember ? 'bg-amber-500 text-white' : 'bg-neutral-100 text-neutral-700'
                    }`}
                  >
                    {goldMember ? 'Applied' : 'Enable'}
                  </span>
                </button>
              </div>

              {/* Promo Code */}
              <div className="border-t border-neutral-100 pt-4">
                <form onSubmit={handleApplyPromo} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="Promo code (e.g. WELCOME20)"
                      className="w-full h-9 pl-8 pr-3 rounded-lg border border-neutral-200 text-xs font-medium uppercase focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-lg bg-[#111111] text-white text-xs font-semibold hover:bg-[var(--accent)] transition-colors shrink-0"
                  >
                    Apply
                  </button>
                </form>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[11px] text-neutral-500">
                  <span>Available:</span>
                  {(restaurant?.activePromos || []).map((promo) => (
                    <button
                      key={promo.code}
                      type="button"
                      onClick={() => {
                        setPromoInput(promo.code);
                        onPromoChange(promo.code);
                      }}
                      className="font-semibold text-[var(--accent)] hover:underline"
                    >
                      {promo.code}
                    </button>
                  ))}
                </div>
                {quote?.promoMessage && (
                  <p
                    className={`text-xs mt-1.5 font-medium ${
                      quote.appliedPromoCode ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {quote.promoMessage}
                  </p>
                )}
              </div>

              {/* Delivery Partner Tip */}
              {fulfillmentType === 'delivery' && (
                <div className="border-t border-neutral-100 pt-4">
                  <p className="text-xs font-bold text-[#111111] mb-2">Tip Your Delivery Partner</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[0, 20, 30, 50].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setTip(amt)}
                        className={`h-8 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                          tip === amt
                            ? 'border-[var(--accent)] bg-[#F5F5F3] text-[var(--accent-hover)]'
                            : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                        }`}
                      >
                        {amt === 0 ? 'None' : `₹${amt}`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Server-calculated Pricing Summary */}
              {quote && (
                <div className="border-t border-neutral-100 pt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-neutral-600">
                    <span>Item Subtotal</span>
                    <span className="tabular-nums">₹{quote.subtotal}</span>
                  </div>
                  {quote.discount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span>Promo Discount ({quote.appliedPromoCode})</span>
                      <span className="tabular-nums">−₹{quote.discount}</span>
                    </div>
                  )}
                  {quote.goldDiscount > 0 && (
                    <div className="flex justify-between text-amber-700 font-medium">
                      <span>Gold Member Discount (5%)</span>
                      <span className="tabular-nums">−₹{quote.goldDiscount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-neutral-600">
                    <span>Packaging Charges</span>
                    <span className="tabular-nums">
                      {quote.packagingFee === 0 ? 'FREE' : `₹${quote.packagingFee}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <span>Delivery Fee</span>
                    <span className="tabular-nums">
                      {quote.deliveryFee === 0 ? 'FREE' : `₹${quote.deliveryFee}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <span>Taxes (GST 5%)</span>
                    <span className="tabular-nums">₹{quote.tax}</span>
                  </div>
                  {quote.tip > 0 && (
                    <div className="flex justify-between text-neutral-600">
                      <span>Delivery Tip</span>
                      <span className="tabular-nums">₹{quote.tip}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-extrabold text-base text-[#111111] border-t border-neutral-200 pt-2.5">
                    <span>To Pay</span>
                    <span className="tabular-nums">₹{quote.total}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-4 border-t border-[#E6E6E2] bg-[#F8F8F6] shrink-0">
              <button
                type="button"
                disabled={quoteLoading || !quote || hasUnavailable}
                onClick={() => setStep('checkout')}
                className="w-full h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold transition-colors disabled:opacity-50 tabular-nums"
              >
                {quoteLoading
                  ? 'Updating totals...'
                  : hasUnavailable
                  ? 'Remove unavailable items'
                  : `Proceed to Checkout · ₹${quote?.total ?? 0}`}
              </button>
            </div>
          </>
        )}

        {/* Checkout Step */}
        {step === 'checkout' && cart.length > 0 && (
          <form onSubmit={handlePlaceOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {submitError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
                  {submitError}
                </div>
              )}

              <div>
                <label htmlFor="co-name" className="block text-xs font-bold text-neutral-800 mb-1">
                  Full Name *
                </label>
                <input
                  id="co-name"
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full h-10 px-3.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>

              <div>
                <label htmlFor="co-phone" className="block text-xs font-bold text-neutral-800 mb-1">
                  Mobile Number *
                </label>
                <input
                  id="co-phone"
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full h-10 px-3.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)] tabular-nums"
                />
              </div>

              {fulfillmentType === 'delivery' ? (
                <>
                  {savedAddresses.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-neutral-800 mb-1.5">Saved Addresses</p>
                      <div className="flex flex-wrap gap-2">
                        {savedAddresses.map((saved) => (
                          <button
                            key={saved.id}
                            type="button"
                            onClick={() => handleUseSavedAddress(saved)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-neutral-200 hover:border-[var(--accent)] text-xs font-medium text-neutral-800 bg-neutral-50"
                          >
                            <MapPin className="w-3 h-3 text-[var(--accent)]" />
                            <span>{saved.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="co-address"
                      className="block text-xs font-bold text-neutral-800 mb-1"
                    >
                      Delivery Address *
                    </label>
                    <textarea
                      id="co-address"
                      required
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House/Apt no., Street, Neighborhood"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="co-landmark"
                      className="block text-xs font-bold text-neutral-800 mb-1"
                    >
                      Landmark (Optional)
                    </label>
                    <input
                      id="co-landmark"
                      type="text"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="Landmark or entrance notes"
                      className="w-full h-10 px-3.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <label className="inline-flex items-center gap-2 text-neutral-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={saveNewAddress}
                        onChange={(e) => setSaveNewAddress(e.target.checked)}
                        className="accent-[var(--accent)]"
                      />
                      <span>Save address for faster reorder</span>
                    </label>
                    {saveNewAddress && (
                      <select
                        value={newAddressLabel}
                        onChange={(e) =>
                          setNewAddressLabel(e.target.value as 'Home' | 'Work' | 'Other')
                        }
                        className="h-7 px-2 rounded-md border border-neutral-200 text-xs font-semibold bg-white"
                      >
                        <option value="Home">Home</option>
                        <option value="Work">Work</option>
                        <option value="Other">Other</option>
                      </select>
                    )}
                  </div>
                </>
              ) : fulfillmentType === 'dine_in' ? (
                <div className="p-3.5 rounded-xl bg-[#F5F5F3] border border-[#E6E6E2] space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <label htmlFor="co-table" className="font-bold text-[#111111]">
                      Table Number *
                    </label>
                    {onOpenTableQr && (
                      <button
                        type="button"
                        onClick={onOpenTableQr}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                      >
                        <QrCode className="w-3 h-3" />
                        <span>Simulate QR Scan</span>
                      </button>
                    )}
                  </div>
                  <input
                    id="co-table"
                    required
                    type="text"
                    maxLength={20}
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder="e.g., T4"
                    className="w-full h-10 px-3.5 rounded-xl border border-neutral-200 bg-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                  <p className="text-[11px] text-[#6E6E6A]">
                    Your food will be prepared immediately and served directly to your table.
                  </p>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#F8F5EF] text-xs text-neutral-700 leading-relaxed">
                  <p className="font-bold text-[#111111] mb-0.5">Pickup Counter</p>
                  <p>
                    {restaurant?.address ??
                      '120 Main Street, City Center'}
                  </p>
                </div>
              )}

              {/* Scheduled Delivery / Pickup Time Slot */}
              {fulfillmentType !== 'dine_in' && (
                <div className="pt-1">
                  <p className="text-xs font-bold text-neutral-800 mb-1.5 inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>{fulfillmentType === 'delivery' ? 'Delivery Time' : 'Pickup Time'}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {['ASAP', ...upcomingSlots].map((slot) => {
                      const active = scheduledSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setScheduledSlot(slot)}
                          className={`h-8 px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-hover)]'
                              : 'border-neutral-200 bg-white text-neutral-700 hover:border-[var(--accent)]/60'
                          }`}
                        >
                          {slot === 'ASAP' ? 'ASAP (30–35m)' : slot}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quick Delivery Tags */}
              <div>
                <p className="text-xs font-bold text-neutral-800 mb-1.5">
                  Quick Instructions (Optional)
                </p>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {DELIVERY_TAG_OPTIONS.map((tag) => {
                    const selected = deliveryTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setDeliveryTags((prev) =>
                            prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                          )
                        }
                        className={`h-7 px-2.5 rounded-full border text-[11px] font-semibold transition-colors ${
                          selected
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : 'border-neutral-200 bg-white text-neutral-700 hover:border-[var(--accent)]/60'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
                <label htmlFor="co-note" className="sr-only">
                  Delivery or pickup note
                </label>
                <input
                  id="co-note"
                  type="text"
                  maxLength={180}
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="Any extra note for the rider or kitchen..."
                  className="w-full h-10 px-3.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>

              <fieldset className="pt-2">
                <legend className="text-xs font-bold text-neutral-800 mb-2">Payment Method</legend>
                <div className="space-y-2">
                  {(
                    [
                      { id: 'upi', label: 'UPI (GPay, PhonePe, Paytm)' },
                      { id: 'card', label: 'Credit / Debit Card' },
                      { id: 'cod', label: 'Cash on Delivery (COD)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm transition-colors ${
                        paymentMethod === opt.id
                          ? 'border-[var(--accent)] bg-[#F5F5F3] font-semibold text-[#111111]'
                          : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          paymentMethod === opt.id ? 'border-[var(--accent)]' : 'border-neutral-300'
                        }`}
                      >
                        {paymentMethod === opt.id && (
                          <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                        )}
                      </span>
                    </button>
                  ))}
                </div>
                {paymentMethod === 'upi' && (
                  <input
                    type="text"
                    value={upiHandle}
                    onChange={(e) => setUpiHandle(e.target.value)}
                    placeholder="Optional UPI ID (e.g., name@okaxis)"
                    className="w-full mt-2.5 h-10 px-3.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                )}
              </fieldset>
            </div>

            <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-4 border-t border-[#E6E6E2] bg-[#F8F8F6] shrink-0">
              <button
                type="submit"
                disabled={submitting || !quote}
                className="w-full h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold transition-colors disabled:opacity-60 tabular-nums"
              >
                {submitting ? 'Placing Order...' : `Place Order · ₹${quote?.total ?? 0}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
