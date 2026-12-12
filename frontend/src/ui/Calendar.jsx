import { DayPicker } from 'react-day-picker';
import { cx } from '../lib/cx.js';
import { CalendarDropdown } from './CalendarDropdown.jsx';

const NAV_BUTTON =
  'absolute top-0 z-[1] grid h-10 w-10 place-items-center rounded-full border-0 bg-transparent text-ink-2 hover:bg-canvas-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';

const CALENDAR_CLASSES = {
  root: 'select-none text-ink',
  months: 'flex flex-col',
  month: 'relative flex flex-col gap-3',
  month_caption: 'relative flex h-10 items-center justify-center',
  dropdowns: 'flex min-w-0 items-center justify-center gap-2',
  nav: 'contents',
  button_previous: cx(NAV_BUTTON, 'left-0'),
  button_next: cx(NAV_BUTTON, 'right-0'),
  chevron: 'h-4 w-4 shrink-0 fill-current',
  month_grid: 'w-full table-fixed border-collapse',
  weekdays: 'border-b border-solid border-line-soft',
  weekday: 'h-10 text-center text-13 font-medium text-muted',
  weeks: '',
  week: '',
  day: 'h-11 p-0 text-center align-middle',
  day_button:
    'relative mx-auto grid h-10 w-10 place-items-center rounded-10 border-0 bg-transparent text-14 text-ink hover:bg-canvas-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand',
  selected: '[&>button]:bg-brand [&>button]:text-surface [&>button]:hover:bg-brand',
  today:
    "[&>button]:font-semibold [&>button]:after:absolute [&>button]:after:bottom-1 [&>button]:after:left-1/2 [&>button]:after:h-1 [&>button]:after:w-1 [&>button]:after:-translate-x-1/2 [&>button]:after:rounded-full [&>button]:after:bg-ink [&>button]:after:content-['']",
  outside: '[&>button]:text-subtle',
  disabled: '[&>button]:cursor-not-allowed [&>button]:opacity-40',
  hidden: 'invisible',
};

/** React DayPicker styled with the EventHub admin design tokens. */
export function Calendar({ className, ...props }) {
  return (
    <DayPicker
      captionLayout="dropdown"
      navLayout="around"
      reverseYears
      showOutsideDays
      className={cx('box-border w-full p-5', className)}
      classNames={CALENDAR_CLASSES}
      components={{ Dropdown: CalendarDropdown }}
      {...props}
    />
  );
}
