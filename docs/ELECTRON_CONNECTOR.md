## Electron Connector App Spec

### Goals
- Register and manage multiple ESSL devices (IN/OUT/BOTH) from a desktop app.
- Run realtime connectors that stream punches to the backend per device.
- Provide scheduled and manual full-sync ("fetch-all + local filter") to recover missed logs.

### Core Features
1) Device Registry (local UI + backend integration)
- Add/edit devices: name, deviceNo (machineNo), IP, port, direction (IN/OUT/BOTH), location/timezone, active flag.
- Generate or paste per-device API key used to authenticate to backend.
- Show device status: Online/Offline, last heartbeat, last realtime event, last synced at.

2) Realtime Connectors (per device)
- Maintain a persistent connection (prefer realtime stream) to receive punches instantly.
- Normalize events to payload: { employeeId, deviceId, punchTime(UTC ISO), punchType, biometricType?, verificationMode?, workCode?, rawData }.
- Post to backend `POST /api/punch` with idempotency on `(employeeId, deviceId, punchTime)`.
- Auto-reconnect with backoff; emit heartbeats.

3) Scheduled and Manual Catch-up (Full Sync)
- Schedule window: configurable per device (e.g., every 5–10 minutes) or a user-set time (cron-like) to run historical catch-up.
- Manual action: "Sync Now" button to immediately run a catch-up pass.
- Catch-up method: call device "getAttendances" (fetch-all), then local filter using a durable watermark (lastSyncedAt - small overlap of 1–3 minutes). Batch POST filtered logs and advance checkpoint only after success.

### Architecture Overview
- App Type: Electron (Tray app) with auto-launch at login; runs in background.
- Process Model:
  - Single supervisor process (main) manages N device sessions in parallel, or spawns worker processes per device (recommended for isolation).
  - Each device session has:
    - Realtime loop (primary)
    - Catch-up scheduler
    - Batch poster and per-device checkpoint
  - Optional: Native SDK sidecar (Windows) controlled via local HTTP/IPC for improved stability.

### Data and State
- Per-device watermark table in backend (recommended): `device_sync_state(device_id, last_synced_at, last_synced_record_key?, updated_at)`.
- Local durable state (on the desktop): mirrored checkpoint file per device as backup; queue for offline buffering; encrypted config store.
- Device registry persisted both in backend (authoritative) and cached locally for offline use.

### UI/UX Outline
- Devices List View: cards/rows with name, IP, direction, status, last heartbeat, last synced at; actions: Start, Stop, Sync Now.
- Device Detail Drawer/Form: edit config; show recent activity; set schedule (cron-like or dropdown: every 5/10/30 min; daily at HH:MM).
- Logs/Diagnostics: tail connector logs; export diagnostics; toggle verbose logging.
- Tray Menu: quick Start/Stop all, Sync Now all, Open app, Quit.

### Schedules and Policies
- Realtime: always-on when device is active.
- Catch-up: run on app start, on reconnect, and on configured schedule.
- Overlap: re-sync from `lastSyncedAt - 2 minutes` to tolerate clock skew and ordering; rely on backend idempotency.
- Batching: 500–1000 punches per batch; advance watermark to max punchTime of confirmed batch only.
- Backoff: exponential retry on network/API errors; do not advance checkpoint on failure.

### Security
- Per-device API key (scoped) stored in OS keychain/secure storage; never plain-text on disk.
- All requests over HTTPS; optional org scoping/tenant headers.
- Optional IP allowlist.

### Backend Endpoints Needed
- Device registry:
  - `POST /api/devices` (create), `GET /api/devices`, `PATCH /api/devices/:id` (update active/config)
  - `GET /api/devices/:id/status` (heartbeat/health), `GET /api/devices/:id/sync-state`
  - `POST /api/devices/:id/commands` (optional: start/stop/resync)
- Punch ingest:
  - `POST /api/punch` (single) [current]
  - Optional: `POST /api/punches/batch` for efficiency during catch-up
- Sync state:
  - `GET /api/device-sync-state/:deviceId`
  - `POST /api/device-sync-state/:deviceId` (update last_synced_at)

### Payloads (examples)
- Punch (single):
  {
    "employeeId": "72",
    "deviceId": "x2008_1",
    "punchTime": "2025-10-30T06:32:23.000Z",
    "punchType": "IN",
    "biometricType": "FINGERPRINT",
    "verificationMode": 1,
    "workCode": null,
    "rawData": { /* original device payload */ }
  }

- Device sync state update:
  {
    "deviceId": "x2008_1",
    "lastSyncedAt": "2025-10-30T06:35:00.000Z"
  }

### Device Session Logic (per device)
1. Startup:
   - Load device config + lastSyncedAt; compute cutoff = lastSyncedAt - overlap.
   - Connect to device; start realtime stream; send heartbeat.
2. Realtime loop:
   - On new event, normalize → POST to backend; log failures with retry.
3. Catch-up run (on schedule or on reconnect):
   - Fetch-all logs via `getAttendances()`; normalize; filter `punchTime > cutoff`.
   - Sort ascending; chunk into batches; POST; after success, set lastSyncedAt = batch.maxPunchTime; persist.
4. Heartbeat (every 30–60s):
   - Report last RT event time, last sync result, backlog hint (if device exposes log count).

### Deployment
- Build with `electron-builder` for Windows `.exe` (auto-update, auto-launch at login).
- Single .exe manages multiple devices concurrently (multi-session) or supervises one worker per device (child processes).
- Optional: Native SDK sidecar for Windows if higher stability/performance is needed.

### Non-Goals (Phase 1)
- On-device user management/enrollment.
- Automatic log clearing. (Only after guaranteed persistence policies are in place.)

### Notes
- If the device/SDK supports time-range queries, switch catch-up to date-bounded reads but keep overlap + idempotency.
- Keep orphan-punch ingest enabled on backend so historical catch-up is never blocked by missing employee records.


