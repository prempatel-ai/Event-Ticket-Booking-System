import { http } from '../api/http.js';

/** Auth API helpers for Google Identity Services login. */
export const authApi = {
  google(idToken) {
    return http('/api/auth/google', {
      method: 'POST',
      body: { id_token: idToken },
      auth: 'none',
    });
  },
};
