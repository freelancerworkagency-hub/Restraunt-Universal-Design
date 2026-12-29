import { FormEvent, useState } from 'react';
import { Calendar, CheckCircle2, Users, X } from 'lucide-react';
import type { Reservation } from '../types';

interface ReserveModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TIME_SLOTS = [
  '12:30 PM',
  '1:30 PM',
  '2:30 PM',
  '6:30 PM',
  '7:30 PM',
  '8:30 PM',
  '9:15 PM',
];

export function ReserveModal({ isOpen, onClose }: ReserveModalProps) {
  const defaultDate = new Date().toISOString().slice(0, 10);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [partySize, setPartySize] = useState(4);
  const [date, setDate] = useState(defaultDate);
  const [timeSlot, setTimeSlot] = useState('7:30 PM');
  const [seatingPreference, setSeatingPreference] = useState<'Indoor' | 'Outdoor'>('Indoor');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setConfirmed(null);
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestName,
          guestPhone,
          partySize,
          date,
          timeSlot,
          seatingPreference,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not reserve your table.');
      } else {
        setConfirmed(data.reservation as Reservation);
        setGuestName('');
        setGuestPhone('');
        setNotes('');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111111]/50 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reserve-title"
      onClick={handleClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col pb-[env(safe-area-inset-bottom,0px)] sm:pb-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-[#D4D4D0]" aria-hidden="true" />
        </div>
        <div className="px-5 h-14 border-b border-[#E6E6E2] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[var(--accent)]" />
            <h2 id="reserve-title" className="text-base font-bold text-[#111111]">
              Reserve a Table
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close reservation modal"
            className="w-9 h-9 rounded-full hover:bg-[#F2F2EF] flex items-center justify-center text-[#444441]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {confirmed ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Booking {confirmed.id} Confirmed
              </p>
              <h3 className="text-xl font-extrabold text-[#111111] mt-1">
                Table reserved for {confirmed.partySize} guests
              </h3>
              <p className="text-sm text-neutral-600 mt-1.5">
                {confirmed.date} at {confirmed.timeSlot} · {confirmed.seatingPreference} seating
              </p>
              <p className="text-xs text-neutral-500 mt-2">
                120 Main Street, City Center
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-full h-10 rounded-xl bg-[var(--accent)] hover:bg-[#d45812] text-white text-sm font-bold transition-colors"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                {error}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="res-name" className="block text-xs font-bold text-neutral-800 mb-1">
                  Your Name *
                </label>
                <input
                  id="res-name"
                  required
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Full name"
                  className="w-full h-10 px-3 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>
              <div>
                <label htmlFor="res-phone" className="block text-xs font-bold text-neutral-800 mb-1">
                  Phone Number *
                </label>
                <input
                  id="res-phone"
                  required
                  type="tel"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="10-digit number"
                  className="w-full h-10 px-3 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)] tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="res-date" className="block text-xs font-bold text-neutral-800 mb-1">
                  Date *
                </label>
                <input
                  id="res-date"
                  required
                  type="date"
                  min={defaultDate}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>
              <div>
                <label htmlFor="res-guests" className="block text-xs font-bold text-neutral-800 mb-1">
                  Guests
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    id="res-guests"
                    value={partySize}
                    onChange={(e) => setPartySize(Number(e.target.value))}
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-neutral-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  >
                    {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-neutral-800 mb-2">Preferred Time Slot</p>
              <div className="flex flex-wrap gap-2">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                      timeSlot === slot
                        ? 'border-[var(--accent)] bg-[#F5F5F3] text-[var(--accent-hover)]'
                        : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-neutral-800 mb-2">Seating Preference</p>
              <div className="grid grid-cols-2 gap-2">
                {(['Indoor', 'Outdoor'] as const).map((pref) => (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => setSeatingPreference(pref)}
                    className={`h-9 rounded-xl border text-xs font-semibold transition-colors ${
                      seatingPreference === pref
                        ? 'border-[var(--accent)] bg-[#F5F5F3] text-[var(--accent-hover)]'
                        : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    {pref} Seating
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="res-notes" className="block text-xs font-bold text-neutral-800 mb-1">
                Special Request (Optional)
              </label>
              <input
                id="res-notes"
                type="text"
                maxLength={180}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Birthday setup, wheelchair access, high chair..."
                className="w-full h-10 px-3 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-[var(--accent)] hover:bg-[#d45812] text-white text-sm font-bold transition-colors disabled:opacity-60"
            >
              {submitting ? 'Confirming...' : 'Confirm Table Reservation'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
