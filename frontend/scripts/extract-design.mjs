import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DEFAULT_DESIGN_DIR = path.join(ROOT_DIR, 'UI', 'admin');
const DEFAULT_OUT_FILE = path.join(ROOT_DIR, 'frontend', 'src', 'design', 'extracted.json');

function normalizeHex(hex) {
  const upper = hex.toUpperCase();
  if (upper.length === 4) {
    return `#${upper[1]}${upper[1]}${upper[2]}${upper[2]}${upper[3]}${upper[3]}`;
  }
  return upper;
}

function sortedObject(obj, compareFn) {
  const keys = compareFn ? Object.keys(obj).sort(compareFn) : Object.keys(obj).sort();
  return Object.fromEntries(keys.map((k) => [k, obj[k]]));
}

function increment(map, key) {
  map[key] = (map[key] || 0) + 1;
}

export function extractDesignData(designDir = DEFAULT_DESIGN_DIR) {
  const files = fs
    .readdirSync(designDir)
    .filter((f) => f.endsWith('.dc.html') && !f.startsWith('Artboard-'))
    .sort();

  const colors = {};
  const fontSizes = {};
  const fontWeights = {};
  const letterSpacings = {};
  const borderRadii = {};
  const boxShadows = {};
  const iconMap = new Map();
  const artboards = {};
  const non24Svgs = [];

  for (const file of files) {
    const html = fs.readFileSync(path.join(designDir, file), 'utf8');
    const previewMatch = html.match(/data-props='([^']+)'/);
    if (previewMatch) {
      const parsed = JSON.parse(previewMatch[1]);
      if (parsed.$preview) {
        artboards[file] = { width: parsed.$preview.width, height: parsed.$preview.height };
      }
    }

    for (const m of html.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)) {
      increment(colors, normalizeHex(m[0]));
    }
    for (const m of html.matchAll(/font-size:\s*([0-9.]+px)/g)) {
      increment(fontSizes, m[1]);
    }
    for (const m of html.matchAll(/font:\s*(?:[0-9]+\s+)?([0-9.]+px)/g)) {
      increment(fontSizes, m[1]);
    }
    for (const m of html.matchAll(/font-weight:\s*([0-9]+)/g)) {
      increment(fontWeights, m[1]);
    }
    for (const m of html.matchAll(/font:\s*([0-9]+)\s+[0-9.]+px/g)) {
      increment(fontWeights, m[1]);
    }
    for (const m of html.matchAll(/letter-spacing:\s*([^;}"']+)/g)) {
      increment(letterSpacings, m[1].trim());
    }
    for (const m of html.matchAll(/border-radius:\s*([^;}"']+)/g)) {
      increment(borderRadii, m[1].trim());
    }
    for (const m of html.matchAll(/box-shadow:\s*([^;}"']+)/g)) {
      increment(boxShadows, m[1].trim());
    }
    for (const m of html.matchAll(/<svg([^>]*)>([\s\S]*?)<\/svg>/g)) {
      const attrs = m[1];
      const inner = m[2].trim();
      if (/viewBox="0 0 24 24"/.test(attrs)) {
        const hash = crypto.createHash('sha1').update(inner).digest('hex').slice(0, 8);
        if (!iconMap.has(inner)) {
          iconMap.set(inner, { hash, svg: inner, files: new Set() });
        }
        iconMap.get(inner).files.add(file);
      } else {
        const ariaLabel = (attrs.match(/aria-label="([^"]+)"/) || [])[1] || '';
        const viewBox = (attrs.match(/viewBox="([^"]+)"/) || [])[1] || '';
        non24Svgs.push({ file, ariaLabel, viewBox });
      }
    }
  }

  const icons24 = Array.from(iconMap.values())
    .map((entry) => ({
      hash: entry.hash,
      svg: entry.svg,
      files: Array.from(entry.files).sort(),
    }))
    .sort((a, b) => a.hash.localeCompare(b.hash));

  non24Svgs.sort((a, b) => `${a.file}:${a.ariaLabel}`.localeCompare(`${b.file}:${b.ariaLabel}`));

  return {
    artboards: sortedObject(artboards),
    borderRadii: sortedObject(borderRadii),
    boxShadows: sortedObject(boxShadows),
    colors: sortedObject(colors),
    fontSizes: sortedObject(fontSizes, (a, b) => parseFloat(a) - parseFloat(b)),
    fontWeights: sortedObject(fontWeights, (a, b) => Number(a) - Number(b)),
    icons24,
    letterSpacings: sortedObject(letterSpacings, (a, b) => parseFloat(a) - parseFloat(b)),
    non24Svgs,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = extractDesignData();
  fs.mkdirSync(path.dirname(DEFAULT_OUT_FILE), { recursive: true });
  fs.writeFileSync(DEFAULT_OUT_FILE, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}
