import { FormEvent, useMemo, useState } from 'react';
import {
  Check,
  Download,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Star,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { CrmCustomerSummary, CrmFollowUpStatus, CrmOverview, CrmSegment } from '../types';

const CRM_TAG_PRESETS = [
  'VIP',
  'Regular',
  'Corporate',
  'Birthday Soon',
  'Allergy Alert',
  'High Value',
  'Weekend Guest',
  'Catering Lead',
];

const SEGMENT_FILTERS: Array<'All' | CrmSegment | 'Follow-Up'> = [
  'All',
  'VIP',
  'Repeat',
  'New',
  'At Risk',
  'Lead',
  'Follow-Up',
];

function segmentBadgeClass(seg: CrmSegment): string {
  switch (seg) {
    case 'VIP':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Repeat':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'At Risk':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'New':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    default:
      return 'bg-[#F2F2EF] text-[#555552] border-[#E0E0DC]';
  }
}

interface PartnerCrmTabProps {
  token: string;
  crm: CrmOverview | null;
  onCrmUpdated: (next: CrmOverview) => void;
  onError: (msg: string | null) => void;
}

export function PartnerCrmTab({ token, crm, onCrmUpdated, onError }: PartnerCrmTabProps) {
  const [subTab, setSubTab] = useState<'customers' | 'inquiries' | 'newsletter'>('customers');
  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState<'All' | CrmSegment | 'Follow-Up'>('All');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Add Customer modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newTags, setNewTags] = useState<string[]>(['Regular']);
  const [newFollowUp, setNewFollowUp] = useState<CrmFollowUpStatus>('none');
  const [adding, setAdding] = useState(false);

  // Detail editor state
  const [customTag, setCustomTag] = useState('');
  const [savingDetail, setSavingDetail] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [birthdayDraft, setBirthdayDraft] = useState('');
  const [anniversaryDraft, setAnniversaryDraft] = useState('');
  const [followUpDraft, setFollowUpDraft] = useState<CrmFollowUpStatus>('none');
  const [tagsDraft, setTagsDraft] = useState<string[]>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2500);
  };

  const selectedCustomer: CrmCustomerSummary | null = useMemo(() => {
    if (!crm || !selectedKey) return null;
    return crm.customers.find((c) => c.key === selectedKey) || null;
  }, [crm, selectedKey]);

  const openCustomer = (customer: CrmCustomerSummary) => {
    setSelectedKey(customer.key);
    setNotesDraft(customer.notes || '');
    setBirthdayDraft(customer.birthday || '');
    setAnniversaryDraft(customer.anniversary || '');
    setFollowUpDraft(customer.followUpStatus || 'none');
    setTagsDraft(customer.tags ? [...customer.tags] : []);
    setCustomTag('');
  };

  const filteredCustomers = useMemo(() => {
    if (!crm) return [];
    const q = search.trim().toLowerCase();
    return crm.customers.filter((c) => {
      if (segment === 'Follow-Up' && c.followUpStatus !== 'pending') return false;
      if (segment !== 'All' && segment !== 'Follow-Up' && c.segment !== segment) return false;
      if (q) {
        const hay = [c.name, c.phone, c.email, c.notes, ...c.tags, ...c.sources].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [crm, search, segment]);

  const handleSaveDetail = async () => {
    if (!selectedCustomer) return;
    setSavingDetail(true);
    onError(null);
    try {
      const res = await fetch(
        `/api/partner/crm/customers/${encodeURIComponent(selectedCustomer.key)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: selectedCustomer.name,
            phone: selectedCustomer.phone,
            email: selectedCustomer.email,
            notes: notesDraft,
            birthday: birthdayDraft,
            anniversary: anniversaryDraft,
            followUpStatus: followUpDraft,
            tags: tagsDraft,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Could not update customer profile.');
      } else if (data.crm) {
        onCrmUpdated(data.crm);
        showToast('Customer profile saved');
      }
    } finally {
      setSavingDetail(false);
    }
  };

  const handleAddCustomer = async (e: FormEvent) => {
    e.preventDefault();
    setAdding(true);
    onError(null);
    try {
      const res = await fetch('/api/partner/crm/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newName.trim(),
          phone: newPhone.trim(),
          email: newEmail.trim(),
          notes: newNotes.trim(),
          tags: newTags,
          followUpStatus: newFollowUp,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Could not add customer.');
      } else {
        onCrmUpdated(data.crm);
        setAddOpen(false);
        setNewName('');
        setNewPhone('');
        setNewEmail('');
        setNewNotes('');
        setNewTags(['Regular']);
        setNewFollowUp('none');
        showToast('Customer added');
      }
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    onError(null);
    const res = await fetch(`/api/partner/crm/contacts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.crm) {
      onCrmUpdated(data.crm);
      showToast('Inquiry removed');
    } else {
      onError(data.error || 'Could not delete inquiry.');
    }
  };

  const handleExportCrmCsv = async () => {
    try {
      const res = await fetch('/api/partner/crm/export.csv', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        onError('Could not export CRM CSV.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `restaurant-crm-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      onError('Network error exporting CRM CSV.');
    }
  };

  const toggleDraftTag = (tag: string) => {
    setTagsDraft((prev) =>
      prev.some((t) => t.toLowerCase() === tag.toLowerCase())
        ? prev.filter((t) => t.toLowerCase() !== tag.toLowerCase())
        : prev.length < 6
        ? [...prev, tag]
        : prev
    );
  };

  if (!crm) {
    return (
      <div className="rounded-xl border border-[#E6E6E2] bg-white p-8 text-center text-xs text-[#6E6E6A]">
        Loading customer directory...
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {/* CRM KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <div className="rounded-xl border border-[#E6E6E2] bg-white px-3.5 py-2.5">
          <p className="text-[11px] text-[#6E6E6A]">Customers</p>
          <p className="text-lg font-extrabold text-[#111111] tabular-nums">{crm.summary.totalCustomers}</p>
        </div>
        <div className="rounded-xl border border-[#E6E6E2] bg-white px-3.5 py-2.5">
          <p className="text-[11px] text-[#6E6E6A]">VIP Guests</p>
          <p className="text-lg font-extrabold text-amber-700 tabular-nums">{crm.summary.vipCount}</p>
        </div>
        <div className="rounded-xl border border-[#E6E6E2] bg-white px-3.5 py-2.5">
          <p className="text-[11px] text-[#6E6E6A]">Repeat Rate</p>
          <p className="text-lg font-extrabold text-emerald-700 tabular-nums">{crm.summary.repeatRate}%</p>
        </div>
        <div className="rounded-xl border border-[#E6E6E2] bg-white px-3.5 py-2.5">
          <p className="text-[11px] text-[#6E6E6A]">Lifetime Value</p>
          <p className="text-lg font-extrabold text-[#111111] tabular-nums">
            ₹{crm.summary.totalLtv.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-xl border border-[#E6E6E2] bg-white px-3.5 py-2.5 col-span-2 sm:col-span-1">
          <p className="text-[11px] text-[#6E6E6A]">Follow-Ups</p>
          <p className="text-lg font-extrabold text-[var(--accent)] tabular-nums">
            {crm.summary.pendingFollowUps}
          </p>
        </div>
      </div>

      {/* CRM Sub-tabs & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#F2F2EF] rounded-lg">
          {(
            [
              { id: 'customers', label: `Directory (${crm.customers.length})`, icon: Users },
              { id: 'inquiries', label: `Inquiries (${crm.contacts.length})`, icon: MessageSquare },
              { id: 'newsletter', label: `Newsletter (${crm.newsletter.length})`, icon: Mail },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`h-8 px-3 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  subTab === t.id ? 'bg-white text-[#111111] shadow-sm' : 'text-[#6E6E6A] hover:text-[#111111]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {toast && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 mr-1">
              <Check className="w-3.5 h-3.5" />
              {toast}
            </span>
          )}
          <button
            type="button"
            onClick={handleExportCrmCsv}
            className="h-8 px-3 rounded-lg border border-[#DCDCD7] bg-white text-xs font-semibold text-[#333330] hover:border-[#111111] inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="h-8 px-3 rounded-lg bg-[#111111] hover:bg-[var(--accent)] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* Directory View */}
      {subTab === 'customers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
          <div className={`${selectedCustomer ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-2`}>
            <div className="rounded-xl border border-[#E6E6E2] bg-white p-2.5 space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8A8A85] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, phone, email, tag, or notes..."
                  className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#DCDCD7] text-xs focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {SEGMENT_FILTERS.map((seg) => (
                  <button
                    key={seg}
                    type="button"
                    onClick={() => setSegment(seg)}
                    className={`h-7 px-2.5 rounded-md border text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      segment === seg
                        ? 'bg-[#111111] border-[#111111] text-white'
                        : 'bg-white border-[#E2E2DE] text-[#555552] hover:border-[#111111]'
                    }`}
                  >
                    {seg}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#E6E6E2] bg-white overflow-hidden divide-y divide-[#EFEFEC]">
              {filteredCustomers.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#6E6E6A]">
                  No customers match this filter yet.
                </div>
              ) : (
                filteredCustomers.map((c) => {
                  const active = c.key === selectedKey;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => openCustomer(c)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                        active ? 'bg-[#F5F5F3]' : 'hover:bg-[#FAFAF8]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-[#111111] truncate">{c.name}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${segmentBadgeClass(
                              c.segment
                            )}`}
                          >
                            {c.segment}
                          </span>
                          {c.goldMember && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100/70 text-amber-900 text-[10px] font-semibold">
                              Gold
                            </span>
                          )}
                          {c.followUpStatus === 'pending' && (
                            <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-semibold">
                              Follow-Up
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6E6E6A] mt-0.5 truncate tabular-nums">
                          {[c.phone, c.email, c.sources.join(', ')].filter(Boolean).join(' · ')}
                        </p>
                        {c.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {c.tags.slice(0, 3).map((t) => (
                              <span key={t} className="px-1.5 py-0.5 rounded bg-[#EFEFEC] text-[#444441] text-[10px]">
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-extrabold text-[#111111] tabular-nums">
                          ₹{c.lifetimeValue.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-[#767672] tabular-nums">
                          {c.totalOrders} ord · {c.reservationsCount} resv
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Customer Detail Side Panel */}
          {selectedCustomer && (
            <aside className="lg:col-span-5 rounded-xl border border-[#E6E6E2] bg-white overflow-hidden h-fit">
              <div className="px-4 py-3 border-b border-[#E6E6E2] flex items-start justify-between gap-2 bg-[#F8F8F6]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#111111] truncate">{selectedCustomer.name}</h3>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${segmentBadgeClass(
                        selectedCustomer.segment
                      )}`}
                    >
                      {selectedCustomer.segment}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6E6E6A] mt-0.5 tabular-nums">
                    {selectedCustomer.phone && (
                      <a href={`tel:${selectedCustomer.phone}`} className="inline-flex items-center gap-1 hover:text-[#111111]">
                        <Phone className="w-3 h-3" />
                        {selectedCustomer.phone}
                      </a>
                    )}
                    {selectedCustomer.email && (
                      <a href={`mailto:${selectedCustomer.email}`} className="inline-flex items-center gap-1 hover:text-[#111111] truncate">
                        <Mail className="w-3 h-3" />
                        {selectedCustomer.email}
                      </a>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedKey(null)}
                  aria-label="Close customer details"
                  className="p-1 rounded-full hover:bg-[#EAEAE6]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3.5 max-h-[68vh] overflow-y-auto">
                {/* Key Stats */}
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-lg bg-[#F5F5F3] p-2">
                    <p className="text-[10px] text-[#6E6E6A]">LTV</p>
                    <p className="text-xs font-extrabold text-[#111111] tabular-nums">
                      ₹{selectedCustomer.lifetimeValue.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F5F5F3] p-2">
                    <p className="text-[10px] text-[#6E6E6A]">Orders</p>
                    <p className="text-xs font-extrabold text-[#111111] tabular-nums">
                      {selectedCustomer.totalOrders}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F5F5F3] p-2">
                    <p className="text-[10px] text-[#6E6E6A]">Avg Order</p>
                    <p className="text-xs font-extrabold text-[#111111] tabular-nums">
                      ₹{selectedCustomer.avgOrderValue}
                    </p>
                  </div>
                </div>

                {/* Favorite Dishes */}
                {selectedCustomer.favoriteDishes.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold text-[#111111] mb-1">Favorite Dishes</p>
                    <div className="flex flex-wrap gap-1">
                      {selectedCustomer.favoriteDishes.map((d) => (
                        <span
                          key={d.name}
                          className="px-2 py-0.5 rounded bg-[#F5F5F3] border border-[#E6E6E2] text-[11px] text-[#333330]"
                        >
                          {d.name} ×{d.count}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Editable CRM Fields */}
                <div className="space-y-2.5 pt-2 border-t border-[#EFEFEC]">
                  <div>
                    <label htmlFor="crm-followup" className="block text-[11px] font-semibold mb-1">
                      Follow-Up Status
                    </label>
                    <select
                      id="crm-followup"
                      value={followUpDraft}
                      onChange={(e) => setFollowUpDraft(e.target.value as CrmFollowUpStatus)}
                      className="w-full h-8 px-2.5 rounded-lg border border-[#DCDCD7] bg-white text-xs"
                    >
                      <option value="none">No follow-up needed</option>
                      <option value="pending">Pending follow-up</option>
                      <option value="contacted">Contacted</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="crm-bday" className="block text-[11px] font-semibold mb-1">Birthday</label>
                      <input
                        id="crm-bday"
                        type="date"
                        value={birthdayDraft}
                        onChange={(e) => setBirthdayDraft(e.target.value)}
                        className="w-full h-8 px-2 rounded-lg border border-[#DCDCD7] text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="crm-anniv" className="block text-[11px] font-semibold mb-1">Anniversary</label>
                      <input
                        id="crm-anniv"
                        type="date"
                        value={anniversaryDraft}
                        onChange={(e) => setAnniversaryDraft(e.target.value)}
                        className="w-full h-8 px-2 rounded-lg border border-[#DCDCD7] text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-[11px] font-semibold mb-1">CRM Tags ({tagsDraft.length}/6)</span>
                    <div className="flex flex-wrap gap-1 mb-1.5">
                      {CRM_TAG_PRESETS.map((tag) => {
                        const active = tagsDraft.some((t) => t.toLowerCase() === tag.toLowerCase());
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => toggleDraftTag(tag)}
                            className={`h-6 px-2 rounded border text-[10px] font-semibold transition-colors ${
                              active
                                ? 'bg-[#111111] border-[#111111] text-white'
                                : 'bg-white border-[#DCDCD7] text-[#555552] hover:border-[#111111]'
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        maxLength={24}
                        value={customTag}
                        onChange={(e) => setCustomTag(e.target.value)}
                        placeholder="Custom tag"
                        className="flex-1 h-7 px-2 rounded-md border border-[#DCDCD7] text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const clean = customTag.trim();
                          if (clean) toggleDraftTag(clean);
                          setCustomTag('');
                        }}
                        className="h-7 px-2.5 rounded-md border border-[#111111] text-[11px] font-semibold"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="crm-notes" className="block text-[11px] font-semibold mb-1">Notes</label>
                    <textarea
                      id="crm-notes"
                      rows={3}
                      maxLength={600}
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      placeholder="Spice preference, seating request, catering lead notes..."
                      className="w-full px-2.5 py-2 rounded-lg border border-[#DCDCD7] text-xs"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={savingDetail}
                    onClick={handleSaveDetail}
                    className="w-full h-9 rounded-lg bg-[#111111] hover:bg-[var(--accent)] text-white text-xs font-semibold transition-colors disabled:opacity-60"
                  >
                    {savingDetail ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>

                {/* Activity History */}
                <div className="space-y-2 pt-2 border-t border-[#EFEFEC]">
                  <p className="text-[11px] font-semibold text-[#111111]">Activity History</p>
                  {selectedCustomer.orders.map((o) => (
                    <div key={o.id} className="rounded-lg border border-[#EFEFEC] p-2 text-[11px]">
                      <div className="flex justify-between font-semibold text-[#111111]">
                        <span>Order {o.id}</span>
                        <span className="tabular-nums">₹{o.total}</span>
                      </div>
                      <p className="text-[#6E6E6A] mt-0.5 truncate">
                        {o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </p>
                      <p className="text-[10px] text-[#8A8A85] mt-0.5 capitalize">
                        {o.status.replace(/_/g, ' ')} · {new Date(o.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  ))}
                  {selectedCustomer.reservations.map((r) => (
                    <div key={r.id} className="rounded-lg border border-[#EFEFEC] p-2 text-[11px]">
                      <div className="flex justify-between font-semibold text-[#111111]">
                        <span>Reservation · {r.partySize} guests</span>
                        <span className="text-[#6E6E6A]">{r.status}</span>
                      </div>
                      <p className="text-[10px] text-[#6E6E6A] mt-0.5">
                        {r.date} at {r.timeSlot} · {r.seatingPreference}
                        {r.assignedTable ? ` · Table ${r.assignedTable}` : ''}
                      </p>
                    </div>
                  ))}
                  {selectedCustomer.billPayments.map((b) => (
                    <div key={b.id} className="rounded-lg border border-[#EFEFEC] p-2 text-[11px]">
                      <div className="flex justify-between font-semibold text-[#111111]">
                        <span>Dine-In Bill · Table {b.tableNumber}</span>
                        <span className="tabular-nums">₹{b.finalAmount}</span>
                      </div>
                      <p className="text-[10px] text-[#8A8A85] mt-0.5">
                        {new Date(b.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  ))}
                  {selectedCustomer.reviews.map((rev) => (
                    <div key={rev.id} className="rounded-lg border border-[#EFEFEC] p-2 text-[11px]">
                      <div className="flex items-center justify-between font-semibold text-[#111111]">
                        <span>Review · {rev.dishOrdered}</span>
                        <span className="inline-flex items-center gap-0.5 tabular-nums">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          {rev.rating}
                        </span>
                      </div>
                      <p className="text-[#555552] mt-0.5">{rev.comment}</p>
                    </div>
                  ))}
                  {selectedCustomer.contacts.map((ct) => (
                    <div key={ct.id} className="rounded-lg border border-[#EFEFEC] p-2 text-[11px]">
                      <p className="font-semibold text-[#111111]">Inquiry</p>
                      <p className="text-[#555552] mt-0.5">{ct.message}</p>
                      <p className="text-[10px] text-[#8A8A85] mt-0.5">
                        {new Date(ct.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  ))}
                  {selectedCustomer.orders.length === 0 &&
                    selectedCustomer.reservations.length === 0 &&
                    selectedCustomer.billPayments.length === 0 &&
                    selectedCustomer.reviews.length === 0 &&
                    selectedCustomer.contacts.length === 0 && (
                      <p className="text-[11px] text-[#8A8A85]">No recorded transactions yet.</p>
                    )}
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {/* Inquiries Inbox */}
      {subTab === 'inquiries' && (
        <div className="rounded-xl border border-[#E6E6E2] bg-white divide-y divide-[#EFEFEC]">
          {crm.contacts.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6E6E6A]">
              No customer inquiries yet. Messages sent from the Contact section appear here automatically.
            </div>
          ) : (
            crm.contacts.map((ct) => (
              <div key={ct.id} className="p-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-[#111111]">{ct.name}</span>
                    {ct.phone && (
                      <a href={`tel:${ct.phone}`} className="text-[#555552] hover:text-[#111111] tabular-nums">
                        {ct.phone}
                      </a>
                    )}
                    {ct.email && (
                      <a href={`mailto:${ct.email}`} className="text-[#555552] hover:text-[#111111]">
                        {ct.email}
                      </a>
                    )}
                  </div>
                  <p className="text-xs text-[#333330]">{ct.message}</p>
                  <p className="text-[10px] text-[#8A8A85]">
                    {new Date(ct.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteInquiry(ct.id)}
                  aria-label="Delete inquiry"
                  className="p-1.5 rounded-md text-[#8A8A85] hover:text-red-600 hover:bg-red-50 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Newsletter Subscribers */}
      {subTab === 'newsletter' && (
        <div className="rounded-xl border border-[#E6E6E2] bg-white divide-y divide-[#EFEFEC]">
          {crm.newsletter.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6E6E6A]">
              No newsletter subscribers yet.
            </div>
          ) : (
            crm.newsletter.map((sub) => (
              <div key={sub.email} className="px-4 py-2.5 flex items-center justify-between text-xs">
                <a href={`mailto:${sub.email}`} className="font-medium text-[#111111] hover:text-[var(--accent)]">
                  {sub.email}
                </a>
                <span className="text-[11px] text-[#767672] tabular-nums">
                  {new Date(sub.subscribedAt).toLocaleDateString('en-IN')}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Add Customer Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setAddOpen(false)}
        >
          <form
            onSubmit={handleAddCustomer}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white border border-[#E6E6E2] overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 border-b border-[#E6E6E2] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#111111]">Add CRM Customer</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close modal"
                className="p-1 rounded-full hover:bg-[#F2F2EF]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2.5">
              <div>
                <label htmlFor="nc-name" className="block text-[11px] font-semibold mb-1">Full Name *</label>
                <input
                  id="nc-name"
                  required
                  minLength={2}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#DCDCD7] text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="nc-phone" className="block text-[11px] font-semibold mb-1">Phone</label>
                  <input
                    id="nc-phone"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+91..."
                    className="w-full h-9 px-3 rounded-lg border border-[#DCDCD7] text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="nc-email" className="block text-[11px] font-semibold mb-1">Email</label>
                  <input
                    id="nc-email"
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[#DCDCD7] text-xs"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="nc-fu" className="block text-[11px] font-semibold mb-1">Follow-Up</label>
                <select
                  id="nc-fu"
                  value={newFollowUp}
                  onChange={(e) => setNewFollowUp(e.target.value as CrmFollowUpStatus)}
                  className="w-full h-9 px-2.5 rounded-lg border border-[#DCDCD7] bg-white text-xs"
                >
                  <option value="none">None</option>
                  <option value="pending">Pending follow-up</option>
                  <option value="contacted">Contacted</option>
                </select>
              </div>
              <div>
                <span className="block text-[11px] font-semibold mb-1">Tags</span>
                <div className="flex flex-wrap gap-1">
                  {CRM_TAG_PRESETS.slice(0, 6).map((tag) => {
                    const active = newTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setNewTags((prev) =>
                            active ? prev.filter((t) => t !== tag) : [...prev, tag]
                          )
                        }
                        className={`h-6 px-2 rounded border text-[10px] font-semibold ${
                          active ? 'bg-[#111111] border-[#111111] text-white' : 'border-[#DCDCD7] text-[#555552]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label htmlFor="nc-notes" className="block text-[11px] font-semibold mb-1">Notes</label>
                <textarea
                  id="nc-notes"
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCDCD7] text-xs"
                />
              </div>
            </div>
            <div className="px-4 py-3 border-t border-[#E6E6E2] bg-[#F8F8F6] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="h-9 px-4 rounded-lg border border-[#DCDCD7] bg-white text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={adding}
                className="h-9 px-5 rounded-lg bg-[#111111] hover:bg-[var(--accent)] text-white text-xs font-semibold disabled:opacity-60"
              >
                {adding ? 'Adding...' : 'Save Customer'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
