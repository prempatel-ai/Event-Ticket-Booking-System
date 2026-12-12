import { useState } from 'react';
import { tokens } from '../design/tokens.js';
import { computeBarRects, tooltipStyle } from '../lib/chartGeometry.js';
import { CHART_TOOLTIP_CLS } from '../lib/cx.js';

function SvgBars({ bars, fill, hoverIdx, onHover }) {
  return (
    <>
      <path
        d="M16 32H584M16 80H584M16 128H584M16 176H584"
        stroke={tokens.colors['chart-grid']}
        strokeDasharray="3 3"
      />
      {bars.map((b, i) => (
        <rect
          key={b.label}
          {...b.rect}
          fill={fill}
          opacity={hoverIdx === null || hoverIdx === i ? 1 : 0.4}
          onMouseEnter={() => onHover(i)}
          onMouseLeave={() => onHover(null)}
        />
      ))}
      <g fill={tokens.colors.muted} fontSize="11" textAnchor="middle">
        {bars.map((b) =>
          b.showLabel ? (
            <text key={b.label} x={b.cx} y="204">
              {b.label}
            </text>
          ) : null
        )}
      </g>
    </>
  );
}

/** Interactive SVG bar chart in EventHub brand palette with floating hover tooltip. */
export function BarChart({ data, label, tone = 'brand' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const fill = tone === 'light' ? tokens.colors['brand-light'] : tokens.colors.brand;
  const { bars } = computeBarRects(data);
  const active = hoverIdx !== null ? bars[hoverIdx] : null;
  const dotCls = tone === 'light' ? 'bg-brand-light' : 'bg-brand';
  return (
    <div className="relative">
      <svg viewBox="0 0 600 216" role="img" aria-label={label} className="w-full block">
        <SvgBars bars={bars} fill={fill} hoverIdx={hoverIdx} onHover={setHoverIdx} />
      </svg>
      {active && (
        <div role="status" style={tooltipStyle(active)} className={CHART_TOOLTIP_CLS}>
          <div className="text-muted font-medium">{active.fullDate}</div>
          <div className="flex items-center gap-1.5 mt-0.5 font-semibold text-ink">
            <span className={`inline-block w-2 h-2 rounded-3 ${dotCls}`} aria-hidden="true" />
            <span>{`${active.label}: ${active.value}`}</span>
          </div>
        </div>
      )}
    </div>
  );
}
