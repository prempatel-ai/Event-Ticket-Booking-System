import { useState } from 'react';
import { CHECKIN_GATES } from '../../api/fixtures/checkInSample.js';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { Button, Card, Input, Muted, SectionTitle, Select, useToast } from '../../ui/index.js';

const STORAGE_KEY = 'eventhub_admin_settings_v1';

const DEFAULT_SETTINGS = {
  defaultGate: 'B',
  lowSeatThreshold: '15',
  notifyCheckIn: true,
  notifyCancellations: true,
  autoCloseAfterEvent: false,
  compactTables: false,
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function ToggleSwitch({ id, checked, onChange, label }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-0 transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 ${
        checked ? 'bg-brand' : 'bg-line'
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-surface shadow-sm transition-transform duration-150 mt-0.5 ${
          checked ? 'translate-x-5.5 ml-0.5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

function SettingRow({ title, description, control, htmlFor }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 border-0 border-b border-solid border-line-soft last:border-b-0">
      <label htmlFor={htmlFor} className="min-w-0 flex-1 cursor-pointer">
        <div className="text-14 font-semibold text-ink">{title}</div>
        <Muted size={13} className="mt-0.5">
          {description}
        </Muted>
      </label>
      <div className="shrink-0">{control}</div>
    </div>
  );
}

const SECTIONS = [
  { id: 'all', label: 'All settings' },
  { id: 'checkin', label: 'Gate & Inventory' },
  { id: 'notifications', label: 'Notifications' },
];

/** Modern structured admin settings page with toggle switches and section filter. */
export function AdminSettingsPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState(loadSettings);
  const [section, setSection] = useState('all');

  const handleSave = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
      /* ignore storage errors */
    }
    showToast({ message: 'Settings saved' });
  };

  const handleReset = () => {
    setForm(DEFAULT_SETTINGS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    showToast({ message: 'Settings reset to defaults' });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Settings"
        actions={
          <Button variant="ghost" onClick={handleReset}>
            Reset defaults
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        <Card padding="sm" className="flex lg:flex-col gap-1 overflow-x-auto">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className={`text-left px-3 py-2 rounded-8 border-0 text-14 font-medium cursor-pointer whitespace-nowrap font-sans transition-colors ${
                section === s.id
                  ? 'bg-brand-soft text-brand-ink font-semibold'
                  : 'bg-transparent text-ink-2 hover:bg-canvas-alt'
              }`}
            >
              {s.label}
            </button>
          ))}
        </Card>

        <form onSubmit={handleSave} className="lg:col-span-3 flex flex-col gap-6">
          {(section === 'all' || section === 'checkin') && (
            <Card className="flex flex-col">
              <div className="pb-2">
                <SectionTitle>Gate & inventory</SectionTitle>
                <Muted size={13} className="mt-0.5">
                  Configure default gate check-in and seat capacity alerts.
                </Muted>
              </div>

              <SettingRow
                htmlFor="default-gate"
                title="Default check-in gate"
                description="Pre-selected gate when opening the mobile QR scanner."
                control={
                  <Select
                    id="default-gate"
                    options={CHECKIN_GATES}
                    value={form.defaultGate}
                    onChange={(e) => setForm((f) => ({ ...f, defaultGate: e.target.value }))}
                    className="w-36"
                  />
                }
              />

              <SettingRow
                htmlFor="low-seats"
                title="Low-seat warning threshold"
                description="Highlight events in Overview when remaining seats fall below this count."
                control={
                  <div className="w-28">
                    <Input
                      id="low-seats"
                      type="number"
                      min="1"
                      max="500"
                      value={form.lowSeatThreshold}
                      onChange={(e) => setForm((f) => ({ ...f, lowSeatThreshold: e.target.value }))}
                    />
                  </div>
                }
              />

              <SettingRow
                htmlFor="currency-tz"
                title="Currency & timezone"
                description="Formatting used across revenue charts and event schedules."
                control={
                  <span className="inline-flex items-center px-3 py-1.5 rounded-8 bg-canvas-alt border border-solid border-line-soft text-13 font-medium text-ink-2">
                    INR (₹) · IST
                  </span>
                }
              />
            </Card>
          )}

          {(section === 'all' || section === 'notifications') && (
            <Card className="flex flex-col">
              <div className="pb-2">
                <SectionTitle>Notifications</SectionTitle>
                <Muted size={13} className="mt-0.5">
                  Control real-time alerts surfaced in your admin bell menu.
                </Muted>
              </div>

              <SettingRow
                htmlFor="notify-checkin"
                title="Gate check-in status changes"
                description="Show alerts when an operator opens or closes gate check-in."
                control={
                  <ToggleSwitch
                    id="notify-checkin"
                    label="Gate check-in status changes"
                    checked={form.notifyCheckIn}
                    onChange={(v) => setForm((f) => ({ ...f, notifyCheckIn: v }))}
                  />
                }
              />

              <SettingRow
                htmlFor="notify-cancel"
                title="Booking cancellations & refunds"
                description="Surface guest cancellations and seat releases in the notification feed."
                control={
                  <ToggleSwitch
                    id="notify-cancel"
                    label="Booking cancellations & refunds"
                    checked={form.notifyCancellations}
                    onChange={(v) => setForm((f) => ({ ...f, notifyCancellations: v }))}
                  />
                }
              />
            </Card>
          )}

          <div className="flex items-center justify-end gap-3">
            <Button type="submit">Save changes</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
