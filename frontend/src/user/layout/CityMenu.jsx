import { useMenu } from '../../lib/useMenu.js';
import { BottomSheet, Button, Icon } from '../../ui/index.js';

function CityOptions({ options, city, itemRefs, onSelect, onMenuKeyDown, grid = false }) {
  return (
    <div className={grid ? 'grid grid-cols-2 gap-1' : 'flex flex-col gap-0.5'}>
      {options.map((opt, idx) => (
        <Button
          key={opt.value || 'all'}
          ref={(el) => { itemRefs.current[idx] = el; }}
          variant="plain"
          role="menuitem"
          onKeyDown={(e) => onMenuKeyDown(idx, e)}
          onClick={() => onSelect(opt.value)}
          className={`w-full justify-between px-3 py-2 text-13 font-medium rounded-8 hover:bg-canvas-alt ${
            grid && opt.value === '' ? 'col-span-2' : ''
          } ${city === opt.value ? 'text-brand bg-brand-soft/50' : 'text-ink'}`}
        >
          <span className="truncate">{opt.label}</span>
          {city === opt.value && <Icon name="check" size={14} className="text-brand shrink-0" />}
        </Button>
      ))}
    </div>
  );
}

/** Accessible popover / mobile bottom-sheet city selector inside the AirHome pill. */
export function CityMenu({ city, cities = [], onChange, compact = false, pill = false }) {
  const options = [{ value: '', label: 'All cities' }, ...cities.map((c) => ({ value: c, label: c }))];
  const { open, setOpen, wrapRef, btnRef, itemRefs, onMenuKeyDown } = useMenu(options.length);

  const rawLabel = city || 'All cities';
  const label = compact && rawLabel.length > 10 ? `${rawLabel.slice(0, 10)}…` : rawLabel;
  const select = (val) => { onChange(val); setOpen(false); btnRef.current?.focus(); };
  const handleKey = (idx, e) => {
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      const hit = options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()));
      if (hit >= 0) itemRefs.current[hit]?.focus();
    } else onMenuKeyDown(idx, e);
  };

  return (
    <div ref={wrapRef} className={pill ? 'relative flex-1 min-w-0' : 'relative shrink-0'}>
      <Button ref={btnRef} variant="plain" size="sm" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={pill ? 'w-full justify-start px-5 py-2 text-left' : 'px-3 text-13 font-medium text-ink'}>
        {pill ? (
          <span className="block truncate"><span className="block text-12 font-semibold text-ink">Where</span><span className="block text-13 font-normal text-muted truncate">{label}</span></span>
        ) : (
          <><Icon name="pin" size={16} className="text-muted" /><span>{label}</span><Icon name="chevronDown" size={16} className="text-muted" /></>
        )}
      </Button>
      {open && !compact && (
        <div role="menu" className="absolute left-0 mt-2 w-[340px] max-h-96 overflow-y-auto no-scrollbar bg-surface border border-solid border-line rounded-12 shadow-seg p-2 z-30">
          <CityOptions options={options} city={city} itemRefs={itemRefs} onSelect={select} onMenuKeyDown={handleKey} grid />
        </div>
      )}
      {compact && (
        <BottomSheet open={open} onClose={() => setOpen(false)} titleId="city-sheet-title">
          <div className="p-4 space-y-2">
            <h2 id="city-sheet-title" className="text-16 font-semibold text-ink px-2">Select city</h2>
            <CityOptions options={options} city={city} itemRefs={itemRefs} onSelect={select} onMenuKeyDown={handleKey} />
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
