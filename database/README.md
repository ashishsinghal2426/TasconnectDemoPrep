# TASConnect — Database

SQLite database for the TASConnect Working Capital Platform.

## Files

| File | Purpose |
|------|---------|
| `schema.sql` | All 30 CREATE TABLE statements, constraints, and indexes |
| `seed.sql` | Master/reference table seed data (roles, products, statuses, etc.) |
| `tasconnect.db` | SQLite database file (generated at init time — not committed to git) |

## Prerequisites

- SQLite 3.35+ installed: `sqlite3 --version`
- On Windows: [SQLite download](https://www.sqlite.org/download.html) or via `winget install SQLite.SQLite`

## Initialize the Database

Run from the project root:

```bash
# Create the database and load the schema
sqlite3 database/tasconnect.db < database/schema.sql

# Load seed data
sqlite3 database/tasconnect.db < database/seed.sql
```

## Verify After Initialization

```bash
sqlite3 database/tasconnect.db
```

Then inside the SQLite shell:

```sql
-- 1. Confirm foreign key enforcement is on
PRAGMA foreign_keys;
-- Expected: 1

-- 2. Check referential integrity
PRAGMA foreign_key_check;
-- Expected: (empty — no violations)

-- 3. General integrity check
PRAGMA integrity_check;
-- Expected: ok

-- 4. Confirm all 30 domain tables were created
--    (31 total: 30 domain tables + sqlite_sequence internal AUTOINCREMENT table)
SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name;
-- Expected: 31 rows (30 domain tables + sqlite_sequence)

-- 5. Check seed data row counts
SELECT 'driver_types_master',        COUNT(*) FROM driver_types_master
UNION ALL SELECT 'entity_types_master',      COUNT(*) FROM entity_types_master
UNION ALL SELECT 'relationship_types_master',COUNT(*) FROM relationship_types_master
UNION ALL SELECT 'action_codes_master',      COUNT(*) FROM action_codes_master
UNION ALL SELECT 'currencies_master',        COUNT(*) FROM currencies_master
UNION ALL SELECT 'countries_master',         COUNT(*) FROM countries_master
UNION ALL SELECT 'user_status_master',       COUNT(*) FROM user_status_master
UNION ALL SELECT 'instrument_status_master', COUNT(*) FROM instrument_status_master
UNION ALL SELECT 'program_status_master',    COUNT(*) FROM program_status_master
UNION ALL SELECT 'roles',                    COUNT(*) FROM roles
UNION ALL SELECT 'products',                 COUNT(*) FROM products;

-- Expected row counts:
--   driver_types_master         4
--   entity_types_master         7
--   relationship_types_master   6
--   action_codes_master        19
--   currencies_master          14
--   countries_master           15
--   user_status_master          4
--   instrument_status_master    6
--   program_status_master       7
--   roles                       4
--   products                    7
```

## Constraint Spot-Checks

```sql
-- FK violation: should FAIL (entity does not exist)
INSERT INTO driver_users (user_id, user_email, password_hash, user_role_code, driver_code, entity_id, user_status_code, created_by_user_id)
VALUES ('u-test-001', 'test@example.com', 'hash', 'TENANT_ADMIN', 'TASC', 'nonexistent-entity', 'PENDING_ACTIVATION', 'SYSTEM');

-- UNIQUE violation: should FAIL (duplicate program_id)
-- (Only works after at least one program row exists)

-- Self-reference check: should FAIL (parent = child)
-- INSERT INTO entity_hierarchy ... WHERE parent_entity_id = child_entity_id
```

## Re-initialize (reset everything)

```bash
rm -f database/tasconnect.db
sqlite3 database/tasconnect.db < database/schema.sql
sqlite3 database/tasconnect.db < database/seed.sql
```

## Schema Overview

### Table Groups

| Group | Tables | Count |
|-------|--------|-------|
| Master / Reference | driver_types_master, entity_types_master, relationship_types_master, action_codes_master, currencies_master, countries_master, user_status_master, instrument_status_master, program_status_master, roles, products | 11 |
| Entity & Access | entities, role_permissions, entity_roles, driver_users, entity_users | 5 |
| Auth Sessions | sessions, password_reset_tokens | 2 |
| Entity Relationships | entity_hierarchy, entity_bank_accounts, ecosystem_mapping, entity_products | 4 |
| Transition State Rules | user_transition_state, instrument_transition_state, program_transition_state | 3 |
| Instruments & Programs | instruments, programs | 2 |
| Status History (Audit) | user_status_history, instrument_status_history, program_status_history | 3 |
| **Total** | | **30** |

### Key Design Rules

- **Soft delete**: Every table has `is_deleted`, `deleted_at`, `deleted_by_user_id`. No physical deletes.
- **Audit columns**: Every table has `created_at/by`, `updated_at/by`.
- **UUID business IDs**: All `_id` primary keys are `TEXT` UUIDs. Surrogate `_pk INTEGER AUTOINCREMENT` used for join/history tables.
- **Encrypted fields**: `entity_bank_accounts.account_number_encrypted` and `iban_encrypted` are `BLOB`. Decryption is handled at the service layer — never in SQL.
- **Password security**: `driver_users` stores `password_hash` + `password_salt` only. Never plaintext.
- **Session management**: `sessions` table tracks `last_active_at` for 10-minute idle enforcement and `logged_out_reason` for duplicate-login messaging.
- **Global program uniqueness**: `programs.program_id` has a `UNIQUE` constraint across the entire platform.
- **FK enforcement**: Schema opens with `PRAGMA foreign_keys = ON`. The Node.js service layer must also set this per connection.
