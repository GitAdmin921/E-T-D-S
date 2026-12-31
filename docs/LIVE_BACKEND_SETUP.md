# Deploy ETDS as a connected website

The frontend and backend are separate services. GitHub Pages serves the React
website; a FastAPI service and PostgreSQL database provide login, registration,
telemetry, alerts, locations, and WebSocket updates.

## 1. Deploy the API

For a Render-style Python web service using this repository:

- Root directory: `backend`
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Attach a PostgreSQL database and use its connection URL as `DATABASE_URL`.

Set these backend environment variables in the hosting dashboard (not in Git):

- `APP_ENV=production`
- `APP_NAME=ETDS API`
- `SECRET_KEY`: at least 32 random characters
- `ADMIN_USERNAME`: administrator login name
- `ADMIN_PASSWORD`: at least 16 characters and not a reused password
- `DEVICE_REGISTRATION_KEY`: at least 24 random characters
- `DATABASE_URL`: PostgreSQL connection URL
- `CORS_ORIGINS=https://gitadmin921.github.io`

The service will refuse to start in production if development credentials,
SQLite, or the default localhost CORS origin are still configured. The first
startup creates the administrator account. Changing `ADMIN_PASSWORD` later
will not automatically change an already-created account's password.

Check `https://YOUR-API-HOST/api/health`. A healthy response includes
`"database":"connected"`.

## 2. Connect GitHub Pages to the API

In GitHub repository **Settings → Secrets and variables → Actions → Variables**,
create:

- `ETDS_API_BASE_URL=https://YOUR-API-HOST`
- `ETDS_WS_URL=wss://YOUR-API-HOST/ws/live`

Run **Actions → Publish ETDS preview**. The deployed page will use the secure
login instead of forcing sample-preview mode. The optional `?preview=1` query
still opens browser-only sample data and never writes it to PostgreSQL.

## 3. Register and locate devices

1. Sign in with the administrator account.
2. Open **Meters & devices → Add meter**.
3. Enter a unique Meter ID, name, device type, asset type, location label,
   capabilities, and the backend `DEVICE_REGISTRATION_KEY`.
4. Copy the generated device API key. It is shown only once. Provision it only
   in the authorized device integration; do not paste it into public code.
5. Open **Live map**, select the location, and set its actual coordinates using
   the map or the coordinate editor. Devices with the same location label share
   that map marker.
6. Send authenticated telemetry as described in `DEVICE_PROTOCOL.md`.

The Meter ID is not a credential. The separate generated API key authenticates
telemetry. The map cannot infer physical meter coordinates from an ID or IP
address; a real GIS position must be supplied for each location.

## Scope and safety

The included event rules are starter monitoring logic, not a certified AI theft
classifier. A `theft_detected` or `tamper` flag must be supplied by compatible,
validated device-side logic. ETDS creates an alert and a pulsing map marker; it
does not disconnect, switch, or control electrical supply. Use simulated or
isolated low-voltage data for development. Real utility deployment requires
qualified adult supervision, utility authorization, certified equipment, and
formal engineering, cybersecurity, and safety validation.
