import { resolveNowFromSearch } from '../lib/clock.js';
import { createMockAdminApi } from './mockAdminApi.js';

function createAdminApi() {
  const mode = import.meta.env.VITE_API_MODE || 'mock';
  if (mode !== 'mock') {
    throw new Error(`VITE_API_MODE="${mode}" is not implemented in this ticket.`);
  }
  const getNow = () => {
    if (typeof window !== 'undefined') {
      return resolveNowFromSearch(window.location.search) ?? new Date();
    }
    return new Date();
  };
  return createMockAdminApi(getNow);
}

export const adminApi = createAdminApi();
