import { FormEvent, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Pencil,
  Plus,
  Search,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { CategorySummary, DietaryType, DishRecipe, MenuItem } from '../types';
import { DietMark } from './DietMark';
import { DishImage } from './DishImage';
import { AssetOption, ImagePickerField } from './ImagePickerField';

const PRESET_SPECIAL_TAGS = [
  "Chef's Special",
  'Signature',
  'Must Try',
  'Spicy',
  'Mild',
  'Jain Friendly',
  'Gluten Free',
  'Vegan',
  'New',
  'Kids Favorite',
  'Weekend Only',
  'Low Calorie',
];

const PAGE_SIZE = 30;
const DIET_CYCLE: DietaryType[] = ['veg', 'non-veg', 'egg'];

interface PartnerMenuTabProps {
  token: string;
  menu: MenuItem[];
  categories: CategorySummary[];
  assets: AssetOption[];
  onAssetUploaded: (asset: AssetOption) => void;
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
}

export function PartnerMenuTab({
  token,
  menu,
  categories,
  assets,
  onAssetUploaded,
  onRefresh,
  onError,
}: PartnerMenuTabProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [dietFilter, setDietFilter] = useState<'all' | DietaryType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'bestseller' | 'instock' | 'outofstock' | 'tagged'>('all');
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkTag, setBulkTag] = useState("Chef's Special");
  const [bulkPct, setBulkPct] = useState('5');
  const [bulkMoveCat, setBulkMoveCat] = useState(categories[0]?.id || '');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [quickPhotoItem, setQuickPhotoItem] = useState<MenuItem | null>(null);

  // Full editor modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editorSection, setEditorSection] = useState<'details' | 'recipe'>('details');

  const [name, setName] = useState('');
  const [category, setCategory] = useState(categories[0]?.id || 'North Indian');
  const [diet, setDiet] = useState<DietaryType>('veg');
  const [price, setPrice] = useState('199');
  const [prepMins, setPrepMins] = useState('20');
  const [rating, setRating] = useState('4.5');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [isPopular, setIsPopular] = useState(false);
  const [available, setAvailable] = useState(true);
  const [specialTags, setSpecialTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');

  // Recipe editor fields
  const [includeRecipe, setIncludeRecipe] = useState(false);
  const [recOrigin, setRecOrigin] = useState('');
  const [recServings, setRecServings] = useState('2');
  const [recPrep, setRecPrep] = useState('15');
  const [recCook, setRecCook] = useState('20');
  const [recDiff, setRecDiff] = useState<DishRecipe['difficulty']>('Medium');
  const [recIngredients, setRecIngredients] = useState('');
  const [recSteps, setRecSteps] = useState('');
  const [recTip, setRecTip] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2600);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter((item) => {
      if (catFilter !== 'All' && item.category !== catFilter) return false;
      if (dietFilter !== 'all' && item.diet !== dietFilter) return false;
      if (statusFilter === 'bestseller' && !item.isPopular) return false;
      if (statusFilter === 'instock' && !item.available) return false;
      if (statusFilter === 'outofstock' && item.available) return false;
      if (statusFilter === 'tagged' && (!item.specialTags || item.specialTags.length === 0)) return false;
      if (q) {
        const hay = [
          item.name,
          item.category,
          item.description,
          ...(item.specialTags || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menu, search, catFilter, dietFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const pageAllSelected =
    pageItems.length > 0 && pageItems.every((item) => selectedIds.includes(item.id));

  const toggleSelectAllPage = () => {
    if (pageAllSelected) {
      const pageIdSet = new Set(pageItems.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !pageIdSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageItems.map((i) => i.id)])));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const patchItem = async (itemId: string, body: Record<string, unknown>, label?: string) => {
    onError(null);
    const res = await fetch(`/api/partner/menu/${encodeURIComponent(itemId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      onError(data.error || 'Could not update dish.');
      return false;
    }
    await onRefresh();
    if (label) showToast(label);
    return true;
  };

  const runBulk = async (action: string, value: unknown, label: string) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    onError(null);
    try {
      const res = await fetch('/api/partner/menu/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ itemIds: selectedIds, action, value }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Bulk update failed.');
      } else {
        showToast(`${label} (${data.affected || selectedIds.length})`);
        await onRefresh();
        if (action === 'move_category') setSelectedIds([]);
      }
    } finally {
      setBulkBusy(false);
    }
  };

  const openAddDish = () => {
    setEditingId(null);
    setEditorSection('details');
    setName('');
    setCategory(catFilter !== 'All' ? catFilter : categories[0]?.id || 'North Indian');
    setDiet('veg');
    setPrice('199');
    setPrepMins('20');
    setRating('4.5');
    setDescription('');
    const fallbackCat = categories.find((c) => c.id === (catFilter !== 'All' ? catFilter : categories[0]?.id));
    setImage(fallbackCat?.image || assets[0]?.url || '/src/assets/images/dish_dal_makhani_1798561610121.jpg');
    setIsPopular(false);
    setAvailable(true);
    setSpecialTags([]);
    setCustomTagInput('');
    setIncludeRecipe(false);
    setRecOrigin('');
    setRecServings('2');
    setRecPrep('15');
    setRecCook('20');
    setRecDiff('Medium');
    setRecIngredients('');
    setRecSteps('');
    setRecTip('');
    setEditorOpen(true);
  };

  const openEditDish = (item: MenuItem) => {
    setEditingId(item.id);
    setEditorSection('details');
    setName(item.name);
    setCategory(item.category);
    setDiet(item.diet);
    setPrice(String(item.price));
    setPrepMins(String(item.prepTimeMins));
    setRating(String(item.rating));
    setDescription(item.description);
    setImage(item.image);
    setIsPopular(item.isPopular);
    setAvailable(item.available);
    setSpecialTags(item.specialTags ? [...item.specialTags] : []);
    setCustomTagInput('');
    if (item.recipe) {
      setIncludeRecipe(true);
      setRecOrigin(item.recipe.origin);
      setRecServings(item.recipe.servings);
      setRecPrep(String(item.recipe.prepMins));
      setRecCook(String(item.recipe.cookMins));
      setRecDiff(item.recipe.difficulty);
      setRecIngredients(item.recipe.ingredients.join('\n'));
      setRecSteps(item.recipe.steps.join('\n'));
      setRecTip(item.recipe.chefTip);
    } else {
      setIncludeRecipe(false);
      setRecOrigin('House Kitchen');
      setRecServings('2');
      setRecPrep('15');
      setRecCook('20');
      setRecDiff('Medium');
      setRecIngredients('');
      setRecSteps('');
      setRecTip('');
    }
    setEditorOpen(true);
  };

  const toggleTag = (tag: string) => {
    setSpecialTags((prev) => {
      if (prev.some((t) => t.toLowerCase() === tag.toLowerCase())) {
        return prev.filter((t) => t.toLowerCase() !== tag.toLowerCase());
      }
      if (prev.length >= 6) return prev;
      return [...prev, tag];
    });
  };

  const addCustomTag = () => {
    const clean = customTagInput.trim().slice(0, 24);
    if (!clean) return;
    if (!specialTags.some((t) => t.toLowerCase() === clean.toLowerCase()) && specialTags.length < 6) {
      setSpecialTags((prev) => [...prev, clean]);
    }
    setCustomTagInput('');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    onError(null);
    const payload: Record<string, unknown> = {
      name: name.trim(),
      category,
      diet,
      price: Number(price),
      prepTimeMins: Number(prepMins),
      rating: Number(rating),
      description: description.trim(),
      image,
      isPopular,
      available,
      specialTags,
    };
    if (includeRecipe) {
      payload.recipe = {
        origin: recOrigin.trim() || 'House Kitchen',
        servings: recServings.trim() || '2',
        prepMins: Number(recPrep) || 15,
        cookMins: Number(recCook) || 20,
        difficulty: recDiff,
        ingredients: recIngredients
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        steps: recSteps
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        chefTip: recTip.trim(),
      };
    } else if (editingId) {
      payload.recipe = null;
    }

    try {
      const url = editingId ? `/api/partner/menu/${encodeURIComponent(editingId)}` : '/api/partner/menu';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Could not save dish.');
      } else {
        setEditorOpen(false);
        await onRefresh();
        showToast(editingId ? `Updated ${name.trim()}` : `Added ${name.trim()}`);
      }
    } catch {
      onError('Network error while saving dish.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (itemId: string) => {
    onError(null);
    const res = await fetch(`/api/partner/menu/${encodeURIComponent(itemId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setConfirmDeleteId(null);
      setSelectedIds((prev) => prev.filter((id) => id !== itemId));
      await onRefresh();
      showToast('Dish removed');
    } else {
      const data = await res.json().catch(() => ({}));
      onError(data.error || 'Could not delete dish.');
    }
  };

  const cycleDiet = async (item: MenuItem) => {
    const idx = DIET_CYCLE.indexOf(item.diet);
    const next = DIET_CYCLE[(idx + 1) % DIET_CYCLE.length];
    await patchItem(item.id, { diet: next }, `${item.name} → ${next}`);
  };

  const bestsellerCount = menu.filter((m) => m.isPopular).length;
  const outOfStockCount = menu.filter((m) => !m.available).length;
  const taggedCount = menu.filter((m) => (m.specialTags?.length || 0) > 0).length;

  return (
    <div className="space-y-2.5">
      {/* Compact Header & Quick Filters */}
      <div className="rounded-xl border border-[#E6E6E2] bg-white p-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#6E6E6A]">
            <span className="font-semibold text-[#111111] tabular-nums">{filtered.length} / {menu.length} items</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{bestsellerCount} bestsellers</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{taggedCount} tagged</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{outOfStockCount} out of stock</span>
            {toast && (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <Check className="w-3 h-3" />
                {toast}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={openAddDish}
            className="h-8 px-3.5 rounded-lg bg-[#111111] hover:bg-[var(--accent)] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Dish</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <div className="sm:col-span-5 relative">
            <Search className="w-3.5 h-3.5 text-[#8A8A85] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search dish, tag, or description..."
              className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#DCDCD7] text-xs focus:outline-none focus:border-[#111111]"
            />
          </div>
          <select
            aria-label="Filter by category"
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
            className="sm:col-span-3 h-8 px-2.5 rounded-lg border border-[#DCDCD7] bg-white text-xs"
          >
            <option value="All">All Categories ({categories.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.itemCount})
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by diet"
            value={dietFilter}
            onChange={(e) => {
              setDietFilter(e.target.value as 'all' | DietaryType);
              setPage(1);
            }}
            className="sm:col-span-2 h-8 px-2.5 rounded-lg border border-[#DCDCD7] bg-white text-xs"
          >
            <option value="all">All Diets</option>
            <option value="veg">Veg</option>
            <option value="non-veg">Non-Veg</option>
            <option value="egg">Egg</option>
          </select>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as typeof statusFilter);
              setPage(1);
            }}
            className="sm:col-span-2 h-8 px-2.5 rounded-lg border border-[#DCDCD7] bg-white text-xs"
          >
            <option value="all">All Status</option>
            <option value="bestseller">Bestsellers</option>
            <option value="tagged">With Special Tags</option>
            <option value="instock">In Stock</option>
            <option value="outofstock">Out of Stock</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="rounded-xl border border-[#111111]/15 bg-[#F5F5F3] px-3 py-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#111111] tabular-nums">{selectedIds.length} selected</span>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="text-[#6E6E6A] hover:text-[#111111] underline"
          >
            Clear
          </button>
          <span aria-hidden="true" className="text-[#C9C9C4]">|</span>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => runBulk('set_popular', true, 'Marked bestseller')}
            className="h-7 px-2.5 rounded-md bg-white border border-[#DCDCD7] hover:border-[#111111] font-medium"
          >
            + Bestseller
          </button>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => runBulk('set_available', true, 'Marked in stock')}
            className="h-7 px-2.5 rounded-md bg-white border border-[#DCDCD7] hover:border-[#111111] font-medium"
          >
            In Stock
          </button>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => runBulk('set_available', false, 'Marked out of stock')}
            className="h-7 px-2.5 rounded-md bg-white border border-[#DCDCD7] hover:border-[#111111] font-medium"
          >
            Out of Stock
          </button>
          <div className="inline-flex items-center gap-1">
            <select
              value={bulkTag}
              onChange={(e) => setBulkTag(e.target.value)}
              className="h-7 px-2 rounded-md border border-[#DCDCD7] bg-white text-[11px]"
            >
              {PRESET_SPECIAL_TAGS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => runBulk('add_tag', bulkTag, `Tagged "${bulkTag}"`)}
              className="h-7 px-2 rounded-md bg-[#111111] text-white text-[11px] font-semibold"
            >
              Add Tag
            </button>
          </div>
          <div className="inline-flex items-center gap-1">
            <input
              type="number"
              value={bulkPct}
              onChange={(e) => setBulkPct(e.target.value)}
              aria-label="Percent price adjustment"
              className="w-14 h-7 px-1.5 rounded-md border border-[#DCDCD7] bg-white text-[11px] tabular-nums"
            />
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => runBulk('adjust_price_percent', Number(bulkPct), `Adjusted price ${bulkPct}%`)}
              className="h-7 px-2 rounded-md bg-white border border-[#DCDCD7] hover:border-[#111111] text-[11px] font-medium"
            >
              % Price
            </button>
          </div>
          <div className="inline-flex items-center gap-1">
            <select
              value={bulkMoveCat || categories[0]?.id || ''}
              onChange={(e) => setBulkMoveCat(e.target.value)}
              className="h-7 px-2 rounded-md border border-[#DCDCD7] bg-white text-[11px]"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => runBulk('move_category', bulkMoveCat || categories[0]?.id, 'Moved category')}
              className="h-7 px-2 rounded-md bg-white border border-[#DCDCD7] hover:border-[#111111] text-[11px] font-medium"
            >
              Move
            </button>
          </div>
        </div>
      )}

      {/* Paginated Editable Table */}
      <div className="rounded-xl border border-[#E6E6E2] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="border-b border-[#E6E6E2] bg-[#F8F8F6] text-[11px] font-semibold text-[#6E6E6A]">
              <th className="py-2.5 pl-3 pr-2 w-8">
                <input
                  type="checkbox"
                  aria-label="Select all dishes on page"
                  checked={pageAllSelected}
                  onChange={toggleSelectAllPage}
                  className="accent-[#111111] rounded"
                />
              </th>
              <th className="py-2.5 px-2">Photo &amp; Dish</th>
              <th className="py-2.5 px-2">Category</th>
              <th className="py-2.5 px-2">Diet</th>
              <th className="py-2.5 px-2">Price (₹)</th>
              <th className="py-2.5 px-2 text-center">Bestseller</th>
              <th className="py-2.5 px-2">Tags</th>
              <th className="py-2.5 px-2">Stock</th>
              <th className="py-2.5 pr-3 pl-2 text-right">Edit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEFEC] text-xs">
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-[#6E6E6A]">
                  No dishes match these filters.
                </td>
              </tr>
            ) : (
              pageItems.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${isSelected ? 'bg-[#F5F5F3]' : 'hover:bg-[#FAFAF8]'}`}
                  >
                    <td className="py-2 pl-3 pr-2">
                      <input
                        type="checkbox"
                        aria-label={`Select ${item.name}`}
                        checked={isSelected}
                        onChange={() => toggleSelectOne(item.id)}
                        className="accent-[#111111] rounded"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <div className="flex items-center gap-2.5 min-w-[200px]">
                        <button
                          type="button"
                          onClick={() => setQuickPhotoItem(item)}
                          title="Change photo"
                          className="relative w-10 h-10 rounded-lg overflow-hidden bg-[#F2F2EF] shrink-0 group/img border border-[#E6E6E2]"
                        >
                          <DishImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                          <span className="absolute inset-0 bg-black/45 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <ImageIcon className="w-3.5 h-3.5" />
                          </span>
                        </button>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openEditDish(item)}
                            className="font-semibold text-[#111111] hover:text-[var(--accent)] text-left truncate block max-w-[220px]"
                          >
                            {item.name}
                          </button>
                          <span className="text-[11px] text-[#767672] tabular-nums">
                            {item.prepTimeMins}m · ★ {item.rating.toFixed(1)}
                            {item.recipe ? ' · Recipe' : ''}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-2">
                      <select
                        aria-label={`Category for ${item.name}`}
                        value={item.category}
                        onChange={(e) => patchItem(item.id, { category: e.target.value }, `${item.name} moved`)}
                        className="h-7 px-1.5 rounded-md border border-[#E2E2DE] bg-white text-[11px] max-w-[140px]"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <button
                        type="button"
                        onClick={() => cycleDiet(item)}
                        title="Click to switch Veg / Non-Veg / Egg"
                        className="inline-flex items-center gap-1.5 h-7 px-2 rounded-md border border-[#E2E2DE] bg-white hover:border-[#111111] capitalize text-[11px] font-medium"
                      >
                        <DietMark diet={item.diet} showLabel={false} />
                        <span>{item.diet}</span>
                      </button>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        key={`${item.id}-${item.price}`}
                        type="number"
                        min={15}
                        max={15000}
                        defaultValue={item.price}
                        aria-label={`Price for ${item.name}`}
                        onBlur={(e) => {
                          const val = Math.round(Number(e.target.value));
                          if (Number.isFinite(val) && val >= 15 && val !== item.price) {
                            patchItem(item.id, { price: val }, `${item.name} → ₹${val}`);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                        }}
                        className="w-20 h-7 px-2 rounded-md border border-[#E2E2DE] bg-white text-xs font-semibold tabular-nums focus:outline-none focus:border-[#111111]"
                      />
                    </td>
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          patchItem(
                            item.id,
                            { isPopular: !item.isPopular },
                            item.isPopular ? 'Removed bestseller' : 'Marked bestseller'
                          )
                        }
                        aria-label={`Toggle bestseller for ${item.name}`}
                        className={`w-7 h-7 rounded-md inline-flex items-center justify-center transition-colors ${
                          item.isPopular
                            ? 'bg-amber-50 text-amber-600 border border-amber-200'
                            : 'text-[#B5B5B0] hover:text-[#111111] border border-transparent hover:border-[#E2E2DE]'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${item.isPopular ? 'fill-amber-500 text-amber-500' : ''}`} />
                      </button>
                    </td>
                    <td className="py-2 px-2 max-w-[160px]">
                      <button
                        type="button"
                        onClick={() => openEditDish(item)}
                        className="text-left group/tag w-full"
                        title="Edit special tags"
                      >
                        {item.specialTags && item.specialTags.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {item.specialTags.slice(0, 2).map((t) => (
                              <span
                                key={t}
                                className="px-1.5 py-0.5 rounded bg-[#F2F2EF] text-[#333330] text-[10px] font-medium truncate max-w-[90px]"
                              >
                                {t}
                              </span>
                            ))}
                            {item.specialTags.length > 2 && (
                              <span className="text-[10px] text-[#6E6E6A]">+{item.specialTags.length - 2}</span>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#9A9A95] group-hover/tag:text-[#111111]">
                            <Tag className="w-3 h-3" />
                            <span>Add</span>
                          </span>
                        )}
                      </button>
                    </td>
                    <td className="py-2 px-2">
                      <button
                        type="button"
                        onClick={() =>
                          patchItem(
                            item.id,
                            { available: !item.available },
                            item.available ? 'Marked out of stock' : 'Back in stock'
                          )
                        }
                        className={`h-7 px-2.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          item.available
                            ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            : 'bg-red-50 text-red-700 hover:bg-red-100'
                        }`}
                      >
                        {item.available ? 'In Stock' : 'Out'}
                      </button>
                    </td>
                    <td className="py-2 pr-3 pl-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditDish(item)}
                          aria-label={`Edit ${item.name}`}
                          className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[#555552] hover:text-[#111111] hover:bg-[#EFEFEC]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="h-7 px-2 rounded-md bg-red-600 text-white text-[10px] font-bold"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="h-7 px-1.5 rounded-md border border-[#DCDCD7] text-[10px]"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[#8A8A85] hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#6E6E6A] pt-0.5">
          <span className="tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 px-2.5 rounded-lg border border-[#DCDCD7] bg-white disabled:opacity-40 inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 px-2.5 rounded-lg border border-[#DCDCD7] bg-white disabled:opacity-40 inline-flex items-center gap-1"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Quick Photo Swap Modal */}
      {quickPhotoItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setQuickPhotoItem(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-[#E6E6E2] p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#111111] truncate">{quickPhotoItem.name}</h3>
                <p className="text-[11px] text-[#6E6E6A]">Choose from library, upload, or paste URL</p>
              </div>
              <button
                type="button"
                onClick={() => setQuickPhotoItem(null)}
                aria-label="Close photo picker"
                className="p-1.5 rounded-full hover:bg-[#F2F2EF]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ImagePickerField
              label="Dish Picture"
              value={quickPhotoItem.image}
              token={token}
              assets={assets}
              onAssetUploaded={onAssetUploaded}
              onChange={async (nextUrl) => {
                const ok = await patchItem(quickPhotoItem.id, { image: nextUrl }, 'Photo updated');
                if (ok) setQuickPhotoItem(null);
              }}
            />
          </div>
        </div>
      )}

      {/* Full Dish Editor Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditorOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-2xl max-h-[92dvh] bg-white rounded-t-2xl sm:rounded-2xl border border-[#E6E6E2] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 border-b border-[#E6E6E2] flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-sm font-bold text-[#111111]">
                  {editingId ? 'Edit Menu Dish' : 'Add New Menu Dish'}
                </h2>
                <p className="text-[11px] text-[#6E6E6A]">
                  Edit picture, pricing, diet tag, bestseller status, special tags, and authentic recipe.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close editor"
                className="p-1.5 rounded-full hover:bg-[#F2F2EF]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 pt-2 border-b border-[#EFEFEC] shrink-0">
              <div className="inline-flex gap-1 p-0.5 bg-[#F2F2EF] rounded-lg mb-2">
                <button
                  type="button"
                  onClick={() => setEditorSection('details')}
                  className={`h-7 px-3 rounded-md text-xs font-semibold transition-colors ${
                    editorSection === 'details' ? 'bg-white text-[#111111] shadow-sm' : 'text-[#6E6E6A]'
                  }`}
                >
                  Details &amp; Tags
                </button>
                <button
                  type="button"
                  onClick={() => setEditorSection('recipe')}
                  className={`h-7 px-3 rounded-md text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                    editorSection === 'recipe' ? 'bg-white text-[#111111] shadow-sm' : 'text-[#6E6E6A]'
                  }`}
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Recipe</span>
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-3">
              {editorSection === 'details' ? (
                <>
                  <ImagePickerField
                    label="Dish Picture"
                    value={image}
                    onChange={setImage}
                    token={token}
                    assets={assets}
                    onAssetUploaded={onAssetUploaded}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="ed-name" className="block text-[11px] font-semibold mb-1">
                        Dish Name *
                      </label>
                      <input
                        id="ed-name"
                        required
                        minLength={2}
                        maxLength={80}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-[#DCDCD7] text-xs focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                    <div>
                      <label htmlFor="ed-cat" className="block text-[11px] font-semibold mb-1">
                        Category *
                      </label>
                      <select
                        id="ed-cat"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-[#DCDCD7] bg-white text-xs"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label htmlFor="ed-diet" className="block text-[11px] font-semibold mb-1">
                        Diet Tag
                      </label>
                      <select
                        id="ed-diet"
                        value={diet}
                        onChange={(e) => setDiet(e.target.value as DietaryType)}
                        className="w-full h-9 px-2.5 rounded-lg border border-[#DCDCD7] bg-white text-xs"
                      >
                        <option value="veg">Veg</option>
                        <option value="non-veg">Non-Veg</option>
                        <option value="egg">Egg</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="ed-price" className="block text-[11px] font-semibold mb-1">
                        Price (₹) *
                      </label>
                      <input
                        id="ed-price"
                        type="number"
                        required
                        min={15}
                        max={15000}
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-[#DCDCD7] text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="ed-prep" className="block text-[11px] font-semibold mb-1">
                        Prep (mins)
                      </label>
                      <input
                        id="ed-prep"
                        type="number"
                        min={5}
                        max={120}
                        value={prepMins}
                        onChange={(e) => setPrepMins(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-[#DCDCD7] text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="ed-rating" className="block text-[11px] font-semibold mb-1">
                        Rating (1–5)
                      </label>
                      <input
                        id="ed-rating"
                        type="number"
                        step="0.1"
                        min={1}
                        max={5}
                        value={rating}
                        onChange={(e) => setRating(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-[#DCDCD7] text-xs tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ed-desc" className="block text-[11px] font-semibold mb-1">
                      Description
                    </label>
                    <textarea
                      id="ed-desc"
                      rows={2}
                      maxLength={320}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Short appetizing description shown on the menu..."
                      className="w-full px-3 py-2 rounded-lg border border-[#DCDCD7] text-xs focus:outline-none focus:border-[#111111]"
                    />
                  </div>

                  {/* Toggles */}
                  <div className="flex flex-wrap items-center gap-4 py-1">
                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isPopular}
                        onChange={(e) => setIsPopular(e.target.checked)}
                        className="accent-[var(--accent)]"
                      />
                      <span>Bestseller (featured in horizontal carousel)</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={available}
                        onChange={(e) => setAvailable(e.target.checked)}
                        className="accent-emerald-600"
                      />
                      <span>In Stock</span>
                    </label>
                  </div>

                  {/* Special Tags */}
                  <div className="space-y-1.5 pt-2 border-t border-[#EFEFEC]">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#111111]">
                        Special Tags ({specialTags.length}/6)
                      </span>
                      <span className="text-[10px] text-[#767672]">Shown on storefront &amp; searchable</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_SPECIAL_TAGS.map((tag) => {
                        const active = specialTags.some((t) => t.toLowerCase() === tag.toLowerCase());
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => toggleTag(tag)}
                            className={`h-7 px-2.5 rounded-md border text-[11px] font-medium transition-colors ${
                              active
                                ? 'bg-[#111111] border-[#111111] text-white'
                                : 'bg-white border-[#DCDCD7] text-[#444441] hover:border-[#111111]'
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <input
                        type="text"
                        maxLength={24}
                        value={customTagInput}
                        onChange={(e) => setCustomTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addCustomTag();
                          }
                        }}
                        placeholder="Add custom tag (e.g., Festive)"
                        className="flex-1 h-8 px-2.5 rounded-lg border border-[#DCDCD7] text-xs"
                      />
                      <button
                        type="button"
                        onClick={addCustomTag}
                        className="h-8 px-3 rounded-lg border border-[#111111] text-[#111111] text-xs font-semibold hover:bg-[#111111] hover:text-white transition-colors"
                      >
                        Add
                      </button>
                    </div>
                    {specialTags.filter((t) => !PRESET_SPECIAL_TAGS.includes(t)).length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {specialTags
                          .filter((t) => !PRESET_SPECIAL_TAGS.includes(t))
                          .map((t) => (
                            <span
                              key={t}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-semibold"
                            >
                              {t}
                              <button type="button" onClick={() => toggleTag(t)} aria-label={`Remove ${t}`}>
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-2.5">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#111111] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeRecipe}
                      onChange={(e) => setIncludeRecipe(e.target.checked)}
                      className="accent-[#111111]"
                    />
                    <span>Show authentic recipe when guests open this dish</span>
                  </label>
                  {includeRecipe && (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div>
                          <label htmlFor="rc-origin" className="block text-[11px] font-semibold mb-1">Origin</label>
                          <input
                            id="rc-origin"
                            value={recOrigin}
                            onChange={(e) => setRecOrigin(e.target.value)}
                            className="w-full h-8 px-2.5 rounded-lg border border-[#DCDCD7] text-xs"
                          />
                        </div>
                        <div>
                          <label htmlFor="rc-serv" className="block text-[11px] font-semibold mb-1">Servings</label>
                          <input
                            id="rc-serv"
                            value={recServings}
                            onChange={(e) => setRecServings(e.target.value)}
                            className="w-full h-8 px-2.5 rounded-lg border border-[#DCDCD7] text-xs"
                          />
                        </div>
                        <div>
                          <label htmlFor="rc-prep" className="block text-[11px] font-semibold mb-1">Prep (m)</label>
                          <input
                            id="rc-prep"
                            type="number"
                            value={recPrep}
                            onChange={(e) => setRecPrep(e.target.value)}
                            className="w-full h-8 px-2.5 rounded-lg border border-[#DCDCD7] text-xs tabular-nums"
                          />
                        </div>
                        <div>
                          <label htmlFor="rc-cook" className="block text-[11px] font-semibold mb-1">Cook (m)</label>
                          <input
                            id="rc-cook"
                            type="number"
                            value={recCook}
                            onChange={(e) => setRecCook(e.target.value)}
                            className="w-full h-8 px-2.5 rounded-lg border border-[#DCDCD7] text-xs tabular-nums"
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="rc-diff" className="block text-[11px] font-semibold mb-1">Difficulty</label>
                        <select
                          id="rc-diff"
                          value={recDiff}
                          onChange={(e) => setRecDiff(e.target.value as DishRecipe['difficulty'])}
                          className="h-8 px-2.5 rounded-lg border border-[#DCDCD7] bg-white text-xs"
                        >
                          <option value="Easy">Easy</option>
                          <option value="Medium">Medium</option>
                          <option value="Chef">Chef</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="rc-ing" className="block text-[11px] font-semibold mb-1">
                          Ingredients (one per line)
                        </label>
                        <textarea
                          id="rc-ing"
                          rows={4}
                          value={recIngredients}
                          onChange={(e) => setRecIngredients(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[#DCDCD7] text-xs"
                        />
                      </div>
                      <div>
                        <label htmlFor="rc-steps" className="block text-[11px] font-semibold mb-1">
                          Method Steps (one per line)
                        </label>
                        <textarea
                          id="rc-steps"
                          rows={4}
                          value={recSteps}
                          onChange={(e) => setRecSteps(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[#DCDCD7] text-xs"
                        />
                      </div>
                      <div>
                        <label htmlFor="rc-tip" className="block text-[11px] font-semibold mb-1">
                          Chef&apos;s Note
                        </label>
                        <input
                          id="rc-tip"
                          value={recTip}
                          onChange={(e) => setRecTip(e.target.value)}
                          className="w-full h-8 px-2.5 rounded-lg border border-[#DCDCD7] text-xs"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="px-4 py-3 border-t border-[#E6E6E2] bg-[#F8F8F6] flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="h-9 px-4 rounded-lg border border-[#DCDCD7] bg-white text-xs font-semibold text-[#444441]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-5 rounded-lg bg-[#111111] hover:bg-[var(--accent)] text-white text-xs font-semibold transition-colors disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Dish'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
