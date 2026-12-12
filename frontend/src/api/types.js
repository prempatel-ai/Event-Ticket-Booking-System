/**
 * @typedef {'upcoming' | 'started' | 'sold_out' | 'past' | 'draft'} EventStatus
 * @typedef {'concert' | 'conference' | 'sports' | 'theatre' | 'comedy'} EventCategory
 *
 * @typedef {Object} AdminEvent
 * @property {string} id
 * @property {string} code
 * @property {string} name
 * @property {string} initials
 * @property {EventCategory} category
 * @property {string} venue
 * @property {string} city
 * @property {string} state
 * @property {string} description
 * @property {string} streetAddress
 * @property {string} startsAt
 * @property {string} dayLabel
 * @property {string} timeLabel
 * @property {number} price
 * @property {string} priceLabel
 * @property {number} seatsLeft
 * @property {number} capacity
 * @property {EventStatus} status
 * @property {number} bookingsTotal
 * @property {boolean} isDraft
 * @property {string} coverImage
 * @property {number} performerCount
 *
 * @typedef {Object} EventCounts
 * @property {number} all
 * @property {number} upcoming
 * @property {number} sold_out
 * @property {number} started
 * @property {number} past
 *
 * @typedef {Object} OverviewStat
 * @property {string} label
 * @property {string} value
 * @property {string} caption
 *
 * @typedef {Object} ActivityItem
 * @property {string} id
 * @property {'booking' | 'rejected_scan' | 'cancellation' | 'seats' | 'event'} type
 * @property {'Today' | 'Yesterday'} group
 * @property {string} actor
 * @property {string} action
 * @property {string} detail
 * @property {string} detailMobile
 * @property {string} badge
 * @property {'ok' | 'wa' | 'no' | 'ps'} tone
 * @property {string} relTime
 * @property {string} relTimeMobile
 * @property {string} clockTime
 *
 * @typedef {Object} OverviewData
 * @property {string} mobileDateLabel
 * @property {OverviewStat[]} stats
 * @property {{ totalLabel: string, deltaLabel: string, caption: string, values: number[], mobileY: number[] }} weeklyBookings
 * @property {{ eventName: string, venueLabel: string, checkedIn: number, capacity: number, percent: number, stillToArrive: number, scanRate: string, rejected: number }} happeningNow
 * @property {{ bookingsToday: number, cancellations: number, seatsAdded: number, rejectedScans: number }} activitySummary
 * @property {ActivityItem[]} activity
 */
export {};
