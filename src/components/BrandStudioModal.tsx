import { useEffect, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import {
  DEFAULT_BRAND_CONFIG,
  THEME_PRESETS,
  type BrandConfig,
  type ThemePresetId,
} from '../utils/brandConfig';
import { BrandMark } from './BrandMark';

interface BrandStudioModalProps {
  isOpen: boolean;
  config: BrandConfig;
  onChange: (next: BrandConfig) => void;
  onClose: () => void;
}

export function BrandStudioModal({ isOpen, config, onChange, onClose }: BrandStudioModalProps) {
  const [draft, setDraft] = useState<BrandConfig>(config);

  useEffect(() => {
    if (isOpen) {
      setDraft(config);
    }
  }, [isOpen, config]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleField = <K extends keyof BrandConfig>(key: K, value: BrandConfig[K]) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    onChange(next);
  };

  const handleTheme = (themeId: ThemePresetId) => {
    handleField('themeId', themeId);
  };

  const handleReset = () => {
    setDraft(DEFAULT_BRAND_CONFIG);
    onChange(DEFAULT_BRAND_CONFIG);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Customize client preview"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg bg-white text-[#111111] rounded-t-2xl sm:rounded-2xl border border-[#E6E6E2] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E6E6E2] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandMark className="w-7 h-7 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-semibold tracking-tight text-[#111111] truncate">
                Client Preview Studio
              </h2>
              <p className="text-xs text-[#6E6E6A]">
                Swap name, city, and palette live for any client pitch.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview studio"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#555552] hover:bg-[#F5F5F3] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-5 overflow-y-auto">
          {/* Theme Palette Picker */}
          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-[#555552]">
              Accent Palette
            </label>
            <div className="grid grid-cols-5 gap-2">
              {THEME_PRESETS.map((preset) => {
                const active = draft.themeId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleTheme(preset.id)}
                    className={`flex flex-col items-center gap-1.5 py-2.5 px-1 rounded-xl border transition-colors ${
                      active
                        ? 'border-[#111111] bg-[#F5F5F3]'
                        : 'border-[#E6E6E2] hover:border-[#B5B5B0]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-white"
                      style={{ backgroundColor: preset.accent }}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span className="text-[11px] font-medium text-[#222220] whitespace-nowrap">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Restaurant Name (Optional) */}
          <div className="space-y-1.5">
            <label htmlFor="studio-name" className="block text-xs font-medium text-[#555552]">
              Restaurant Name
            </label>
            <input
              id="studio-name"
              type="text"
              value={draft.name}
              onChange={(e) => handleField('name', e.target.value)}
              placeholder="Leave blank for nameless emblem mode"
              className="w-full h-10 px-3.5 rounded-lg border border-[#DCDCD7] text-sm text-[#111111] placeholder:text-[#9A9A95] focus:outline-none focus:border-[#111111]"
            />
            <p className="text-[11px] text-[#7A7A75]">
              When empty, the header shows only the minimalist emblem with no name tag.
            </p>
          </div>

          {/* City & Membership Label */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="studio-city" className="block text-xs font-medium text-[#555552]">
                City / District
              </label>
              <input
                id="studio-city"
                type="text"
                value={draft.city}
                onChange={(e) => handleField('city', e.target.value)}
                placeholder="City Center"
                className="w-full h-10 px-3.5 rounded-lg border border-[#DCDCD7] text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="studio-member" className="block text-xs font-medium text-[#555552]">
                Loyalty Pass Name
              </label>
              <input
                id="studio-member"
                type="text"
                value={draft.membershipName}
                onChange={(e) => handleField('membershipName', e.target.value)}
                placeholder="Member Pass"
                className="w-full h-10 px-3.5 rounded-lg border border-[#DCDCD7] text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>

          {/* Address & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="studio-address" className="block text-xs font-medium text-[#555552]">
                Street Address
              </label>
              <input
                id="studio-address"
                type="text"
                value={draft.address}
                onChange={(e) => handleField('address', e.target.value)}
                placeholder="120 Main Street, City Center"
                className="w-full h-10 px-3.5 rounded-lg border border-[#DCDCD7] text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="studio-phone" className="block text-xs font-medium text-[#555552]">
                Contact Number
              </label>
              <input
                id="studio-phone"
                type="text"
                value={draft.phone}
                onChange={(e) => {
                  const val = e.target.value;
                  const digits = val.replace(/[^\d+]/g, '');
                  const next = {
                    ...draft,
                    phone: val,
                    phoneHref: digits ? `tel:${digits}` : 'tel:+10000000000',
                  };
                  setDraft(next);
                  onChange(next);
                }}
                placeholder="+1 (000) 000-0000"
                className="w-full h-10 px-3.5 rounded-lg border border-[#DCDCD7] text-sm tabular-nums focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>

          {/* Tagline */}
          <div className="space-y-1.5">
            <label htmlFor="studio-tagline" className="block text-xs font-medium text-[#555552]">
              Footer Description
            </label>
            <textarea
              id="studio-tagline"
              rows={2}
              value={draft.tagline}
              onChange={(e) => handleField('tagline', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCDCD7] text-sm focus:outline-none focus:border-[#111111] resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#E6E6E2] bg-[#F5F5F3]/60 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg text-xs font-medium text-[#555552] hover:text-[#111111] hover:bg-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-6 rounded-lg text-sm font-medium text-white transition-colors"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
