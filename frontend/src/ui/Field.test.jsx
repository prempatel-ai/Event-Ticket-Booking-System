import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Field } from './Field.jsx';
import { Input } from './Input.jsx';

describe('Field', () => {
  test('label is associated with control', () => {
    render(
      <Field label="Event name" htmlFor="event-name">
        <Input />
      </Field>
    );
    expect(screen.getByLabelText('Event name')).toHaveAttribute('id', 'event-name');
  });

  test('hint and error are linked with aria-describedby', () => {
    render(
      <Field label="Venue" htmlFor="venue" hint="City and hall" error="Venue is required">
        <Input />
      </Field>
    );
    const input = screen.getByLabelText('Venue');
    const describedBy = input.getAttribute('aria-describedby');
    expect(describedBy).toContain('venue-hint');
    expect(describedBy).toContain('venue-error');
    expect(screen.getByText('City and hall')).toHaveAttribute('id', 'venue-hint');
    expect(screen.getByText('Venue is required')).toHaveAttribute('id', 'venue-error');
  });

  test('error sets aria-invalid', () => {
    render(
      <Field label="Price" htmlFor="price" error="Must be positive">
        <Input />
      </Field>
    );
    expect(screen.getByLabelText('Price')).toHaveAttribute('aria-invalid', 'true');
  });
});
