const BLUEPRINTS = {
  movie: {
    aboutHeading: 'About the movie',
    lineupHeading: 'Cast & crew',
    experience: 'Big screen · Digital projection',
    entryNote: 'M-Ticket · Contactless cinema entry',
    goodToKnow: 'Arrive 15 minutes before showtime. Bookings can be cancelled anytime before the screening starts.',
    buildDescription: ({ name, venue, city }) =>
      `${name} screening at ${venue}${city ? `, ${city}` : ''}. Enjoy full theatrical sound and reserved seating with instant digital ticket delivery.`,
  },
  concert: {
    aboutHeading: 'About the concert',
    lineupHeading: 'Artists',
    experience: 'Live music · Full stage production',
    entryNote: 'M-Ticket · Gates open 45 min early',
    goodToKnow: 'Gates open 45 minutes prior to showtime. Bookings can be cancelled anytime before the concert starts.',
    buildDescription: ({ name, venue, city }) =>
      `Experience ${name} live at ${venue}${city ? ` in ${city}` : ''}. An evening of live performances, stage lighting, and curated sound.`,
  },
  comedy: {
    aboutHeading: 'About the show',
    lineupHeading: 'Artists',
    experience: 'Live stand-up · Seated show',
    entryNote: 'M-Ticket · Doors open 30 min early',
    goodToKnow: 'Seating is first-come within your booking. Cancellations are open until the show begins.',
    buildDescription: ({ name, venue, city }) =>
      `${name} brings an evening of live stand-up comedy to ${venue}${city ? `, ${city}` : ''}.`,
  },
  conference: {
    aboutHeading: 'About the conference',
    lineupHeading: 'Speakers',
    experience: 'Keynotes · Live Q&A sessions',
    entryNote: 'Digital badge · Check-in at registration desk',
    goodToKnow: 'Check-in opens 30 minutes before the first session. Bookings can be cancelled before the event starts.',
    buildDescription: ({ name, venue, city }) =>
      `${name} at ${venue}${city ? `, ${city}` : ''} featuring curated talks, industry perspectives, and interactive Q&A.`,
  },
  theatre: {
    aboutHeading: 'About the play',
    lineupHeading: 'Cast & artists',
    experience: 'Live stage · Auditorium seating',
    entryNote: 'M-Ticket · Doors close at curtain time',
    goodToKnow: 'Late entry may be held until a scene break. Bookings can be cancelled anytime before curtain up.',
    buildDescription: ({ name, venue, city }) =>
      `${name} staged live at ${venue}${city ? `, ${city}` : ''}. A contemporary theatrical production with live ensemble performances.`,
  },
  sports: {
    aboutHeading: 'About the match',
    lineupHeading: 'Featured',
    experience: 'Live stadium action',
    entryNote: 'M-Ticket · Gates open 60 min early',
    goodToKnow: 'Carry a valid photo ID alongside your digital pass. Bookings can be cancelled before kick-off.',
    buildDescription: ({ name, venue, city }) =>
      `Catch ${name} live at ${venue}${city ? `, ${city}` : ''}. Digital entry passes are issued immediately upon booking.`,
  },
};

const DEFAULT_BLUEPRINT = {
  aboutHeading: 'About the event',
  lineupHeading: 'Lineup',
  experience: 'Live event',
  entryNote: 'M-Ticket · Instant digital pass',
  goodToKnow: 'Bookings can be cancelled anytime before the event starts. Seats are released immediately upon cancellation.',
  buildDescription: ({ name, venue, city }) =>
    `${name} hosted at ${venue}${city ? ` in ${city}` : ''}.`,
};

/** Return category-specific headings, fallback description, and highlights for an event. */
export function getCategoryBlueprint(event) {
  const cfg = BLUEPRINTS[event?.category] || DEFAULT_BLUEPRINT;
  const aboutText = event?.description?.trim() ? event.description : cfg.buildDescription(event || {});
  return {
    aboutHeading: cfg.aboutHeading,
    lineupHeading: cfg.lineupHeading,
    aboutText,
    goodToKnow: cfg.goodToKnow,
    highlights: [
      { label: 'Experience', value: cfg.experience },
      { label: 'Entry', value: cfg.entryNote },
      { label: 'Cancellation', value: 'Free before event starts' },
    ],
  };
}

/** Derive public availability label and badge tone without exposing exact seat counts. */
export function getAvailabilityStatus(event) {
  if (event.isSoldOut || event.seatsAvailable === 0) {
    return { label: 'Sold out', tone: 'no', unavailable: true };
  }
  if (event.hasStarted) {
    return { label: 'Event closed', tone: 'ps', unavailable: true };
  }
  if (event.seatsAvailable <= 20) {
    return { label: 'Filling fast', tone: 'ps', unavailable: false };
  }
  return { label: 'Available', tone: 'ok', unavailable: false };
}
