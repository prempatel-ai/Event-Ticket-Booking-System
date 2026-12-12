import { tokens } from '../design/tokens.js';

const LABELS = [
  [10, 45, '80'],
  [10, 105, '40'],
  [18, 165, '0'],
  [30, 205, 'Mon'],
  [190, 205, 'Wed'],
  [350, 205, 'Fri'],
  [510, 205, 'Sun'],
];

function CompactChart({ values, yOverride, label }) {
  const ys = yOverride ?? values.map((v) => Math.round(70 - ((v - 10) / 110) * 60));
  const lineD = `M${ys.map((y, i) => `${i * 50} ${y}`).join('L')}`;
  return (
    <svg viewBox="0 0 300 90" role="img" aria-label={label} className="w-full mt-3 block">
      <path d={`${lineD}V90H0Z`} fill={tokens.colors['brand-tint']} />
      <path
        d={lineD}
        fill="none"
        stroke={tokens.colors.brand}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Weekly bookings area+line SVG chart (`desktop` 600x220 or `compact` 300x90).
 * @param {{ values: number[], yOverride?: number[], label: string, variant?: 'desktop' | 'compact' }} props
 */
export function LineChart({ values, yOverride, label, variant = 'desktop' }) {
  if (variant === 'compact') {
    return <CompactChart values={values} yOverride={yOverride} label={label} />;
  }
  const ys = yOverride ?? values.map((v) => Math.round(160 - v));
  const lineD = `M${ys.map((y, i) => `${40 + i * 80} ${y}`).join('L')}`;
  return (
    <svg viewBox="0 0 600 220" role="img" aria-label={label} className="w-full mt-3">
      <g stroke={tokens.colors['chart-grid']} strokeDasharray="4 4">
        <path d="M40 40H580M40 100H580M40 160H580" />
      </g>
      <path d={`${lineD}V180H40Z`} fill={tokens.colors['brand-tint']} />
      <path d={lineD} fill="none" stroke={tokens.colors.brand} strokeWidth="3" />
      <g fill={tokens.colors.muted} fontSize="13">
        {LABELS.map(([x, y, text]) => (
          <text key={text} x={x} y={y}>
            {text}
          </text>
        ))}
      </g>
    </svg>
  );
}
