import fs from 'node:fs';
import path from 'node:path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

/**
 * Compares two PNG buffers with pixelmatch (threshold 0.1, includeAA false) and writes artifacts.
 * @returns {{ diffPixels: number, refPath: string, actualPath: string, diffPath: string }}
 */
export function comparePngBuffers(outDir, name, refBuf, actualBuf) {
  fs.mkdirSync(outDir, { recursive: true });
  const refPng = PNG.sync.read(refBuf);
  const actualPng = PNG.sync.read(actualBuf);
  if (refPng.width !== actualPng.width || refPng.height !== actualPng.height) {
    throw new Error(
      `Dimension mismatch for ${name}: ref ${refPng.width}x${refPng.height} vs actual ${actualPng.width}x${actualPng.height}`
    );
  }
  const diffPng = new PNG({ width: refPng.width, height: refPng.height });
  const diffPixels = pixelmatch(
    refPng.data,
    actualPng.data,
    diffPng.data,
    refPng.width,
    refPng.height,
    {
      threshold: 0.1,
      includeAA: false,
    }
  );
  const refPath = path.join(outDir, `${name}-reference.png`);
  const actualPath = path.join(outDir, `${name}-actual.png`);
  const diffPath = path.join(outDir, `${name}-diff.png`);
  fs.writeFileSync(refPath, refBuf);
  fs.writeFileSync(actualPath, actualBuf);
  fs.writeFileSync(diffPath, PNG.sync.write(diffPng));
  return { diffPixels, refPath, actualPath, diffPath };
}
