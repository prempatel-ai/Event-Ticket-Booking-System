import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { AvatarDropdown } from './AvatarDropdown.jsx';

describe('AvatarDropdown', () => {
  test('opens account menu on avatar click and closes on Escape', async () => {
    const user = userEvent.setup();
    render(
      <AvatarDropdown user={{ name: 'Alex Morgan', initials: 'AM' }}>
        <div role="menuitem">Profile</div>
      </AvatarDropdown>
    );
    const trigger = screen.getByRole('button', { name: 'Alex Morgan' });
    await user.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Profile' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
