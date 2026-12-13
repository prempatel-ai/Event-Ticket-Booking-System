import { useState } from 'react';
import { useMenu } from '../../lib/useMenu.js';
import { Button, Field, Icon, Input } from '../../ui/index.js';

/** Popover menu button replacing native select controls for Date and Sort filters. */
export function OptionMenu({ label, value, options, onChange }) {
  const { open, setOpen, wrapRef, btnRef, itemRefs, onMenuKeyDown } = useMenu(options.length);
  const active = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={wrapRef} className="relative">
      <Button ref={btnRef} variant="ghost" size="sm" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span>{label ? `${label}: ${active.label}` : active.label}</span>
        <Icon name="chevronDown" size={16} className="text-muted" />
      </Button>
      {open && (
        <div role="menu" className="absolute left-0 mt-1.5 w-48 bg-surface border border-solid border-line rounded-10 shadow-hairline p-1 z-30">
          {options.map((opt, idx) => (
            <Button
              key={opt.value}
              ref={(el) => { itemRefs.current[idx] = el; }}
              variant="plain"
              role="menuitem"
              onKeyDown={(e) => onMenuKeyDown(idx, e)}
              onClick={() => { onChange(opt.value); setOpen(false); btnRef.current?.focus(); }}
              className="w-full justify-between px-3 py-2 text-14 font-normal text-ink hover:bg-canvas-alt rounded-6"
            >
              <span>{opt.label}</span>
              {opt.value === value && <Icon name="check" size={16} className="text-brand" />}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Price popover with numeric Min/Max inputs and Apply validation. */
export function PriceMenu({ minPrice = '', maxPrice = '', pricePreset, onApply }) {
  const [open, setOpen] = useState(false);
  const [min, setMin] = useState(minPrice);
  const [max, setMax] = useState(maxPrice);
  const [err, setErr] = useState('');

  const apply = () => {
    if (min !== '' && Number(min) < 0) return setErr('Min price must be 0 or more.');
    if (max !== '' && Number(max) < 0) return setErr('Max price must be 0 or more.');
    if (min !== '' && max !== '' && Number(min) > Number(max)) return setErr('Min price cannot exceed max price.');
    setErr('');
    onApply({ pricePreset: min === '' && max === '' ? 'any' : 'custom', minPrice: min, maxPrice: max });
    setOpen(false);
  };

  const label = pricePreset === 'custom' && (minPrice || maxPrice) ? `Price: ₹${minPrice || '0'}–₹${maxPrice || '∞'}` : 'Price';
  return (
    <div className="relative">
      <Button variant="ghost" size="sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span>{label}</span>
        <Icon name="chevronDown" size={16} className="text-muted" />
      </Button>
      {open && (
        <div className="absolute left-0 mt-1.5 w-64 bg-surface border border-solid border-line rounded-10 shadow-hairline p-3 z-30 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Min price" htmlFor="filter-min-price"><Input id="filter-min-price" size="sm" type="number" min="0" value={min} onChange={(e) => setMin(e.target.value)} /></Field>
            <Field label="Max price" htmlFor="filter-max-price"><Input id="filter-max-price" size="sm" type="number" min="0" value={max} onChange={(e) => setMax(e.target.value)} /></Field>
          </div>
          {err && <p className="text-12 text-danger-ink">{err}</p>}
          <Button variant="primary" size="sm" className="w-full" onClick={apply}>Apply</Button>
        </div>
      )}
    </div>
  );
}
