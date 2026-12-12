/** Default seat increment for quick "Add seats" and the edit stepper. */
export const QUICK_ADD_SEATS = 50;

export const DESKTOP_PAGE_SIZE = 5;
export const MOBILE_PAGE_SIZE = 4;

export const CATEGORIES = [
  { value: 'concert', label: 'Concert' },
  { value: 'conference', label: 'Conference' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
  { value: 'comedy', label: 'Comedy' },
  { value: 'movie', label: 'Movie' },
];

export const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]));

export const CATEGORY_TILES = {
  concert: 'bg-brand-tint',
  sports: 'bg-warning-soft',
  conference: 'bg-success-tint',
  comedy: 'bg-violet-soft',
  theatre: 'bg-rose-soft',
  movie: 'bg-brand-tint',
};

export const STATUS_BADGES = {
  upcoming: ['ok', 'Upcoming'],
  started: ['wa', 'Started'],
  sold_out: ['no', 'Sold out'],
  past: ['ps', 'Past'],
  draft: ['ps', 'Draft'],
};

export const SORT_OPTIONS = [
  { value: 'date_asc', label: 'Sort: Date, soonest' },
  { value: 'date_desc', label: 'Sort: Date, latest' },
  { value: 'name_asc', label: 'Sort: Name, A to Z' },
  { value: 'seats_asc', label: 'Sort: Seats left, lowest' },
  { value: 'price_desc', label: 'Sort: Price, high to low' },
];

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];
