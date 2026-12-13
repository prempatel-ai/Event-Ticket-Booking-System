import { useMenu } from '../../lib/useMenu.js';
import { Button, Icon, Input } from '../../ui/index.js';
import { CityMenu } from './CityMenu.jsx';

const DATE_OPTIONS = [
  { value: 'any', label: 'Any date' },
  { value: 'today', label: 'Today' },
  { value: 'weekend', label: 'This weekend' },
  { value: 'month', label: 'This month' },
];

function WhenSegment({ datePreset, onDateChange }) {
  const { open, setOpen, wrapRef, btnRef, itemRefs, onMenuKeyDown } = useMenu(DATE_OPTIONS.length);
  const active = DATE_OPTIONS.find((o) => o.value === datePreset) || DATE_OPTIONS[0];
  return (
    <div ref={wrapRef} className="relative flex-1 min-w-0">
      <Button ref={btnRef} variant="plain" size="sm" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="w-full justify-start px-5 py-2 text-left">
        <span className="block truncate"><span className="block text-12 font-semibold text-ink">When</span><span className="block text-13 font-normal text-muted truncate">{active.label}</span></span>
      </Button>
      {open && (
        <div role="menu" className="absolute left-0 mt-2 w-48 bg-surface border border-solid border-line rounded-12 shadow-seg p-1.5 z-30">
          {DATE_OPTIONS.map((opt, idx) => (
            <Button key={opt.value} ref={(el) => { itemRefs.current[idx] = el; }} variant="plain" role="menuitem" onKeyDown={(e) => onMenuKeyDown(idx, e)} onClick={() => { onDateChange(opt.value); setOpen(false); btnRef.current?.focus(); }} className="w-full justify-between px-3 py-2 text-14 font-normal text-ink hover:bg-canvas-alt rounded-6">
              <span>{opt.label}</span>
              {opt.value === datePreset && <Icon name="check" size={16} className="text-brand" />}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

/** AirHome floating 3-segment search pill (Where / When / What + circular Search button). */
export function SearchPill({ city, cities, onCityChange, datePreset = 'any', onDateChange, searchQuery, onSearchChange }) {
  return (
    <div className="mx-auto flex h-[68px] max-w-[760px] items-center rounded-full border border-solid border-line-strong bg-surface shadow-nav pl-2 pr-2">
      <CityMenu pill city={city} cities={cities} onChange={onCityChange} />
      {cities.length > 0 && <div className="h-8 w-px bg-line shrink-0" aria-hidden="true" />}
      {onDateChange && (
        <>
          <WhenSegment datePreset={datePreset} onDateChange={onDateChange} />
          <div className="h-8 w-px bg-line shrink-0" aria-hidden="true" />
        </>
      )}
      <div className="relative flex-1 min-w-0 px-5">
        <label htmlFor="pill-what-input" className="block text-12 font-semibold text-ink">What</label>
        <Input id="pill-what-input" size="sm" aria-label="Search events" placeholder="Events, artists, venues" value={searchQuery} onChange={(e) => onSearchChange(e.target.value)} className="h-5 min-h-0 border-0 bg-transparent p-0 pr-7 text-13 font-normal text-ink placeholder:text-muted focus-visible:outline-none" />
        {searchQuery && (
          <span className="absolute right-2 top-2.5">
            <Button variant="plain" size="sm" iconOnly icon="close" iconSize={14} aria-label="Clear search" onClick={() => onSearchChange('')} className="h-6 w-6 min-h-0" />
          </span>
        )}
      </div>
      <Button variant="primary" iconOnly icon="search" iconSize={18} aria-label="Search" onClick={() => onSearchChange(searchQuery)} className="h-12 w-12 rounded-full shrink-0" />
    </div>
  );
}
