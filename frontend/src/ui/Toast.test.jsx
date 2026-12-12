import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ToastProvider, useToast } from './Toast.jsx';

function ToastTrigger() {
  const { showToast } = useToast();
  return (
    <>
      <button
        type="button"
        onClick={() =>
          showToast({
            message: '50 seats added to Tech Summit',
            actionLabel: 'Undo',
            onAction: () => showToast({ message: 'Undone' }),
          })
        }
      >
        Trigger
      </button>
      <button type="button" onClick={() => showToast({ message: 'Second toast' })}>
        Second
      </button>
    </>
  );
}

describe('Toast', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test('auto-dismisses after 6s, pauses on hover, and replaces previous toast', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    );

    fireEvent.click(screen.getByText('Trigger'));
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('50 seats added to Tech Summit');

    fireEvent.mouseEnter(status);
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();

    fireEvent.mouseLeave(status);
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Trigger'));
    fireEvent.click(screen.getByText('Second'));
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Second toast');
  });
});
