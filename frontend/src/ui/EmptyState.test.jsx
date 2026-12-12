import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { EmptyState } from './EmptyState.jsx';

describe('EmptyState', () => {
  test('renders message and optional action', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(
      <EmptyState
        message="No events match your filters."
        actionLabel="Clear filters"
        onAction={onAction}
      />
    );
    expect(screen.getByText('No events match your filters.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
