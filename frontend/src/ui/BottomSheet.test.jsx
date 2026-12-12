import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { BottomSheet } from './BottomSheet.jsx';

describe('BottomSheet', () => {
  test('applies bottom sheet positioning and radius classes', () => {
    render(
      <BottomSheet open onClose={() => {}} titleId="b-title">
        <h2 id="b-title">Edit event</h2>
      </BottomSheet>
    );
    const dialog = screen.getByRole('dialog', { name: 'Edit event' });
    expect(dialog.className).toContain('bottom-0');
    expect(dialog.className).toContain('rounded-sheet');
    expect(dialog.className).toContain('top-[56px]');
  });
});
