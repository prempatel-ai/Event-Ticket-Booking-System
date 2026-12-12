/** Sample gate check-in dataset derived from Checkin.dc.html and CheckinCode.dc.html. */
export const CHECKIN_EVENTS = [
  { value: 'rock-night', label: 'Rock Night · Arena Hall · 7:00 PM' },
  { value: 'cup-final', label: 'Cup Final · City Stadium · 4:00 PM' },
  { value: 'tech-summit', label: 'Tech Summit · Expo Centre · 9:00 AM' },
];

export const CHECKIN_GATES = [
  { value: 'A', label: 'Gate A' },
  { value: 'B', label: 'Gate B' },
  { value: 'C', label: 'Gate C' },
];

export const CHECKIN_SCANS = [
  {
    id: 's1',
    time: '7:42 PM',
    guest: 'Asha Kapoor',
    ref: 'EVT-8F3K2A',
    qty: 2,
    gate: 'B',
    result: 'valid',
    label: 'Valid',
    detail: 'Admitted',
  },
  {
    id: 's2',
    time: '7:42 PM',
    guest: 'Ishaan Rao',
    ref: 'EVT-3PL9WZ',
    qty: 1,
    gate: 'A',
    result: 'used',
    label: 'Already used',
    detail: 'First scan 6:58 PM, Gate C',
  },
  {
    id: 's3',
    time: '7:41 PM',
    guest: 'Ravi Menon',
    ref: 'EVT-2M9QXD',
    qty: 1,
    gate: 'B',
    result: 'cancelled',
    label: 'Cancelled',
    detail: 'Cancelled by guest, 4 Dec',
  },
  {
    id: 's4',
    time: '7:41 PM',
    guest: 'Sana Khan',
    ref: 'EVT-6BN2QA',
    qty: 3,
    gate: 'C',
    result: 'valid',
    label: 'Valid',
    detail: 'Admitted',
  },
  {
    id: 's5',
    time: '7:40 PM',
    guest: 'Tom Joseph',
    ref: 'EVT-8DD1LM',
    qty: 2,
    gate: 'A',
    result: 'wrong',
    label: 'Wrong event',
    detail: 'Ticket is for Tech Summit',
  },
  {
    id: 's6',
    time: '7:40 PM',
    guest: 'Neha Verma',
    ref: 'EVT-4RT7YU',
    qty: 2,
    gate: 'A',
    result: 'valid',
    label: 'Valid',
    detail: 'Admitted',
  },
];

export const CHECKIN_TICKETS = [
  {
    ref: 'EVT-8F3K2A',
    guest: 'Asha Kapoor',
    qty: 2,
    event: 'Rock Night',
    status: 'confirmed',
    paid: '₹2,400 (2 × ₹1,200)',
    booked: '3 Dec, 10:12',
  },
  {
    ref: 'EVT-8F3M1P',
    guest: 'Vikram Shah',
    qty: 1,
    event: 'Rock Night',
    status: 'cancelled',
    paid: '₹1,200 (1 × ₹1,200)',
    booked: '4 Dec, 18:40',
  },
  {
    ref: 'EVT-3PL9WZ',
    guest: 'Ishaan Rao',
    qty: 1,
    event: 'Rock Night',
    status: 'used',
    firstScan: '6:58 PM · Gate C',
  },
  {
    ref: 'EVT-7TQ4LC',
    guest: 'Dev Patel',
    qty: 4,
    event: 'Tech Summit',
    status: 'confirmed',
    paid: '₹3,200 (4 × ₹800)',
    booked: '5 Dec, 09:05',
  },
];

export const CHECKIN_STATS = {
  checkedIn: 842,
  capacity: 1200,
  percent: 70,
  stillToArrive: 358,
  rate: '38 / min',
  spark: [30, 42, 38, 55, 48, 62, 58, 70, 66, 80, 74, 92],
  byGate: [
    { gate: 'Gate A', id: 'A', count: 312, pct: 100 },
    { gate: 'Gate B', id: 'B', count: 298, pct: 96 },
    { gate: 'Gate C', id: 'C', count: 232, pct: 74 },
  ],
  rejectedTotal: 17,
  rejected: [
    { label: 'Already used', count: 9, pct: 100, tone: 'warning' },
    { label: 'Cancelled', count: 5, pct: 56, tone: 'danger' },
    { label: 'Wrong event', count: 3, pct: 33, tone: 'danger' },
  ],
};
