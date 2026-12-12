import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { Menu } from './Menu.jsx';

describe('Menu', () => {
  test('opens menu, navigates with arrow keys, closes on escape, and restores focus', async () => {
    const user = userEvent.setup();
    const onView = vi.fn();
    const onCopy = vi.fn();
    render(
      <Menu
        label="More actions"
        items={[
          { id: 'view', label: 'View bookings', onSelect: onView },
          { id: 'copy', label: 'Copy event code', onSelect: onCopy },
        ]}
      />
    );

    const trigger = screen.getByRole('button', { name: 'More actions' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    await user.click(trigger);

    const menuItems = screen.getAllByRole('menuitem');
    expect(menuItems).toHaveLength(2);
    await user.keyboard('{ArrowDown}');
    expect(menuItems[1]).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
