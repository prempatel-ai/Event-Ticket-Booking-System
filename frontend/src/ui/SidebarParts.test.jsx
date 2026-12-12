import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { SidebarProvider, useSidebar } from '../lib/sidebarContext.jsx';
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarRail,
} from './SidebarParts.jsx';

function StateReadout() {
  const { state } = useSidebar();
  return <span data-testid="state">{state}</span>;
}

describe('SidebarParts', () => {
  test('renders composable regions and toggles via SidebarRail', async () => {
    const user = userEvent.setup();
    render(
      <SidebarProvider>
        <SidebarHeader>Head</SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Platform</SidebarGroupLabel>
            <SidebarMenu>Menu</SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>Foot</SidebarFooter>
        <SidebarRail />
        <StateReadout />
      </SidebarProvider>
    );
    expect(screen.getByText('Platform')).toBeInTheDocument();
    expect(screen.getByTestId('state')).toHaveTextContent('expanded');
    await user.click(screen.getByRole('button', { name: 'Toggle sidebar rail' }));
    expect(screen.getByTestId('state')).toHaveTextContent('collapsed');
    expect(screen.queryByText('Platform')).not.toBeInTheDocument();
  });
});
