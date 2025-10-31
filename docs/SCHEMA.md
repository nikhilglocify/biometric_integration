## Database Schema and Relationships

### Overview
- **ORM**: Sequelize
- **Primary linking key**: `employeeId` (string) shared across tables
- **Note**: Auto-increment `employees.id` is not used for relations; there are no hard FK constraints, relations are via the string `employeeId`.

### Tables

#### employees
- `id` (PK, integer, auto-increment)
- `employee_id` (string, unique) — application-level identifier used across tables
- `name` (string, required)
- `dob` (date-only, nullable)
- `department` (string, nullable)
- `role` (string, nullable)
- `created_at`, `updated_at`

Indexes:
- unique(`employee_id`)
- index(`department`)

#### biometric_punches
- `id` (PK, integer, auto-increment)
- `employee_id` (string, required)
- `device_id` (string, required)
- `punch_time` (timestamp, required)
- `punch_type` (enum: `IN`, `OUT`, `BREAK_IN`, `BREAK_OUT`)
- `biometric_type` (enum: `FINGERPRINT`, `FACE`, `CARD`, `PASSWORD`)
- `verification_mode` (integer, nullable)
- `work_code` (string, nullable)
- `raw_data` (JSONB) — original device payload and metadata
- `ip_address` (string, nullable)
- `created_at`, `updated_at`

Indexes:
- index(`employee_id`, `punch_time`)
- index(`device_id`, `punch_time`)
- index(`punch_time`)

Relations:
- Logical many-to-one with `employees` via `employee_id` (string). Punches are accepted even if the employee record does not exist yet.

#### attendance_days
- `id` (PK, integer, auto-increment)
- `employee_id` (string, required)
- `attendance_date` (date-only, required)
- `first_in_at` (timestamp, nullable)
- `last_out_at` (timestamp, nullable)
- `last_punch_type` (enum: `IN`, `OUT`, nullable)
- `total_worked_seconds` (integer, default 0)
- `total_break_seconds` (integer, default 0) — reserved for future break modeling
- `status` (enum: `PRESENT`, `ABSENT`, `HALF_DAY`, `ON_LEAVE`, default `PRESENT`)
- `created_at`, `updated_at`

Indexes/Constraints:
- unique(`employee_id`, `attendance_date`) — one rollup row per employee per day
- index(`attendance_date`)

Relations and Rollup Logic:
- Logical many-to-one with `employees` via `employee_id` (string)
- Rows are derived from `biometric_punches` for a given employee/date:
  - `first_in_at`: earliest `IN`
  - `last_out_at`: latest `OUT`
  - `last_punch_type`: last punch of the day (`IN` or `OUT`)
  - `total_worked_seconds`: sum of `IN`→`OUT` intervals; open-ended `IN` (no `OUT`) is not added

### Behavior Notes
- Punches for unknown `employee_id` are now accepted ("orphan punches"). When the employee is later created with the same `employee_id`, queries and rollups naturally include those earlier punches.
- Daily rollup updates are triggered after each punch insert.

### API Surfaces (relevant to schema)
- `GET /api/employees` — list employees
- `GET /api/employees/:employeeId` — get employee by `employee_id`
- `POST /api/employees` — create/update employee
- `POST /api/punch` — create punch (accepts even if employee is missing)
- `GET /api/punches?employeeId=...` — list punches (raw logs)


