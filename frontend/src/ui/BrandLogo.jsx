import { cx, layoutClass } from '../lib/cx.js';

const SIZES = {
  sm: { icon: 28, text: 'text-18' },
  md: { icon: 34, text: 'text-22' },
  lg: { icon: 38, text: 'text-24' },
};

/**
 * Production-grade EventHub geometric ticket-emblem logo and wordmark.
 * @param {{ size?: 'sm'|'md'|'lg', showWordmark?: boolean, className?: string }} props
 */
export function BrandLogo({ size = 'md', showWordmark = true, className }) {
  const cfg = SIZES[size] ?? SIZES.md;
  return (
    <span className={cx('inline-flex items-center gap-2.5 select-none', layoutClass(className))}>
      <svg
        width={cfg.icon}
        height={cfg.icon}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="10" fill="#2F5BEA" />
        <path
          d="M9 12.5C9 11.3954 9.89543 10.5 11 10.5H25C26.1046 10.5 27 11.3954 27 12.5V15.25C25.7574 15.25 24.75 16.2574 24.75 17.5C24.75 18.7426 25.7574 19.75 27 19.75V23.5C27 24.6046 26.1046 25.5 25 25.5H11C9.89543 25.5 9 24.6046 9 23.5V19.75C10.2426 19.75 11.25 18.7426 11.25 17.5C11.25 16.2574 10.2426 15.25 9 15.25V12.5Z"
          fill="#FFFFFF"
        />
        <path
          d="M15 13.5V22.5"
          stroke="#2F5BEA"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="2 2.5"
        />
        <path
          d="M20.75 14.5L21.55 16.7L23.75 17.5L21.55 18.3L20.75 20.5L19.95 18.3L17.75 17.5L19.95 16.7L20.75 14.5Z"
          fill="#2F5BEA"
        />
      </svg>
      {showWordmark && (
        <span className={cx('font-extrabold tracking-tight leading-none text-ink', cfg.text)}>
          Event<span className="text-brand">Hub</span>
        </span>
      )}
    </span>
  );
}
