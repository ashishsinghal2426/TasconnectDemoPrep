# Plan: User Login and Registration — TASConnect Platform

## Context

The database layer is complete (30 tables, seeded with 4 demo entities and users covering all roles).
This plan implements the first end-to-end user-facing feature: the authentication entry point.

**Why this feature:** Every subsequent screen requires an authenticated session. Login, forgot-password,
and sign-up are the gateway to the entire platform. Spec source: `_specs/user-login-registration.md`.

**Resolved decisions (from spec open questions):**
- Default entity for self-registered users: `ent-supp-fast-001` (FastParts Malaysia — SUPPLIER type, env-overridable via `DEFAULT_ENTITY_ID`)
- Forgot password: sends both a temporary password AND a reset link in the same email
- Password complexity: min 8 chars, ≥1 uppercase, ≥1 lowercase, ≥1 digit (final)
- `PENDING_ACTIVATION` users cannot log in — only `ACTIVATED` status is permitted
- Account lock threshold: 5 consecutive failed login attempts

---

## Project Scaffolding (prerequisite — zero app code exists today)

The project currently has only `database/`, `_specs/`, `_plans/`, and root config files.
All application code must be created from scratch.

**Runtime versions:** Node.js 20 LTS, Next.js 14 (App Router), TypeScript

**Root-level files to create:**

| File | Purpose |
|---|---|
| `package.json` | Dependencies: next, react, better-sqlite3, bcryptjs, uuid, nodemailer |
| `tsconfig.json` | Strict TypeScript, path aliases (`@/lib`, `@/components`) |
| `next.config.ts` | Minimal config, no special flags for POC |
| `.env.local` | `DB_PATH`, `DEFAULT_ENTITY_ID`, `SMTP_*`, `BASE_URL` |

---

## Directory Structure

```
TasconnectDemoPrep/
├── app/
│   ├── layout.tsx                             ← Root layout (font, metadata)
│   ├── (auth)/
│   │   ├── login/page.tsx                     ← Screen 1: Login
│   │   ├── forgot-password/page.tsx           ← Screen 2: Forgot Password
│   │   └── signup/page.tsx                    ← Screen 3: New User Sign-Up
│   └── api/
│       └── auth/
│           ├── login/route.ts                 ← Microservice: POST login
│           ├── logout/route.ts                ← Microservice: POST logout
│           ├── signup/route.ts                ← Microservice: POST create user
│           ├── forgot-password/route.ts       ← Microservice: POST request reset
│           ├── reset-password/route.ts        ← Microservice: POST consume token
│           └── session/
│               ├── validate/route.ts          ← Microservice: GET validate token
│               └── heartbeat/route.ts         ← Microservice: PUT update idle timer
├── components/
│   └── auth/
│       ├── LoginForm.tsx
│       ├── ForgotPasswordForm.tsx
│       └── SignupForm.tsx
├── lib/
│   ├── db.ts                                  ← better-sqlite3 singleton + PRAGMA setup
│   ├── auth.ts                                ← bcrypt helpers, token generators, validators
│   └── email.ts                               ← nodemailer wrapper (reset email template)
├── database/                                  ← Already complete
├── _plans/
│   └── user-login-registration.md            ← This file
└── _specs/
    └── user-login-registration.md            ← Authoritative requirements source
```

---

## Implementation Steps

### Step 1 — Project scaffolding
Create `package.json`, `tsconfig.json`, `next.config.ts`, `.env.local` and run `npm install`.

### Step 2 — `lib/db.ts` — Database singleton
- Open `better-sqlite3` connection to `database/tasconnect.db` (path from `process.env.DB_PATH`)
- Run `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL` on every connection
- Export a singleton `db` instance (Next.js hot-reload safe: store on `global`)

### Step 3 — `lib/auth.ts` — Auth utilities
Four exported functions:
- `hashPassword(password)` → `{ hash, salt }` via bcrypt (cost 12)
- `verifyPassword(password, hash)` → boolean via bcrypt compare
- `generateToken()` → UUID v4 string for session tokens and reset tokens
- `validatePasswordComplexity(password)` → boolean: min 8 chars, ≥1 upper, ≥1 lower, ≥1 digit

### Step 4 — `lib/email.ts` — Email wrapper
- `sendPasswordResetEmail(to, tempPassword, resetLink)` via nodemailer
- Uses `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` env vars
- Dev fallback: log email content to console if SMTP not configured

### Step 5 — API route microservices

#### `POST /api/auth/login`
1. Look up `driver_users` by `user_email`
2. If not found → 401 generic error (no user enumeration)
3. If `user_status_code != 'ACTIVATED'` → 403 with reason code
4. If `is_locked = 1` → 403 locked message
5. Verify bcrypt; on failure: increment `failed_login_count`; at 5 → `is_locked = 1`
6. On success: reset counter, update `last_login_at`
7. Check for existing active session → return 409 `{ duplicateSession: true }` if found
8. On `confirmOverride: true`: invalidate old session (`logged_out_reason = 'DUPLICATE_LOGIN'`)
9. Create new session row; set `httpOnly` cookie `tasconnect_session`
10. Return 200 `{ userId, roleCode, entityId, driverCode }`

#### `POST /api/auth/logout`
Find session by token; set `is_active = 0`, `logged_out_reason = 'LOGOUT'`; clear cookie.

#### `GET /api/auth/session/validate`
1. Find active session by token
2. Check idle: if `now - last_active_at > 600s` → invalidate, return 401 `{ reason: 'IDLE_TIMEOUT' }`
3. Update `last_active_at = now()`; return 200 with user context

#### `PUT /api/auth/session/heartbeat`
Update `last_active_at = now()` on active session; return 200.

#### `POST /api/auth/forgot-password`
1. Look up email — always return same success message (no enumeration)
2. Generate 12-char temp password; hash and update `driver_users`
3. Generate UUID reset token; insert into `password_reset_tokens` (expires in 30 min)
4. Send email with both temp password and reset link

#### `POST /api/auth/reset-password`
1. Validate token exists, is not used, not expired
2. Validate new password complexity
3. Hash and update `driver_users.password_hash`; mark token `is_used = 1`
4. Invalidate all active sessions for the user (`ADMIN_REVOKE`)

#### `POST /api/auth/signup`
1. Validate all fields + password complexity + confirm match
2. Check `driver_users.user_email` for duplicate → 409
3. Generate `user_id = uuid()`
4. Insert `driver_users`: `status = 'PENDING_ACTIVATION'`, `driver_code = 'SUPPLIER'`, `entity_id = DEFAULT_ENTITY_ID`, `role_code = 'COUNTERPARTY_USER'`
5. Insert `entity_users`: same entity, user_id, first/last name, role, driver, status
6. Return 201; do not auto-login

### Step 6 — Frontend screens

#### `app/(auth)/login/page.tsx` + `LoginForm.tsx`
- Email + password fields; show/hide password toggle
- Duplicate session modal: "Continue" re-submits with `confirmOverride: true`; "Cancel" stays on page
- Error messages: locked (403), suspended/not-active (403), wrong credentials (401)
- Links to `/forgot-password` and `/signup`
- On success: redirect to `/dashboard` (placeholder)

#### `app/(auth)/forgot-password/page.tsx` + `ForgotPasswordForm.tsx`
- Single email field
- Always shows success banner after submit (no error on unknown email)
- "Back to Login" link

#### `app/(auth)/signup/page.tsx` + `SignupForm.tsx`
- First Name, Last Name, Email, Password, Confirm Password
- Client-side password complexity feedback
- On 409: inline "Email already registered" with link to login
- On 201: success message + auto-redirect to `/login` in 3 seconds

---

## Session Token Storage

Tokens stored in `httpOnly`, `SameSite=Strict` cookie named `tasconnect_session`.
JS layer never reads the token — prevents XSS-based token theft.

---

## Key Business Rules

| Rule | Where Enforced |
|---|---|
| Only `ACTIVATED` can log in | Login route step 3 |
| Lock after 5 failed attempts | Login route step 5, `failed_login_count` counter |
| 10-min idle timeout | `session/validate` idle check |
| Duplicate login: warn then override | Login route step 7–8 + frontend modal |
| Forgot password: temp pw + reset link | `forgot-password` route step 4 |
| Reset token: 30 min, single-use | `reset-password` route step 1 |
| Self-registered → `PENDING_ACTIVATION` | Signup route step 4 |
| Default entity for sign-up | `ent-supp-fast-001` via env `DEFAULT_ENTITY_ID` |

---

## Critical Files (reference during implementation)

| File | Lines | Notes |
|---|---|---|
| `database/schema.sql` | 454–498 | `driver_users` DDL |
| `database/schema.sql` | 506–549 | `entity_users` DDL |
| `database/schema.sql` | 562–648 | `sessions` + `password_reset_tokens` DDL |
| `database/demo-data.sql` | — | Demo entities/users; `ent-supp-fast-001` = default entity |
| `_specs/user-login-registration.md` | — | Authoritative requirements |

---

## Verification Checklist

- [ ] `npm run dev` — app starts on port 3000
- [ ] `/login` renders; login with `james.chen@dbs.com` / `Demo@1234!` succeeds
- [ ] Login again in second tab → duplicate session modal appears
- [ ] Confirm override → old session row has `logged_out_reason = 'DUPLICATE_LOGIN'`
- [ ] Idle 10 min → next request returns 401 `IDLE_TIMEOUT`
- [ ] `/forgot-password` → console shows email content (dev mode)
- [ ] `/signup` → new row in `driver_users` with `PENDING_ACTIVATION`
- [ ] Login with new signup email → 403 "not active"
- [ ] `PRAGMA foreign_key_check` on DB after all ops → empty result
