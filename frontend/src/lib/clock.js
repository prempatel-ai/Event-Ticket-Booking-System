import { createContext, createElement, useContext } from 'react';

const ClockContext = createContext(null);

/**
 * Parse `?now=<ISO>` when running outside production builds.
 * @param {string} search
 * @param {string} [mode]
 * @returns {Date | null}
 */
export function resolveNowFromSearch(search, mode = import.meta.env.MODE) {
  if (mode === 'production') return null;
  const raw = new URLSearchParams(search).get('now');
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Provide a fixed `now` Date for deterministic tests and parity runs.
 * @param {{ now?: Date | null, children: import('react').ReactNode }} props
 */
export function ClockProvider({ now = null, children }) {
  return createElement(ClockContext.Provider, { value: now }, children);
}

/**
 * Return the injected `now` Date, or the current wall-clock Date.
 * @returns {Date}
 */
export function useNow() {
  return useContext(ClockContext) ?? new Date();
}
