# ETDS web frontend on GitHub Pages

GitHub Pages hosts the React frontend only. It does not host FastAPI, PostgreSQL,
WebSockets, or device ingestion. The workflow builds the normal login-enabled
workspace and connects it to the separately deployed ETDS API.

## Required repository variables

In GitHub repository **Settings → Secrets and variables → Actions → Variables**, add:

- `ETDS_API_BASE_URL`: the public HTTPS base URL of the deployed FastAPI service, with no trailing slash.
- `ETDS_WS_URL`: the public WSS URL ending in `/ws/live` (for example, `wss://YOUR-API-HOST/ws/live`).

Then deploy the backend with its own environment variables as documented in
`.env.example`. Set `CORS_ORIGINS` to the exact GitHub Pages origin, for example
`https://gitadmin921.github.io`. Do not put database credentials, admin passwords,
registration keys, or device API keys in GitHub Pages variables or frontend code.

After adding variables, run **Actions → Publish ETDS preview** or push a frontend
change. The site will show the secure sign-in page and load persistent API data.
If the API variables are missing, the browser cannot reach the deployed backend.

## Local preview

Append `?preview=1` to the site URL to enter the clearly labelled local sample
workspace. Sample readings are generated in the browser and are not written to
PostgreSQL or sent to devices.

Keep `.env`, device credentials, customer details, and private asset coordinates
out of the repository. Public Pages sites are visible to everyone.
