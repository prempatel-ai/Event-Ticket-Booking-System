import { useState } from 'react';
import { CHECKIN_GATES } from '../../api/fixtures/checkInSample.js';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { Button, Card, Checkbox, Input, Muted, SectionTitle, Select, useToast } from '../../ui/index.js';

const STORAGE_KEY = 'eventhub_admin_settings_v1';

const DEFAULT_SETTINGS = {
  workspaceName: 'EventHub Operations',
  defaultGate: 'B',
  lowSeatThreshold: '15',
  notifyCheckIn: true,
  notifyCancellations: true,
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Admin workspace and gate operations settings page. */
export function AdminSettingsPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState(loadSettings);

  const handleSave = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
      /* ignore storage errors */
    }
    showToast({ message: 'Workspace settings saved' });
  };

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <PageHeader title="Settings" />

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        <Card className="flex flex-col gap-4">
          <div>
            <SectionTitle>Workspace</SectionTitle>
            <Muted size={13} className="mt-0.5">
              General defaults for the EventHub admin console.
            </Muted>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="ws-name"
              label="Workspace name"
              value={form.workspaceName}
              onChange={(e) => setForm((f) => ({ ...f, workspaceName: e.target.value }))}
            />
            <div>
              <label htmlFor="default-gate" className="block text-13 font-medium text-ink mb-1.5">
                Default check-in gate
              </label>
              <Select
                id="default-gate"
                options={CHECKIN_GATES}
                value={form.defaultGate}
                onChange={(e) => setForm((f) => ({ ...f, defaultGate: e.target.value }))}
                className="w-full"
              />
            </div>
            <Input
              id="low-seats"
              label="Low-seat alert threshold"
              type="number"
              min="1"
              max="500"
              value={form.lowSeatThreshold}
              onChange={(e) => setForm((f) => ({ ...f, lowSeatThreshold: e.target.value }))}
              hint="Highlight events when remaining seats drop below this number."
            />
            <div>
              <label className="block text-13 font-medium text-ink mb-1.5">Currency & timezone</label>
              <div className="min-h-control px-3.5 flex items-center rounded-10 border border-solid border-line bg-canvas-alt text-14 text-muted">
                INR (₹) · Asia/Kolkata (IST)
              </div>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col gap-4">
          <div>
            <SectionTitle>Notifications</SectionTitle>
            <Muted size={13} className="mt-0.5">
              Choose which operational alerts appear in your notification bell.
            </Muted>
          </div>
          <div className="flex flex-col gap-3">
            <Checkbox
              label="Gate check-in opened or closed"
              checked={form.notifyCheckIn}
              onChange={(e) => setForm((f) => ({ ...f, notifyCheckIn: e.target.checked }))}
            />
            <Checkbox
              label="Guest booking cancellations & refunds"
              checked={form.notifyCancellations}
              onChange={(e) => setForm((f) => ({ ...f, notifyCancellations: e.target.checked }))}
            />
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit">Save settings</Button>
        </div>
      </form>
    </div>
  );
}
