export const CATEGORIES = ['all', 'concert', 'conference', 'sports', 'theatre', 'comedy', 'movie'];

export const CATEGORY_LABELS = {
  all: 'All',
  concert: 'Concerts',
  conference: 'Conferences',
  sports: 'Sports',
  theatre: 'Theatre',
  comedy: 'Comedy',
  movie: 'Movies',
};

export const ROLE_LABELS = {
  headliner: 'Headliner',
  opening_act: 'Opening act',
  guest: 'Special guest',
  host: 'Host',
  speaker: 'Speaker',
  performer: 'Performer',
};

/** Map a backend EventPerformer object into UI shape. */
export function mapPerformer(raw) {
  return {
    id: raw.id,
    name: raw.name,
    role: raw.role || 'performer',
    roleLabel: ROLE_LABELS[raw.role] || 'Performer',
    description: raw.short_description || '',
    hasPhoto: Boolean(raw.has_photo),
    photoUrl: raw.photo_url || null,
    sortOrder: raw.sort_order ?? 0,
  };
}

/** Map a backend Event or EventDetail payload into UI shape. */
export function mapEvent(raw) {
  return {
    id: raw.id,
    code: raw.code,
    name: raw.name,
    description: raw.description || '',
    venue: raw.venue,
    streetAddress: raw.street_address || '',
    city: raw.city || '',
    state: raw.state || '',
    category: raw.category,
    categoryLabel: CATEGORY_LABELS[raw.category] || raw.category,
    startsAt: raw.starts_at,
    price: Number(raw.ticket_price ?? 0),
    seatsAvailable: Number(raw.seats_available ?? 0),
    hasStarted: Boolean(raw.has_started),
    isSoldOut: Boolean(raw.is_sold_out),
    images: Array.isArray(raw.images) ? raw.images : [],
    coverImageUrl:
      raw.cover_image_url ||
      raw.images?.find((img) => img.is_cover)?.url ||
      raw.images?.[0]?.url ||
      '',
    lineup: Array.isArray(raw.lineup) ? raw.lineup.map(mapPerformer) : [],
  };
}

/** Join non-empty venue and address parts for display. */
export function formatAddress(event) {
  return [event.venue, event.streetAddress, event.city, event.state].filter(Boolean).join(', ');
}
