# Test Plan: User Login and Registration
# TASConnect Platform — Feature: user-login-registration
# Branch: claude/feature/user-login-registration
# Date: 2026-04-13
# Reviewer: QA Agent

---

## Scope

This test plan covers the Login, Forgot Password, and Sign-Up flows as defined in:
- `_specs/user-login-registration.md`
- `_plans/user-login-registration.md`

Tests are organized into three categories: Frontend, Backend, and Integration.
All backend tests are verified via static code review of the route files and lib utilities.
All frontend tests are verified via static code review of the component and page files.

---

## Test Environment

- Runtime: Node.js 20 LTS, Next.js 14 (App Router), TypeScript
- Database: SQLite via better-sqlite3
- Demo credentials: `james.chen@dbs.com` / `Demo@1234!`
- Default entity for sign-up: `ent-supp-fast-001` (env: `DEFAULT_ENTITY_ID`)

---

## Frontend Tests

### FE-01 — Login screen renders required elements
**Route:** `/login`
**Expected:** Page renders with: platform logo/branding, email input, password input (masked), show/hide password toggle, "Log In" button, "Forgot Password?" link to `/forgot-password`, "New User? Sign Up" link to `/signup`, and an inline error area.
**Files to review:** `app/(auth)/login/page.tsx`, `components/auth/LoginForm.tsx`

---

### FE-02 — Email format validation fires client-side before API call
**Route:** `/login`
**Expected:** On form submit, an email format regex check runs in the browser. If invalid, the error is shown inline and no `fetch('/api/auth/login')` call is made.
**Files to review:** `components/auth/LoginForm.tsx`

---

### FE-03 — Duplicate session modal appears with correct copy
**Route:** `/login`
**Trigger:** API returns 409 with `{ duplicateSession: true }`
**Expected:** A modal appears with the text: "You are already logged in on another device or browser. Continuing will end the previous session." Two buttons: "Continue" and "Cancel".
**Files to review:** `components/auth/LoginForm.tsx`

---

### FE-04 — Modal "Continue" re-submits with confirmOverride flag
**Route:** `/login`
**Expected:** Clicking "Continue" in the duplicate session modal re-submits the form with `confirmOverride: true` in the request body.
**Files to review:** `components/auth/LoginForm.tsx`

---

### FE-05 — Modal "Cancel" dismisses and stays on login page
**Route:** `/login`
**Expected:** Clicking "Cancel" closes the modal without any navigation or API call.
**Files to review:** `components/auth/LoginForm.tsx`

---

### FE-06 — Wrong credentials error message
**Route:** `/login`
**Trigger:** API returns 401
**Expected:** Inline error shows: "Invalid email or password."
**Files to review:** `components/auth/LoginForm.tsx`

---

### FE-07 — Locked account error message
**Route:** `/login`
**Trigger:** API returns 403 with locked reason
**Expected:** Inline error shows: "Your account has been locked. Please contact your administrator."
**Files to review:** `components/auth/LoginForm.tsx`

---

### FE-08 — Suspended account error message
**Route:** `/login`
**Trigger:** API returns 403 with suspended reason
**Expected:** Inline error shows: "Your account has been suspended."
**Files to review:** `components/auth/LoginForm.tsx`

---

### FE-09 — PENDING_ACTIVATION error message
**Route:** `/login`
**Trigger:** API returns 403 with not-activated reason
**Expected:** An informative message is shown indicating the account is not yet activated.
**Files to review:** `components/auth/LoginForm.tsx`

---

### FE-10 — Forgot password shows success banner (not error) for unknown email
**Route:** `/forgot-password`
**Expected:** After submit, regardless of whether the email is found, a success banner appears (not an error). The spec says "No account found" should be shown when email is not found, but the plan says always return success. Clarification: per plan, always show success banner.
**Files to review:** `components/auth/ForgotPasswordForm.tsx`

---

### FE-11 — Signup form validates password complexity client-side
**Route:** `/signup`
**Expected:** Before submit, client-side validation checks: min 8 chars, at least 1 uppercase, at least 1 lowercase, at least 1 digit. If any rule fails, an inline error is shown and no API call is made.
**Files to review:** `components/auth/SignupForm.tsx`

---

### FE-12 — Signup shows "email exists" message on 409 response
**Route:** `/signup`
**Trigger:** API returns 409
**Expected:** Inline error: "An account with this email already exists. Please log in." with a link to `/login`.
**Files to review:** `components/auth/SignupForm.tsx`

---

### FE-13 — Signup auto-redirects to /login after 3 seconds on 201
**Route:** `/signup`
**Trigger:** API returns 201
**Expected:** Success message "Your account has been created. Please check your email to activate it." appears, then after 3 seconds `router.push('/login')` is called.
**Files to review:** `components/auth/SignupForm.tsx`

---

### FE-14 — Dashboard placeholder renders after successful login
**Route:** `/dashboard`
**Expected:** A placeholder dashboard page exists and renders after successful login redirect.
**Files to review:** `app/dashboard/page.tsx` or similar

---

### FE-15 — Accessibility: aria-label / htmlFor on all form fields
**Routes:** `/login`, `/forgot-password`, `/signup`
**Expected:** All `<input>` elements have associated `<label htmlFor="...">` or `aria-label`. Buttons have descriptive labels.
**Files to review:** All form components

---

### FE-16 — Loading state on buttons during API calls
**Routes:** `/login`, `/forgot-password`, `/signup`
**Expected:** After form submit, the primary action button shows a loading indicator (spinner, text change, or disabled state) while the API call is in flight.
**Files to review:** All form components

---

## Backend Tests

### BE-01 — POST /api/auth/login — valid credentials returns 200 + session cookie
**File:** `app/api/auth/login/route.ts`
**Expected:** For an ACTIVATED user with correct password: returns HTTP 200 with `{ userId, roleCode, entityId, driverCode }`, and sets `Set-Cookie: tasconnect_session=<token>; HttpOnly; SameSite=Strict`.

---

### BE-02 — POST /api/auth/login — wrong password returns 401 generic (no enumeration)
**File:** `app/api/auth/login/route.ts`
**Expected:** When email exists but password is wrong: returns 401 with generic message "Invalid email or password." The same 401 is returned if the email does not exist — no enumeration of whether the email is registered.

---

### BE-03 — POST /api/auth/login — PENDING_ACTIVATION user returns 403 with reason
**File:** `app/api/auth/login/route.ts`
**Expected:** When `user_status_code = 'PENDING_ACTIVATION'`, the route returns 403 with a `reason` field indicating the account is not activated.

---

### BE-04 — POST /api/auth/login — locked account (5 failed attempts) returns 403
**File:** `app/api/auth/login/route.ts`
**Expected:** When `is_locked = 1` OR when `failed_login_count` reaches 5 on this attempt (setting `is_locked = 1`), the route returns 403 with a locked account reason. The `is_locked` flag is set to 1 in `driver_users`.

---

### BE-05 — POST /api/auth/login — duplicate active session returns 409 with duplicateSession flag
**File:** `app/api/auth/login/route.ts`
**Expected:** When a valid login succeeds but an existing active session exists for the user, route returns 409 `{ duplicateSession: true }` (without creating a new session yet).

---

### BE-06 — POST /api/auth/login — confirmOverride=true invalidates old session and creates new
**File:** `app/api/auth/login/route.ts`
**Expected:** When `confirmOverride: true` is in the request body, the existing active session is invalidated (`is_active = 0`, `logged_out_reason = 'DUPLICATE_LOGIN'`) and a new session is created. Returns 200 with session cookie.

---

### BE-07 — GET /api/auth/session/validate — active session returns 200
**File:** `app/api/auth/session/validate/route.ts`
**Expected:** Valid session token with recent `last_active_at` returns 200 with user context. `last_active_at` is updated.

---

### BE-08 — GET /api/auth/session/validate — idle >10 min returns 401 IDLE_TIMEOUT
**File:** `app/api/auth/session/validate/route.ts`
**Expected:** If `now - last_active_at > 600 seconds`, the session is invalidated (`is_active = 0`) and 401 `{ reason: 'IDLE_TIMEOUT' }` is returned.

---

### BE-09 — PUT /api/auth/session/heartbeat — updates last_active_at
**File:** `app/api/auth/session/heartbeat/route.ts`
**Expected:** Sets `last_active_at = unixepoch()` (or equivalent) on the active session row. Returns 200.

---

### BE-10 — POST /api/auth/logout — clears session and cookie
**File:** `app/api/auth/logout/route.ts`
**Expected:** Sets `is_active = 0`, `logged_out_reason = 'LOGOUT'` on the session row. Clears the `tasconnect_session` cookie in the response (Set-Cookie with Max-Age=0 or expired date). Returns 200.

---

### BE-11 — POST /api/auth/forgot-password — found email → console log in dev mode
**File:** `app/api/auth/forgot-password/route.ts`
**Expected:** If email found and account is ACTIVATED: generates 12-char temp password, hashes it, updates `driver_users`, generates UUID reset token with 30-min expiry, inserts into `password_reset_tokens`, calls `sendPasswordResetEmail`. In dev mode (no SMTP config), email content is logged to console.

---

### BE-12 — POST /api/auth/forgot-password — unknown email returns 200 same message (no enumeration)
**File:** `app/api/auth/forgot-password/route.ts`
**Expected:** Whether or not the email exists in `driver_users`, the route returns 200 with the same success message. No indication that the email was not found.

---

### BE-13 — POST /api/auth/signup — new email returns 201, row in driver_users with PENDING_ACTIVATION
**File:** `app/api/auth/signup/route.ts`
**Expected:** For a new, valid email with a compliant password: inserts into `driver_users` with `user_status_code = 'PENDING_ACTIVATION'`, `driver_code = 'SUPPLIER'`, `entity_id = DEFAULT_ENTITY_ID`, `role_code = 'COUNTERPARTY_USER'`. Returns 201.

---

### BE-14 — POST /api/auth/signup — duplicate email returns 409
**File:** `app/api/auth/signup/route.ts`
**Expected:** If `user_email` already exists in `driver_users`, returns 409 with an appropriate error message.

---

### BE-15 — POST /api/auth/signup — weak password returns 400 validation error
**File:** `app/api/auth/signup/route.ts`
**Expected:** If password fails complexity (< 8 chars, missing uppercase, lowercase, or digit), returns 400 with a validation error. Does not insert into the database.

---

### BE-16 — POST /api/auth/reset-password — valid token updates password and invalidates sessions
**File:** `app/api/auth/reset-password/route.ts`
**Expected:** Valid, unused, non-expired token: validates new password complexity, hashes and updates `driver_users.password_hash`, marks `password_reset_tokens.is_used = 1`, invalidates all active sessions for the user (`logged_out_reason = 'ADMIN_REVOKE'`). Returns 200.

---

### BE-17 — POST /api/auth/reset-password — expired or used token returns 400
**File:** `app/api/auth/reset-password/route.ts`
**Expected:** If token does not exist, `is_used = 1`, or `expires_at < now()`, returns 400 with an error message.

---

## Integration Tests

### INT-01 — HTML forms call correct API endpoint paths
**Expected:** `fetch` or `axios` calls in form components reference: `/api/auth/login`, `/api/auth/logout`, `/api/auth/forgot-password`, `/api/auth/signup`, `/api/auth/reset-password`, `/api/auth/session/validate`, `/api/auth/session/heartbeat`.
**Files to review:** All components under `components/auth/`

---

### INT-02 — API route file structure matches Next.js 14 App Router conventions
**Expected:** Each route file exports named functions (`GET`, `POST`, `PUT`) as `async function` and uses `NextRequest`/`NextResponse`. Files are at `app/api/auth/<name>/route.ts` and `app/api/auth/session/<name>/route.ts`.
**Files to review:** All files under `app/api/auth/`

---

### INT-03 — Cookie is httpOnly and SameSite=Strict
**Expected:** The `Set-Cookie` header in the login response sets `HttpOnly` and `SameSite=Strict` flags. Verified in `app/api/auth/login/route.ts` cookie-setting code.

---

### INT-04 — DB: PRAGMA foreign_key_check passes after all operations
**Expected:** After signup, login, logout, and password reset operations on the demo database, running `PRAGMA foreign_key_check` returns no rows (no referential integrity violations).
**Method:** Manual verification after running through demo flows.

---

### INT-05 — No plaintext passwords anywhere in code
**Expected:** Grep of all `.ts`/`.tsx` files finds no hardcoded plaintext passwords. `driver_users` inserts only `password_hash` + `password_salt`. `lib/auth.ts` uses bcrypt. Demo passwords are only in `database/demo-data.sql` as hashed values.
**Files to review:** All source files; `database/demo-data.sql`

---

### INT-06 — lib/db.ts sets PRAGMA foreign_keys = ON and journal_mode = WAL
**File:** `lib/db.ts`
**Expected:** On connection creation, the code runs `db.pragma('foreign_keys = ON')` and `db.pragma('journal_mode = WAL')` (or equivalent `exec` statements).

---

### INT-07 — lib/auth.ts uses bcrypt cost factor 12
**File:** `lib/auth.ts`
**Expected:** `hashPassword` calls `bcrypt.hash(password, 12)` or equivalent with cost factor 12.

---

### INT-08 — Signup inserts into both driver_users AND entity_users
**File:** `app/api/auth/signup/route.ts`
**Expected:** The signup route executes two INSERT statements: one into `driver_users` and one into `entity_users` with matching `user_id`, `entity_id`, `role_code`, and `driver_code`.

---

## Demo Credentials (for manual testing)

| Email | Password | Role | Status |
|---|---|---|---|
| james.chen@dbs.com | Demo@1234! | TENANT_ADMIN | ACTIVATED |

Seeded in: `database/demo-data.sql`

---

## Test Execution Notes

- Static review is used for all tests in this plan (code review, not runtime execution).
- Runtime tests (idle timeout, cookie inspection, DB integrity) require the app to be running: `npm run dev`.
- DB must be initialized before runtime tests: `sqlite3 database/tasconnect.db < database/schema.sql && sqlite3 database/tasconnect.db < database/seed.sql`.
- Set `DEFAULT_ENTITY_ID=ent-supp-fast-001` in `.env.local`.
