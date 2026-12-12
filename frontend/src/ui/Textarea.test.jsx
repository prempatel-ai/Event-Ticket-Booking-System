import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Textarea } from './Textarea.jsx';

describe('Textarea', () => {
  test('renders rows, applies design padding, and forwards ref', () => {
    const ref = createRef();
    render(<Textarea ref={ref} aria-label="Description" rows={4} />);
    const area = screen.getByLabelText('Description');
    expect(ref.current).toBe(area);
    expect(area).toHaveAttribute('rows', '4');
    expect(area.className).toContain('p-3');
    expect(area.className).toContain('resize-y');
  });
});
