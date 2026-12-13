import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { initials } from '../../lib/format.js';
import { Avatar, Badge, Button, Card, PageTitle, SectionTitle } from '../../ui/index.js';
import { UserLayout } from '../layout/UserLayout.jsx';
import { useWishlist } from '../model/useWishlist.js';

/** Protected user profile page displaying account details and quick links. */
export function ProfilePage() {
  const { user, isAdmin, logout } = useAuth();
  const { count: wishlistCount } = useWishlist();
  const navigate = useNavigate();

  return (
    <UserLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <PageTitle className="text-30">Profile</PageTitle>
        <Card className="p-6 rounded-16 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Avatar initials={initials(user?.name || user?.email || 'U')} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="m-0 text-20 font-semibold text-ink truncate">{user?.name || 'Member'}</h2>
                <Badge tone={isAdmin ? 'ok' : 'ps'}>{isAdmin ? 'Admin' : 'Member'}</Badge>
              </div>
              <p className="m-0 mt-0.5 text-14 text-muted truncate">{user?.email}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" icon="logOut" onClick={() => { logout(); navigate('/', { replace: true }); }}>
            Log out
          </Button>
        </Card>
        <Card className="p-6 rounded-16 space-y-4">
          <SectionTitle>Quick access</SectionTitle>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button variant="ghost" className="w-full justify-between min-h-12" onClick={() => navigate('/wishlist')}>
              <span>Saved wishlist</span>
              <span className="text-muted tabular-nums">{wishlistCount}</span>
            </Button>
            <Button variant="ghost" className="w-full justify-between min-h-12" onClick={() => navigate('/bookings')}>
              <span>My bookings</span>
              <span className="text-brand">View</span>
            </Button>
          </div>
        </Card>
      </div>
    </UserLayout>
  );
}
