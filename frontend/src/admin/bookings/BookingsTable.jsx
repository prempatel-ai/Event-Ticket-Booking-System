import { formatPrice } from '../../lib/format.js';
import { Badge, Card, Icon, Muted, Table, Td, Th, Thead, Tr } from '../../ui/index.js';

function BookingMobileCard({ booking, onSelect }) {
  const ok = booking.status === 'confirmed';
  const checked = booking.checkedInDetail && ok;
  return (
    <Card padding="md" className="cursor-pointer" onClick={() => onSelect(booking.id)}>
      <div className="flex justify-between items-start gap-3">
        <div className="min-w-0">
          <b className="text-16 text-ink">{booking.guestName}</b>
          <Muted size={13} className="mt-0.5">
            {booking.reference}
          </Muted>
        </div>
        <Badge tone={ok ? 'ok' : 'ps'}>{ok ? 'Confirmed' : 'Cancelled'}</Badge>
      </div>
      <div className="mt-3 text-14 font-semibold text-ink">{booking.eventName}</div>
      <Muted size={13} className="mt-0.5">
        Booked {booking.bookedLabel}
      </Muted>
      <div className="flex justify-between items-center mt-3 pt-3 border-0 border-t border-solid border-line-soft text-13">
        <span>
          {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} ·{' '}
          <b>{formatPrice(booking.total)}</b>
        </span>
        {checked ? (
          <span className="flex items-center gap-1.5 text-success-ink font-semibold">
            <Icon name="check" size={14} /> Checked in {booking.checkedInLabel}
          </span>
        ) : (
          <Muted size={13} as="span">
            {ok ? 'Not checked in' : 'Seats returned'}
          </Muted>
        )}
      </div>
    </Card>
  );
}

function BookingDesktopRow({ b, selected, onSelect }) {
  return (
    <Tr
      onClick={() => onSelect(b.id)}
      className={
        selected
          ? 'bg-brand-row shadow-row-active cursor-pointer'
          : 'cursor-pointer hover:bg-canvas-alt'
      }
    >
      <Td>
        <b className="font-semibold text-ink">{b.reference}</b>
        <Muted size={13}>{b.guestName}</Muted>
      </Td>
      <Td>{b.eventName}</Td>
      <Td>{b.tickets}</Td>
      <Td>
        <b>{formatPrice(b.total)}</b>
        {b.paymentProvider === 'razorpay' && (
          <Muted size={12}>{b.paymentStatus === 'refunded' ? 'Refunded' : 'Razorpay'}</Muted>
        )}
      </Td>
      <Td>
        <Badge tone={b.status === 'confirmed' ? 'ok' : 'ps'}>
          {b.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
        </Badge>
      </Td>
      <Td>
        <Muted as="span">{b.checkedInLabel}</Muted>
      </Td>
    </Tr>
  );
}

/** Desktop bookings table and mobile booking cards. */
export function BookingsTable({ rows, selectedId, isDesktop, onSelect }) {
  if (!isDesktop) {
    return (
      <div className="flex flex-col gap-3">
        {rows.map((b) => (
          <BookingMobileCard key={b.id} booking={b} onSelect={onSelect} />
        ))}
      </div>
    );
  }
  return (
    <Table caption="Bookings list" className="min-w-0">
      <Thead>
        <Tr>
          <Th>Booking</Th>
          <Th>Event</Th>
          <Th>Tickets</Th>
          <Th>Total</Th>
          <Th>Status</Th>
          <Th>Checked in</Th>
        </Tr>
      </Thead>
      <tbody>
        {rows.map((b) => (
          <BookingDesktopRow key={b.id} b={b} selected={b.id === selectedId} onSelect={onSelect} />
        ))}
      </tbody>
    </Table>
  );
}
