import { useState } from 'react';
import { tokens } from '../design/tokens.js';
import { computeBarRects } from '../lib/chartGeometry.js';

function SvgBars({ bars, barW, fill, hoverIdx, onHover }) {
  return (
    <>
      <g stroke={tokens.colors['chart-grid']} strokeDasharray="4 4">
        <path d="M40 30H580M40 100H580M40 170H580" />
      </g>
      {bars.map((b, i) => (
        <rect
          key={b.label}
          x={b.x}
          y={b.y}
          width={barW}
          height={b.h}
          rx={3}
          fill={fill}
          opacity={hoverIdx === null || hoverIdx === i ? 1 : 0.45}
          onMouseEnter={() => onHover(i)}
          onMouseLeave={() => onHover(null)}
        />
      ))}
      <g fill={tokens.colors.muted} fontSize="12">
        {bars.map((b) =>
          b.showLabel ? (
            <text key={b.label} x={b.x} y="202">
              {b.label}
            </text>
          ) : null
        )}
      </g>
    </>
  );
}

/** Interactive SVG bar chart in EventHub brand palette with hover readout. */
export function BarChart({ data, label, tone = 'brand' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const fill = tone === 'light' ? tokens.colors['brand-light'] : tokens.colors.brand;
  const { barW, bars } = computeBarRects(data);
  const active = hoverIdx !== null ? data[hoverIdx] : null;
  return (
    <div className="relative mt-3">
      <svg viewBox="0 0 600 220" role="img" aria-label={label} className="w-full block">
        <SvgBars bars={bars} barW={barW} fill={fill} hoverIdx={hoverIdx} onHover={setHoverIdx} />
      </svg>
      {active && (
        <div role="status" className="text-12 text-ink font-semibold mt-1">
          {active.label}: {active.value}
        </div>
      )}
    </div>
  );
}
