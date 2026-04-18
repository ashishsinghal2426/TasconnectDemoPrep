# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**TASConnect** is a Working Capital Operating System — a full-stack enterprise web application that orchestrates early payment financing workflows across three parties: clients (buyers/suppliers), counterparties, and banks.

## Technology Stack

- **Frontend:** Next.js 14 (App Router), TypeScript, React
- **Backend:** Node.js API routes within Next.js (file-based routing in `app/api/`)
- **Database:** SQLite via `better-sqlite3`
- **Auth:** `bcryptjs` (password hashing, cost 12), UUID v4 session tokens, `httpOnly` cookies
- **Email:** `nodemailer` (SMTP; console fallback in dev)

## Commands

Once the project is scaffolded (see plan below), the standard commands are:

```bash
npm install          # Install dependencies
npm run dev          # Start dev server on port 3000
npm run build        # Production build
npm run lint         # ESLint
```

**Database setup (run once, or to reset):**

```bash
sqlite3 database/tasconnect.db < database/schema.sql
sqlite3 database/tasconnect.db < database/seed.sql
sqlite3 database/tasconnect.db < database/demo-data.sql   # demo entities/users
```

**Reset the database:**

```bash
rm -f database/tasconnect.db
sqlite3 database/tasconnect.db < database/schema.sql
sqlite3 database/tasconnect.db < database/seed.sql
sqlite3 database/tasconnect.db < database/demo-data.sql
```

**Verify DB integrity after changes:**

```bash
sqlite3 database/tasconnect.db "PRAGMA foreign_key_check; PRAGMA integrity_check;"
```

## Current Project State

The database layer is complete. **No application code exists yet.** The first feature being implemented is User Login / Registration — see `_plans/user-login-registration.md` for the full implementation plan and `_specs/user-login-registration.md` for requirements.

## Planned Directory Structure

```
app/
  layout.tsx
  (auth)/
    login/page.tsx
    forgot-password/page.tsx
    signup/page.tsx
  api/auth/
    login/route.ts
    logout/route.ts
    signup/route.ts
    forgot-password/route.ts
    reset-password/route.ts
    session/validate/route.ts
    session/heartbeat/route.ts
components/auth/
  LoginForm.tsx
  ForgotPasswordForm.tsx
  SignupForm.tsx
lib/
  db.ts        ← better-sqlite3 singleton
  auth.ts      ← bcrypt helpers, token generators, password validator
  email.ts     ← nodemailer wrapper
database/      ← Already complete (schema, seed, demo-data)
_specs/        ← Authoritative feature requirements
_plans/        ← Implementation plans (created via /spec and /plan)
```

## Architecture Decisions

### Database
- **30 domain tables** organized in groups: Master/Reference, Entity & Access, Auth Sessions, Entity Relationships, Transition State Rules, Instruments & Programs, Status History.
- **Soft delete everywhere:** every table has `is_deleted`, `deleted_at`, `deleted_by_user_id`. Never use `DELETE`.
- **UUID TEXT primary keys** for all business IDs. Surrogate `INTEGER AUTOINCREMENT` PKs only on join/history tables.
- **`PRAGMA foreign_keys = ON`** must be set per connection in the Node.js layer (`lib/db.ts`).
- **`PRAGMA journal_mode = WAL`** is required for concurrent reads during Next.js dev hot-reload.

### Authentication
- Only users with `user_status_code = 'ACTIVATED'` may log in. `PENDING_ACTIVATION` users are blocked.
- Lock account after **5 consecutive failed login attempts** (`failed_login_count`, `is_locked` columns on `driver_users`).
- Session idle timeout: **10 minutes**, enforced server-side via `sessions.last_active_at`.
- Session token stored in an `httpOnly SameSite=Strict` cookie named `tasconnect_session`. JS never reads the token.
- Duplicate active sessions: return `409 { duplicateSession: true }` — the frontend shows a modal; re-submitting with `confirmOverride: true` invalidates the old session with `logged_out_reason = 'DUPLICATE_LOGIN'`.
- Password reset tokens: 30-minute expiry, single-use, stored in `password_reset_tokens`.

### Key Business Rules
- Default entity for self-registered users: `ent-supp-fast-001` — overridable via `DEFAULT_ENTITY_ID` env var.
- Password complexity: min 8 chars, ≥1 uppercase, ≥1 lowercase, ≥1 digit.
- Forgot password sends both a temporary password and a reset link in the same email.
- `encrypted_account_number` and `iban_encrypted` fields in `entity_bank_accounts` are `BLOB`. Decryption is handled at the service layer — never in SQL.

### Environment Variables (`.env.local`)
| Variable | Purpose |
|---|---|
| `DB_PATH` | Path to `database/tasconnect.db` |
| `DEFAULT_ENTITY_ID` | Default entity for sign-up (`ent-supp-fast-001`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Email sending |
| `BASE_URL` | Used to construct password reset links |

## Workflow Conventions

- Feature specs live in `_specs/<feature-slug>.md`. Implementation plans live in `_plans/<feature-slug>.md`.
- Use `/spec` to create a new spec, `/component` for new UI components, `/code.review` to review changes before commit, `/commit-message` to generate commit messages.
- Always reference `_specs/` as the authoritative requirements source. Plans in `_plans/` contain resolved decisions that override open questions in specs.

## Demo Credentials (after loading demo-data.sql)

Test login: `james.chen@dbs.com` / `Demo@1234!`
