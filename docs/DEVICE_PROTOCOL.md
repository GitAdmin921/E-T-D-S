# ETDS Device Protocol v1

A meter must first be registered by an administrator. The **Meter ID is a public
identifier, not an API key**. Registration creates a separate random device secret.
The secret is shown once and must be stored securely by the authorized device
integration. Never put it in frontend JavaScript or commit it to source control.

Send telemetry over HTTPS:

`POST /api/ingest/telemetry`

Header: `X-Device-Key: <unique device secret>`

Example payload:

```json
{
  "device_id": "ETDS-M001",
  "schema_version": 1,
  "device_type": "smart_meter_node",
  "timestamp": "2026-12-09T15:00:00Z",
  "capabilities": ["current", "voltage", "power"],
  "readings": {
    "current": {"value": 2.45, "unit": "A"},
    "voltage": {"value": 230.0, "unit": "V"},
    "power": {"value": 563.0, "unit": "W"}
  }
}
```

A compatible device may also report `theft_detected` or `tamper` as numeric
flags (`1` = event reported, `0` = not reported), with a unit such as `flag`.
ETDS records an alert and marks the associated mapped location with a pulsing
red indicator. These flags must be produced by validated device-side logic;
the starter rules are not a certified theft classifier. An alert means investigate,
not proof of theft.

Capabilities are merged into the device registry when valid telemetry arrives.
New hardware still needs compatible firmware/decoder and a documented payload.
ETDS is a monitoring and alerting platform: it does not switch, disconnect, or
control electricity supply. Use only simulated or isolated low-voltage test data
for development. Any real-world utility deployment requires qualified adult
supervision, utility authorization, certified equipment, and formal safety review.
