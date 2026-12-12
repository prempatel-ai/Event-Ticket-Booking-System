import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Modal } from './Modal.jsx';

describe('Modal', () => {
  test('applies centered modal panel and shadow classes', () => {
    render(
      <Modal open onClose={() => {}} titleId="m-title">
        <h2 id="m-title">Valid ticket</h2>
      </Modal>
    );
    const dialog = screen.getByRole('dialog', { name: 'Valid ticket' });
    expect(dialog.className).toContain('rounded-16');
    expect(dialog.className).toContain('shadow-modal');
    expect(dialog.className).toContain('w-modal');
  });
});
