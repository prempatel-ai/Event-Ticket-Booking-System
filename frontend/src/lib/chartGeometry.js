/** Compute SVG bar coordinates, y-axis ticks, and x-axis tick stride for `BarChart`. */
export function computeBarRects(data) {
  const rawMax = Math.max(1, ...data.map((d) => d.value));
  const niceMax = Math.ceil(rawMax / 20) * 20;
  const chartLeft = 40;
  const chartWidth = 544;
  const step = chartWidth / Math.max(1, data.length);
  const barW = Math.min(28, Math.max(8, Math.floor(step * 0.56)));
  const xStride = data.length <= 7 ? 1 : Math.max(1, Math.ceil(data.length / 6));
  const bars = data.map((d, i) => {
    const h = Math.max(4, Math.round((d.value / niceMax) * 144));
    const x = Math.round(chartLeft + i * step + (step - barW) / 2);
    return {
      label: d.label,
      fullDate: d.fullDate || d.label,
      value: d.value,
      revenue: d.revenue ?? null,
      x,
      cx: Math.round(x + barW / 2),
      y: 176 - h,
      h,
      rect: { x, y: 176 - h, width: barW, height: h, rx: 4 },
      showLabel: i % xStride === 0,
    };
  });
  const axisTicks = [
    { key: 'y-max', x: 30, y: 36, anchor: 'end', label: String(niceMax) },
    { key: 'y-mid', x: 30, y: 108, anchor: 'end', label: String(niceMax / 2) },
    { key: 'y-min', x: 30, y: 180, anchor: 'end', label: '0' },
    ...bars
      .filter((b) => b.showLabel)
      .map((b) => ({ key: `x-${b.label}`, x: b.cx, y: 204, anchor: 'middle', label: b.label })),
  ];
  return { barW, bars, axisTicks };
}

/** Inline position style for floating bar chart tooltip. */
export function tooltipStyle(active) {
  return { left: `${(active.cx / 600) * 100}%`, top: '6px', transform: 'translateX(-50%)' };
}
