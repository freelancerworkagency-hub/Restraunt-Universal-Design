import { Dumbbell, Flame, ShoppingBag, TrendingUp, Zap } from 'lucide-react';
import { GYM_GOAL_TABS, type GymGoalTag } from '../utils/gymNutrition';

interface GymStatsBarProps {
  activeGoal: GymGoalTag;
  onSelectGoal: (goal: GymGoalTag) => void;
  dishCount: number;
  avgProtein: number;
  avgCalories: number;
  vegActive: boolean;
  onToggleVeg: () => void;
  cartProtein: number;
  cartCalories: number;
  cartCount: number;
  onOpenCart: () => void;
}

export function GymStatsBar({
  activeGoal,
  onSelectGoal,
  dishCount,
  avgProtein,
  avgCalories,
  vegActive,
  onToggleVeg,
  cartProtein,
  cartCalories,
  cartCount,
  onOpenCart,
}: GymStatsBarProps) {
  return (
    <div className="mb-2 rounded-xl border border-[#DCE6E3] bg-[#F4F8F7] px-2.5 py-1.5 space-y-1.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 text-[11px] text-[#3F4D4A] min-w-0">
          <Dumbbell className="w-3.5 h-3.5 text-[#0F4C46] shrink-0" />
          <span className="font-bold text-[#0F4C46]">Gym Fuel</span>
          <span className="text-[#889995]" aria-hidden="true">·</span>
          <span className="tabular-nums truncate">
            {dishCount} items · avg <strong className="text-[#111111]">{avgProtein}g P</strong> · {avgCalories} kcal
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {cartCount > 0 && (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-[#111111] text-white text-[10px] font-semibold tabular-nums"
            >
              <ShoppingBag className="w-2.5 h-2.5 text-emerald-400" />
              <span>{cartProtein}g P · {cartCalories} kcal</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleVeg}
            className={`inline-flex items-center gap-1 h-6 px-2 rounded-md border text-[10px] font-medium transition-colors whitespace-nowrap ${
              vegActive
                ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                : 'border-[#D5E0DD] bg-white text-[#414D4A] hover:border-emerald-700/60'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
            <span>{vegActive ? 'Veg On' : 'Veg'}</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        {GYM_GOAL_TABS.map((tab) => {
          const active = activeGoal === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectGoal(tab.id)}
              className={`h-6 px-2 rounded-full text-[10px] font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#0F4C46] text-white font-semibold'
                  : 'bg-white border border-[#DCE6E3] text-[#3F4D4A] hover:border-[#0F4C46]/50'
              }`}
            >
              {tab.id === 'high_protein' && <TrendingUp className="w-2.5 h-2.5" />}
              {tab.id === 'fat_loss' && <Flame className="w-2.5 h-2.5" />}
              {tab.id === 'pre_workout' && <Zap className="w-2.5 h-2.5" />}
              <span>{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
