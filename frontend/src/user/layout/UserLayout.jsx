import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/httpClient.js';
import { avatarItemClasses } from '../../lib/cx.js';
import { AccountIcon, AvatarDropdown, Icon } from '../../ui/index.js';
import { CityPickerModal } from '../components/CityPickerModal.jsx';

export const USER_CATEGORIES = [
  { id: '', label: 'All events' },
  { id: 'movie', label: 'Movie' },
  { id: 'concert', label: 'Concert' },
  { id: 'comedy', label: 'Comedy' },
  { id: 'theatre', label: 'Theatre' },
  { id: 'sports', label: 'Sports' },
  { id: 'conference', label: 'Conference' },
];

const MENU_ITEMS = [
  { id: 'profile', label: 'Profile', icon: 'profile' },
  { id: 'bookings', label: 'My Bookings', icon: 'settings' },
  { id: 'help', label: 'Help center', icon: 'help' },
  { id: 'sep', isSeparator: true },
  { id: 'logout', label: 'Log out', icon: 'logout', danger: true },
];

/** Shared topbar + optional category nav shell for user-facing pages. */
export function UserLayout({
  children,
  search = '',
  onSearchChange,
  category = '',
  onCategoryChange,
  city = 'All cities',
  onCityChange,
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [cityOpen, setCityOpen] = useState(false);
  const [hov, setHov] = useState('profile');

  function handleMenuPick(id) {
    if (id === 'profile') navigate('/profile');
    if (id === 'bookings') navigate('/bookings');
    if (id === 'logout') {
      authApi.logout();
      navigate('/login');
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-solid border-line bg-surface">
        <div className="mx-auto max-w-[1280px] px-4 md:px-6">
          <div className="flex h-[72px] items-center gap-4 md:gap-6">
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2.5 text-19 font-semibold text-ink no-underline"
            >
              <span className="grid h-[34px] w-[34px] place-items-center rounded-9 bg-ink text-13 font-bold text-surface">
                EH
              </span>
              <span>EventHub</span>
            </Link>

            {onSearchChange && (
              <div className="hidden h-11 max-w-[560px] flex-1 items-center gap-2.5 rounded-10 border border-solid border-field bg-surface px-3.5 focus-within:border-brand md:flex">
                <Icon name="search" size={18} className="shrink-0 text-subtle" />
                <input
                  aria-label="Search events"
                  placeholder="Search events, venues or artists"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full border-0 bg-transparent font-sans text-14 font-medium text-ink outline-none placeholder:text-subtle"
                />
              </div>
            )}

            <div className="ml-auto flex items-center gap-3 md:gap-5">
              {onCityChange ? (
                <button
                  type="button"
                  aria-label="City"
                  onClick={() => setCityOpen(true)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-8 border-0 bg-transparent px-2 text-14 font-semibold text-ink-2 hover:bg-canvas-alt hover:text-ink"
                >
                  <span>{city}</span>
                  <span className="text-11 text-muted">▾</span>
                </button>
              ) : (
                <span className="hidden items-center gap-1.5 text-14 font-semibold text-ink-2 sm:inline-flex">
                  {city}
                </span>
              )}
              <Link
                to="/bookings"
                className={
                  pathname === '/bookings'
                    ? 'text-14 font-bold text-brand-ink no-underline'
                    : 'text-14 font-semibold text-ink-2 no-underline hover:text-ink'
                }
              >
                My Bookings
              </Link>
              <AvatarDropdown user={{ name: 'Asha Kapoor', initials: 'AK' }} count={MENU_ITEMS.length}>
                {MENU_ITEMS.map((it) =>
                  it.isSeparator ? (
                    <div key={it.id} className="mx-2 my-1.5 h-px bg-line-soft" />
                  ) : (
                    <div
                      key={it.id}
                      role="menuitem"
                      tabIndex={0}
                      onMouseEnter={() => setHov(it.id)}
                      onClick={() => handleMenuPick(it.id)}
                      onKeyDown={(e) => e.key === 'Enter' && handleMenuPick(it.id)}
                      className={avatarItemClasses(it.danger, hov === it.id)}
                    >
                      <span className="flex items-center gap-2.5">
                        <AccountIcon name={it.icon} />
                        <span>{it.label}</span>
                      </span>
                    </div>
                  )
                )}
              </AvatarDropdown>
            </div>
          </div>

          {onCategoryChange && (
            <nav
              aria-label="Categories"
              className="flex gap-6 overflow-x-auto overflow-y-hidden border-0 border-t border-solid border-line-soft md:gap-8 md:overflow-visible"
            >
              {USER_CATEGORIES.map((c) => {
                const active = category === c.id;
                return (
                  <button
                    key={c.id || 'all'}
                    type="button"
                    onClick={() => onCategoryChange(c.id)}
                    className={
                      active
                        ? '-mb-px flex h-[52px] shrink-0 cursor-pointer items-center border-0 border-b-2 border-solid border-brand bg-transparent px-0 text-14 font-semibold text-ink'
                        : '-mb-px flex h-[52px] shrink-0 cursor-pointer items-center border-0 border-b-2 border-solid border-transparent bg-transparent px-0 text-14 font-semibold text-muted hover:text-ink'
                    }
                  >
                    {c.label}
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 py-6 md:px-6">{children}</main>
      {onCityChange && (
        <CityPickerModal
          open={cityOpen}
          city={city}
          onSelect={onCityChange}
          onClose={() => setCityOpen(false)}
        />
      )}
    </div>
  );
}
