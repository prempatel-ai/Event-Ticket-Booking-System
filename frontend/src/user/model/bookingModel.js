/** Map a backend Booking payload into clean UI shape. */
export function mapBooking(raw) {
  return {
    id: raw.id,
    reference: raw.reference,
    event: {
      id: raw.event.id,
      code: raw.event.code,
      name: raw.event.name,
      venue: raw.event.venue,
      category: raw.event.category || '',
      coverImageUrl: raw.event.cover_image_url || '',
      startsAt: raw.event.starts_at,
    },
    tickets: Number(raw.tickets),
    unitPrice: Number(raw.unit_price),
    totalPrice: Number(raw.total_price),
    status: raw.status,
    bookedAt: raw.booked_at,
    cancelledAt: raw.cancelled_at,
    checkedInAt: raw.checked_in_at || raw.checkedInAt || null,
    checkedInGate: raw.checked_in_gate || raw.checkedInGate || '',
    canCancel: Boolean(raw.can_cancel),
  };
}
