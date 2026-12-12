import path from 'node:path';
import { fileURLToPath } from 'node:url';
import resolveConfig from 'tailwindcss/resolveConfig';
import { describe, expect, test } from 'vitest';
import tailwindConfig from '../../tailwind.config.js';
import { extractDesignData } from '../../scripts/extract-design.mjs';
import extracted from './extracted.json';
import { tokens } from './tokens.js';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const DESIGN_DIR = path.join(ROOT_DIR, 'UI', 'admin');

function normalizeHex(hex) {
  const upper = hex.toUpperCase();
  if (upper.length === 4) {
    return `#${upper[1]}${upper[1]}${upper[2]}${upper[2]}${upper[3]}${upper[3]}`;
  }
  return upper;
}

describe('design extraction and tokens', () => {
  test('every extracted color exists in tokens', () => {
    const tokenColors = new Set(Object.values(tokens.colors).map(normalizeHex));
    for (const hex of Object.keys(extracted.colors)) {
      expect(tokenColors.has(normalizeHex(hex))).toBe(true);
    }
  });

  test('every extracted font size has a text token', () => {
    const sizes = new Set(Object.values(tokens.fontSize));
    for (const size of Object.keys(extracted.fontSizes)) {
      expect(sizes.has(size)).toBe(true);
    }
  });

  test('every extracted font weight, letter spacing, radius, and shadow has a token', () => {
    const weights = new Set(Object.values(tokens.fontWeight));
    for (const w of Object.keys(extracted.fontWeights)) {
      expect(weights.has(w)).toBe(true);
    }

    const spacings = new Set(Object.values(tokens.letterSpacing).map((v) => parseFloat(v)));
    for (const ls of Object.keys(extracted.letterSpacings)) {
      expect(spacings.has(parseFloat(ls))).toBe(true);
    }

    const radii = new Set(Object.values(tokens.borderRadius));
    for (const r of Object.keys(extracted.borderRadii)) {
      expect(radii.has(r)).toBe(true);
    }

    const normalizeShadow = (s) => s.replace(/\s+/g, ' ').trim();
    const shadows = new Set(Object.values(tokens.boxShadow).map(normalizeShadow));
    for (const sh of Object.keys(extracted.boxShadows)) {
      expect(shadows.has(normalizeShadow(sh))).toBe(true);
    }
  });

  test('tokens contain no color the design does not use', () => {
    const extractedColors = new Set(Object.keys(extracted.colors).map(normalizeHex));
    for (const hex of Object.values(tokens.colors)) {
      expect(extractedColors.has(normalizeHex(hex))).toBe(true);
    }
  });

  test('tailwind config exposes all tokens', () => {
    const resolved = resolveConfig(tailwindConfig);
    for (const [key, val] of Object.entries(tokens.colors)) {
      expect(resolved.theme.colors[key]).toBe(val);
    }
    for (const [key, val] of Object.entries(tokens.fontSize)) {
      expect(resolved.theme.fontSize[key]).toBe(val);
    }
    for (const [key, val] of Object.entries(tokens.borderRadius)) {
      expect(resolved.theme.borderRadius[key]).toBe(val);
    }
    for (const [key, val] of Object.entries(tokens.boxShadow)) {
      expect(resolved.theme.boxShadow[key]).toBe(val);
    }
  });

  test('preflight is disabled', () => {
    expect(tailwindConfig.corePlugins?.preflight).toBe(false);
  });

  test('font family is Inter then sans-serif', () => {
    expect(tailwindConfig.theme.extend.fontFamily.sans).toEqual(['Inter', 'sans-serif']);
  });

  test('font sizes have no line height', () => {
    for (const val of Object.values(tokens.fontSize)) {
      expect(typeof val).toBe('string');
      expect(Array.isArray(val)).toBe(false);
    }
  });

  test('extracted.json is in sync with design files', () => {
    const fresh = extractDesignData(DESIGN_DIR);
    expect(extracted).toEqual(fresh);
  });
});
