import { useState } from 'react';
import { adminApi } from '../../api/index.js';
import { CHECKIN_GATES } from '../../api/fixtures/checkInSample.js';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { Badge, Button, Card, Muted, SectionTitle, Select, useToast } from '../../ui/index.js';
import {
  loadAdminSettings,
  resetAdminSettings,
  saveAdminSettings,
} from '../adminSettings.js';

const SCAN_MODES = [
  { value: 'scan', label: 'Camera QR' },
  { value: 'code', label: 'Enter code' },
];

function ToggleSwitch({ id, checked, onChange, label }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex items-center p-0.5 h-6 w-11 shrink-0 cursor-pointer rounded-full border-0 transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 ${
        checked ? 'bg-brand' : 'bg-line'
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-surface shadow-sm transition-transform duration-150 ${
          checked ? 'translate-x-5' : 'translate-x-0'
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
  { id: 'checkin', label: 'Gate check-in' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'payments', label: 'Payments' },
];

function SettingsNav({ section, onSelect }) {
  return (
    <Card padding="sm" className="flex lg:flex-col gap-1 overflow-x-auto">
      {SECTIONS.map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => onSelect(s.id)}
          className={`text-left px-3 py-2 rounded-8 border-0 text-14 font-medium cursor-pointer whitespace-nowrap font-sans transition-colors ${
            section === s.id ? 'bg-brand-soft text-brand-ink font-semibold' : 'bg-transparent text-ink-2 hover:bg-canvas-alt'
          }`}
        >
          {s.label}
        </button>
      ))}
    </Card>
  );
}

function GateCheckinSection({ form, updateField }) {
  return (
    <Card className="flex flex-col">
      <div className="pb-2">
        <SectionTitle>Gate check-in</SectionTitle>
        <Muted size={13} className="mt-0.5">Defaults applied immediately when you open the Gate check-in scanner.</Muted>
      </div>
      <SettingRow
        htmlFor="default-gate" title="Default check-in gate"
        description="Pre-selected entry gate when opening Gate check-in."
        control={<Select id="default-gate" options={CHECKIN_GATES} value={form.defaultGate} onChange={(e) => updateField('defaultGate', e.target.value)} className="w-36" />}
      />
      <SettingRow
        htmlFor="default-scan-mode" title="Default scanner mode"
        description="Start Gate check-in in camera QR mode or manual ticket code lookup."
        control={<Select id="default-scan-mode" options={SCAN_MODES} value={form.defaultScanMode} onChange={(e) => updateField('defaultScanMode', e.target.value)} className="w-36" />}
      />
      <SettingRow
        htmlFor="currency-tz" title="Currency & timezone"
        description="Formatting used across revenue charts and event schedules."
        control={<span className="inline-flex items-center px-3 py-1.5 rounded-8 bg-canvas-alt border border-solid border-line-soft text-13 font-medium text-ink-2">INR (₹) · IST</span>}
      />
    </Card>
  );
}

function NotificationsSection({ form, updateField }) {
  return (
    <Card className="flex flex-col">
      <div className="pb-2">
        <SectionTitle>Notifications</SectionTitle>
        <Muted size={13} className="mt-0.5">Filter which live events appear in your admin notification bell.</Muted>
      </div>
      <SettingRow
        htmlFor="notify-bookings" title="New ticket bookings"
        description="Show confirmed guest orders in the notification bell."
        control={<ToggleSwitch id="notify-bookings" label="New ticket bookings" checked={form.notifyBookings} onChange={(v) => updateField('notifyBookings', v)} />}
      />
      <SettingRow
        htmlFor="notify-cancel" title="Booking cancellations & refunds"
        description="Show guest cancellations and seat releases in the notification bell."
        control={<ToggleSwitch id="notify-cancel" label="Booking cancellations & refunds" checked={form.notifyCancellations} onChange={(v) => updateField('notifyCancellations', v)} />}
      />
      <SettingRow
        htmlFor="notify-events" title="Event updates & publishes"
        description="Show newly published events in the notification bell."
        control={<ToggleSwitch id="notify-events" label="Event updates & publishes" checked={form.notifyEvents} onChange={(v) => updateField('notifyEvents', v)} />}
      />
    </Card>
  );
}

function PaymentsSection({ status, loading }) {
  const badge = loading
    ? { tone: 'ps', label: 'Checking…' }
    : !status?.configured
      ? { tone: 'wa', label: 'Not configured' }
      : status.mode === 'test'
        ? { tone: 'ok', label: 'Connected · Test mode' }
        : { tone: 'ok', label: 'Connected · Live mode' };

  return (
    <Card className="flex flex-col">
      <div className="pb-2">
        <SectionTitle>Payments (Razorpay)</SectionTitle>
        <Muted size={13} className="mt-0.5">Online checkout for paid events and automatic refund status on cancellation.</Muted>
      </div>
      <SettingRow
        htmlFor="rzp-status" title="Gateway status"
        description={status?.keyPrefix ? `Active key: ${status.keyPrefix}` : 'Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend environment.'}
        control={<Badge tone={badge.tone}>{badge.label}</Badge>}
      />
      <SettingRow
        htmlFor="rzp-currency" title="Settlement currency"
        description="Razorpay orders are created in paise (INR)."
        control={<span className="inline-flex items-center px-3 py-1.5 rounded-8 bg-canvas-alt border border-solid border-line-soft text-13 font-medium text-ink-2">INR (₹)</span>}
      />
    </Card>
  );
}

/** Modern structured admin settings page where every preference directly controls app behavior. */
export function AdminSettingsPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState(loadAdminSettings);
  const [section, setSection] = useState('all');
  const paymentRes = useAsync(() => adminApi.payments?.status?.(), []);

  const updateField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      saveAdminSettings(next);
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Settings"
        actions={
          <Button variant="ghost" onClick={() => { setForm(resetAdminSettings()); showToast({ message: 'Settings reset to defaults' }); }}>
            Reset defaults
          </Button>
        }
      />
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        <SettingsNav section={section} onSelect={setSection} />
        <form onSubmit={(e) => { e.preventDefault(); saveAdminSettings(form); showToast({ message: 'Settings saved' }); }} className="lg:col-span-3 flex flex-col gap-6">
          {(section === 'all' || section === 'checkin') && <GateCheckinSection form={form} updateField={updateField} />}
          {(section === 'all' || section === 'notifications') && <NotificationsSection form={form} updateField={updateField} />}
          {(section === 'all' || section === 'payments') && (
            <PaymentsSection status={paymentRes.data} loading={paymentRes.loading} />
          )}
          <div className="flex items-center justify-end gap-3">
            <Button type="submit">Save changes</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
