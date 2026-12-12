import { useEffect, useState } from 'react';
import { formatCount } from '../../lib/format.js';
import { Button, Icon, Input, Modal, Muted } from '../../ui/index.js';
import { QUICK_ADD_SEATS } from './constants.js';

const PRESETS = [25, 50, 100, 200];
const MAX_ADD_SEATS = 10000;

function parseAmount(raw) {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1) return { value: 0, error: 'Enter at least 1 seat.' };
  if (num > MAX_ADD_SEATS)
    return { value: 0, error: `Cannot add more than ${formatCount(MAX_ADD_SEATS)} seats at once.` };
  return { value: num, error: '' };
}

/**
 * Production-ready modal for adding seats to an event with presets, custom input, and live preview.
 * @param {{ event: import('../../api/types.js').AdminEvent | null, onClose: () => void, onConfirm: (event: any, amount: number) => Promise<void> }} props
 */
export function AddSeatsModal({ event, onClose, onConfirm }) {
  const [rawAmount, setRawAmount] = useState(String(QUICK_ADD_SEATS));
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (event) {
      setRawAmount(String(QUICK_ADD_SEATS));
      setSaving(false);
      setSubmitError('');
    }
  }, [event]);

  if (!event) return null;

  const { value: parsed, error: validationError } = parseAmount(rawAmount);
  const error = submitError || validationError;
  const nextLeft = event.seatsLeft + parsed;
  const nextCapacity = event.capacity + parsed;

  async function handleSubmit(e) {
    e.preventDefault();
    if (validationError || saving) return;
    setSaving(true);
    setSubmitError('');
    try {
      await onConfirm(event, parsed);
      onClose();
    } catch (err) {
      setSubmitError(err?.message || 'Failed to add seats. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={Boolean(event)} onClose={onClose} titleId="add-seats-title">
      <form onSubmit={handleSubmit} className="box-border p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="add-seats-title" className="m-0 text-18 font-bold text-ink">
              Add seats
            </h2>
            <Muted size={13} className="mt-1">
              {event.name} · {event.venue}
            </Muted>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-8 border-0 bg-transparent text-muted hover:bg-canvas-alt hover:text-ink"
            >
              <Icon name="close" size={18} />
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-10 border border-solid border-line bg-canvas-alt px-3.5 py-2.5 text-13">
          <span className="text-muted">
            Current: <b className="text-ink">{formatCount(event.seatsLeft)}</b> left of{' '}
            {formatCount(event.capacity)}
          </span>
          {parsed > 0 && (
            <span className="font-semibold text-brand-deep">
              New: {formatCount(nextLeft)} left of {formatCount(nextCapacity)}
            </span>
          )}
        </div>

        <div className="mt-4">
          <div className="mb-2 text-13 font-bold text-ink">Quick select</div>
          <div className="grid grid-cols-4 gap-2">
            {PRESETS.map((n) => {
              const active = parsed === n && !validationError;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    setRawAmount(String(n));
                    setSubmitError('');
                  }}
                  className={
                    active
                      ? 'box-border h-9 cursor-pointer rounded-8 border border-solid border-brand bg-brand-soft text-13 font-bold text-brand-deep'
                      : 'box-border h-9 cursor-pointer rounded-8 border border-solid border-line bg-surface text-13 font-semibold text-ink-2 hover:bg-canvas-alt'
                  }
                >
                  +{n}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="add-seats-input" className="m-0 mb-1.5 block text-13 font-bold text-ink">
            Custom amount
          </label>
          <Input
            id="add-seats-input"
            type="number"
            min={1}
            max={MAX_ADD_SEATS}
            step={1}
            value={rawAmount}
            onChange={(e) => {
              setRawAmount(e.target.value);
              setSubmitError('');
            }}
            aria-label="Seats to add"
          />
          {error && <div className="mt-1.5 text-13 text-danger">{error}</div>}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={Boolean(validationError) || saving}>
            {saving ? 'Adding...' : `Add ${parsed > 0 ? formatCount(parsed) : ''} seats`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
