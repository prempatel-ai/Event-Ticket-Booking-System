import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import * as uiExports from '../ui/index.js';

const SRC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walkFiles(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, results);
    else results.push(full);
  }
  return results;
}

const rel = (p) => path.relative(SRC_DIR, p).replace(/\\/g, '/');
const isTest = (p) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(p) || rel(p).startsWith('test/');
const allSrcFiles = () => walkFiles(SRC_DIR).filter((p) => !isTest(p));
const nonTestJsx = () => allSrcFiles().filter((p) => p.endsWith('.jsx'));

describe('frontend design and code guardrails', () => {
  test('no hex or rgb colors outside tokens and extracted files', () => {
    const allowed = new Set(['design/tokens.js', 'design/extracted.json']);
    const colorRe = /#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(/;
    for (const file of allSrcFiles()) {
      if (allowed.has(rel(file))) continue;
      const text = fs.readFileSync(file, 'utf8');
      expect(colorRe.test(text), `Color literal found in ${rel(file)}`).toBe(false);
    }
  });

  test('no arbitrary tailwind values for color, shadow, radius, or font size', () => {
    const badRe = /\b(?:bg|text|border|shadow|rounded)-\[(?:#|rgb|rgba|\d+px)/;
    for (const file of allSrcFiles()) {
      const text = fs.readFileSync(file, 'utf8');
      expect(badRe.test(text), `Arbitrary token class in ${rel(file)}`).toBe(false);
    }
  });

  test('arbitrary dimension values only inside ui and layout folders', () => {
    const arbRe = /\b[a-z:-]+-\[[^\]]+\]/g;
    for (const file of allSrcFiles()) {
      const r = rel(file);
      if (r.startsWith('ui/') || r.startsWith('admin/layout/') || r === 'design/tokens.js')
        continue;
      const text = fs.readFileSync(file, 'utf8');
      expect(text.match(arbRe) || [], `Arbitrary bracket utility in ${r}`).toEqual([]);
    }
  });

  test('no raw button, input, select, textarea, svg, or table elements outside ui folder', () => {
    const rawTagRe = /<(button|input|select|textarea|svg|table)\b/;
    for (const file of nonTestJsx()) {
      const r = rel(file);
      if (r.startsWith('ui/')) continue;
      const text = fs.readFileSync(file, 'utf8');
      expect(rawTagRe.test(text), `Raw HTML control tag in ${r}`).toBe(false);
    }
  });

  test('no inline style props except dynamic numeric dimensions', () => {
    const allow = new Set(['width', 'height', 'left', 'top', 'transform']);
    for (const file of nonTestJsx()) {
      const text = fs.readFileSync(file, 'utf8');
      for (const m of text.matchAll(/style=\{\{([^}]+)\}\}/g)) {
        const keys = m[1]
          .split(',')
          .map((part) => part.split(':')[0]?.trim())
          .filter(Boolean);
        for (const k of keys) {
          expect(allow.has(k), `Disallowed inline style key "${k}" in ${rel(file)}`).toBe(true);
        }
      }
    }
  });

  test('no dangerouslySetInnerHTML', () => {
    for (const file of allSrcFiles()) {
      const text = fs.readFileSync(file, 'utf8');
      expect(text.includes('dangerouslySetInnerHTML'), `Found in ${rel(file)}`).toBe(false);
    }
  });

  test('no emoji characters in source', () => {
    const emojiRe = /\p{Extended_Pictographic}/u;
    for (const file of allSrcFiles()) {
      const text = fs.readFileSync(file, 'utf8');
      expect(emojiRe.test(text), `Emoji found in ${rel(file)}`).toBe(false);
    }
  });

  test('no gradients or blur effects', () => {
    const slopRe = /\b(?:bg-gradient|from-|via-|to-|backdrop-blur|blur-)/;
    for (const file of allSrcFiles()) {
      const text = fs.readFileSync(file, 'utf8');
      expect(slopRe.test(text), `Gradient/blur class in ${rel(file)}`).toBe(false);
    }
  });

  test('no duplicate long class strings across files', () => {
    const seen = new Map();
    for (const file of nonTestJsx()) {
      const text = fs.readFileSync(file, 'utf8');
      for (const m of text.matchAll(/(?:className=|const [A-Z_]+ =\s*)'([^']{40,})'/g)) {
        const cls = m[1].replace(/\s+/g, ' ').trim();
        if (seen.has(cls)) {
          throw new Error(
            `Duplicate long class string in ${rel(file)} and ${seen.get(cls)}: ${cls}`
          );
        }
        seen.set(cls, rel(file));
      }
    }
  });

  test('component and page files are short', () => {
    for (const file of nonTestJsx()) {
      const lines = fs.readFileSync(file, 'utf8').trimEnd().split('\n').length;
      const limit = rel(file).startsWith('ui/') ? 60 : 120;
      expect(lines, `${rel(file)} is ${lines} lines (limit ${limit})`).toBeLessThanOrEqual(limit);
    }
  });

  test('every ui component has a test file and jsdoc', () => {
    const uiFiles = nonTestJsx().filter((p) => rel(p).startsWith('ui/'));
    for (const file of uiFiles) {
      const testFile = file.replace(/\.jsx$/, '.test.jsx');
      expect(fs.existsSync(testFile), `Missing test file for ${rel(file)}`).toBe(true);
      const text = fs.readFileSync(file, 'utf8');
      expect(text.includes('/**'), `Missing JSDoc in ${rel(file)}`).toBe(true);
    }
  });

  test('ui index exports every component', () => {
    const uiFiles = nonTestJsx().filter((p) => rel(p).startsWith('ui/'));
    for (const file of uiFiles) {
      const base = path.basename(file, '.jsx');
      if (base === 'Heading') {
        expect(uiExports.PageTitle).toBeDefined();
        expect(uiExports.SectionTitle).toBeDefined();
      } else {
        expect(uiExports[base], `Missing export ${base} in src/ui/index.js`).toBeDefined();
      }
    }
  });

  test('no green dot indicators', () => {
    expect(uiExports.LiveDot).toBeUndefined();
    for (const file of allSrcFiles()) {
      const text = fs.readFileSync(file, 'utf8');
      expect(text.includes('●'), `Green dot glyph "●" found in ${rel(file)}`).toBe(false);
    }
  });

  test('live token is not used by components', () => {
    const liveClassRe = /\b(?:text|bg|border)-live\b/;
    for (const file of allSrcFiles()) {
      const text = fs.readFileSync(file, 'utf8');
      expect(liveClassRe.test(text), `live token class found in ${rel(file)}`).toBe(false);
    }
  });

  test('user app has no stock photo URLs, gradient classes, shimmer, or backdrop-blur', () => {
    const userFiles = allSrcFiles().filter((p) => rel(p).startsWith('user/'));
    for (const file of userFiles) {
      const text = fs.readFileSync(file, 'utf8');
      expect(/unsplash|pexels|bg-gradient-|animate-shimmer|backdrop-blur/.test(text), `Disallowed pattern in ${rel(file)}`).toBe(false);
    }
  });

  test('no native select elements in user browsing chrome', () => {
    const chromeFiles = allSrcFiles().filter(
      (p) =>
        rel(p).startsWith('user/') &&
        (rel(p).startsWith('user/layout/') || /EventFilters|FilterMenus|FiltersSheet/.test(rel(p)))
    );
    for (const file of chromeFiles) {
      const text = fs.readFileSync(file, 'utf8');
      expect(/<select\b|<Select\b/.test(text), `Native select found in ${rel(file)}`).toBe(false);
    }
  });
});
