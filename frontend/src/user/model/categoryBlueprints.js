const HEADINGS = {
  movie: { about: 'About the movie', lineup: 'Cast & crew' },
  concert: { about: 'About the concert', lineup: 'Artists' },
  comedy: { about: 'About the show', lineup: 'Artists' },
  conference: { about: 'About the conference', lineup: 'Speakers' },
  theatre: { about: 'About the play', lineup: 'Cast & artists' },
  sports: { about: 'About the match', lineup: 'Featured' },
};

const DEFAULT_HEADINGS = { about: 'About this event', lineup: 'Lineup' };

/** Return category-appropriate section headings without hardcoded event copy. */
export function getCategoryBlueprint(event) {
  const cfg = HEADINGS[event?.category] || DEFAULT_HEADINGS;
  return {
    aboutHeading: cfg.about,
    lineupHeading: cfg.lineup,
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
