import { useMemo } from 'react';
import QRCode from 'qrcode';
import { cx } from '../lib/cx.js';

/**
 * Deterministic, scannable SVG QR code encoding a ticket reference for gate check-in.
 * @param {{ value: string, size?: number, used?: boolean, className?: string }} props
 */
export function TicketQR({ value, size = 144, used = false, className }) {
  const matrix = useMemo(() => {
    if (!value) return null;
    try {
      return QRCode.create(String(value), { errorCorrectionLevel: 'M' }).modules;
    } catch {
      return null;
    }
  }, [value]);

  if (!matrix) return null;
  const count = matrix.size;
  const rects = [];
  for (let y = 0; y < count; y += 1) {
    for (let x = 0; x < count; x += 1) {
      if (matrix.get(x, y)) {
        rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} />);
      }
    }
  }

  return (
    <div
      className={cx(
        'relative inline-flex items-center justify-center rounded-12 bg-surface p-2.5 border border-solid border-line',
        used && 'opacity-60',
        className
      )}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${count} ${count}`}
        shapeRendering="crispEdges"
        role="img"
        aria-label={`QR code for ${value}`}
        className="block text-ink fill-current"
      >
        {rects}
      </svg>
      {used && (
        <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="rounded-8 bg-ink/85 px-2.5 py-1 text-12 font-bold uppercase tracking-wider text-surface">
            Used
          </span>
        </span>
      )}
    </div>
  );
}
