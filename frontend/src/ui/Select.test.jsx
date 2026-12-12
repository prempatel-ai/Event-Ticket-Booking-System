import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { Select } from './Select.jsx';

describe('Select', () => {
  test('renders options and forwards ref', async () => {
    const user = userEvent.setup();
    const ref = createRef();
    render(
      <Select
        ref={ref}
        aria-label="Category"
        options={[
          { value: 'concert', label: 'Concert' },
          { value: 'comedy', label: 'Comedy' },
        ]}
      />
    );
    const select = screen.getByLabelText('Category');
    expect(ref.current).toBe(select);
    expect(screen.getByRole('option', { name: 'Concert' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Comedy' })).toBeInTheDocument();
    await user.selectOptions(select, 'comedy');
    expect(select).toHaveValue('comedy');
  });
});
