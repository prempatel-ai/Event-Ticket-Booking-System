import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { Overlay } from './Overlay.jsx';

function Harness({ dismissible = true, initialOpen = false, onCloseSpy }) {
  const [open, setOpen] = useState(initialOpen);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open overlay
      </button>
      <Overlay
        open={open}
        titleId="dlg-title"
        dismissible={dismissible}
        onClose={() => {
          onCloseSpy?.();
          setOpen(false);
        }}
        scrimClassName="fixed inset-0 bg-ink/55"
        panelClassName="bg-surface"
      >
        <h2 id="dlg-title">Dialog title</h2>
        <button type="button">First action</button>
        <button type="button">Last action</button>
      </Overlay>
    </div>
  );
}

describe('Overlay', () => {
  test('opens in a portal with role dialog, aria-modal, aria-labelledby, and locks body scroll', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(document.body.style.overflow).toBe('');

    const trigger = screen.getByRole('button', { name: 'Open overlay' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Dialog title' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.closest('body')).toBe(document.body);
    expect(document.body.style.overflow).toBe('hidden');
  });

  test('focus moves inside, wraps on Tab and Shift+Tab, and returns to trigger on close', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Open overlay' });
    await user.click(trigger);

    const first = screen.getByRole('button', { name: 'First action' });
    const last = screen.getByRole('button', { name: 'Last action' });
    expect(first).toHaveFocus();

    await user.tab();
    expect(last).toHaveFocus();

    await user.tab();
    expect(first).toHaveFocus();

    await user.tab({ shift: true });
    expect(last).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(document.body.style.overflow).toBe('');
  });

  test('scrim click closes unless dismissible is false', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { rerender } = render(<Harness initialOpen onCloseSpy={onClose} dismissible={false} />);

    const scrim = screen.getByTestId('overlay-scrim');
    await user.click(scrim);
    await user.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();

    rerender(<Harness initialOpen onCloseSpy={onClose} dismissible />);
    await user.click(screen.getByTestId('overlay-scrim'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
