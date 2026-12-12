import { describe, expect, test } from 'vitest';
import { cx, layoutClass } from './cx.js';

describe('cx and layoutClass', () => {
  test('joins truthy strings and skips falsy values', () => {
    const flag = false;
    expect(cx('a', false, null, undefined, '', 'b', ['c', flag && 'd'])).toBe('a b c');
  });

  test('layoutClass keeps spacing/flex classes and strips restyling tokens', () => {
    expect(layoutClass('mt-4 flex-1 bg-danger text-chip rounded-none shadow-none')).toBe(
      'mt-4 flex-1'
    );
  });
});
