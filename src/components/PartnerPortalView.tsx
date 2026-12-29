import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Download,
  Layers,
  Lock,
  LogOut,
  Minus,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Tag,
  Trash2,
  Users,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import type {
  CategorySummary,
  CrmOverview,
  MenuItem,
  Order,
  OrderStatus,
  PartnerAnalytics,
  PromoRecord,
  Reservation,
} from '../types';
import { downloadGstInvoice } from '../utils/invoice';
import type { AssetOption } from './ImagePickerField';
import { PartnerCategoriesTab } from './PartnerCategoriesTab';
import { PartnerCrmTab } from './PartnerCrmTab';
import { PartnerMenuTab } from './PartnerMenuTab';
import { TableQrModal } from './TableQrModal';

const TABLE_OPTIONS = [
  '',
  'T1',
  'T2',
  'T3',
  'T4',
  'T5',
  'T6',
  'T7',
  'T8',
  'Family Booth 1',
  'Family Booth 2',
  'Outdoor 1',
  'Outdoor 2',
];

interface PartnerPortalViewProps {
  onMenuUpdated: () => void;
}

const NEXT_STATUS_MAP: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  confirmed: { next: 'preparing', label: 'Accept & Prepare' },
  preparing: { next: 'ready', label: 'Mark Ready' },
  ready: { next: 'out_for_delivery', label: 'Dispatch Rider' },
  out_for_delivery: { next: 'delivered', label: 'Mark Delivered' },
};

function playOrderChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880]; // D5 -> A5 gentle chime
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.36);
    });
  } catch {
    // Audio playback may require prior user gesture; ignore gracefully
  }
}

export function PartnerPortalView({ onMenuUpdated }: PartnerPortalViewProps) {
  const [token, setToken] = useState<string | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [envOverride, setEnvOverride] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<
    'orders' | 'menu' | 'categories' | 'crm' | 'analytics' | 'promos' | 'reservations'
  >('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [assets, setAssets] = useState<AssetOption[]>([]);
  const [crm, setCrm] = useState<CrmOverview | null>(null);
  const [promos, setPromos] = useState<PromoRecord[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [analytics, setAnalytics] = useState<PartnerAnalytics | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [kotOrder, setKotOrder] = useState<Order | null>(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const seenOrderIdsRef = useRef<Set<string> | null>(null);

  // New promo form
  const [promoCode, setPromoCode] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoType, setPromoType] = useState<'percent' | 'flat'>('percent');
  const [promoValue, setPromoValue] = useState('15');
  const [promoMinOrder, setPromoMinOrder] = useState('349');
  const [promoMaxDisc, setPromoMaxDisc] = useState('120');
  const [promoCreating, setPromoCreating] = useState(false);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/partner/auth/status');
      const data = await res.json();
      setConfigured(Boolean(data.configured));
      setEnvOverride(Boolean(data.envOverride));
    } catch {
      setConfigured(false);
    }
  }, []);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  const loadPortalData = useCallback(
    async (activeToken: string, silent = false) => {
      if (!silent) setDataLoading(true);
      if (!silent) setActionError(null);
      const headers = { Authorization: `Bearer ${activeToken}` };
      try {
        const [ordRes, menuRes, catRes, assetRes, crmRes, promoRes, anRes, resvRes] = await Promise.all([
          fetch('/api/partner/orders', { headers }),
          fetch('/api/menu'),
          fetch('/api/partner/categories', { headers }),
          fetch('/api/partner/assets', { headers }),
          fetch('/api/partner/crm', { headers }),
          fetch('/api/partner/promos', { headers }),
          fetch('/api/partner/analytics', { headers }),
          fetch('/api/partner/reservations', { headers }),
        ]);
        if (ordRes.status === 401 || anRes.status === 401) {
          setToken(null);
          return;
        }
        const [ordData, menuData, catData, assetData, crmData, promoData, anData, resvData] =
          await Promise.all([
            ordRes.json(),
            menuRes.json(),
            catRes.json(),
            assetRes.json(),
            crmRes.json(),
            promoRes.json(),
            anRes.json(),
            resvRes.json(),
          ]);
        const incomingOrders: Order[] = ordData.orders || [];

        // Detect brand new incoming orders and chime gently
        if (seenOrderIdsRef.current !== null) {
          const hasNew = incomingOrders.some((o) => !seenOrderIdsRef.current!.has(o.id));
          if (hasNew && soundEnabled) {
            playOrderChime();
          }
        }
        seenOrderIdsRef.current = new Set(incomingOrders.map((o) => o.id));

        setOrders(incomingOrders);
        setMenu(menuData.items || []);
        setCategories(catData.categories || []);
        setAssets(assetData.assets || []);
        setCrm(crmData as CrmOverview);
        setPromos(promoData.promos || []);
        setAnalytics(anData as PartnerAnalytics);
        setReservations(resvData.reservations || []);
      } catch {
        if (!silent) setActionError('Unable to refresh kitchen data.');
      } finally {
        if (!silent) setDataLoading(false);
      }
    },
    [soundEnabled]
  );

  useEffect(() => {
    if (!token) {
      seenOrderIdsRef.current = null;
      return;
    }
    loadPortalData(token);
    const interval = window.setInterval(() => {
      loadPortalData(token, true);
    }, 10000);
    return () => window.clearInterval(interval);
  }, [token, loadPortalData]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    const endpoint = configured ? '/api/partner/auth/login' : '/api/partner/auth/setup';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
      } else {
        setToken(data.token as string);
        setConfigured(true);
        setPassword('');
      }
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/partner/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken(null);
  };

  const handleAdvanceOrder = async (order: Order, targetStatus: OrderStatus, reason?: string) => {
    if (!token) return;
    setActionError(null);
    try {
      const res = await fetch(`/api/partner/orders/${encodeURIComponent(order.id)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: targetStatus, rejectionReason: reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Could not update order status.');
        return;
      }
      await loadPortalData(token);
    } catch {
      setActionError('Network error while updating order.');
    }
  };

  const handlePrepTimeDelta = async (order: Order, delta: number) => {
    if (!token) return;
    const nextMins = Math.max(10, Math.min(120, order.estimatedPrepMins + delta));
    try {
      const res = await fetch(`/api/partner/orders/${encodeURIComponent(order.id)}/prep-time`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ estimatedPrepMins: nextMins }),
      });
      if (res.ok) {
        await loadPortalData(token, true);
      }
    } catch {
      setActionError('Could not update prep time.');
    }
  };

  const handleExportCsv = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/partner/orders/export.csv', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setActionError('Failed to export CSV.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `restaurant-orders-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setActionError('Network error during CSV export.');
    }
  };

  const handleCreatePromo = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setPromoCreating(true);
    setPromoMsg(null);
    setActionError(null);
    try {
      const res = await fetch('/api/partner/promos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code: promoCode,
          title: promoTitle,
          type: promoType,
          value: Number(promoValue),
          minOrder: Number(promoMinOrder),
          maxDiscount: Number(promoMaxDisc),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || 'Could not create promo code.');
      } else {
        setPromoCode('');
        setPromoTitle('');
        setPromoMsg(`Coupon ${data.promo.code} created.`);
        await loadPortalData(token);
        onMenuUpdated();
      }
    } catch {
      setActionError('Network error while creating promo.');
    } finally {
      setPromoCreating(false);
    }
  };

  const handleTogglePromo = async (promo: PromoRecord) => {
    if (!token) return;
    const res = await fetch(`/api/partner/promos/${encodeURIComponent(promo.code)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ active: !promo.active }),
    });
    if (res.ok) {
      await loadPortalData(token);
      onMenuUpdated();
    }
  };

  const handleDeletePromo = async (code: string) => {
    if (!token) return;
    const res = await fetch(`/api/partner/promos/${encodeURIComponent(code)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadPortalData(token);
      onMenuUpdated();
    }
  };

  const handleRefreshCatalog = async () => {
    if (!token) return;
    await loadPortalData(token, true);
    onMenuUpdated();
  };

  const handleAssetUploaded = (asset: AssetOption) => {
    setAssets((prev) => [asset, ...prev.filter((a) => a.url !== asset.url)]);
  };

  const handleAssignTable = async (id: string, assignedTable: string) => {
    if (!token) return;
    const res = await fetch(`/api/partner/reservations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ assignedTable }),
    });
    if (res.ok) {
      await loadPortalData(token);
    }
  };

  const handleReservationStatus = async (id: string, status: Reservation['status']) => {
    if (!token) return;
    const res = await fetch(`/api/partner/reservations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadPortalData(token);
    }
  };

  if (configured === null) {
    return (
      <section className="max-w-md mx-auto px-5 py-20 text-center text-sm text-neutral-500">
        Checking partner portal access...
      </section>
    );
  }

  if (!token) {
    return (
      <section className="max-w-md mx-auto px-5 py-16">
        <div className="rounded-2xl border border-neutral-200 bg-white p-7 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-[#F5F5F3] text-[var(--accent)] flex items-center justify-center mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-extrabold text-[#111111]">
            {configured ? 'Partner Portal Sign In' : 'Set Up Partner Password'}
          </h1>
          <p className="text-sm text-neutral-600 mt-1.5 leading-relaxed">
            {configured
              ? 'Sign in to manage live kitchen orders, coupons, sales charts, menu stock, and table reservations.'
              : 'Create a partner password (min. 6 characters) to access the order & menu console.'}
          </p>
          {envOverride && (
            <p className="text-xs text-neutral-500 mt-2">
              Managed via server environment configuration.
            </p>
          )}
          <form onSubmit={handleAuthSubmit} className="mt-5 space-y-3">
            {authError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3 rounded-xl">
                {authError}
              </p>
            )}
            <div>
              <label htmlFor="partner-pwd" className="block text-xs font-bold text-neutral-800 mb-1">
                {configured ? 'Partner Password' : 'Choose Partner Password'}
              </label>
              <input
                id="partner-pwd"
                type="password"
                required
                minLength={configured ? 1 : 6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full h-11 px-3.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full h-11 rounded-xl bg-[var(--accent)] hover:bg-[#d45812] text-white text-sm font-bold transition-colors disabled:opacity-60"
            >
              {authLoading ? 'Verifying...' : configured ? 'Sign In' : 'Save Password & Enter'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const maxDailyRev = Math.max(
    1,
    ...(analytics?.dailySales || []).map((d) => d.revenue)
  );
  const maxDishCount = Math.max(
    1,
    ...(analytics?.topDishes || []).map((d) => d.count)
  );

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div>
          <p className="font-accent italic text-base text-[var(--accent)]">
            Merchant console
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight mt-0.5">
            Kitchen &amp; Operations
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playOrderChime();
            }}
            className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border text-xs font-semibold transition-colors ${
              soundEnabled
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-[#DCDCD7] bg-white text-[#555552]'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundEnabled ? 'Chime On' : 'Muted'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#DCDCD7] bg-white text-xs font-semibold text-[#444441] hover:border-[var(--accent)] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => loadPortalData(token)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#DCDCD7] bg-white text-xs font-semibold text-[#444441] hover:border-[var(--accent)] transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#111111] text-white text-xs font-semibold hover:bg-[var(--accent)] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
          {actionError}
        </div>
      )}

      {/* KPI Row */}
      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-2 mb-3">
          <div className="rounded-2xl border border-[#E6E6E2] bg-white p-4 sm:p-5">
            <p className="text-[11px] sm:text-xs text-[#6E6E6A]">Total Revenue</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#111111] mt-1 tabular-nums">
              ₹{analytics.totalRevenue.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E6E6E2] bg-white p-4 sm:p-5">
            <p className="text-[11px] sm:text-xs text-[#6E6E6A]">Active Kitchen Orders</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[var(--accent)] mt-1 tabular-nums">
              {analytics.activeOrders}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E6E6E2] bg-white p-4 sm:p-5">
            <p className="text-[11px] sm:text-xs text-[#6E6E6A]">Average Order Value</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#111111] mt-1 tabular-nums">
              ₹{analytics.averageOrderValue}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E6E6E2] bg-white p-4 sm:p-5">
            <p className="text-[11px] sm:text-xs text-[#6E6E6A]">Dining Bill Revenue</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#111111] mt-1 tabular-nums">
              ₹{analytics.billPaymentsTotal.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      )}

      {/* Compact Workspace Tabs */}
      <div className="flex items-center gap-0.5 p-0.5 bg-[#F2F2EF] rounded-lg w-full sm:w-fit overflow-x-auto no-scrollbar mb-2.5">
        {(
          [
            { id: 'orders', label: `Orders (${orders.length})`, icon: ClipboardList },
            { id: 'menu', label: `Menu (${menu.length})`, icon: UtensilsCrossed },
            { id: 'categories', label: `Categories (${categories.length})`, icon: Layers },
            { id: 'crm', label: `CRM (${crm?.summary.totalCustomers ?? 0})`, icon: Users },
            { id: 'analytics', label: 'Charts', icon: BarChart3 },
            { id: 'promos', label: `Coupons (${promos.length})`, icon: Tag },
            { id: 'reservations', label: `Tables (${reservations.length})`, icon: CheckCircle2 },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'bg-white text-[#111111] shadow-sm'
                  : 'text-[#6E6E6A] hover:text-[#111111]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Live Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.map((order) => {
            const nextAction =
              order.fulfillmentType === 'dine_in' && order.status === 'ready'
                ? { next: 'delivered' as OrderStatus, label: 'Mark Served' }
                : order.fulfillmentType === 'takeaway' && order.status === 'ready'
                ? { next: 'delivered' as OrderStatus, label: 'Mark Picked Up' }
                : NEXT_STATUS_MAP[order.status];
            const isActive = order.status !== 'delivered' && order.status !== 'rejected';

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-neutral-200 bg-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-extrabold text-[#111111] tabular-nums">{order.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize font-semibold text-[var(--accent)]">
                      {order.status.replace(/_/g, ' ')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize text-neutral-600 font-medium">
                      {order.fulfillmentType === 'dine_in'
                        ? `Dine-In${order.tableNumber ? ` · Table ${order.tableNumber}` : ''}`
                        : order.fulfillmentType}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="uppercase text-neutral-600">{order.paymentMethod}</span>
                    {order.goldApplied && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-amber-700">Gold Priority</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-bold text-[#111111]">
                    {order.customerName}{' '}
                    <span className="font-normal text-neutral-500 tabular-nums">
                      ({order.customerPhone})
                    </span>
                  </p>
                  <p className="text-xs text-neutral-600 truncate">{order.address}</p>
                  <p className="text-xs text-neutral-800 pt-1">
                    {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <span className="text-base font-extrabold text-[#111111] tabular-nums mr-1">
                    ₹{order.total}
                  </span>

                  {/* Prep Time Controls */}
                  {isActive && (
                    <div className="inline-flex items-center rounded-xl border border-neutral-200 bg-neutral-50 h-9 px-1">
                      <button
                        type="button"
                        onClick={() => handlePrepTimeDelta(order, -5)}
                        aria-label="Decrease prep time by 5 minutes"
                        className="w-7 h-7 rounded-lg hover:bg-white flex items-center justify-center text-neutral-700"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 text-xs font-bold tabular-nums text-[#111111]">
                        {order.estimatedPrepMins}m
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePrepTimeDelta(order, 5)}
                        aria-label="Increase prep time by 5 minutes"
                        className="w-7 h-7 rounded-lg hover:bg-white flex items-center justify-center text-neutral-700"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setKotOrder(order)}
                    className="inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>KOT</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadGstInvoice(order)}
                    title="Download GST tax invoice"
                    className="inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-[#E6E6E2] bg-[#F8F8F6] text-xs font-semibold text-[#111111] hover:border-[var(--accent)]"
                  >
                    <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>Invoice</span>
                  </button>

                  {nextAction && (
                    <button
                      type="button"
                      onClick={() => handleAdvanceOrder(order, nextAction.next)}
                      className="h-9 px-4 rounded-xl bg-[var(--accent)] hover:bg-[#d45812] text-white text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      {nextAction.label}
                    </button>
                  )}

                  {order.status === 'confirmed' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleAdvanceOrder(order, 'rejected', 'Kitchen temporarily at capacity.')
                      }
                      className="inline-flex items-center gap-1 h-9 px-3.5 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sales Charts Tab */}
      {tab === 'analytics' && analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-7 rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="text-base font-bold text-[#111111]">7-Day Revenue (INR)</h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Combined delivery, takeaway, and dine-in bill payments.
            </p>
            <div className="mt-6 grid grid-cols-7 gap-3 items-end h-52">
              {analytics.dailySales.map((day) => {
                const heightPct = day.revenue > 0 ? Math.max(8, Math.round((day.revenue / maxDailyRev) * 100)) : 4;
                return (
                  <div key={day.date} className="flex flex-col items-center h-full justify-end">
                    <span className="text-[10px] font-semibold text-neutral-600 mb-1.5 tabular-nums">
                      {day.revenue > 0 ? `₹${day.revenue}` : '₹0'}
                    </span>
                    <div
                      className={`w-full max-w-[44px] rounded-t-lg transition-all ${
                        day.revenue > 0 ? 'bg-[var(--accent)]' : 'bg-neutral-100'
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={`${day.label}: ₹${day.revenue} (${day.orders} orders)`}
                    />
                    <span className="text-[11px] font-semibold text-neutral-600 mt-2">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="text-base font-bold text-[#111111]">Top Selling Dishes</h2>
            <p className="text-xs text-neutral-500 mt-0.5">By units ordered across live &amp; past orders.</p>
            <div className="mt-5 space-y-4">
              {analytics.topDishes.length === 0 ? (
                <p className="text-xs text-neutral-500">No dish sales yet.</p>
              ) : (
                analytics.topDishes.map((dish) => {
                  const pct = Math.max(8, Math.round((dish.count / maxDishCount) * 100));
                  return (
                    <div key={dish.name}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-[#111111] truncate pr-2">
                          {dish.name}
                        </span>
                        <span className="text-neutral-600 tabular-nums shrink-0">
                          {dish.count} sold · ₹{dish.revenue}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-neutral-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#111111]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Promo Coupon Creator Tab */}
      {tab === 'promos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <form
            onSubmit={handleCreatePromo}
            className="lg:col-span-5 rounded-2xl border border-neutral-200 bg-white p-6 space-y-3.5 h-fit"
          >
            <h2 className="text-base font-bold text-[#111111]">Create Promo Coupon</h2>
            {promoMsg && <p className="text-xs text-emerald-700 font-semibold">{promoMsg}</p>}
            <div>
              <label htmlFor="pm-code" className="block text-xs font-bold mb-1">
                Coupon Code *
              </label>
              <input
                id="pm-code"
                required
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="e.g., WEEKEND15"
                className="w-full h-9 px-3 rounded-lg border border-neutral-200 text-xs font-semibold uppercase focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
            <div>
              <label htmlFor="pm-title" className="block text-xs font-bold mb-1">
                Offer Headline *
              </label>
              <input
                id="pm-title"
                required
                type="text"
                value={promoTitle}
                onChange={(e) => setPromoTitle(e.target.value)}
                placeholder="e.g., 15% OFF Weekend Feast"
                className="w-full h-9 px-3 rounded-lg border border-neutral-200 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pm-type" className="block text-xs font-bold mb-1">
                  Discount Type
                </label>
                <select
                  id="pm-type"
                  value={promoType}
                  onChange={(e) => setPromoType(e.target.value as 'percent' | 'flat')}
                  className="w-full h-9 px-2.5 rounded-lg border border-neutral-200 text-xs bg-white"
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </select>
              </div>
              <div>
                <label htmlFor="pm-val" className="block text-xs font-bold mb-1">
                  Value ({promoType === 'percent' ? '%' : '₹'})
                </label>
                <input
                  id="pm-val"
                  required
                  type="number"
                  min={1}
                  max={promoType === 'percent' ? 70 : 1000}
                  value={promoValue}
                  onChange={(e) => setPromoValue(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-neutral-200 text-xs tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="pm-min" className="block text-xs font-bold mb-1">
                  Min Order (₹)
                </label>
                <input
                  id="pm-min"
                  required
                  type="number"
                  min={0}
                  value={promoMinOrder}
                  onChange={(e) => setPromoMinOrder(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-neutral-200 text-xs tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="pm-max" className="block text-xs font-bold mb-1">
                  Max Discount (₹)
                </label>
                <input
                  id="pm-max"
                  type="number"
                  min={1}
                  value={promoMaxDisc}
                  onChange={(e) => setPromoMaxDisc(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-neutral-200 text-xs tabular-nums"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={promoCreating}
              className="w-full h-10 rounded-xl bg-[var(--accent)] hover:bg-[#d45812] text-white text-xs font-bold transition-colors disabled:opacity-60"
            >
              {promoCreating ? 'Saving...' : 'Publish Coupon'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {promos.map((p) => (
              <div
                key={p.code}
                className="rounded-2xl border border-neutral-200 bg-white p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold tracking-wide text-[#111111]">
                      {p.code}
                    </span>
                    <span aria-hidden="true" className="text-neutral-300">
                      ·
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        p.active ? 'text-emerald-700' : 'text-neutral-500'
                      }`}
                    >
                      {p.active ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-neutral-800 mt-0.5">{p.title}</p>
                  <p className="text-xs text-neutral-500">{p.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTogglePromo(p)}
                    className="h-8 px-3 rounded-lg border border-neutral-200 text-xs font-semibold hover:bg-neutral-50"
                  >
                    {p.active ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePromo(p.code)}
                    aria-label={`Delete ${p.code}`}
                    className="p-2 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Menu & Full Catalog Editor Tab */}
      {tab === 'menu' && (
        <PartnerMenuTab
          token={token}
          menu={menu}
          categories={categories}
          assets={assets}
          onAssetUploaded={handleAssetUploaded}
          onRefresh={handleRefreshCatalog}
          onError={setActionError}
        />
      )}

      {/* Categories Manager Tab */}
      {tab === 'categories' && (
        <PartnerCategoriesTab
          token={token}
          categories={categories}
          assets={assets}
          onAssetUploaded={handleAssetUploaded}
          onRefresh={handleRefreshCatalog}
          onError={setActionError}
        />
      )}

      {/* Customer CRM Tab */}
      {tab === 'crm' && (
        <PartnerCrmTab
          token={token}
          crm={crm}
          onCrmUpdated={setCrm}
          onError={setActionError}
        />
      )}

      {/* Reservations Tab */}
      {tab === 'reservations' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-[#E6E6E2] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[#555552]">
              <span className="font-semibold text-[#111111]">Table QR Self-Ordering</span> · Generate &amp; print table tent QR codes for guests to order directly from their phones.
            </div>
            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="h-8 px-3.5 rounded-lg bg-[#111111] hover:bg-[var(--accent)] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Table QR Codes</span>
            </button>
          </div>
          {reservations.length === 0 ? (
            <div className="rounded-2xl border border-neutral-200 p-10 text-center text-sm text-neutral-500">
              No table reservations yet.
            </div>
          ) : (
            reservations.map((resv) => (
              <div
                key={resv.id}
                className="rounded-2xl border border-neutral-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-neutral-500">
                    <span className="font-bold text-[#111111] tabular-nums">{resv.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[var(--accent)]">{resv.status}</span>
                    <span aria-hidden="true">·</span>
                    <span>{resv.seatingPreference}</span>
                    {resv.assignedTable && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-emerald-700">Table {resv.assignedTable}</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-bold text-[#111111] mt-1">
                    {resv.guestName} · {resv.partySize} guests ({resv.guestPhone})
                  </p>
                  <p className="text-xs text-neutral-600 mt-0.5">
                    {resv.date} at {resv.timeSlot}
                    {resv.notes ? ` · ${resv.notes}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {resv.status !== 'Cancelled' && (
                    <select
                      aria-label={`Assign table for ${resv.guestName}`}
                      value={resv.assignedTable || ''}
                      onChange={(e) => handleAssignTable(resv.id, e.target.value)}
                      className="h-9 px-2.5 rounded-xl border border-neutral-200 bg-white text-xs font-semibold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    >
                      <option value="">Assign Table</option>
                      {TABLE_OPTIONS.filter(Boolean).map((tbl) => (
                        <option key={tbl} value={tbl}>
                          {tbl}
                        </option>
                      ))}
                    </select>
                  )}
                  {resv.status === 'Confirmed' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleReservationStatus(resv.id, 'Seated')}
                        className="h-8 px-3.5 rounded-lg bg-[#111111] text-white text-xs font-semibold hover:bg-[var(--accent)] transition-colors"
                      >
                        Mark Seated
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReservationStatus(resv.id, 'Cancelled')}
                        className="h-8 px-3.5 rounded-lg border border-neutral-200 text-neutral-700 text-xs font-semibold hover:bg-neutral-50 transition-colors"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Printable Kitchen Order Ticket (KOT) Modal */}
      {kotOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setKotOrder(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                Kitchen Order Ticket
              </span>
              <button
                type="button"
                onClick={() => setKotOrder(null)}
                aria-label="Close ticket"
                className="p-1 hover:bg-neutral-100 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div id="printable-kot" className="p-5 font-mono text-xs text-black space-y-3">
              <div className="text-center border-b border-dashed border-neutral-400 pb-2">
                <p className="font-bold text-sm">RESTAURANT ORDER TICKET</p>
                <p>120 Main Street, City Center · +1 (000) 000-0000</p>
              </div>
              <div className="flex justify-between">
                <span className="font-bold">ORDER: {kotOrder.id}</span>
                <span className="uppercase">{kotOrder.fulfillmentType}</span>
              </div>
              <div>
                <p>Guest: {kotOrder.customerName}</p>
                <p>Phone: {kotOrder.customerPhone}</p>
                <p>Time: {new Date(kotOrder.createdAt).toLocaleString('en-IN')}</p>
                <p className="font-bold">Target Prep: {kotOrder.estimatedPrepMins} mins</p>
              </div>
              <div className="border-y border-dashed border-neutral-400 py-2 space-y-1.5">
                {kotOrder.items.map((item) => (
                  <div key={item.cartKey}>
                    <div className="flex justify-between font-bold">
                      <span>
                        {item.quantity}x {item.name}
                      </span>
                      <span>₹{item.lineTotal}</span>
                    </div>
                    {(item.portionLabel || item.addonNames.length > 0) && (
                      <p className="text-[10px] pl-3">
                        {[item.portionLabel, ...item.addonNames].filter(Boolean).join(', ')}
                      </p>
                    )}
                    {item.instructions && (
                      <p className="text-[10px] pl-3">NOTE: {item.instructions}</p>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-between font-bold text-sm">
                <span>TOTAL ({kotOrder.paymentMethod.toUpperCase()})</span>
                <span>₹{kotOrder.total}</span>
              </div>
            </div>
            <div className="p-4 border-t border-neutral-200 flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 h-10 rounded-xl bg-[var(--accent)] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Ticket</span>
              </button>
              <button
                type="button"
                onClick={() => setKotOrder(null)}
                className="h-10 px-4 rounded-xl border border-neutral-200 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      <TableQrModal
        isOpen={qrModalOpen}
        brandName="Restaurant Table Order"
        initialTab="generate"
        onClose={() => setQrModalOpen(false)}
        onStartTableOrder={() => setQrModalOpen(false)}
      />
    </section>
  );
}
