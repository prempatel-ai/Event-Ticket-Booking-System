import {
  cx,
  CALENDAR_TRIGGER_CLS as TRIGGER,
  CALENDAR_ITEM_CLS as ITEM,
  CALENDAR_ITEM_ACTIVE_CLS as ACTIVE,
  CALENDAR_PANEL_CLS as PANEL,
} from '../lib/cx.js';
import { useMenu } from '../lib/useMenu.js';
import { Icon } from './Icon.jsx';

function OptionList({ options, value, itemRefs, onSelect }) {
  return (
    <div role="listbox" className={PANEL}>
      {options.map((option, index) => (
        <button
          key={option.value}
          ref={(el) => {
            itemRefs.current[index] = el;
          }}
          type="button"
          role="option"
          aria-selected={String(option.value) === String(value)}
          className={cx(ITEM, String(option.value) === String(value) && ACTIVE)}
          onClick={() => onSelect(option)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Modern scrollable dropdown used by the calendar to pick a month or year. */
export function CalendarDropdown({ options = [], value, onChange, 'aria-label': label }) {
  const { open, setOpen, wrapRef, btnRef, itemRefs } = useMenu(options.length);
  const selected = options.find((option) => String(option.value) === String(value));
  const choose = (option) => {
    onChange?.({ target: { value: option.value } });
    setOpen(false);
  };
  return (
    <div ref={wrapRef} className="relative inline-flex items-center">
      <button
        ref={btnRef}
        type="button"
        className={TRIGGER}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((current) => !current)}
      >
        {selected?.label}
        <Icon name="chevronRight" size={16} className="rotate-90" />
      </button>
      {open && <OptionList options={options} value={value} itemRefs={itemRefs} onSelect={choose} />}
    </div>
  );
}
