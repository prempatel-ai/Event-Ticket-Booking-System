import { resolveNowFromSearch } from '../lib/clock.js';
import { createLiveAdminApi } from './liveAdminApi.js';
import { createMockAdminApi } from './mockAdminApi.js';

function createAdminApi() {
  const mode =
    import.meta.env.MODE === 'test' ? 'mock' : import.meta.env.VITE_API_MODE || 'live';
  const getNow = () => {
    if (typeof window !== 'undefined') {
      return resolveNowFromSearch(window.location.search) ?? new Date();
    }
    return new Date();
  };
  return mode === 'live' ? createLiveAdminApi(getNow) : createMockAdminApi(getNow);
}

export const adminApi = createAdminApi();
