# Google Sign-In Setup Guide (`docs/google-signin.md`)

## 1. Create a Google OAuth Web Client ID
1. Open the **Google Cloud Console** -> **APIs & Services** -> **OAuth consent screen**.
2. Choose **External**, enter App name (`EventHub`), User support email, and Developer contact email.
3. Add scopes: `openid`, `email`, `profile`. Keep publishing status in **Testing** (and add test user emails) or publish when ready.
4. Go to **Credentials** -> **Create Credentials** -> **OAuth client ID** -> **Web application**.
5. Under **Authorized JavaScript origins**, add:
   - `http://localhost:5173`
   - Your Vercel production URL (e.g. `https://<your-app>.vercel.app`)
   *(No redirect URIs are needed for the GIS popup/button flow.)*
6. Copy the **Client ID** (`*.apps.googleusercontent.com`). No client secret is needed.

## 2. Configure Environment Variables
1. **Local frontend** (`frontend/.env`):
   ```env
   VITE_GOOGLE_CLIENT_ID=<your-client-id>
   ```
2. **Vercel** (Project Settings -> Environment Variables):
   - `VITE_GOOGLE_CLIENT_ID=<your-client-id>` (redeploy Vercel after saving).
3. **Render** (Backend Web Service -> Environment):
   - `GOOGLE_CLIENT_ID=<your-client-id>` (redeploy Render after saving).

## 3. Troubleshooting
| Symptom | Cause | Fix |
|---|---|---|
| Google button not visible | `VITE_GOOGLE_CLIENT_ID` unset at build/dev time | Set `VITE_GOOGLE_CLIENT_ID` and restart/redeploy frontend |
| `503 google_not_configured` | `GOOGLE_CLIENT_ID` empty on backend | Set `GOOGLE_CLIENT_ID` in Render and redeploy |
| `401 invalid_google_token` | Client ID mismatch between frontend and backend, or expired token | Ensure both `VITE_GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_ID` match |
| Origin mismatch in popup | Origin missing from Authorized JavaScript origins | Add exact origin (scheme + host + port, no trailing slash) in Google Cloud Console |
| Account linking | Password user signs in with Google using same verified email | Expected: verified Google email links to existing account without changing `is_staff` |
