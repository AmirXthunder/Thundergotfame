# THUNDERGOTFAME v2

Premium gamer hub with animated 3D-style visuals, intro, cursor trail, secure server-side admin, and visitor analytics.

## Run locally (Windows / PowerShell)

1. Install Node.js LTS.
2. Extract this folder.
3. Open PowerShell in this folder and run:

   ```powershell
   npm install
   Copy-Item .env.example .env
   notepad .env
   ```

4. In `.env`, set:
   - `ADMIN_PASSWORD` to a strong unique password (at least 14 characters).
   - `SESSION_SECRET` to a random secret. Generate one with:
     `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

5. Start:

   ```powershell
   npm start
   ```

6. Open http://localhost:3000

## Admin

Click ADMIN. Sign in using the `ADMIN_PASSWORD` value from `.env`.
Edit all social, Games (Telegram), and Movies URLs. Changes are stored in a server-side JSON data file.
The admin analytics panel shows total visits and a 7-day daily trend.

## Production deployment checklist

- Deploy to a Node.js host that supports persistent disk/storage (the `thunder-data.json` file must persist).
- Set `NODE_ENV=production`, `ADMIN_PASSWORD`, and `SESSION_SECRET` as host environment variables.
- Enable HTTPS. Secure session cookies are enabled automatically in production.
- Keep `.env`, `thunder.db`, and `sessions.sqlite` private; never commit them to Git.
- Configure a persistent volume and regular backups for `thunder-data.json`.
- Put the app behind a trusted HTTPS reverse proxy. The app trusts one proxy by default; adjust `trust proxy` if your host's topology differs.
- Visitor metrics count page requests, not unique human visitors; bots and refreshes can be included. Use a privacy notice appropriate to your jurisdiction.
- The included admin login uses rate limiting and server-side sessions. The default in-memory session store is suitable for local testing/single-process demos only; for production, configure a persistent session store and database. Do not run multiple instances with the default session store.

## Notes

The animated emblem is CSS 3D rather than a downloaded 3D model. The cursor trail is enabled only for mouse/trackpad devices; touch devices use the normal cursor behavior.
