import type { DietaryType } from '../types';

interface DietMarkProps {
  diet: DietaryType;
  showLabel?: boolean;
}

export function DietMark({ diet, showLabel = false }: DietMarkProps) {
  const config =
    diet === 'veg'
      ? { border: 'border-emerald-700', dot: 'bg-emerald-700', label: 'Veg', text: 'text-emerald-800' }
      : diet === 'egg'
      ? { border: 'border-amber-600', dot: 'bg-amber-600', label: 'Egg', text: 'text-amber-800' }
      : { border: 'border-red-700', dot: 'bg-red-700', label: 'Non-Veg', text: 'text-red-800' };

  return (
    <span className="inline-flex items-center gap-1.5 shrink-0" title={config.label}>
      <span
        className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border-[1.5px] ${config.border} bg-white`}
        aria-hidden="true"
      >
        <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      </span>
      {showLabel ? (
        <span className={`text-xs font-medium ${config.text}`}>{config.label}</span>
      ) : (
        <span className="sr-only">{config.label}</span>
      )}
    </span>
  );
}
