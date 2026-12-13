import { useState } from 'react';
import { tokens } from '../design/tokens.js';
import { computeBarRects, tooltipStyle } from '../lib/chartGeometry.js';
import { CHART_TOOLTIP_CLS } from '../lib/cx.js';
import { formatCount, formatPrice } from '../lib/format.js';

function SvgBars({ chart, hoverIdx, onHover }) {
  return (
    <>
      <path
        d="M40 32H584M40 104H584M40 176H584"
        stroke={tokens.colors['chart-grid']}
        strokeDasharray="3 3"
      />
      {chart.bars.map((b, i) => (
        <rect
          key={b.label}
          {...b.rect}
          fill={tokens.colors.brand}
          opacity={hoverIdx === null || hoverIdx === i ? 1 : 0.4}
          onMouseEnter={() => onHover(i)}
          onMouseLeave={() => onHover(null)}
        />
      ))}
      <g fill={tokens.colors.muted} fontSize="11">
        {chart.axisTicks.map((t) => (
          <text key={t.key} x={t.x} y={t.y} textAnchor={t.anchor}>
            {t.label}
          </text>
        ))}
      </g>
    </>
  );
}

/** Interactive SVG bar chart in EventHub brand palette with floating hover tooltip. */
export function BarChart({ data, label, metricLabel = 'Tickets' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const chart = computeBarRects(data);
  const active = hoverIdx !== null ? chart.bars[hoverIdx] : null;
  return (
    <div className="relative">
      <svg viewBox="0 0 600 216" role="img" aria-label={label} className="w-full block">
        <SvgBars chart={chart} hoverIdx={hoverIdx} onHover={setHoverIdx} />
      </svg>
      {active && (
        <div role="status" style={tooltipStyle(active)} className={CHART_TOOLTIP_CLS}>
          <div className="text-muted font-medium">{active.fullDate}</div>
          <div className="flex items-center gap-1.5 mt-0.5 font-semibold text-ink">
            <span className="inline-block w-2 h-2 rounded-3 bg-brand" aria-hidden="true" />
            <span>{`${metricLabel}: ${formatCount(active.value)}`}</span>
          </div>
          {active.revenue !== null && active.revenue !== undefined && (
            <div className="text-12 font-semibold text-success-ink mt-0.5">
              {`Revenue: ${formatPrice(active.revenue)}`}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
