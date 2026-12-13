import { Select } from '../../ui/index.js';

/** City selector persisted in localStorage (`eventhub.city`). */
export function CityMenu({ city, cities = [], onChange }) {
  const options = [
    { value: '', label: 'All cities' },
    ...cities.map((c) => ({ value: c, label: c })),
  ];
  return (
    <Select
      aria-label="City"
      value={city}
      onChange={(e) => onChange(e.target.value)}
      options={options}
      className="w-36"
    />
  );
}
