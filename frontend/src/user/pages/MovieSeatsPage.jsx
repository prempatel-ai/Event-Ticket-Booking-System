import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatPrice } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Button, Card, Muted, useToast } from '../../ui/index.js';
import { userApi } from '../api/userApi.js';
import { UserLayout } from '../layout/UserLayout.jsx';

const ROWS = ['A', 'B', 'C', 'D', 'E', 'F'];
const COLS = [1, 2, 3, 4, 5, 6, 7, 8];
const TAKEN = new Set(['C4', 'C5', 'D5', 'D6', 'E3']);

/** Interactive movie seat selection page matching UMovieSeats.dc.html. */
export function MovieSeatsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { data: event } = useAsync(() => userApi.events.get(id), [id]);
  const [showtime, setShowtime] = useState('');
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);

  if (!event) {
    return (
      <UserLayout>
        <Muted>Loading event...</Muted>
      </UserLayout>
    );
  }

  const times = event.showtimes?.length ? event.showtimes : ['5:30 PM', '8:45 PM'];
  const activeTime = showtime || times[0];
  const total = selected.length * event.price;

  function toggleSeat(seatId) {
    if (TAKEN.has(seatId)) return;
    setSelected((prev) =>
      prev.includes(seatId) ? prev.filter((s) => s !== seatId) : [...prev, seatId]
    );
  }

  async function handleConfirm() {
    if (!selected.length || saving) return;
    setSaving(true);
    try {
      await userApi.bookings.create({
        eventId: event.id,
        seats: selected,
        showtime: activeTime,
      });
      showToast({ message: `Booked ${selected.length} seats for ${event.name}` });
      navigate('/bookings');
    } finally {
      setSaving(false);
    }
  }

  return (
    <UserLayout>
      <div className="mb-4">
        <Link to="/" className="text-14 font-bold text-brand-ink no-underline">
          ← Back to events
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <h1 className="m-0 text-24 font-semibold tracking-tight-04 text-ink">{event.name}</h1>
          <Muted size={14} className="mt-1">
            {event.venue} · {event.city}
          </Muted>

          <div className="mt-5 flex flex-wrap gap-2">
            {times.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setShowtime(t)}
                className={
                  activeTime === t
                    ? 'box-border h-10 cursor-pointer rounded-8 border border-solid border-brand bg-brand-soft px-4 text-14 font-bold text-brand-ink'
                    : 'box-border h-10 cursor-pointer rounded-8 border border-solid border-field bg-surface px-4 text-14 font-semibold text-ink-2'
                }
              >
                {t}
              </button>
            ))}
          </div>

          <div className="mt-8 text-center">
            <div className="mx-auto mb-6 h-2 w-3/4 rounded-full bg-field" />
            <Muted size={12} className="mb-4 uppercase tracking-wider">
              Screen this way
            </Muted>

            <div className="inline-flex flex-col gap-2">
              {ROWS.map((row) => (
                <div key={row} className="flex items-center gap-2">
                  <span className="w-5 text-12 font-bold text-muted">{row}</span>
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
                            ? 'h-8 w-8 cursor-not-allowed rounded-6 border-0 bg-chip text-11 font-semibold text-subtle'
                            : isSelected
                              ? 'h-8 w-8 cursor-pointer rounded-6 border-0 bg-brand text-11 font-bold text-surface'
                              : 'h-8 w-8 cursor-pointer rounded-6 border border-solid border-field bg-surface text-11 font-semibold text-ink-2 hover:border-brand'
                        }
                      >
                        {col}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="h-fit">
          <h2 className="m-0 text-18 font-bold text-ink">Booking summary</h2>
          <Muted size={13} className="mt-1">
            Showtime: {activeTime}
          </Muted>

          <div className="mt-4 border-t border-solid border-line-soft pt-4 text-14">
            <div className="flex justify-between">
              <Muted>Selected seats</Muted>
              <b className="text-ink">{selected.length ? selected.join(', ') : 'None'}</b>
            </div>
            <div className="mt-2 flex justify-between">
              <Muted>Price per seat</Muted>
              <span>{formatPrice(event.price)}</span>
            </div>
            <div className="mt-3 flex justify-between border-t border-solid border-line-soft pt-3 text-18">
              <b>Total</b>
              <b>{formatPrice(total)}</b>
            </div>
          </div>

          <Button
            onClick={handleConfirm}
            disabled={!selected.length || saving}
            className="mt-5 w-full"
          >
            {saving ? 'Confirming...' : `Confirm seats · ${formatPrice(total)}`}
          </Button>
        </Card>
      </div>
    </UserLayout>
  );
}
