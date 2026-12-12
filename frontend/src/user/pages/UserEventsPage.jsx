import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatPrice } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { useDebounce } from '../../lib/useDebounce.js';
import { Button, Icon, Muted, useToast } from '../../ui/index.js';
import { userApi } from '../api/userApi.js';
import { BookDialog } from '../components/BookDialog.jsx';
import { EventFilterBar } from '../components/EventFilterBar.jsx';
import { HeroCarousel } from '../components/HeroCarousel.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';

const CATEGORY_TINT = {
  movie: 'bg-danger-soft text-danger-ink',
  comedy: 'bg-violet-soft text-violet',
  concert: 'bg-brand-soft text-brand-ink',
  theatre: 'bg-warn-soft text-warn-ink',
  conference: 'bg-ok-soft text-ok-ink',
  sports: 'bg-warn-soft text-warn-ink',
};

const CATEGORY_LABEL = {
  movie: 'Movie',
  comedy: 'Comedy',
  concert: 'Concert',
  theatre: 'Theatre',
  conference: 'Conference',
  sports: 'Sports',
};

function EventCard({ event, onBook, onSelectSeats }) {
  const isSoldOut = event.status === 'sold_out' || event.seatsLeft === 0;
  const isStarted = event.status === 'started';
  const disabled = isSoldOut || isStarted;
  const tint = CATEGORY_TINT[event.category] || 'bg-chip text-ink';

  return (
    <article className="flex flex-col overflow-hidden rounded-12 border border-solid border-line bg-surface">
      <div className={`relative grid h-[140px] place-items-center overflow-hidden ${tint}`}>
        {event.imageUrl ? (
          <img
            src={event.imageUrl}
            alt={event.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <Icon name="calendar" size={40} />
        )}
        <span className="absolute left-3 top-3 rounded-6 bg-surface px-2 py-0.5 text-12 font-bold text-ink">
          {CATEGORY_LABEL[event.category] || event.category}
        </span>
        {event.status === 'selling_fast' && (
          <span className="absolute right-3 top-3 rounded-6 bg-warn-soft px-2 py-0.5 text-12 font-bold text-warn-ink">
            Selling fast
          </span>
        )}
        {isSoldOut && (
          <span className="absolute right-3 top-3 rounded-6 bg-danger-soft px-2 py-0.5 text-12 font-bold text-danger-ink">
            Sold out
          </span>
        )}
        {isStarted && (
          <span className="absolute right-3 top-3 rounded-6 bg-chip px-2 py-0.5 text-12 font-bold text-badge-ink">
            Started
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-4">
        <b className="text-16 text-ink">{event.name}</b>
        <Muted size={13}>
          {event.venue} · {event.city}
        </Muted>
        <div className="mt-0.5 text-13 font-semibold text-ink">{event.dateLabel}</div>
        <Muted size={13}>
          {event.subLabel || (!disabled ? `${event.seatsLeft} seats left` : '')}
        </Muted>

        <div className="mt-auto flex items-center justify-between pt-3.5">
          <div>
            <Muted size={12}>{event.category === 'movie' ? 'From' : 'Price'}</Muted>
            <b className="text-15 text-ink">{formatPrice(event.price)}</b>
          </div>
          {disabled ? (
            <Button variant="ghost" disabled className="min-h-10 opacity-50">
              {isSoldOut ? 'Sold out' : 'Started'}
            </Button>
          ) : event.category === 'movie' ? (
            <Button onClick={() => onSelectSeats(event)} className="min-h-10">
              Select seats
            </Button>
          ) : (
            <Button onClick={() => onBook(event)} className="min-h-10">
              Book
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

/** User-facing event discovery page matching UEvents.dc.html. */
export function UserEventsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('All cities');
  const [venue, setVenue] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [timeOfDay, setTimeOfDay] = useState('');
  const [language, setLanguage] = useState('');
  const [sellingFastOnly, setSellingFastOnly] = useState(false);
  const [minPrice, setMinPrice] = useState(null);
  const [maxPrice, setMaxPrice] = useState(null);
  const [hideSoldOut, setHideSoldOut] = useState(false);
  const [sort, setSort] = useState('soonest');
  const [bookingEvent, setBookingEvent] = useState(null);

  const debouncedSearch = useDebounce(search, 150);
  const { data: events, reload } = useAsync(
    () =>
      userApi.events.list({
        search: debouncedSearch,
        category,
        city,
        venue,
        dateFilter,
        timeOfDay,
        language,
        sellingFastOnly,
        minPrice,
        maxPrice,
        hideSoldOut,
        sort,
      }),
    [
      debouncedSearch,
      category,
      city,
      venue,
      dateFilter,
      timeOfDay,
      language,
      sellingFastOnly,
      minPrice,
      maxPrice,
      hideSoldOut,
      sort,
    ]
  );

  function clearAllFilters() {
    setVenue('');
    setDateFilter('');
    setTimeOfDay('');
    setLanguage('');
    setSellingFastOnly(false);
    setMinPrice(null);
    setMaxPrice(null);
    setHideSoldOut(false);
  }

  const list = events || [];
  const heroSlides = list.slice(0, 3);

  async function handleConfirmBooking(ev, qty) {
    await userApi.bookings.create({ eventId: ev.id, quantity: qty });
    reload();
    showToast({ message: `Booked ${qty} ticket${qty > 1 ? 's' : ''} for ${ev.name}` });
  }

  return (
    <UserLayout
      search={search}
      onSearchChange={setSearch}
      category={category}
      onCategoryChange={setCategory}
      city={city}
      onCityChange={setCity}
    >
      <div className="flex flex-col gap-6">
        {heroSlides.length > 0 && !category && !debouncedSearch && (
          <HeroCarousel
            slides={heroSlides}
            onAction={(ev) =>
              ev.category === 'movie' ? navigate(`/events/${ev.id}/seats`) : setBookingEvent(ev)
            }
          />
        )}

        <EventFilterBar
          dateFilter={dateFilter}
          onDateChange={setDateFilter}
          timeOfDay={timeOfDay}
          onTimeOfDayChange={setTimeOfDay}
          language={language}
          onLanguageChange={setLanguage}
          sellingFastOnly={sellingFastOnly}
          onSellingFastChange={setSellingFastOnly}
          minPrice={minPrice}
          maxPrice={maxPrice}
          onPriceChange={(min, max) => {
            setMinPrice(min);
            setMaxPrice(max);
          }}
          venue={venue}
          onVenueChange={setVenue}
          hideSoldOut={hideSoldOut}
          onHideSoldOutChange={setHideSoldOut}
          sort={sort}
          onSortChange={setSort}
          onClearAll={clearAllFilters}
          resultCount={list.length}
        />

        <div className="flex items-baseline gap-3">
          <b className="text-20 text-ink">{list.length} events</b>
          <Muted size={14}>{city}</Muted>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((ev) => (
            <EventCard
              key={ev.id}
              event={ev}
              onBook={setBookingEvent}
              onSelectSeats={(item) => navigate(`/events/${item.id}/seats`)}
            />
          ))}
        </div>
      </div>

      <BookDialog
        event={bookingEvent}
        onClose={() => setBookingEvent(null)}
        onConfirm={handleConfirmBooking}
      />
    </UserLayout>
  );
}
