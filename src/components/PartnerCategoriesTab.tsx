import { FormEvent, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { CategorySummary } from '../types';
import { DishImage } from './DishImage';
import { AssetOption, ImagePickerField } from './ImagePickerField';

interface PartnerCategoriesTabProps {
  token: string;
  categories: CategorySummary[];
  assets: AssetOption[];
  onAssetUploaded: (asset: AssetOption) => void;
  onRefresh: () => Promise<void>;
  onError: (msg: string | null) => void;
}

export function PartnerCategoriesTab({
  token,
  categories,
  assets,
  onAssetUploaded,
  onRefresh,
  onError,
}: PartnerCategoriesTabProps) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(assets[0]?.url || '/src/assets/images/dish_dal_makhani_1798561610121.jpg');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [deletingCat, setDeletingCat] = useState<CategorySummary | null>(null);
  const [moveToCat, setMoveToCat] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2600);
  };

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setImage(assets[0]?.url || '/src/assets/images/dish_dal_makhani_1798561610121.jpg');
    setEditorOpen(true);
  };

  const openEdit = (cat: CategorySummary) => {
    setEditingId(cat.id);
    setName(cat.name);
    setDescription(cat.description);
    setImage(cat.image);
    setEditorOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    onError(null);
    try {
      const url = editingId
        ? `/api/partner/categories/${encodeURIComponent(editingId)}`
        : '/api/partner/categories';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          image,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Could not save category.');
      } else {
        setEditorOpen(false);
        await onRefresh();
        showToast(editingId ? `Updated "${name.trim()}"` : `Created "${name.trim()}"`);
      }
    } catch {
      onError('Network error while saving category.');
    } finally {
      setSaving(false);
    }
  };

  const handleReorder = async (cat: CategorySummary, moveDirection: 'up' | 'down') => {
    onError(null);
    const res = await fetch(`/api/partner/categories/${encodeURIComponent(cat.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ moveDirection }),
    });
    if (res.ok) {
      await onRefresh();
      showToast('Order updated');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCat) return;
    onError(null);
    const qs =
      deletingCat.itemCount > 0 && moveToCat
        ? `?moveTo=${encodeURIComponent(moveToCat)}`
        : '';
    const res = await fetch(`/api/partner/categories/${encodeURIComponent(deletingCat.id)}${qs}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      onError(data.error || 'Could not delete category.');
    } else {
      setDeletingCat(null);
      setMoveToCat('');
      await onRefresh();
      showToast(`Deleted "${deletingCat.name}"`);
    }
  };

  const otherCategories = deletingCat
    ? categories.filter((c) => c.id !== deletingCat.id)
    : [];

  return (
    <div className="space-y-2.5">
      <div className="rounded-xl border border-[#E6E6E2] bg-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 text-xs text-[#6E6E6A]">
          <span className="font-semibold text-[#111111] tabular-nums">{categories.length} categories</span>
          <span aria-hidden="true">·</span>
          <span>Rename, swap circular photo, reorder, or create new sections.</span>
          {toast && (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
              <Check className="w-3 h-3" />
              {toast}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="h-8 px-3.5 rounded-lg bg-[#111111] hover:bg-[var(--accent)] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Category</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {categories.map((cat, idx) => (
          <div
            key={cat.id}
            className="rounded-xl border border-[#E6E6E2] bg-white p-3 flex items-center gap-3 hover:border-[#111111]/30 transition-colors"
          >
            <button
              type="button"
              onClick={() => openEdit(cat)}
              title="Edit category photo and details"
              className="w-14 h-14 rounded-full overflow-hidden border border-[#E6E6E2] bg-[#F2F2EF] shrink-0"
            >
              <DishImage src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold text-[#111111] truncate">{cat.name}</h3>
                <span className="text-[11px] font-semibold text-[#6E6E6A] tabular-nums shrink-0">
                  ({cat.itemCount})
                </span>
              </div>
              <p className="text-[11px] text-[#6E6E6A] line-clamp-1 mt-0.5">{cat.description}</p>
              <div className="flex items-center gap-1 mt-2">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="h-7 px-2 rounded-md border border-[#DCDCD7] text-[11px] font-semibold text-[#111111] hover:border-[#111111] inline-flex items-center gap-1"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleReorder(cat, 'up')}
                  aria-label={`Move ${cat.name} earlier`}
                  className="w-7 h-7 rounded-md border border-[#E2E2DE] inline-flex items-center justify-center text-[#555552] hover:text-[#111111] disabled:opacity-30"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === categories.length - 1}
                  onClick={() => handleReorder(cat, 'down')}
                  aria-label={`Move ${cat.name} later`}
                  className="w-7 h-7 rounded-md border border-[#E2E2DE] inline-flex items-center justify-center text-[#555552] hover:text-[#111111] disabled:opacity-30"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={categories.length <= 1}
                  onClick={() => {
                    setDeletingCat(cat);
                    setMoveToCat(categories.find((c) => c.id !== cat.id)?.id || '');
                  }}
                  aria-label={`Delete ${cat.name}`}
                  className="w-7 h-7 rounded-md border border-[#E2E2DE] inline-flex items-center justify-center text-[#8A8A85] hover:text-red-600 hover:border-red-200 disabled:opacity-30 ml-auto"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit / Create Category Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditorOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white border border-[#E6E6E2] overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 border-b border-[#E6E6E2] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#111111]">
                {editingId ? 'Edit Category' : 'Create Category'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close category modal"
                className="p-1.5 rounded-full hover:bg-[#F2F2EF]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <ImagePickerField
                label="Category Image (Circular)"
                value={image}
                onChange={setImage}
                token={token}
                assets={assets}
                onAssetUploaded={onAssetUploaded}
                circular
              />
              <div>
                <label htmlFor="cat-name" className="block text-[11px] font-semibold mb-1">
                  Category Name *
                </label>
                <input
                  id="cat-name"
                  required
                  minLength={2}
                  maxLength={50}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#DCDCD7] text-xs focus:outline-none focus:border-[#111111]"
                />
                {editingId && (
                  <p className="text-[10px] text-[#767672] mt-1">
                    Renaming automatically updates all dishes inside this category.
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="cat-desc" className="block text-[11px] font-semibold mb-1">
                  Short Description
                </label>
                <input
                  id="cat-desc"
                  maxLength={160}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g., Freshly baked artisan breads & loaves"
                  className="w-full h-9 px-3 rounded-lg border border-[#DCDCD7] text-xs focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>
            <div className="px-4 py-3 border-t border-[#E6E6E2] bg-[#F8F8F6] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="h-9 px-4 rounded-lg border border-[#DCDCD7] bg-white text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-5 rounded-lg bg-[#111111] hover:bg-[var(--accent)] text-white text-xs font-semibold disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Save Category' : 'Create Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Category Confirmation with Reassignment */}
      {deletingCat && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setDeletingCat(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white border border-[#E6E6E2] p-5 space-y-3 shadow-2xl"
          >
            <h3 className="text-sm font-bold text-[#111111]">
              Delete &ldquo;{deletingCat.name}&rdquo;?
            </h3>
            {deletingCat.itemCount > 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-[#555552]">
                  Move its <strong>{deletingCat.itemCount}</strong> dishes to another category before deleting:
                </p>
                <select
                  value={moveToCat}
                  onChange={(e) => setMoveToCat(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-[#DCDCD7] bg-white text-xs"
                >
                  {otherCategories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            ) : (
              <p className="text-xs text-[#555552]">This category is empty and will be removed.</p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeletingCat(null)}
                className="h-9 px-4 rounded-lg border border-[#DCDCD7] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="h-9 px-4 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
