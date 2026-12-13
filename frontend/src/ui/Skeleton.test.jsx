import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import tailwindConfig from '../../tailwind.config.js';
import { Skeleton, SkeletonGroup, SkeletonText } from './Skeleton.jsx';

describe('Skeleton', () => {
  it('applies pulse animation with motion-reduce off-switch and hides from assistive tech', () => {
    const { container } = render(<Skeleton className="h-4 w-24 rounded-6" />);
    const el = container.firstChild;
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el.className).toContain('animate-skeleton-pulse');
    expect(el.className).toContain('motion-reduce:animate-none');
    expect(el.className).toContain('bg-line');
    expect(el.className).toContain('h-4');
    expect(el.className).toContain('rounded-6');
  });

  it('SkeletonGroup exposes role=status, aria-busy, and screen-reader label', () => {
    render(
      <SkeletonGroup label="Loading events">
        <Skeleton className="h-4 w-20" />
      </SkeletonGroup>
    );
    const group = screen.getByRole('status');
    expect(group).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Loading events')).toHaveClass('sr-only');
  });

  it('SkeletonText cycles deterministic widths 100%, 85%, 60%', () => {
    const { container } = render(<SkeletonText lines={4} />);
    const bars = container.querySelectorAll('[aria-hidden="true"]');
    expect(bars).toHaveLength(4);
    expect(bars[0].className).toContain('w-full');
    expect(bars[1].className).toContain('w-5/6');
    expect(bars[2].className).toContain('w-3/5');
    expect(bars[3].className).toContain('w-full');
  });

  it('tailwind defines skeleton-pulse keyframes without gradients', () => {
    const { keyframes, animation } = tailwindConfig.theme.extend;
    expect(keyframes['skeleton-pulse']).toEqual({
      '0%, 100%': { opacity: '1' },
      '50%': { opacity: '0.5' },
    });
    expect(animation['skeleton-pulse']).toContain('1.4s');
  });
});
