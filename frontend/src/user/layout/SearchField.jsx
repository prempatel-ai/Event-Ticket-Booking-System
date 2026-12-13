import { Button, Input } from '../../ui/index.js';

/** Search input with leading search icon and clear button. */
export function SearchField({ value, onChange, onSubmit, className }) {
  return (
    <div className={`relative flex-1 ${className || ''}`}>
      <Input
        leadingIcon="search"
        size="sm"
        aria-label="Search events"
        placeholder="Search events, venues or cities"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onSubmit?.()}
        className="w-full border-0 pr-9 focus-visible:outline-none"
      />
      {value && (
        <span className="absolute right-1.5 top-1">
          <Button
            variant="plain"
            size="sm"
            iconOnly
            icon="close"
            iconSize={16}
            aria-label="Clear search"
            onClick={() => onChange('')}
            className="h-8 w-8"
          />
        </span>
      )}
    </div>
  );
}
