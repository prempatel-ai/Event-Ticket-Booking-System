import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Table, Td, Th, Thead, Tr } from './Table.jsx';

describe('Table', () => {
  test('renders semantic table parts, visually hidden caption, and th scope col', () => {
    render(
      <Table caption="Events list">
        <Thead>
          <Tr>
            <Th>Event</Th>
            <Th>Price</Th>
          </Tr>
        </Thead>
        <tbody>
          <Tr>
            <Td>Rock Night</Td>
            <Td>1200</Td>
          </Tr>
        </tbody>
      </Table>
    );
    expect(screen.getByRole('table', { name: 'Events list' })).toBeInTheDocument();
    const caption = document.querySelector('caption');
    expect(caption).toHaveClass('sr-only');
    for (const th of screen.getAllByRole('columnheader')) {
      expect(th).toHaveAttribute('scope', 'col');
    }
    expect(screen.getByRole('cell', { name: 'Rock Night' })).toBeInTheDocument();
  });
});
