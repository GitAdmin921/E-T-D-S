# ETDS — Electricity Theft Detection System
Modular starter: React/Vite frontend, FastAPI backend, PostgreSQL-ready database,
JWT administrator login, device registry, capability-aware telemetry ingestion,
WebSocket live updates, alert workflow and transparent demo anomaly rules.

## Included
- Responsive dashboard with dark/light theme
- FastAPI REST API + WebSocket stream
- PostgreSQL via Docker Compose; SQLite fallback
- Device registration and per-device API keys
- Dynamic capability registry and telemetry history
- Alerts with acknowledge/resolve workflow
- Sample telemetry simulator
- Admin meter-registration form (Meter ID + separate generated device API key)
- Geographic map with saved coordinates and pulsing theft/tamper event markers
- Device-flag event handling with active-alert de-duplication
- Device protocol documentation

## Run as a real connected workspace

1. Deploy `backend/` as a FastAPI service and attach PostgreSQL.
2. Configure `SECRET_KEY`, `ADMIN_USERNAME`, a strong `ADMIN_PASSWORD`,
   `DEVICE_REGISTRATION_KEY`, `DATABASE_URL`, and `CORS_ORIGINS` on the backend host.
3. Configure GitHub repository Actions variables `ETDS_API_BASE_URL` and
   `ETDS_WS_URL` for the Pages build (see `docs/GITHUB_PAGES.md`).
4. Sign in, open **Meters & devices → Add meter**, register each compatible device,
   and securely provision the generated device API key on that device.
5. Assign the location's actual latitude/longitude on **Live map**. Location labels
   are shared across devices, so devices in one society can share a map position.
6. Send telemetry using `docs/DEVICE_PROTOCOL.md`. Stored readings, events, and
   dashboard updates then flow through PostgreSQL and the live WebSocket.

The GitHub Pages workflow hosts only the frontend. It cannot host the API or database.
A deployed backend and the two frontend build variables are required for real mode.
Use `?preview=1` only for local sample data; preview readings are not real and are not
persisted.

New devices must implement the documented payload and have compatible firmware/decoder.
The dashboard renders registered capabilities dynamically; arbitrary hardware cannot
be discovered without a supported integration.
