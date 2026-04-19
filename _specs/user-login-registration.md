# Spec: User Login and Registration

## Metadata

| Field        | Value                                      |
|--------------|--------------------------------------------|
| Feature      | User Login and Registration                |
| Slug         | user-login-registration                    |
| Branch       | claude/feature/user-login-registration     |
| Status       | Draft                                      |
| Created      | 2026-04-12                                 |
| Author       | Claude (via /spec)                         |

---

## Overview

Provide users with a secure, multi-screen authentication entry point covering three flows:

1. **Login** — email + password sign-in with session creation
2. **Forgot Password** — self-service password reset via email
3. **New User Sign-Up** — self-registration with storage against a default entity

---

## User Stories

### Login
- As a registered user, I want to log in with my email and password so that I can access the platform.
- As a registered user, I want to see a clear error message when my credentials are incorrect so that I can take corrective action.
- As a registered user, I want to be warned if another session is active and have the option to continue, ending the previous session.

### Forgot Password
- As a user who has forgotten their password, I want to enter my email address so that I can receive a reset link or temporary password.
- As a user, I want to be told if my email is not found in the system so that I know whether I have a registered account.
- As a user, I want to receive a new password (or reset link) on my registered email so that I can regain access.

### New User Sign-Up
- As a new user, I want to self-register by providing my first name, last name, email, and password so that I can create an account.
- As a new user, I want to be told if the email I entered is already registered so that I do not create a duplicate account.
- As a new user, I want my account to be created with a default entity assignment so that I can be placed in the correct access tier immediately.

---

## Screens and Flows

### Screen 1 — Login Screen

**Route:** `/login` (unauthenticated default landing)

**Elements:**
- Platform logo / branding header
- Email input field (required, format-validated)
- Password input field (required, masked with show/hide toggle)
- "Log In" primary action button
- "Forgot Password?" link — navigates to Screen 2
- "New User? Sign Up" link — navigates to Screen 3
- Inline error area for authentication failures

**Behaviour:**
- On submit, validate email format client-side before sending request
- On successful login, create a session and redirect to the user's role-appropriate dashboard
- On failure (wrong credentials), display: *"Invalid email or password."*
- On account locked (exceeded failed attempts), display: *"Your account has been locked. Please contact your administrator."*
- On account suspended, display: *"Your account has been suspended."*
- On duplicate active session detected:
  1. Show a warning modal: *"You are already logged in on another device or browser. Continuing will end the previous session."*
  2. Provide "Continue" and "Cancel" actions
  3. On "Continue", log out the previous session and proceed

**Session Rules:**
- Session idle timeout: 10 minutes (enforced server-side via `last_active_at`)
- Token stored server-side in `sessions` table; client holds only the token reference

---

### Screen 2 — Forgot Password

**Route:** `/forgot-password`

**Elements:**
- Heading: *"Reset Your Password"*
- Instructional text: *"Enter the email address associated with your account."*
- Email input field (required, format-validated)
- "Send Reset Email" primary action button
- "Back to Login" link — returns to Screen 1

**Behaviour:**
- On submit, validate email format client-side
- Look up the email against `driver_users.user_email`
- If email is **not found**: display inline error — *"No account found with this email address."*
- If email **is found** and account is **not suspended/locked**:
  - Generate a secure single-use reset token, store in `password_reset_tokens` with expiry
  - Send an email containing the new temporary password or a reset link
  - Display a confirmation message: *"A reset email has been sent to [email]. Please check your inbox."*
  - Do not navigate automatically; let the user click "Back to Login"
- If account is **suspended**: display — *"This account is suspended. Please contact your administrator."*

**Token Rules:**
- Reset token must be single-use; invalidated immediately after use
- Token expiry: 30 minutes from generation
- On expiry, the link/token is rejected and the user must restart the flow

---

### Screen 3 — New User Sign-Up

**Route:** `/signup`

**Elements:**
- Heading: *"Create Your Account"*
- First Name input field (required)
- Last Name input field (required)
- Email input field (required, format-validated)
- Password input field (required, masked with show/hide toggle)
- Password confirmation input field (required, must match)
- "Create Account" primary action button
- "Already have an account? Log In" link — returns to Screen 1

**Behaviour:**
- Validate all fields client-side before submission
- Password must meet minimum requirements (minimum 8 characters; at least one uppercase, one lowercase, one digit)
- On submit, check `driver_users.user_email` for duplicates
- If email **already exists**: display inline error — *"An account with this email already exists. Please log in."*
- If email is **new**:
  - Hash and salt the password
  - Create a record in `driver_users` with:
    - `user_status_code` = `PENDING_ACTIVATION`
    - `driver_code` = default driver type (to be confirmed at implementation time; e.g., `COUNTERPARTY_USER`)
    - `entity_id` = system default entity (to be confirmed at implementation time)
  - Also create the corresponding record in `entity_users`
  - Display success message: *"Your account has been created. Please check your email to activate it."*
  - Do not automatically log the user in; redirect to Screen 1 after 3 seconds or on user action

**Default Entity Assignment:**
- New self-registered users are assigned to a pre-configured default entity
- The specific default entity ID is a system configuration value (not hardcoded in the UI)
- This default can be overridden later by a Tenant Admin

---

## Data Contracts

### Login Request
| Field         | Source      | Validation              |
|---------------|-------------|-------------------------|
| user_email    | Input       | Required, valid email   |
| password      | Input       | Required, non-empty     |

### Forgot Password Request
| Field         | Source      | Validation              |
|---------------|-------------|-------------------------|
| user_email    | Input       | Required, valid email   |

### Sign-Up Request
| Field              | Source      | Validation                                   |
|--------------------|-------------|----------------------------------------------|
| first_name         | Input       | Required, non-empty                          |
| last_name          | Input       | Required, non-empty                          |
| user_email         | Input       | Required, valid email, unique in driver_users|
| password           | Input       | Required, meets complexity rules             |
| password_confirm   | Input       | Must match password                          |

---

## Database Tables Involved

| Table                   | Operation              | Notes                                             |
|-------------------------|------------------------|---------------------------------------------------|
| `driver_users`          | READ (login, forgot pw)| Validate credentials and email existence          |
| `driver_users`          | CREATE (sign-up)       | Store hashed password, salt, default entity       |
| `entity_users`          | CREATE (sign-up)       | Mirror user profile record                        |
| `sessions`              | CREATE / UPDATE        | Create session on login; invalidate on duplicate  |
| `password_reset_tokens` | CREATE / READ / UPDATE | Generate, validate, and consume reset tokens      |
| `user_status_master`    | READ                   | Validate allowable status transitions             |

---

## Out of Scope

- Email delivery infrastructure (SMTP/email service provider configuration)
- Role-based dashboard routing (handled by the post-login redirect layer)
- Admin-initiated user creation flows (separate feature)
- OAuth / SSO / third-party identity providers
- Multi-factor authentication (MFA)
- Language switching on the login screen (multilingual support is a separate feature)

---

## Open Questions

1. What is the default `entity_id` for self-registered users — should it be a fixed system entity or configurable in environment variables? Pick up any value from the seeded data from the table.

2. Should the Forgot Password flow send a temporary password directly, or a reset link (the latter is more secure and preferred)? Send the temporary password and the reset link.

3. What are the exact password complexity rules — are the 8-character / uppercase / digit rules final? Yes.

4. Should `PENDING_ACTIVATION` users be required to click an email activation link before they can log in, or is the account immediately usable after sign-up? User in Pending activation should not be allowed to login and he has not done registration. Only the users in "Activated" status should be allowed to login.

5. Is there a maximum number of failed login attempts before lock-out, and what is that threshold? 5 attempts
