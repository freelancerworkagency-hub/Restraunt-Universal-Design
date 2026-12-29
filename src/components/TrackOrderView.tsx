import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Crown,
  Download,
  MapPin,
  PackageCheck,
  Phone,
  RefreshCw,
  Search,
  Truck,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import type { Order, OrderStatus } from '../types';
import { downloadGstInvoice } from '../utils/invoice';
import { DeliveryRouteMap } from './DeliveryRouteMap';
import { DietMark } from './DietMark';

interface TrackOrderViewProps {
  initialOrderId?: string;
  recentOrderIds?: string[];
  googleMapsUrl?: string;
}

const DELIVERY_STEPS: Array<{
  status: OrderStatus;
  label: string;
  icon: typeof CheckCircle2;
}> = [
  { status: 'confirmed', label: 'Confirmed', icon: CheckCircle2 },
  { status: 'preparing', label: 'Preparing', icon: ChefHat },
  { status: 'ready', label: 'Ready', icon: PackageCheck },
  { status: 'out_for_delivery', label: 'On the Way', icon: Truck },
  { status: 'delivered', label: 'Delivered', icon: MapPin },
];

const TAKEAWAY_STEPS = DELIVERY_STEPS.filter((s) => s.status !== 'out_for_delivery');

const DINE_IN_STEPS: Array<{
  status: OrderStatus;
  label: string;
  icon: typeof CheckCircle2;
}> = [
  { status: 'confirmed', label: 'Sent to Kitchen', icon: CheckCircle2 },
  { status: 'preparing', label: 'Cooking', icon: ChefHat },
  { status: 'ready', label: 'Ready to Serve', icon: PackageCheck },
  { status: 'delivered', label: 'Served at Table', icon: UtensilsCrossed },
];

export function TrackOrderView({
  initialOrderId = 'TD-1041',
  recentOrderIds = [],
  googleMapsUrl,
}: TrackOrderViewProps) {
  const [queryId, setQueryId] = useState(initialOrderId);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookupOrder = useCallback(async (id: string, silent = false) => {
    const clean = id.trim().replace(/^#/, '').toUpperCase();
    if (!clean) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || 'Order not found.');
      } else {
        setOrder(data.order as Order);
      }
    } catch {
      if (!silent) setError('Could not connect to server.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const target = initialOrderId || 'TD-1041';
    setQueryId(target);
    lookupOrder(target);
  }, [initialOrderId, lookupOrder]);

  useEffect(() => {
    if (!order || order.status === 'delivered' || order.status === 'rejected') return;
    const orderId = order.id;
    let fallbackTimer: ReturnType<typeof setInterval> | null = null;
    let source: EventSource | null = null;

    if (typeof EventSource !== 'undefined') {
      source = new EventSource(`/api/orders/${encodeURIComponent(orderId)}/stream`);
      source.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as { order?: Order };
          if (payload.order) setOrder(payload.order);
        } catch {
          // Ignore malformed event payload
        }
      };
      source.onerror = () => {
        source?.close();
        source = null;
        if (!fallbackTimer) {
          fallbackTimer = setInterval(() => lookupOrder(orderId, true), 10000);
        }
      };
    } else {
      fallbackTimer = setInterval(() => lookupOrder(orderId, true), 8000);
    }

    return () => {
      source?.close();
      if (fallbackTimer) clearInterval(fallbackTimer);
    };
  }, [order?.id, order?.status, lookupOrder]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    lookupOrder(queryId);
  };

  const steps =
    order?.fulfillmentType === 'dine_in'
      ? DINE_IN_STEPS
      : order?.fulfillmentType === 'takeaway'
      ? TAKEAWAY_STEPS
      : DELIVERY_STEPS;
  const currentStepIdx = order ? steps.findIndex((s) => s.status === order.status) : -1;

  const quickIds = [...new Set([...recentOrderIds.slice(0, 3), 'TD-1041', 'TD-1040'])];

  return (
    <section className="max-w-[980px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
      <div className="mb-6 sm:mb-8">
        <p className="font-accent italic text-base text-[var(--accent)]">
          Live status &amp; route map
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight mt-0.5">
          Track Your Order
        </h1>
        <p className="text-xs sm:text-sm text-[#6E6E6A] mt-1.5">
          Real-time kitchen status updates and live delivery route preview.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 mb-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={queryId}
            onChange={(e) => setQueryId(e.target.value.toUpperCase())}
            placeholder="e.g., TD-1041"
            aria-label="Order ID"
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-neutral-200 bg-white text-sm font-semibold uppercase focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="h-11 px-6 rounded-xl bg-[var(--accent)] hover:bg-[#d45812] text-white text-sm font-bold transition-colors disabled:opacity-60 shrink-0"
        >
          {loading ? 'Checking...' : 'Track Order'}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500 mb-8">
        <span>Quick lookup:</span>
        {quickIds.map((id, i) => (
          <span key={id} className="inline-flex items-center gap-3">
            {i > 0 && <span aria-hidden="true">·</span>}
            <button
              type="button"
              onClick={() => {
                setQueryId(id);
                lookupOrder(id);
              }}
              className="font-semibold text-[var(--accent)] hover:underline tabular-nums"
            >
              {id}
              {id === 'TD-1041' ? ' (On the Way)' : id === 'TD-1040' ? ' (Completed)' : ''}
            </button>
          </span>
        ))}
      </div>

      {error && (
        <div className="p-5 rounded-2xl border border-red-200 bg-red-50 text-red-800 text-sm">
          {error}
        </div>
      )}

      {order && (
        <div className="space-y-3">
          {/* Interactive Route Map or Dine-In Table Service Card */}
          {order.status !== 'rejected' &&
            (order.fulfillmentType === 'dine_in' ? (
              <div className="rounded-2xl border border-[#E6E6E2] bg-[#F5F5F3] p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-xl bg-white border border-[#E6E6E2] flex items-center justify-center text-[#111111]">
                    <UtensilsCrossed className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold text-[#6E6E6A] uppercase tracking-wider">
                      Dine-In Table Self-Order
                    </p>
                    <p className="text-base font-extrabold text-[#111111]">
                      Table {order.tableNumber || 'Walk-in'}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#555552]">
                  No need to wait at the counter — we&apos;ll serve directly to your table.
                </span>
              </div>
            ) : (
              <DeliveryRouteMap
                destinationAddress={order.address}
                fulfillmentType={order.fulfillmentType}
                status={order.status}
                googleMapsUrl={googleMapsUrl}
              />
            ))}

          {/* Status Card */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-neutral-100">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                  <span className="font-bold text-[#111111] tabular-nums">{order.id}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize font-semibold text-[#111111]">
                    {order.fulfillmentType === 'dine_in'
                      ? `Dine-In${order.tableNumber ? ` (Table ${order.tableNumber})` : ''}`
                      : order.fulfillmentType}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {new Date(order.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {order.goldApplied && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <Crown className="w-3 h-3" />
                        Gold Priority
                      </span>
                    </>
                  )}
                </div>
                <h2 className="text-xl font-extrabold text-[#111111] mt-1 capitalize">
                  {order.status === 'out_for_delivery'
                    ? 'Out for Delivery'
                    : order.status === 'rejected'
                    ? 'Order Rejected'
                    : order.status}
                </h2>
                {order.scheduledSlot && (
                  <p className="text-xs font-semibold text-[var(--accent)] mt-1 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Scheduled for {order.scheduledSlot}</span>
                  </p>
                )}
                {order.deliveryTags && order.deliveryTags.length > 0 && (
                  <p className="text-xs text-[#555552] mt-1">
                    Notes: {order.deliveryTags.join(' · ')}
                  </p>
                )}
                {order.rejectionReason && (
                  <p className="text-xs text-red-700 mt-1">{order.rejectionReason}</p>
                )}
              </div>

              <div className="flex items-center gap-3">
                {order.status !== 'delivered' && order.status !== 'rejected' && (
                  <div className="text-right">
                    <p className="text-[11px] text-neutral-500">Estimated Time</p>
                    <p className="text-sm font-bold text-[var(--accent)] flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {order.estimatedPrepMins} mins
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => lookupOrder(order.id)}
                  aria-label="Refresh order status"
                  className="w-9 h-9 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-50 transition-colors"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {order.status === 'rejected' ? (
              <div className="py-6 flex items-center gap-3 text-red-700">
                <XCircle className="w-6 h-6 shrink-0" />
                <p className="text-sm">
                  Sorry, this order could not be accepted by the restaurant. Please call{' '}
                  <a href="tel:+10000000000" className="font-semibold underline">
                    +1 (000) 000-0000
                  </a>{' '}
                  for help.
                </p>
              </div>
            ) : (
              <div className="py-5 sm:py-6 overflow-x-auto no-scrollbar">
                <div
                  className={`grid gap-2 min-w-[300px] ${
                    steps.length === 4 ? 'grid-cols-4' : 'grid-cols-5'
                  }`}
                >
                  {steps.map((s, idx) => {
                    const Icon = s.icon;
                    const done = idx <= currentStepIdx;
                    const current = idx === currentStepIdx;
                    return (
                      <div key={s.status} className="flex flex-col items-center text-center min-w-0">
                        <div
                          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center mb-1.5 sm:mb-2 transition-colors shrink-0 ${
                            current
                              ? 'bg-[var(--accent)] text-white ring-4 ring-[var(--accent)]/15'
                              : done
                              ? 'bg-[#111111] text-white'
                              : 'bg-[#F2F2EF] text-[#767672]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span
                          className={`text-[10px] sm:text-xs font-semibold leading-tight ${
                            done ? 'text-[#111111]' : 'text-[#767672]'
                          }`}
                        >
                          {s.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {order.fulfillmentType === 'delivery' && order.riderName && order.status !== 'rejected' && (
              <div className="pt-4 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-neutral-500">Delivery Partner</p>
                  <p className="text-sm font-bold text-[#111111]">{order.riderName}</p>
                </div>
                {order.riderPhone && (
                  <a
                    href={`tel:${order.riderPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-neutral-200 text-xs font-semibold text-[#111111] hover:bg-neutral-50 transition-colors tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>{order.riderPhone}</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Receipt & Timeline */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7 rounded-2xl border border-neutral-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h3 className="text-sm font-bold text-[#111111]">Order Items &amp; Summary</h3>
                <button
                  type="button"
                  onClick={() => downloadGstInvoice(order)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E6E6E2] bg-[#F8F8F6] hover:border-[var(--accent)] text-xs font-semibold text-[#111111] transition-colors shrink-0"
                >
                  <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>GST Invoice</span>
                </button>
              </div>
              <div className="divide-y divide-neutral-100">
                {order.items.map((item) => (
                  <div
                    key={item.cartKey}
                    className="py-2.5 flex items-start justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <DietMark diet={item.diet} />
                        <span className="font-semibold text-[#111111]">
                          {item.quantity} × {item.name}
                        </span>
                      </div>
                      {(item.portionLabel || item.addonNames.length > 0) && (
                        <p className="text-xs text-neutral-500 mt-0.5 pl-5">
                          {[item.portionLabel, ...item.addonNames].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                    <span className="font-semibold text-[#111111] tabular-nums shrink-0">
                      ₹{item.lineTotal}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-neutral-200 space-y-1.5 text-xs text-neutral-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums">₹{order.subtotal}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({order.appliedPromoCode})</span>
                    <span className="tabular-nums">−₹{order.discount}</span>
                  </div>
                )}
                {order.goldDiscount > 0 && (
                  <div className="flex justify-between text-amber-700">
                    <span>Gold Savings</span>
                    <span className="tabular-nums">−₹{order.goldDiscount}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Packaging + Delivery + GST</span>
                  <span className="tabular-nums">
                    ₹{order.packagingFee + order.deliveryFee + order.tax}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-[#111111] pt-2 border-t border-neutral-100">
                  <span>Total ({order.paymentMethod.toUpperCase()})</span>
                  <span className="tabular-nums">₹{order.total}</span>
                </div>
              </div>
            </div>

            <div className="md:col-span-5 rounded-2xl border border-neutral-200 bg-white p-5">
              <h3 className="text-sm font-bold text-[#111111] mb-4">Activity Log</h3>
              <ol className="space-y-4">
                {[...order.timeline].reverse().map((ev, i) => (
                  <li key={`${ev.timestamp}-${i}`} className="text-xs">
                    <p className="font-semibold text-[#111111]">{ev.note}</p>
                    <p className="text-neutral-500 mt-0.5 tabular-nums">
                      {new Date(ev.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </li>
                ))}
              </ol>
              <div className="mt-5 pt-4 border-t border-neutral-100 text-xs text-neutral-500">
                <p className="font-semibold text-neutral-800">{order.customerName}</p>
                <p className="mt-0.5">{order.address}</p>
                <p className="mt-0.5 tabular-nums">Contact: {order.customerPhone}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
