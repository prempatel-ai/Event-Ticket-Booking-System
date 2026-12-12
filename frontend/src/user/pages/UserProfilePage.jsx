import { useEffect, useState } from 'react';
import { useAsync } from '../../lib/useAsync.js';
import { Button, Card, Input, Muted, Select, useToast } from '../../ui/index.js';
import { userApi } from '../api/userApi.js';
import { UserLayout } from '../layout/UserLayout.jsx';

/** User profile page matching UProfile.dc.html. */
export function UserProfilePage() {
  const { showToast } = useToast();
  const { data: profile } = useAsync(() => userApi.profile.get(), []);
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: 'Pune' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) setForm(profile);
  }, [profile]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await userApi.profile.update(form);
      showToast({ message: 'Profile updated' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <UserLayout city={form.city || 'Pune'}>
      <div className="mx-auto max-w-[640px]">
        <h1 className="m-0 mb-5 text-24 font-semibold tracking-tight-04 text-ink">Profile</h1>
        <Card>
          <div className="flex items-center gap-4 border-b border-solid border-line-soft pb-5">
            <span className="grid h-14 w-14 place-items-center rounded-full border border-solid border-field bg-canvas-alt text-18 font-bold text-ink">
              {profile?.initials || 'AK'}
            </span>
            <div>
              <b className="text-18 text-ink">{form.name || 'Asha Kapoor'}</b>
              <Muted size={13}>{form.email}</Muted>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
            <div>
              <label htmlFor="profile-name" className="m-0 mb-1.5 block text-13 font-bold text-ink">
                Full name
              </label>
              <Input
                id="profile-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="m-0 mb-1.5 block text-13 font-bold text-ink"
              >
                Email
              </label>
              <Input
                id="profile-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="m-0 mb-1.5 block text-13 font-bold text-ink"
              >
                Phone
              </label>
              <Input
                id="profile-phone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>

            <div>
              <label htmlFor="profile-city" className="m-0 mb-1.5 block text-13 font-bold text-ink">
                Default city
              </label>
              <Select
                id="profile-city"
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              >
                <option value="Pune">Pune</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi">Delhi</option>
                <option value="Kolkata">Kolkata</option>
              </Select>
            </div>

            <div className="mt-2 flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save changes'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </UserLayout>
  );
}
