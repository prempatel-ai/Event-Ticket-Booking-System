import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { SidebarProvider } from '../lib/sidebarContext.jsx';
import { SidebarTrigger } from './SidebarTrigger.jsx';

describe('SidebarTrigger', () => {
  test('toggles sidebar expanded state on click and Ctrl+B', async () => {
    const user = userEvent.setup();
    render(
      <SidebarProvider defaultOpen>
        <SidebarTrigger />
      </SidebarProvider>
    );
    const btn = screen.getByRole('button', { name: 'Toggle sidebar' });
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    await user.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard('{Control>}b{/Control}');
    expect(btn).toHaveAttribute('aria-expanded', 'true');
  });
});
