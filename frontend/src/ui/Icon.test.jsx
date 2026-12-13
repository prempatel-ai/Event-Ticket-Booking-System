import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import extracted from '../design/extracted.json';
import { APP_ICONS } from './appIcons.js';
import { Icon } from './Icon.jsx';
import { ICONS } from './icons.js';

describe('Icon and ICONS registry', () => {
  test('registry contains every extracted icon', () => {
    const extractedSet = new Set(extracted.icons24.map((entry) => entry.svg));
    const registrySet = new Set(Object.values(ICONS));
    expect(registrySet.size).toBe(extractedSet.size);
    for (const svg of extractedSet) {
      expect(registrySet.has(svg)).toBe(true);
    }
    for (const svg of registrySet) {
      expect(extractedSet.has(svg)).toBe(true);
    }
  });

  test('icon renders default size 20 and attributes', () => {
    const { container } = render(<Icon name="grid" />);
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute('width', '20');
    expect(svg).toHaveAttribute('height', '20');
    expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
    expect(svg).toHaveAttribute('fill', 'none');
    expect(svg).toHaveAttribute('stroke', 'currentColor');
    expect(svg).toHaveAttribute('stroke-width', '1.8');
    expect(svg).toHaveAttribute('stroke-linecap', 'round');
    expect(svg).toHaveAttribute('stroke-linejoin', 'round');
  });

  test('icon size prop overrides width and height', () => {
    const { container } = render(<Icon name="bell" size={22} />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('width', '22');
    expect(svg).toHaveAttribute('height', '22');
  });

  test('icon is decorative by default', () => {
    const { container } = render(<Icon name="search" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).not.toHaveAttribute('role');
  });

  test('icon with label is an accessible image', () => {
    render(<Icon name="bell" label="Notifications" />);
    const img = screen.getByRole('img', { name: 'Notifications' });
    expect(img).not.toHaveAttribute('aria-hidden');
  });

  test('unknown icon name throws', () => {
    expect(() => render(<Icon name="not-a-real-icon" />)).toThrow(/unknown icon/i);
  });

  test('icon inherits currentColor', () => {
    const { container } = render(<Icon name="check" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('stroke', 'currentColor');
  });

  test('appIcons follow the 24x24 icon spec and do not collide with design icons', () => {
    for (const key of Object.keys(APP_ICONS)) {
      expect(Object.hasOwn(ICONS, key)).toBe(false);
      const { container } = render(<Icon name={key} />);
      const svg = container.querySelector('svg');
      expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
      expect(svg).toHaveAttribute('stroke', 'currentColor');
      expect(svg).toHaveAttribute('stroke-width', '1.8');
      expect(svg.querySelectorAll('path').length).toBeGreaterThanOrEqual(1);
    }
  });
});
