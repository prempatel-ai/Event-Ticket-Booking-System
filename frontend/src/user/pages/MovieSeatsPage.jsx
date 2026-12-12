import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatPrice } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Button, Card, Modal, Muted, useToast } from '../../ui/index.js';
import { userApi } from '../api/userApi.js';
import { RazorpayModal } from '../components/RazorpayModal.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';

function buildUpcomingDates(count = 6) {
  const days = [];
  const base = new Date();
  for (let i = 0; i < count; i += 1) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    days.push({
      id: d.toISOString().slice(0, 10),
      day: i === 0 ? 'TODAY' : d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
      num: String(d.getDate()).padStart(2, '0'),
      mon: d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
    });
  }
  return days;
}

const DATES = buildUpcomingDates();

const CINEMAS = [
  {
    id: 'pvr',
    name: 'PVR: Phoenix Marketcity, Pune',
    info: 'Cancellation available',
    times: ['11:00 AM', '02:15 PM', '05:30 PM', '08:45 PM'],
  },
  {
    id: 'cinepolis',
    name: 'Cinépolis: Seasons Mall, Pune',
    info: 'Non-cancellable',
    times: ['12:10 PM', '03:40 PM', '07:00 PM', '10:15 PM'],
  },
];

const TIERS = [
  { id: 'recliner', label: 'RECLINER', price: 450, rows: ['A'] },
  { id: 'prime', label: 'PRIME', price: 280, rows: ['B', 'C', 'D'] },
  { id: 'classic', label: 'CLASSIC', price: 220, rows: ['E', 'F'] },
];

const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const TAKEN = new Set(['A3', 'A4', 'C4', 'C5', 'D5', 'D6', 'E7', 'E8']);

function seatPrice(seatId) {
  const row = seatId[0];
  return TIERS.find((t) => t.rows.includes(row))?.price || 220;
}

/** BookMyShow-style movie showtime, seat-count modal, and tiered seat map. */
export function MovieSeatsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { data: event, error } = useAsync(() => userApi.events.get(id), [id]);

  const [dateId, setDateId] = useState(DATES[0].id);
  const [slot, setSlot] = useState(null); // { cinema, time }
  const [countModalOpen, setCountModalOpen] = useState(false);
  const [targetCount, setTargetCount] = useState(2);
  const [selected, setSelected] = useState([]);
  const [payOpen, setPayOpen] = useState(false);

  if (error) {
    return (
      <UserLayout>
        <Card className="p-6">
          <div className="text-15 font-semibold text-danger-ink">
            {error.message || 'Unable to load movie.'}
          </div>
          <Link to="/" className="mt-3 inline-block text-14 font-bold text-brand-ink no-underline">
            ← Back to events
          </Link>
        </Card>
      </UserLayout>
    );
  }

  if (!event) {
    return (
      <UserLayout>
        <Muted>Loading movie...</Muted>
      </UserLayout>
    );
  }

  const total = selected.reduce((sum, s) => sum + seatPrice(s), 0);

  function openShowtime(cinema, time) {
    setSlot({ cinema, time });
    setSelected([]);
    setCountModalOpen(true);
  }

  function toggleSeat(seatId) {
    if (TAKEN.has(seatId)) return;
    setSelected((prev) => {
      if (prev.includes(seatId)) return prev.filter((s) => s !== seatId);
      if (prev.length >= targetCount) return [...prev.slice(1), seatId];
      return [...prev, seatId];
    });
  }

  async function handlePaymentSuccess() {
    try {
      await userApi.bookings.create({
        eventId: event.id,
        seats: selected,
        showtime: slot ? `${slot.cinema} · ${slot.time}` : '',
      });
      setPayOpen(false);
      showToast({ message: `Booked ${selected.length} seats for ${event.name}` });
      navigate('/bookings');
    } catch (err) {
      setPayOpen(false);
      if (err?.status === 401) {
        showToast({ message: 'Please sign in to complete your booking', type: 'warning' });
        navigate('/login');
      } else {
        showToast({ message: err?.message || 'Booking failed', type: 'error' });
      }
    }
  }

  return (
    <UserLayout>
      {!slot || countModalOpen ? (
        <div className="flex flex-col gap-5">
          <div>
            <Link to="/" className="text-13 font-semibold text-brand-ink no-underline">
              ← Back to events
            </Link>
            <h1 className="mt-2 text-28 font-semibold tracking-tight-04 text-ink">{event.name}</h1>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {['2h 15m', 'UA16+', 'Sci-Fi · Action'].map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-6 border border-solid border-field bg-surface px-2.5 py-1 text-12 font-semibold text-ink-2"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto border-0 border-b border-solid border-line pb-3">
            {DATES.map((d) => {
              const active = dateId === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDateId(d.id)}
                  className={
                    active
                      ? 'flex w-14 cursor-pointer flex-col items-center rounded-10 border-0 bg-brand py-2 text-surface'
                      : 'flex w-14 cursor-pointer flex-col items-center rounded-10 border-0 bg-transparent py-2 text-ink-2 hover:bg-surface'
                  }
                >
                  <span className="text-11 font-medium">{d.day}</span>
                  <b className="text-16">{d.num}</b>
                  <span className="text-11">{d.mon}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3">
            {CINEMAS.map((c) => (
              <Card key={c.id} className="flex flex-col gap-3 p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <b className="text-15 text-ink">{c.name}</b>
                  <Muted size={12}>{c.info}</Muted>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {c.times.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => openShowtime(c.name, t)}
                      className="flex cursor-pointer flex-col items-center rounded-8 border border-solid border-ok bg-surface px-4 py-2 text-13 font-semibold text-ok-ink hover:bg-ok-soft"
                    >
                      <span>{t}</span>
                      <span className="text-11 font-medium text-muted">2K DOLBY 7.1</span>
                    </button>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5 pb-20">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-12 border border-solid border-line bg-surface px-5 py-3.5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSlot(null)}
                className="cursor-pointer rounded-8 border border-solid border-field bg-surface px-2.5 py-1.5 text-13 font-semibold text-ink-2"
              >
                ←
              </button>
              <div>
                <b className="text-16 text-ink">{event.name}</b>
                <Muted size={12}>
                  {slot.cinema} | {slot.time}
                </Muted>
              </div>
            </div>
            <Button
              variant="ghost"
              onClick={() => setCountModalOpen(true)}
              className="min-h-9 px-3 text-13"
            >
              {targetCount} Tickets
            </Button>
          </div>

          <Card className="overflow-x-auto p-6">
            <div className="mx-auto flex min-w-[520px] max-w-[680px] flex-col gap-6">
              {TIERS.map((tier) => (
                <div key={tier.id}>
                  <div className="mb-2.5 border-0 border-b border-solid border-line-soft pb-1 text-12 font-semibold text-muted">
                    {formatPrice(tier.price)} {tier.label}
                  </div>
                  <div className="flex flex-col gap-2">
                    {tier.rows.map((row) => (
                      <div key={row} className="flex items-center gap-2">
                        <span className="w-5 text-12 font-bold text-muted">{row}</span>
                        <div className="flex flex-1 justify-center gap-1.5">
                          {COLS.map((col) => {
                            const seatId = `${row}${col}`;
                            const isTaken = TAKEN.has(seatId);
                            const isSelected = selected.includes(seatId);
                            return (
                              <button
                                key={seatId}
                                type="button"
                                disabled={isTaken}
                                aria-label={`Seat ${seatId}`}
                                onClick={() => toggleSeat(seatId)}
                                className={
                                  isTaken
                                    ? 'h-7 w-7 cursor-not-allowed rounded-4 border-0 bg-chip text-11 text-subtle'
                                    : isSelected
                                      ? 'h-7 w-7 cursor-pointer rounded-4 border-0 bg-ok text-11 font-bold text-surface'
                                      : 'h-7 w-7 cursor-pointer rounded-4 border border-solid border-ok bg-surface text-11 font-semibold text-ok-ink hover:bg-ok-soft'
                                }
                              >
                                {String(col).padStart(2, '0')}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              <div className="mt-4 text-center">
                <div className="mx-auto h-2 w-2/3 rounded-full bg-brand-soft" />
                <Muted size={11} className="mt-1.5">
                  All eyes this way please!
                </Muted>
              </div>
            </div>
          </Card>

          <div className="fixed bottom-0 left-0 right-0 z-20 flex items-center justify-between border-0 border-t border-solid border-line bg-surface px-6 py-3 shadow-nav">
            <div className="text-13 text-muted">
              {selected.length ? (
                <span>
                  Selected: <b className="text-ink">{selected.join(', ')}</b>
                </span>
              ) : (
                `Select ${targetCount} seat${targetCount > 1 ? 's' : ''}`
              )}
            </div>
            <Button onClick={() => setPayOpen(true)} disabled={!selected.length} className="min-w-[180px]">
              Pay {formatPrice(total)}
            </Button>
          </div>
        </div>
      )}

      <Modal
        open={countModalOpen}
        onClose={() => setCountModalOpen(false)}
        titleId="seat-count-title"
      >
        <div className="box-border p-6 text-center">
          <h2 id="seat-count-title" className="m-0 text-18 font-bold text-ink">
            How many seats?
          </h2>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setTargetCount(n)}
                className={
                  targetCount === n
                    ? 'h-9 w-9 cursor-pointer rounded-full border-0 bg-brand text-14 font-bold text-surface'
                    : 'h-9 w-9 cursor-pointer rounded-full border-0 bg-transparent text-14 font-semibold text-ink hover:bg-canvas-alt'
                }
              >
                {n}
              </button>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 border-0 border-t border-solid border-line-soft pt-4 text-12">
            {TIERS.map((t) => (
              <div key={t.id}>
                <div className="font-medium text-muted">{t.label}</div>
                <b className="text-14 text-ink">{formatPrice(t.price)}</b>
                <div className="text-11 font-semibold text-ok-ink">AVAILABLE</div>
              </div>
            ))}
          </div>

          <Button onClick={() => setCountModalOpen(false)} className="mt-6 w-full">
            Select Seats
          </Button>
        </div>
      </Modal>

      <RazorpayModal
        open={payOpen}
        amount={total}
        description={`${event.name} · Seats ${selected.join(', ')}`}
        onClose={() => setPayOpen(false)}
        onSuccess={handlePaymentSuccess}
      />
    </UserLayout>
  );
}
