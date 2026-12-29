import { FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Heart,
  History,
  MapPin,
  Plus,
  ReceiptIndianRupee,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { BillPayment, MenuItem, Order, SavedAddress } from '../types';
import { DietMark } from './DietMark';
import { DishImage } from './DishImage';

export type AccountTab = 'orders' | 'addresses' | 'gold' | 'bill' | 'favorites';

interface AccountModalProps {
  isOpen: boolean;
  initialTab: AccountTab;
  goldMember: boolean;
  onToggleGold: (enabled: boolean) => void;
  orderHistory: Order[];
  savedAddresses: SavedAddress[];
  onSaveAddress: (addr: Omit<SavedAddress, 'id'>) => void;
  onDeleteAddress: (id: string) => void;
  favorites: MenuItem[];
  onQuickAdd: (item: MenuItem) => void;
  onToggleFavorite: (itemId: string) => void;
  onReorder: (order: Order) => void;
  onTrackOrder: (orderId: string) => void;
  onClose: () => void;
}

export function AccountModal({
  isOpen,
  initialTab,
  goldMember,
  onToggleGold,
  orderHistory,
  savedAddresses,
  onSaveAddress,
  onDeleteAddress,
  favorites,
  onQuickAdd,
  onToggleFavorite,
  onReorder,
  onTrackOrder,
  onClose,
}: AccountModalProps) {
  const [tab, setTab] = useState<AccountTab>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setPaidBill(null);
      setBillError(null);
    }
  }, [isOpen, initialTab]);

  // Add Address Form
  const [addrLabel, setAddrLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [addrText, setAddrText] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrNote, setAddrNote] = useState('');

  // Dining Bill Pay Form
  const [tableNumber, setTableNumber] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billMethod, setBillMethod] = useState<'upi' | 'card'>('upi');
  const [billSubmitting, setBillSubmitting] = useState(false);
  const [billError, setBillError] = useState<string | null>(null);
  const [paidBill, setPaidBill] = useState<BillPayment | null>(null);

  if (!isOpen) return null;

  const parsedBill = Number(billAmount) || 0;
  const previewInstant = Math.round(parsedBill * 0.1);
  const previewGold = goldMember ? Math.round(parsedBill * 0.05) : 0;
  const previewFinal = Math.max(0, parsedBill - previewInstant - previewGold);

  const handleAddAddress = (e: FormEvent) => {
    e.preventDefault();
    if (addrText.trim().length < 6) return;
    onSaveAddress({
      label: addrLabel,
      address: addrText.trim(),
      landmark: addrLandmark.trim() || undefined,
      instructions: addrNote.trim() || undefined,
    });
    setAddrText('');
    setAddrLandmark('');
    setAddrNote('');
  };

  const handlePayBill = async (e: FormEvent) => {
    e.preventDefault();
    setBillSubmitting(true);
    setBillError(null);
    try {
      const res = await fetch('/api/dining-bills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber,
          guestName,
          guestPhone,
          billAmount: Number(billAmount),
          paymentMethod: billMethod,
          goldMember,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBillError(data.error || 'Could not process table bill payment.');
      } else {
        setPaidBill(data.billPayment as BillPayment);
        setTableNumber('');
        setBillAmount('');
      }
    } catch {
      setBillError('Network error. Please retry.');
    } finally {
      setBillSubmitting(false);
    }
  };

  const tabs: Array<{ id: AccountTab; label: string; icon: typeof History }> = [
    { id: 'orders', label: 'Orders', icon: History },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'favorites', label: 'Favorites', icon: Heart },
    { id: 'bill', label: 'Pay Bill', icon: ReceiptIndianRupee },
    { id: 'gold', label: 'Gold', icon: Crown },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111111]/50 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account, saved addresses, dining bill pay, and Gold membership"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col pb-[env(safe-area-inset-bottom,0px)] sm:pb-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-[#D4D4D0]" aria-hidden="true" />
        </div>
        <div className="px-4 sm:px-5 h-14 border-b border-[#E6E6E2] flex items-center justify-between shrink-0">
          <h2 className="text-base font-bold text-[#111111]">
            Your Dining Hub
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="w-9 h-9 rounded-full hover:bg-[#F2F2EF] flex items-center justify-center text-[#444441]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-5 pt-3 pb-2.5 border-b border-[#E6E6E2] flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setPaidBill(null);
                  setBillError(null);
                }}
                className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? t.id === 'gold'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-[#111111] text-white'
                    : 'text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {/* Past Orders & 1-Click Reorder */}
          {tab === 'orders' && (
            <div className="space-y-3">
              {orderHistory.length === 0 ? (
                <div className="py-10 text-center">
                  <History className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-[#111111]">No orders placed yet</p>
                  <p className="text-xs text-neutral-500 mt-1">
                    Your recent orders will appear here for 1-click reordering.
                  </p>
                </div>
              ) : (
                orderHistory.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-xl border border-neutral-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                        <span className="font-bold text-[#111111] tabular-nums">{ord.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[var(--accent)] capitalize">
                          {ord.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#111111] mt-1 truncate">
                        {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </p>
                      <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
                        Total ₹{ord.total} · {ord.fulfillmentType}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onTrackOrder(ord.id);
                        }}
                        className="h-9 px-3.5 rounded-lg border border-neutral-200 text-xs font-semibold text-[#111111] hover:bg-neutral-50"
                      >
                        Track
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onReorder(ord);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1 h-9 px-3.5 rounded-lg bg-[var(--accent)] hover:bg-[#d45812] text-white text-xs font-bold transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reorder</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Saved Addresses */}
          {tab === 'addresses' && (
            <div className="space-y-5">
              <form
                onSubmit={handleAddAddress}
                className="p-4 rounded-xl bg-[#F5F5F3] border border-[#EDE3D4] space-y-3"
              >
                <p className="text-xs font-bold text-[#111111]">Add a New Delivery Address</p>
                <div className="flex gap-2">
                  {(['Home', 'Work', 'Other'] as const).map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setAddrLabel(lbl)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                        addrLabel === lbl
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-neutral-700 border-neutral-200'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <input
                  required
                  type="text"
                  value={addrText}
                  onChange={(e) => setAddrText(e.target.value)}
                  placeholder="Street, Neighborhood, City"
                  className="w-full h-9 px-3 rounded-lg bg-white border border-neutral-200 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={addrLandmark}
                    onChange={(e) => setAddrLandmark(e.target.value)}
                    placeholder="Landmark (optional)"
                    className="h-9 px-3 rounded-lg bg-white border border-neutral-200 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                  <input
                    type="text"
                    value={addrNote}
                    onChange={(e) => setAddrNote(e.target.value)}
                    placeholder="Delivery note (optional)"
                    className="h-9 px-3 rounded-lg bg-white border border-neutral-200 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-[var(--accent)] hover:bg-[#d45812] text-white text-xs font-bold transition-colors"
                >
                  Save Address
                </button>
              </form>

              <div className="space-y-2.5">
                {savedAddresses.length === 0 ? (
                  <p className="text-xs text-neutral-500 text-center py-6">
                    No saved addresses yet. Add one above for faster checkout.
                  </p>
                ) : (
                  savedAddresses.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-xl border border-neutral-200 p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--accent)]">{a.label}</p>
                        <p className="text-sm font-medium text-[#111111] mt-0.5">{a.address}</p>
                        {(a.landmark || a.instructions) && (
                          <p className="text-xs text-neutral-500 mt-0.5">
                            {[a.landmark, a.instructions].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteAddress(a.id)}
                        aria-label={`Delete ${a.label} address`}
                        className="p-1.5 text-neutral-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Favorites */}
          {tab === 'favorites' && (
            <div>
              {favorites.length === 0 ? (
                <div className="py-10 text-center">
                  <Heart className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-[#111111]">No favorite dishes yet</p>
                  <p className="text-xs text-neutral-500 mt-1">
                    Tap the heart icon on any dish to save it here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {favorites.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-neutral-200 p-3 flex items-center gap-3"
                    >
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#F8F5EF] shrink-0">
                        <DishImage
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <DietMark diet={item.diet} />
                          <p className="text-sm font-bold text-[#111111] truncate">{item.name}</p>
                        </div>
                        <p className="text-xs text-neutral-600 mt-0.5 tabular-nums">
                          ₹{item.price}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            disabled={!item.available}
                            onClick={() => onQuickAdd(item)}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[var(--accent)] text-white text-[11px] font-bold hover:bg-[#d45812] disabled:opacity-40"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(item.id)}
                            className="text-[11px] text-neutral-500 hover:text-red-600"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Table Bill Pay */}
          {tab === 'bill' && (
            <div>
              {paidBill ? (
                <div className="py-6 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Receipt {paidBill.id} Paid
                  </p>
                  <h3 className="text-xl font-extrabold text-[#111111]">
                    Table {paidBill.tableNumber} settled — ₹{paidBill.finalAmount}
                  </h3>
                  <p className="text-xs text-neutral-600">
                    You saved ₹{paidBill.instantDiscount + paidBill.goldDiscount} on your ₹
                    {paidBill.billAmount} dining bill.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPaidBill(null)}
                    className="h-9 px-5 rounded-lg bg-[var(--accent)] text-white text-xs font-bold"
                  >
                    Pay Another Bill
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePayBill} className="space-y-4">
                  <div className="p-4 rounded-xl bg-[#111111] text-white flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-[#F4935B]">Dine-In Bill Pay</p>
                      <h3 className="text-lg font-extrabold mt-0.5">
                        Flat 10% OFF {goldMember ? '+ 5% Gold Extra' : 'every table bill'}
                      </h3>
                    </div>
                    <ReceiptIndianRupee className="w-8 h-8 text-[var(--accent)] shrink-0" />
                  </div>

                  {billError && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3 rounded-xl">
                      {billError}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="bill-table" className="block text-xs font-bold mb-1">
                        Table Number *
                      </label>
                      <input
                        id="bill-table"
                        required
                        type="text"
                        value={tableNumber}
                        onChange={(e) => setTableNumber(e.target.value)}
                        placeholder="e.g., T-4"
                        className="w-full h-10 px-3 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      />
                    </div>
                    <div>
                      <label htmlFor="bill-amount" className="block text-xs font-bold mb-1">
                        Total Bill Amount (₹) *
                      </label>
                      <input
                        id="bill-amount"
                        required
                        type="number"
                        min={100}
                        max={50000}
                        value={billAmount}
                        onChange={(e) => setBillAmount(e.target.value)}
                        placeholder="e.g., 1250"
                        className="w-full h-10 px-3 rounded-xl border border-neutral-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      />
                    </div>
                    <div>
                      <label htmlFor="bill-name" className="block text-xs font-bold mb-1">
                        Guest Name *
                      </label>
                      <input
                        id="bill-name"
                        required
                        type="text"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Your name"
                        className="w-full h-10 px-3 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      />
                    </div>
                    <div>
                      <label htmlFor="bill-phone" className="block text-xs font-bold mb-1">
                        Phone Number *
                      </label>
                      <input
                        id="bill-phone"
                        required
                        type="tel"
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        placeholder="10-digit number"
                        className="w-full h-10 px-3 rounded-xl border border-neutral-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(['upi', 'card'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setBillMethod(m)}
                        className={`h-9 rounded-xl border text-xs font-semibold uppercase transition-colors ${
                          billMethod === m
                            ? 'border-[var(--accent)] bg-[#F5F5F3] text-[var(--accent-hover)]'
                            : 'border-neutral-200 text-neutral-700'
                        }`}
                      >
                        Pay via {m}
                      </button>
                    ))}
                  </div>

                  {parsedBill >= 100 && (
                    <div className="rounded-xl bg-[#F5F5F3] p-3.5 text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span>Bill Total</span>
                        <span className="tabular-nums">₹{parsedBill}</span>
                      </div>
                      <div className="flex justify-between text-emerald-700 font-medium">
                        <span>Instant Dining Discount (10%)</span>
                        <span className="tabular-nums">−₹{previewInstant}</span>
                      </div>
                      {goldMember && (
                        <div className="flex justify-between text-amber-700 font-medium">
                          <span>Gold Extra Discount (5%)</span>
                          <span className="tabular-nums">−₹{previewGold}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm font-extrabold text-[#111111] pt-2 border-t border-neutral-200">
                        <span>Final Payable</span>
                        <span className="tabular-nums">₹{previewFinal}</span>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={billSubmitting}
                    className="w-full h-11 rounded-xl bg-[var(--accent)] hover:bg-[#d45812] text-white text-sm font-bold transition-colors disabled:opacity-60 tabular-nums"
                  >
                    {billSubmitting
                      ? 'Processing...'
                      : parsedBill >= 100
                      ? `Pay ₹${previewFinal} Now`
                      : 'Pay Table Bill'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Loyalty Membership */}
          {tab === 'gold' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#111111] text-white p-6">
                <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
                  <Crown className="w-4 h-4" />
                  <span>Member Pass</span>
                </div>
                <h3 className="text-2xl font-extrabold mt-2">
                  {goldMember ? 'Gold Perks Active' : 'Unlock Extra Savings on Every Meal'}
                </h3>
                <p className="text-sm text-neutral-300 mt-1.5">
                  Save on deliveries, pickup orders, and dine-in table bills.
                </p>

                <ul className="mt-5 space-y-2.5 text-sm text-neutral-200">
                  <li>Free delivery on orders above ₹199 (instead of ₹299)</li>
                  <li>Extra 5% off food subtotal (up to ₹100 per order)</li>
                  <li>Extra 5% off dine-in table bills on top of instant 10%</li>
                  <li>Priority kitchen preparation time on peak evenings</li>
                </ul>

                <button
                  type="button"
                  onClick={() => onToggleGold(!goldMember)}
                  className={`mt-6 h-11 px-6 rounded-xl text-sm font-bold transition-colors ${
                    goldMember
                      ? 'bg-white/10 text-white hover:bg-white/20'
                      : 'bg-amber-400 text-[#111111] hover:bg-amber-300'
                  }`}
                >
                  {goldMember ? 'Pause Gold Membership' : 'Activate Gold Free Preview'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
