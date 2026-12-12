// @vitest-environment jsdom
import { describe, expect, test } from 'vitest';
import { applyReferencePatches } from './patches.js';

describe('parity reference patches', () => {
  test('noGreenDots removes glyph spans and 8px green circles, trims leading space, and is idempotent', () => {
    document.body.innerHTML = `
      <div id="workspace"><span style="color: rgb(34, 181, 115);">●</span> Event operations</div>
      <span id="topbar"><span style="color:#22B573">●</span> Sample data</span>
      <span id="checkin"><span style="width:8px;height:8px;border-radius:50%;background:#22b573"></span>Connected</span>
      <span id="timeline" style="width:10px;height:10px;background:#2F5BEA"></span>
    `;

    applyReferencePatches(document, ['noGreenDots']);
    expect(document.getElementById('workspace').textContent).toBe('Event operations');
    expect(document.getElementById('topbar').textContent).toBe('Sample data');
    expect(document.getElementById('checkin').textContent).toBe('Connected');
    expect(document.getElementById('checkin').querySelector('span')).toBeNull();
    expect(document.getElementById('timeline')).not.toBeNull();

    const snapshot = document.body.innerHTML;
    applyReferencePatches(document, ['noGreenDots']);
    expect(document.body.innerHTML).toBe(snapshot);
  });
});
