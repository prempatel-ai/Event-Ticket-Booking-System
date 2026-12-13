import { createElement } from 'react';
import { APP_ICONS } from './appIcons.js';
import { ICONS } from './icons.js';

function parseSvgChildren(markup) {
  const nodes = [];
  for (const match of markup.matchAll(/<(path|rect|circle)\s+([^>]+?)><\/\1>/g)) {
    const [, tag, attrText] = match;
    const attrs = { key: nodes.length };
    for (const a of attrText.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) {
      attrs[a[1]] = a[2];
    }
    nodes.push(createElement(tag, attrs));
  }
  return nodes;
}

/**
 * Renders one of the 19 extracted 24x24 line icons using currentColor.
 * @param {{ name: keyof typeof ICONS, size?: number, label?: string, className?: string }} props
 */
export function Icon({ name, size = 20, label, className, ...rest }) {
  const markup = ICONS[name] ?? APP_ICONS[name];
  if (!markup) {
    throw new Error(`Unknown icon name: "${name}"`);
  }
  const a11yProps = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...a11yProps}
      {...rest}
    >
      {parseSvgChildren(markup)}
    </svg>
  );
}
