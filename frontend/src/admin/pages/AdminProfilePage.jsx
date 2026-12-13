import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../auth/AuthContext.js';
import { clearSession } from '../../auth/sessionStorage.js';
import { initials } from '../../lib/format.js';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { Avatar, Badge, Button, Card, Field, Input, Muted, SectionTitle, useToast } from '../../ui/index.js';

const PROFILE_STORAGE_PREFIX = 'eventhub_admin_profile_';

function loadSavedProfile(email, fallbackName) {
  try {
    const raw = localStorage.getItem(`${PROFILE_STORAGE_PREFIX}${email}`);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      displayName: parsed.displayName || fallbackName,
      teamRole: parsed.teamRole || 'Operations Lead',
    };
  } catch {
    return { displayName: fallbackName, teamRole: 'Operations Lead' };
  }
}

const CAPABILITIES = [
  'Publish & edit live events and seat inventory',
  'Start or close gate check-in & notify ticket holders',
  'Scan QR tickets and manage entry gates',
  'View live revenue, bookings, and refund logs',
];

/** Modern SaaS-style admin operator profile page. */
export function AdminProfilePage() {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const user = auth?.user || {};
  const fallbackName = user.full_name || user.name || 'Admin Operator';
  const email = user.email || 'admin@eventhub.local';

  const [form, setForm] = useState(() => loadSavedProfile(email, fallbackName));
  const avatarInitials = initials(form.displayName || fallbackName) || 'AD';

  const handleSave = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem(`${PROFILE_STORAGE_PREFIX}${email}`, JSON.stringify(form));
    } catch {
      /* ignore storage errors */
    }
    showToast({ message: 'Profile updated' });
  };

  const handleLogout = () => {
    if (auth?.logout) auth.logout();
    else clearSession();
    navigate('/', { replace: true });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Profile"
        actions={
          <div className="flex items-center gap-2.5">
            <Button as={Link} to="/" variant="ghost" className="no-underline">
              View storefront
            </Button>
            <Button
              variant="ghost"
              onClick={handleLogout}
              className="text-danger border-danger/30 hover:bg-danger-soft"
            >
              Log out
            </Button>
          </div>
        }
      />

      <Card padding="none" className="overflow-hidden">
        <div
          className="h-24 sm:h-28 border-0 border-b border-solid border-line-soft"
          style={{
            background: 'linear-gradient(120deg, #0f172a 0%, #1e3a8a 55%, #2563eb 100%)',
          }}
        />
        <div className="px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-9">
            <div className="flex items-end gap-4 min-w-0">
              <div className="rounded-full ring-4 ring-surface bg-surface shrink-0 shadow-sm">
                <Avatar initials={avatarInitials} size={72} />
              </div>
              <div className="min-w-0 pb-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="m-0 text-20 font-semibold tracking-tight text-ink truncate">
                    {form.displayName || fallbackName}
                  </h2>
                  <Badge tone="ok">Administrator</Badge>
                </div>
                <Muted size={13} className="truncate mt-0.5">
                  {email} · {form.teamRole}
                </Muted>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 text-12 bg-canvas-alt border border-solid border-line-soft px-3 py-1.5 rounded-8 self-start sm:self-auto">
              <span className="w-2 h-2 rounded-full bg-success shrink-0" aria-hidden="true" />
              <span className="font-medium text-ink">Active session</span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <Card className="lg:col-span-2 flex flex-col gap-5">
          <div>
            <SectionTitle>Personal information</SectionTitle>
            <Muted size={13} className="mt-0.5">
              Update your display name and operator title.
            </Muted>
          </div>

          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field id="profile-name" label="Display name">
                <Input
                  value={form.displayName}
                  onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
                  required
                />
              </Field>
              <Field id="profile-email" label="Email address" hint="Verified account email">
                <Input value={email} readOnly />
              </Field>
              <Field id="profile-role" label="Title / Team">
                <Input
                  value={form.teamRole}
                  onChange={(e) => setForm((f) => ({ ...f, teamRole: e.target.value }))}
                />
              </Field>
              <Field id="profile-access" label="Access level">
                <Input value="Staff Administrator" readOnly />
              </Field>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-0 border-t border-solid border-line-soft">
              <Muted size={12}>Saved locally for this operator browser profile.</Muted>
              <Button type="submit">Save changes</Button>
            </div>
          </form>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-3.5">
            <div>
              <SectionTitle>Access & permissions</SectionTitle>
              <Muted size={13} className="mt-0.5">
                Staff administrator privileges
              </Muted>
            </div>
            <ul className="m-0 p-0 list-none flex flex-col gap-2.5 pt-2 border-0 border-t border-solid border-line-soft">
              {CAPABILITIES.map((cap) => (
                <li key={cap} className="flex items-start gap-2.5 text-13 text-ink-2">
                  <span
                    aria-hidden="true"
                    className="w-4 h-4 rounded-full bg-success-soft text-success-ink grid place-items-center shrink-0 mt-0.5 text-11 font-bold"
                  >
                    ✓
                  </span>
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="flex flex-col gap-3">
            <SectionTitle>Session</SectionTitle>
            <Muted size={13}>
              Signed in as <b className="text-ink">{email}</b>. Sign out to switch to a standard guest account.
            </Muted>
            <Button
              variant="ghost"
              fullWidth
              onClick={handleLogout}
              className="text-danger border-danger/30 hover:bg-danger-soft"
            >
              Sign out of EventHub
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
