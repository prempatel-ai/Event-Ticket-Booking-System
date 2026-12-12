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

  test('defaults to w-full unless an explicit w-* width class is provided', () => {
    render(
      <>
        <Select aria-label="Full" options={[{ value: 'a', label: 'A' }]} />
        <Select aria-label="Fixed" options={[{ value: 'a', label: 'A' }]} className="w-44" />
      </>
    );
    const fullClasses = screen.getByLabelText('Full').className.split(/\s+/);
    const fixedClasses = screen.getByLabelText('Fixed').className.split(/\s+/);
    expect(fullClasses).toContain('w-full');
    expect(fixedClasses).toContain('w-44');
    expect(fixedClasses).not.toContain('w-full');
  });
});
