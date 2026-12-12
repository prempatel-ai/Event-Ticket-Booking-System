/** Compute SVG bar coordinates and x-axis tick stride for `BarChart`. */
export function computeBarRects(data) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const step = 540 / Math.max(1, data.length);
  const barW = Math.max(4, Math.floor(step * 0.65));
  const xStride = Math.max(1, Math.floor(data.length / 6));
  const bars = data.map((d, i) => {
    const h = Math.max(4, Math.round((d.value / maxVal) * 140));
    return {
      label: d.label,
      x: Math.round(44 + i * step),
      y: 170 - h,
      h,
      showLabel: i % xStride === 0,
    };
  });
  return { barW, bars };
}
