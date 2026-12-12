/**
 * D1: remove every green dot glyph or 8px green circle (#22B573 / rgb(34, 181, 115)) and its leading gap.
 * @param {Document} doc
 */
export function noGreenDots(doc) {
  const greenRe = /#?22b573|rgb\(\s*34\s*,\s*181\s*,\s*115\s*\)/i;
  const candidates = Array.from(doc.querySelectorAll('[style]'));
  for (const el of candidates) {
    const style = el.getAttribute('style') || '';
    if (!greenRe.test(style)) continue;
    const text = (el.textContent || '').trim();
    if (text !== '●' && text !== '') continue;
    const next = el.nextSibling;
    if (next && next.nodeType === 3 && /^\s+/.test(next.nodeValue || '')) {
      next.nodeValue = next.nodeValue.replace(/^\s+/, '');
    }
    el.remove();
  }
}

/** Named DOM patches applied to reference design artboards for owner deviations (D1+). */
export const REFERENCE_PATCHES = {
  noGreenDots,
};

/**
 * Apply named patches to a reference Document (idempotent).
 * @param {Document} doc
 * @param {string[]} [patchNames]
 */
export function applyReferencePatches(doc, patchNames = []) {
  for (const name of patchNames) {
    const fn = REFERENCE_PATCHES[name];
    if (fn) fn(doc);
  }
}
