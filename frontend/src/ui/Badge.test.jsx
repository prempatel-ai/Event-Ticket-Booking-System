import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Badge } from './Badge.jsx';

describe('Badge', () => {
  test('badge tones map to the design colors', () => {
    const cases = [
      ['ok', 'bg-success-soft', 'text-success-ink'],
      ['no', 'bg-danger-soft', 'text-danger-ink'],
      ['wa', 'bg-warning-soft', 'text-warning-ink'],
      ['ps', 'bg-chip', 'text-badge-ink'],
      ['brand', 'bg-brand-soft', 'text-brand-ink'],
    ];
    for (const [tone, bg, text] of cases) {
      const { unmount } = render(<Badge tone={tone}>{tone}</Badge>);
      const el = screen.getByText(tone);
      expect(el.className).toContain(bg);
      expect(el.className).toContain(text);
      unmount();
    }
  });
});
