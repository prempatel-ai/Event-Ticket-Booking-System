import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../auth/AuthContext.js';
import { clearSession } from '../../auth/sessionStorage.js';
import { initials } from '../../lib/format.js';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { Avatar, Badge, Button, Card, Muted, SectionTitle } from '../../ui/index.js';

/** Admin account profile page showing current operator session and role details. */
export function AdminProfilePage() {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const user = auth?.user || {};
  const fullName = user.full_name || user.name || 'Admin Operator';
  const email = user.email || 'admin@eventhub.local';
  const roleLabel = user.is_staff ? 'Administrator' : 'Operator';

  const handleLogout = () => {
    if (auth?.logout) auth.logout();
    else clearSession();
    navigate('/', { replace: true });
  };

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <PageHeader
        title="Profile"
        actions={
          <Button as={Link} to="/admin/settings" variant="outline" className="no-underline">
            Workspace settings
          </Button>
        }
      />

      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Avatar initials={initials(fullName) || 'AD'} size={56} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <SectionTitle className="truncate">{fullName}</SectionTitle>
              <Badge tone="ok">{roleLabel}</Badge>
            </div>
            <Muted size={14} className="truncate mt-0.5">
              {email}
            </Muted>
          </div>
        </div>
        <Button variant="outline" onClick={handleLogout} className="shrink-0">
          Log out
        </Button>
      </Card>

      <Card className="flex flex-col gap-4">
        <SectionTitle>Account details</SectionTitle>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-0 border-t border-solid border-line-soft">
          <div>
            <Muted size={12}>Full name</Muted>
            <div className="text-14 font-medium text-ink mt-1">{fullName}</div>
          </div>
          <div>
            <Muted size={12}>Email address</Muted>
            <div className="text-14 font-medium text-ink mt-1">{email}</div>
          </div>
          <div>
            <Muted size={12}>Access level</Muted>
            <div className="text-14 font-medium text-ink mt-1">Staff · Full operations console</div>
          </div>
          <div>
            <Muted size={12}>Permissions</Muted>
            <div className="text-14 font-medium text-ink mt-1">
              Events, Bookings, Gate check-in, Notifications
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
