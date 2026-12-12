import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Drawer } from './Drawer.jsx';

describe('Drawer', () => {
  test('applies right drawer positioning and shadow classes', () => {
    render(
      <Drawer open onClose={() => {}} titleId="d-title">
        <h2 id="d-title">Edit event</h2>
      </Drawer>
    );
    const dialog = screen.getByRole('dialog', { name: 'Edit event' });
    expect(dialog.className).toContain('right-0');
    expect(dialog.className).toContain('w-drawer');
    expect(dialog.className).toContain('shadow-drawer');
  });
});
