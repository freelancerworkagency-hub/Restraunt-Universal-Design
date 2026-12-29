import { FormEvent, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { RestaurantInfo } from '../types';
import type { BrandConfig } from '../utils/brandConfig';
import { BrandMark } from './BrandMark';
import type { AppView } from './Header';

interface FooterProps {
  brand: BrandConfig;
  restaurant: RestaurantInfo | null;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onOpenReserve: () => void;
  onOpenBrandStudio: () => void;
}

export function Footer({
  brand,
  restaurant,
  onNavigate,
  onOpenReserve,
  onOpenBrandStudio,
}: FooterProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Could not subscribe right now.' });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setEmail('');
      }
    } catch {
      setFeedback({ type: 'err', text: 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const trimmedName = brand.name.trim();

  return (
    <footer className="bg-[#111111] text-[#D4D4D0] mt-12 pb-16 md:pb-0 border-t border-[#222220]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Brand Column */}
        <div className="md:col-span-5 space-y-4">
          <div className="inline-flex items-center gap-2.5">
            <BrandMark className="w-8 h-8" inverted />
            {trimmedName && (
              <span className="font-display text-lg font-semibold text-white tracking-tight">
                {trimmedName}
              </span>
            )}
          </div>
          <p className="text-sm text-[#9A9A95] max-w-sm leading-relaxed">
            {brand.tagline}
          </p>
          <button
            type="button"
            onClick={onOpenBrandStudio}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-full border border-white/20 text-xs font-medium text-white hover:bg-white/10 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Customize Preview for Client</span>
          </button>
        </div>

        {/* Links */}
        <div className="md:col-span-2 space-y-3">
          <h4 className="text-xs font-medium text-white">Explore</h4>
          <ul className="space-y-2.5 text-sm text-[#9A9A95]">
            <li>
              <button type="button" onClick={() => onNavigate('home')} className="hover:text-white transition-colors">
                Overview
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('home', 'menu')} className="hover:text-white transition-colors">
                Menu
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('home', 'offers')} className="hover:text-white transition-colors">
                Offers
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('home', 'reviews')} className="hover:text-white transition-colors">
                Reviews
              </button>
            </li>
          </ul>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h4 className="text-xs font-medium text-white">Platform</h4>
          <ul className="space-y-2.5 text-sm text-[#9A9A95]">
            <li>
              <button type="button" onClick={() => onNavigate('track')} className="hover:text-white transition-colors">
                Track Order
              </button>
            </li>
            <li>
              <button type="button" onClick={onOpenReserve} className="hover:text-white transition-colors">
                Reservations
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('partner')} className="hover:text-white transition-colors">
                Partner Portal
              </button>
            </li>
          </ul>
        </div>

        {/* Newsletter */}
        <div className="md:col-span-3 space-y-3">
          <h4 className="text-xs font-medium text-white">Updates</h4>
          <p className="text-xs text-[#9A9A95] leading-relaxed">
            Seasonal menus, chef specials, and direct offers.
          </p>
          <form onSubmit={handleSubscribe} className="flex flex-col gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              aria-label="Email address"
              className="h-10 px-3.5 rounded-lg bg-white/10 border border-white/15 text-white placeholder:text-[#8E8E88] text-xs focus:outline-none focus:border-white/50"
            />
            <button
              type="submit"
              disabled={submitting}
              className="h-10 px-4 rounded-lg bg-white text-[#111111] hover:bg-white/90 text-xs font-semibold transition-colors disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Subscribe'}
            </button>
          </form>
          {feedback && (
            <p className={`text-[11px] ${feedback.type === 'ok' ? 'text-emerald-400' : 'text-amber-300'}`}>
              {feedback.text}
            </p>
          )}
        </div>
      </div>

      {/* Bottom Hairline */}
      <div className="border-t border-white/10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#8A8A84]">
          <p className="tabular-nums">
            {brand.address} · {brand.phone}
          </p>
          <p>
            © {new Date().getFullYear()} {trimmedName || 'Restaurant Showcase'} · Avg. ₹{restaurant?.costForTwo ?? 450} for two
          </p>
        </div>
      </div>
    </footer>
  );
}
