import { describe, expect, test } from 'vitest';
import { ApiError } from './ApiError.js';

describe('ApiError', () => {
  test('exposes envelope fields and is an Error instance', () => {
    const err = new ApiError(400, 'validation_error', 'Invalid input', {
      name: ['Name is required.'],
    });
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.code).toBe('validation_error');
    expect(err.message).toBe('Invalid input');
    expect(err.fields).toEqual({ name: ['Name is required.'] });
  });
});
