import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../auth/AuthContext.js';
import { clearSession } from '../../auth/sessionStorage.js';
import { initials } from '../../lib/format.js';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { Avatar, Badge, Button, Card, Muted, SectionTitle } from '../../ui/index.js';

/** Clean admin operator profile page. */
export function AdminProfilePage() {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const user = auth?.user || {};
  const fullName = user.full_name || user.name || 'Admin Operator';
  const email = user.email || 'admin@eventhub.local';
  const avatarInitials = initials(fullName) || 'AD';

  const handleLogout = () => {
    if (auth?.logout) auth.logout();
    else clearSession();
    navigate('/', { replace: true });
  };

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <PageHeader title="Profile" />

      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Avatar initials={avatarInitials} size={60} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <SectionTitle className="truncate">{fullName}</SectionTitle>
              <Badge tone="ok">Administrator</Badge>
            </div>
            <Muted size={14} className="truncate mt-0.5">
              {email}
            </Muted>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Button as={Link} to="/" variant="ghost" className="no-underline">
            View storefront
          </Button>
          <Button variant="danger" onClick={handleLogout}>
            Log out
          </Button>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <SectionTitle>Account details</SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-0 border-t border-solid border-line-soft">
          <div>
            <Muted size={12}>Display name</Muted>
            <div className="text-14 font-semibold text-ink mt-1">{fullName}</div>
          </div>
          <div>
            <Muted size={12}>Email address</Muted>
            <div className="text-14 font-semibold text-ink mt-1">{email}</div>
          </div>
          <div>
            <Muted size={12}>Role</Muted>
            <div className="text-14 font-semibold text-ink mt-1">Staff Administrator</div>
          </div>
          <div>
            <Muted size={12}>Session</Muted>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
              <span className="text-14 font-semibold text-ink">Active</span>
            </div>
          </div>
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <SectionTitle>Quick access</SectionTitle>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <Button as={Link} to="/admin/events" variant="ghost" className="no-underline">
            Manage events
          </Button>
          <Button as={Link} to="/admin/check-in" variant="ghost" className="no-underline">
            Gate check-in
          </Button>
          <Button as={Link} to="/admin/settings" variant="ghost" className="no-underline">
            Settings
          </Button>
          <Button as={Link} to="/admin/help" variant="ghost" className="no-underline">
            Help center
          </Button>
        </div>
      </Card>
    </div>
  );
}
