import { tokens } from '../design/tokens.js';

/**
 * Circular 116px progress ring gauge matching `Checkin.dc.html`.
 * @param {{ value: number, label: string, size?: number }} props
 */
export function DonutGauge({ value, label, size = 116, showValue = false }) {
  const clamped = Math.min(100, Math.max(0, value));
  const r = 46;
  const c = 2 * Math.PI * r;
  const filled = (clamped / 100) * c;
  return (
    <svg width={size} height={size} viewBox="0 0 116 116" role="img" aria-label={label}>
      <circle cx="58" cy="58" r={r} fill="none" stroke={tokens.colors.line} strokeWidth="10" />
      <circle
        cx="58"
        cy="58"
        r={r}
        fill="none"
        stroke={tokens.colors.brand}
        strokeWidth="10"
        strokeDasharray={`${filled.toFixed(1)} ${c.toFixed(1)}`}
        strokeLinecap="round"
        transform="rotate(-90 58 58)"
      />
      {showValue && (
        <text x="58" y="64" textAnchor="middle" fontSize="20" fontWeight="600" fill={tokens.colors.ink}>
          {Math.round(clamped)}%
        </text>
      )}
    </svg>
  );
}
