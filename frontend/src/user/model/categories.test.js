import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CATEGORIES } from './eventModel.js';

describe('Category parity with backend', () => {
  it('frontend CATEGORIES matches backend apps/events/constants.py Category choices', () => {
    const constantsPath = path.resolve(process.cwd(), '../backend/apps/events/constants.py');
    const source = fs.readFileSync(constantsPath, 'utf8');
    const blockMatch = source.match(/class Category\(models\.TextChoices\):([\s\S]*?)(?=\r?\nclass )/);
    expect(blockMatch).not.toBeNull();
    const backendValues = [...blockMatch[1].matchAll(/=\s*"([a-z_]+)"\s*,/g)].map((m) => m[1]);
    expect(backendValues.length).toBeGreaterThan(0);
    expect(CATEGORIES.filter((c) => c !== 'all')).toEqual(backendValues);
  });
});
