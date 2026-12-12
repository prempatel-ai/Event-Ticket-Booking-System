import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { Button } from './Button.jsx';

describe('Button', () => {
  test('renders a button with type button by default', () => {
    render(<Button>Save</Button>);
    const btn = screen.getByRole('button', { name: 'Save' });
    expect(btn).toHaveAttribute('type', 'button');
  });

  test('primary and ghost variants apply token classes', () => {
    const { rerender } = render(<Button>Primary</Button>);
    let btn = screen.getByRole('button', { name: 'Primary' });
    expect(btn.className).toContain('bg-brand');
    expect(btn.className).toContain('text-surface');
    expect(btn.className).toContain('shadow-nav');
    expect(btn.className).not.toContain('shadow-brand');

    rerender(<Button variant="ghost">Ghost</Button>);
    btn = screen.getByRole('button', { name: 'Ghost' });
    expect(btn.className).toContain('bg-surface');
    expect(btn.className).toContain('text-ink');
    expect(btn.className).toContain('border-field');
    expect(btn.className).toContain('shadow-none');
  });

  test('iconOnly is 44 square and warns in dev without an accessible name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { rerender } = render(<Button iconOnly icon="close" />);
    expect(warn).toHaveBeenCalled();
    warn.mockClear();

    rerender(<Button iconOnly icon="close" aria-label="Close" />);
    expect(warn).not.toHaveBeenCalled();
    const btn = screen.getByRole('button', { name: 'Close' });
    expect(btn.className).toContain('w-control');
    expect(btn.className).toContain('h-control');
    expect(btn.className).toContain('px-0');
    warn.mockRestore();
  });

  test('fullWidth adds w-full class', () => {
    render(<Button fullWidth>Submit</Button>);
    expect(screen.getByRole('button', { name: 'Submit' }).className).toContain('w-full');
  });

  test('loading disables clicks and keeps padding width classes', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Publishing
      </Button>
    );
    const btn = screen.getByRole('button', { name: /Publishing/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
    expect(btn.className).toContain('px-5.5');
    await user.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  test('disabled blocks onClick', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Previous
      </Button>
    );
    const btn = screen.getByRole('button', { name: 'Previous' });
    expect(btn).toBeDisabled();
    expect(btn.className).toContain('bg-chip');
    expect(btn.className).toContain('text-subtle');
    await user.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  test('as prop renders a link element', () => {
    render(
      <Button as="a" href="/admin/check-in">
        Open gate check-in
      </Button>
    );
    const link = screen.getByRole('link', { name: 'Open gate check-in' });
    expect(link).toHaveAttribute('href', '/admin/check-in');
    expect(link.className).toContain('bg-brand');
  });

  test('forwards ref and rest props', () => {
    const ref = createRef();
    render(
      <Button ref={ref} data-testid="cta">
        Action
      </Button>
    );
    expect(ref.current).toBe(screen.getByTestId('cta'));
  });

  test('className cannot override variant color, radius, or shadow classes', () => {
    render(<Button className="mt-4 bg-danger rounded-none shadow-none text-chip">Publish</Button>);
    const btn = screen.getByRole('button', { name: 'Publish' });
    expect(btn.className).toContain('mt-4');
    expect(btn.className).toContain('bg-brand');
    expect(btn.className).toContain('rounded-10');
    expect(btn.className).not.toContain('bg-danger');
    expect(btn.className).not.toContain('rounded-none');
    expect(btn.className).not.toContain('shadow-none');
  });
});
