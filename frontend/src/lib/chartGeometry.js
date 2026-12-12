/** Compute SVG bar coordinates and x-axis tick stride for `BarChart`. */
export function computeBarRects(data) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const step = 568 / Math.max(1, data.length);
  const barW = Math.max(6, Math.floor(step * 0.68));
  const xStride = Math.max(1, Math.ceil(data.length / 6));
  const bars = data.map((d, i) => {
    const h = Math.max(4, Math.round((d.value / maxVal) * 144));
    const x = Math.round(16 + i * step + (step - barW) / 2);
    return {
      label: d.label,
      fullDate: d.fullDate || d.label,
      value: d.value,
      x,
      cx: Math.round(x + barW / 2),
      y: 176 - h,
      h,
      rect: { x, y: 176 - h, width: barW, height: h, rx: 3 },
      showLabel: i % xStride === 0,
    };
  });
  return { barW, bars };
}

/** Inline position style for floating bar chart tooltip. */
export function tooltipStyle(active) {
  return { left: `${(active.cx / 600) * 100}%`, top: '6px', transform: 'translateX(-50%)' };
}
