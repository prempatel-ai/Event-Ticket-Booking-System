import { QUICK_ADD_SEATS } from './constants.js';

/**
 * Immediately add `QUICK_ADD_SEATS` (50) to an event and show an Undo toast.
 * @param {{ event: import('../../api/types.js').AdminEvent, api: any, showToast: Function, onDone: () => void, now: Date, amount?: number }} opts
 */
export async function runQuickAddSeats({
  event,
  api,
  showToast,
  onDone,
  now,
  amount = QUICK_ADD_SEATS,
}) {
  await api.events.addSeats(event.id, amount, now);
  onDone();
  showToast({
    message: `${amount} seats added to ${event.name}`,
    actionLabel: 'Undo',
    onAction: async () => {
      try {
        await api.events.removeSeats(event.id, amount, now);
        onDone();
        showToast({ message: `Removed ${amount} seats from ${event.name}` });
      } catch {
        showToast({
          message: "Couldn't undo: some of those seats were already booked.",
        });
      }
    },
  });
}
