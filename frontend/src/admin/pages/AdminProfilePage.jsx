import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../auth/AuthContext.js';
import { clearSession } from '../../auth/sessionStorage.js';
import { initials } from '../../lib/format.js';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { Avatar, Badge, Button, Card, Field, Input, Muted, SectionTitle, useToast } from '../../ui/index.js';

const PROFILE_STORAGE_PREFIX = 'eventhub_admin_profile_';

function loadDisplayName(email, fallbackName) {
  try {
    const raw = localStorage.getItem(`${PROFILE_STORAGE_PREFIX}${email}`);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed.displayName || fallbackName;
  } catch {
    return fallbackName;
  }
}

function ProfileSummaryCard({ avatarInitials, displayName, email }) {
  return (
    <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <Avatar initials={avatarInitials} size={60} />
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="m-0 text-20 font-semibold tracking-tight text-ink truncate">{displayName}</h2>
            <Badge tone="ok">Administrator</Badge>
          </div>
          <Muted size={13} className="truncate mt-0.5">{email}</Muted>
        </div>
      </div>
      <div className="inline-flex items-center gap-2 text-12 bg-canvas-alt border border-solid border-line-soft px-3 py-1.5 rounded-8 self-start sm:self-auto shrink-0">
        <span className="w-2 h-2 rounded-full bg-success shrink-0" aria-hidden="true" />
        <span className="font-medium text-ink">Active session</span>
      </div>
    </Card>
  );
}

function AccountDetailsCard({ displayName, email, onChangeName, onSave }) {
  return (
    <Card className="flex flex-col gap-5">
      <div>
        <SectionTitle>Account details</SectionTitle>
        <Muted size={13} className="mt-0.5">Manage your operator name and view account credentials.</Muted>
      </div>
      <form onSubmit={onSave} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field id="profile-name" label="Display name">
            <Input value={displayName} onChange={(e) => onChangeName(e.target.value)} required />
          </Field>
          <Field id="profile-email" label="Email address">
            <Input value={email} readOnly />
          </Field>
          <Field id="profile-role" label="Role">
            <Input value="Staff Administrator" readOnly />
          </Field>
        </div>
        <div className="flex justify-end pt-3 border-0 border-t border-solid border-line-soft">
          <Button type="submit">Save changes</Button>
        </div>
      </form>
    </Card>
  );
}

/** Admin operator profile page. */
export function AdminProfilePage() {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const user = auth?.user || {};
  const fallbackName = user.full_name || user.name || 'Admin';
  const email = user.email || 'admin@eventhub.local';
  const [displayName, setDisplayName] = useState(() => loadDisplayName(email, fallbackName));
  const avatarInitials = initials(displayName || fallbackName) || 'AD';

  const handleSave = (e) => {
    e.preventDefault();
    try { localStorage.setItem(`${PROFILE_STORAGE_PREFIX}${email}`, JSON.stringify({ displayName })); }
    catch { /* ignore storage errors */ }
    showToast({ message: 'Profile saved' });
  };

  const handleLogout = () => {
    if (auth?.logout) auth.logout();
    else clearSession();
    navigate('/', { replace: true });
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <PageHeader
        title="Profile"
        actions={
          <div className="flex items-center gap-2.5">
            <Button as={Link} to="/" variant="ghost" className="no-underline">View storefront</Button>
            <Button variant="ghost" onClick={handleLogout} className="text-danger border-danger/30 hover:bg-danger-soft">
              Log out
            </Button>
          </div>
        }
      />
      <ProfileSummaryCard avatarInitials={avatarInitials} displayName={displayName || fallbackName} email={email} />
      <AccountDetailsCard displayName={displayName} email={email} onChangeName={setDisplayName} onSave={handleSave} />
    </div>
  );
}
