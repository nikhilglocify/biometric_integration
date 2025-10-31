## Logging and Ingestion Flow

### Device Connectors
There are two connector scripts interfacing with the ESSL device using `node-zklib`:

- `in-connector.js` — formats device logs as `punchType: IN` and posts to the backend.
- `out-connector.js` — formats device logs as `punchType: OUT` and posts to the backend.

Key details:
- Both prefer real-time streaming via `zk.getRealTimeLogs(callback)` when available, falling back to older event APIs if needed.
- Each detected device log is transformed into a backend payload with fields:
  - `employeeId` (string from device user/enroll number)
  - `deviceId` (e.g., `x2008_1` or `x2008_2`)
  - `punchTime` (ISO timestamp)
  - `punchType` (`IN` for the in-connector, `OUT` for the out-connector)
  - `biometricType` (normalized from device verify mode)
  - `verificationMode`, `workCode`
  - `rawData` (full original device payload + metadata)

Posting:
- Payloads are sent to `POST /api/punch` on the backend.
- Previously, the connector checked if the employee existed before posting. With backend accepting orphan punches, this check can be relaxed (current scripts still call `maybePostIfEmployeeExists`, which can be simplified).

### Backend Punch Handling
Endpoint: `POST /api/punch`

Steps:
1. Validate required fields (`employeeId`, `deviceId`, `punchTime`).
2. Soft-check employee existence. If missing, log a warning and continue (accept orphan punches).
3. Normalize/derive fields:
   - Parse `punchTime` as Date.
   - If `punchType` provided (IN/OUT), use it; otherwise alternate within the same UTC day based on last punch.
   - Normalize `biometricType` to supported enum.
4. Insert into `biometric_punches` with `raw_data` and `ip_address`.
5. Rebuild the daily rollup in `attendance_days` for that employee and date:
   - `first_in_at`: earliest IN
   - `last_out_at`: latest OUT
   - `last_punch_type`: last punch that day
   - `total_worked_seconds`: sum of IN→OUT intervals (open-ended IN not added)

### Reading Logs in the UI
- Raw logs: `GET /api/punches?employeeId=...` returns recent punches for the selected employee.
- Employees: `GET /api/employees` and `GET /api/employees/:employeeId` for master data.
- Note: Daily summaries are maintained server-side in `attendance_days`; an endpoint can be exposed if needed for the UI.

### Current Behavior and Implications
- Orphan punches are accepted: you can punch before an employee record exists. Once the employee is added with the same `employeeId`, their earlier logs and daily rollups are available automatically.
- The connectors currently gate posting based on `employeeExists`; since the backend now accepts orphan punches, you may remove that check to ensure all punches are sent immediately.

### Future Enhancements (optional)
- Add `GET /api/attendance?employeeId=...&from=...&to=...` to serve daily rollups directly.
- Model breaks explicitly using `BREAK_IN`/`BREAK_OUT` to populate `total_break_seconds`.
- Add a background job to re-rollup days if historical punches are backfilled.


