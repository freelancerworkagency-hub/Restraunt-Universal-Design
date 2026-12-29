import { useState } from 'react';
import { BookOpen, Check, CheckCircle2, Clock, Dumbbell, Flame, Minus, Plus, SlidersHorizontal, Star, Users, X } from 'lucide-react';
import type { CartSelection, MenuItem } from '../types';
import { DietMark } from './DietMark';
import { DishImage } from './DishImage';
import { getDishNutrition, getGoalLabel } from '../utils/gymNutrition';

interface DishCustomizeModalProps {
  item: MenuItem;
  defaultTab?: 'recipe' | 'nutrition' | 'order';
  onClose: () => void;
  onAdd: (selection: CartSelection) => void;
}

export function DishCustomizeModal({ item, defaultTab, onClose, onAdd }: DishCustomizeModalProps) {
  const defaultPortion = item.portions && item.portions.length > 0 ? item.portions[0].id : undefined;
  const initialTab = defaultTab ?? (item.recipe ? 'recipe' : 'order');
  const [activeTab, setActiveTab] = useState<'recipe' | 'nutrition' | 'order'>(initialTab);
  const nutrition = getDishNutrition(item);
  const [portionId, setPortionId] = useState<string | undefined>(defaultPortion);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [instructions, setInstructions] = useState('');
  const [quantity, setQuantity] = useState(1);

  const selectedPortion = item.portions?.find((p) => p.id === portionId);
  const addonsTotal = (item.addons || [])
    .filter((a) => addonIds.includes(a.id))
    .reduce((sum, a) => sum + a.price, 0);
  const unitPrice = item.price + (selectedPortion?.priceDelta || 0) + addonsTotal;
  const totalPrice = unitPrice * quantity;

  const toggleAddon = (id: string) => {
    setAddonIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleConfirm = () => {
    const sortedAddons = [...addonIds].sort();
    const cartKey = `${item.id}::${portionId || 'std'}::${sortedAddons.join(',')}::${instructions.trim()}`;
    onAdd({
      cartKey,
      itemId: item.id,
      quantity,
      portionId,
      addonIds: sortedAddons,
      instructions: instructions.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-dish-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl max-h-[92dvh] flex flex-col border border-[#E6E6E2]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2 pb-1 flex justify-center bg-white shrink-0">
          <span className="w-9 h-1 rounded-full bg-[#D4D4D0]" aria-hidden="true" />
        </div>

        {/* Compact Media Header */}
        <div className="relative h-44 sm:h-48 bg-[#F2F2EF] shrink-0">
          <DishImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/15" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dish details"
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 text-[#111111] flex items-center justify-center hover:bg-white transition-colors shadow-sm"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 left-4 right-4 text-white">
            <div className="flex items-center gap-2 text-[11px] text-white/85 mb-0.5">
              <DietMark diet={item.diet} showLabel={false} />
              <span>{item.category}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Star className="w-3 h-3 fill-white text-white" />
                {item.rating.toFixed(1)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3 h-3" />
                {item.prepTimeMins}m
              </span>
            </div>
            <h2 id="customize-dish-title" className="font-display text-lg sm:text-xl font-semibold leading-tight">
              {item.name}
            </h2>
            {item.specialTags && item.specialTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                {item.specialTags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/20 backdrop-blur-sm text-white"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Tight Minimal Tab Switcher */}
        <div className="px-4 pt-2 border-b border-[#E6E6E2] bg-white shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F5F5F3]" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'recipe'}
              onClick={() => setActiveTab('recipe')}
              className={`h-8 rounded-md text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap px-1 ${
                activeTab === 'recipe'
                  ? 'bg-white text-[#111111] shadow-sm font-semibold'
                  : 'text-[#6E6E6A] hover:text-[#111111]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Recipe</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'nutrition'}
              onClick={() => setActiveTab('nutrition')}
              className={`h-8 rounded-md text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap px-1 ${
                activeTab === 'nutrition'
                  ? 'bg-[#0F4C46] text-white shadow-sm font-semibold'
                  : 'text-[#0F4C46] hover:bg-white/70'
              }`}
            >
              <Dumbbell className="w-3.5 h-3.5 shrink-0" />
              <span>Gym Macros</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'order'}
              onClick={() => setActiveTab('order')}
              className={`h-8 rounded-md text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap px-1 ${
                activeTab === 'order'
                  ? 'bg-white text-[#111111] shadow-sm font-semibold'
                  : 'text-[#6E6E6A] hover:text-[#111111]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>Customize</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-4 py-3.5 overflow-y-auto flex-1 space-y-3.5">
          {activeTab === 'nutrition' ? (
            <div className="space-y-3.5">
              {/* Top Tier & Timing Header */}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DCE6E3] bg-[#F4F8F7] px-3.5 py-2.5">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#0F4C46]">
                    {nutrition.timing} · Fitness Score {nutrition.score}/100
                  </p>
                  <p className="text-xs sm:text-[13px] font-semibold text-[#111111] mt-0.5 leading-snug">
                    {nutrition.benefit}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#0F4C46] text-white text-[11px] font-bold shrink-0">
                  {nutrition.isGymFriendly ? nutrition.tier : 'Cheat'}
                </span>
              </div>

              {/* 5-Cell Macro Grid */}
              <div className="grid grid-cols-5 gap-1.5 text-center">
                {[
                  { label: 'Calories', value: `${nutrition.calories}`, sub: 'kcal', accent: false },
                  { label: 'Protein', value: `${nutrition.protein}g`, sub: `${nutrition.macroSplit.proteinPct}%`, accent: true },
                  { label: 'Carbs', value: `${nutrition.carbs}g`, sub: `${nutrition.macroSplit.carbsPct}%`, accent: false },
                  { label: 'Fat', value: `${nutrition.fat}g`, sub: `${nutrition.macroSplit.fatPct}%`, accent: false },
                  { label: 'Fiber', value: `${nutrition.fiber}g`, sub: 'gut', accent: false },
                ].map((cell) => (
                  <div
                    key={cell.label}
                    className={`rounded-xl py-2 px-1 border ${
                      cell.accent
                        ? 'border-[#0F4C46] bg-[#0F4C46] text-white'
                        : 'border-[#E6E6E2] bg-[#F8F8F6] text-[#111111]'
                    }`}
                  >
                    <p className={`text-[9px] font-medium ${cell.accent ? 'text-white/80' : 'text-[#6E6E6A]'}`}>
                      {cell.label}
                    </p>
                    <p className="text-sm sm:text-[15px] font-extrabold tabular-nums leading-tight mt-0.5">
                      {cell.value}
                    </p>
                    <p className={`text-[9px] tabular-nums ${cell.accent ? 'text-emerald-200' : 'text-[#767672]'}`}>
                      {cell.sub}
                    </p>
                  </div>
                ))}
              </div>

              {/* Calorie Macro Split Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#555552]">
                  <span className="font-semibold text-[#111111]">Calorie Macro Split</span>
                  <span className="tabular-nums text-[10px]">
                    {nutrition.proteinPer100Cal}g protein / 100 kcal
                  </span>
                </div>
                <div className="h-2 rounded-full overflow-hidden flex bg-[#ECECE8]" aria-label="Macro ratio">
                  <div
                    style={{ width: `${nutrition.macroSplit.proteinPct}%` }}
                    className="h-full bg-[#0F766E] transition-all"
                  />
                  <div
                    style={{ width: `${nutrition.macroSplit.carbsPct}%` }}
                    className="h-full bg-amber-600 transition-all"
                  />
                  <div
                    style={{ width: `${nutrition.macroSplit.fatPct}%` }}
                    className="h-full bg-[#64748B] transition-all"
                  />
                </div>
                <div className="flex items-center gap-3 text-[10px] text-[#555552] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#0F766E]" />
                    Protein {nutrition.macroSplit.proteinPct}%
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-600" />
                    Carbs {nutrition.macroSplit.carbsPct}%
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#64748B]" />
                    Fat {nutrition.macroSplit.fatPct}%
                  </span>
                </div>
              </div>

              {/* Gym Goal Match Tags */}
              {nutrition.goals.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[#111111] mb-1.5">Best For Goals</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {nutrition.goals.map((g) => (
                      <span
                        key={g}
                        className="px-2.5 py-1 rounded-full bg-[#E8F2F0] text-[#0F4C46] text-[11px] font-semibold"
                      >
                        {getGoalLabel(g)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Benefits List */}
              <div className="pt-2 border-t border-[#EFEFEC]">
                <h3 className="text-xs font-semibold text-[#111111] mb-2">
                  Training &amp; Recovery Benefits
                </h3>
                <ul className="space-y-2">
                  {nutrition.highlights.map((hl, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-[#333330] leading-snug">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E] shrink-0 mt-0.5" />
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="text-[10px] text-[#767672] bg-[#F5F5F3] rounded-lg px-3 py-2 border border-[#E6E6E2]">
                Values are estimated per standard restaurant serving based on dish ingredients and preparation style. Custom oil/spice notes can be added under Customize.
              </p>
            </div>
          ) : activeTab === 'recipe' && item.recipe ? (
            <div className="space-y-3.5">
              <p className="text-xs sm:text-[13px] text-[#444441] leading-relaxed">
                {item.description}
              </p>

              {/* Quiet Unboxed Recipe Metadata */}
              <div className="grid grid-cols-4 gap-1.5 py-2 px-3 rounded-lg bg-[#F5F5F3] text-center border border-[#E6E6E2]">
                <div>
                  <p className="text-[10px] text-[#6E6E6A]">Origin</p>
                  <p className="text-[11px] font-semibold text-[#111111] truncate">{item.recipe.origin}</p>
                </div>
                <div>
                  <p className="text-[10px] text-[#6E6E6A] flex items-center justify-center gap-0.5">
                    <Users className="w-2.5 h-2.5" /> Serves
                  </p>
                  <p className="text-[11px] font-semibold text-[#111111] truncate">{item.recipe.servings}</p>
                </div>
                <div>
                  <p className="text-[10px] text-[#6E6E6A] flex items-center justify-center gap-0.5">
                    <Clock className="w-2.5 h-2.5" /> Time
                  </p>
                  <p className="text-[11px] font-semibold text-[#111111] tabular-nums">
                    {item.recipe.prepMins + item.recipe.cookMins}m
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#6E6E6A] flex items-center justify-center gap-0.5">
                    <Flame className="w-2.5 h-2.5" /> Level
                  </p>
                  <p className="text-[11px] font-semibold text-[#111111]">{item.recipe.difficulty}</p>
                </div>
              </div>

              {/* Ingredients */}
              <div>
                <h3 className="text-xs font-semibold text-[#111111] mb-1.5">
                  Ingredients
                </h3>
                <ul className="space-y-1">
                  {item.recipe.ingredients.map((ing, i) => (
                    <li
                      key={i}
                      className="text-xs text-[#333330] flex items-start gap-2 leading-snug"
                    >
                      <span className="w-1 h-1 rounded-full bg-[#111111] mt-1.5 shrink-0" />
                      <span>{ing}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Method Steps */}
              <div className="pt-2 border-t border-[#EFEFEC]">
                <h3 className="text-xs font-semibold text-[#111111] mb-2">
                  Traditional Method
                </h3>
                <ol className="space-y-2">
                  {item.recipe.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs text-[#333330] leading-relaxed">
                      <span className="w-5 h-5 rounded-full bg-[#111111] text-white text-[10px] font-semibold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Chef Tip */}
              <div className="px-3.5 py-2.5 rounded-lg bg-[#F5F5F3] border border-[#E6E6E2]">
                <p className="text-[11px] font-semibold text-[#111111]">Chef&apos;s Note</p>
                <p className="text-xs text-[#555552] mt-0.5 leading-relaxed">{item.recipe.chefTip}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <p className="text-xs sm:text-[13px] text-[#555552] leading-relaxed">{item.description}</p>

              {item.portions && item.portions.length > 0 && (
                <fieldset>
                  <legend className="text-xs font-semibold text-[#111111] mb-1.5">
                    Portion / Style
                  </legend>
                  <div className="space-y-1">
                    {item.portions.map((portion) => {
                      const active = portionId === portion.id;
                      return (
                        <button
                          key={portion.id}
                          type="button"
                          onClick={() => setPortionId(portion.id)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[#111111] font-semibold'
                              : 'border-[#E6E6E2] hover:border-[#B5B5B0] text-[#444441]'
                          }`}
                        >
                          <span>{portion.label}</span>
                          <span className="tabular-nums font-semibold">
                            ₹{item.price + portion.priceDelta}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              {item.addons && item.addons.length > 0 && (
                <fieldset>
                  <legend className="text-xs font-semibold text-[#111111] mb-1.5">
                    Optional Add-ons
                  </legend>
                  <div className="space-y-1">
                    {item.addons.map((addon) => {
                      const checked = addonIds.includes(addon.id);
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() => toggleAddon(addon.id)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors ${
                            checked
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[#111111]'
                              : 'border-[#E6E6E2] hover:border-[#B5B5B0] text-[#444441]'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className={`w-4 h-4 rounded border flex items-center justify-center ${
                                checked
                                  ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                                  : 'border-[#C9C9C4] bg-white'
                              }`}
                            >
                              {checked && <Check className="w-2.5 h-2.5" />}
                            </span>
                            <span className="font-medium">{addon.name}</span>
                          </span>
                          <span className="text-[#555552] tabular-nums">+₹{addon.price}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              <div>
                <label htmlFor="dish-instructions" className="block text-xs font-semibold text-[#111111] mb-1">
                  Cooking Notes (Optional)
                </label>
                <input
                  id="dish-instructions"
                  type="text"
                  maxLength={140}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g., Less spice, extra butter, oat milk"
                  className="w-full h-9 px-3 rounded-lg border border-[#DCDCD7] text-xs focus:outline-none focus:border-[#111111]"
                />
              </div>

              {!item.recipe && (
                <p className="text-[11px] text-[#767672]">
                  Custom kitchen item — recipe notes can be added from the Partner Portal.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Sticky Order Bar */}
        <div className="px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:pb-3 border-t border-[#E6E6E2] bg-[#F8F8F6] flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center rounded-lg border border-[#DCDCD7] bg-white h-10">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-9 h-full flex items-center justify-center text-[#444441] hover:text-[#111111]"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-7 text-center text-xs font-semibold tabular-nums text-[#111111]">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              aria-label="Increase quantity"
              className="w-9 h-full flex items-center justify-center text-[#444441] hover:text-[#111111]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={!item.available}
            onClick={handleConfirm}
            className="flex-1 h-10 rounded-lg text-white text-xs sm:text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 tabular-nums"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            {item.available ? `Add to Bag · ₹${totalPrice}` : 'Currently Out of Stock'}
          </button>
        </div>
      </div>
    </div>
  );
}
