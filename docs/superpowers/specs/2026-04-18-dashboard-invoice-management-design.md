# Dashboard & Invoice Management — Design Specnavigates to an invoice management screen with status-based tabs, live data from the database, and action buttons that trigger server-side status transitions. The other two tiles (**User Management**, **Manage Banks**) navigate to placeholder pages.

---

## 1. Pages & Routing

| Route | File | Type | Notes |
|---|---|---|---|
| `/dashboard` | `app/dashboard/page.tsx` | Server | Replaces existing stub; reads session for user name/entity |
| `/invoices` | `app/invoices/page.tsx` | Server | Reads `searchParams.tab`; fetches data server-side |
| `/user-management` | `app/user-management/page.tsx` | Server | "Coming Soon" placeholder |
| `/manage-banks` | `app/manage-banks/page.tsx` | Server | "Coming Soon" placeholder |

Tab state is carried in the URL as `?tab=<INSTRUMENT_STATUS_CODE>`. Default tab when no param is present: `AVAILABLE_FOR_FINANCE`.

---

## 2. Dashboard Page

**Layout:** 3-column equal-width tile grid, centred on the page.  
**Session context:** Reads `entity_id` and `user_id` from the active session cookie to display a welcome message (e.g. "Welcome back, James").

**Tiles:**

| Tile | Icon | Destination |
|---|---|---|
| Manage Invoices | 🧾 | `/invoices` |
| User Management | 👥 | `/user-management` |
| Manage Banks | 🏦 | `/manage-banks` |

Each tile is a `<Link>` wrapped in a styled card. Hover state shows a subtle lift/shadow.

---

## 3. Backend API Surface

All endpoints live under `app/api/`. All write operations validate the session cookie first. All deletes are soft (`is_deleted = 1`, `deleted_at`, `deleted_by_user_id`).

### 3a. Master data (read-only)

| Method | Path | Description |
|---|---|---|
| GET | `/api/master/instrument-statuses` | All 6 instrument status records |
| GET | `/api/master/currencies` | All active currencies |
| GET | `/api/master/roles` | All active roles |
| GET | `/api/master/products` | All active products |

### 3b. Entities & users

| Method | Path | Description |
|---|---|---|
| GET | `/api/entities` | List entities (with optional `?type=` filter) |
| POST | `/api/entities` | Create entity |
| GET | `/api/entities/[id]` | Get entity by ID |
| PUT | `/api/entities/[id]` | Update entity |
| DELETE | `/api/entities/[id]` | Soft-delete entity |
| GET | `/api/entities/[id]/users` | List entity users |
| POST | `/api/entities/[id]/users` | Create entity user |
| GET | `/api/entities/[id]/users/[userId]` | Get entity user |
| PUT | `/api/entities/[id]/users/[userId]` | Update entity user |
| DELETE | `/api/entities/[id]/users/[userId]` | Soft-delete entity user |
| GET | `/api/entities/[id]/roles` | List roles enabled for entity |
| POST | `/api/entities/[id]/roles` | Add role to entity |
| GET | `/api/entities/[id]/bank-accounts` | List bank accounts |
| POST | `/api/entities/[id]/bank-accounts` | Add bank account |
| GET | `/api/entities/[id]/products` | List products enabled for entity |
| POST | `/api/entities/[id]/products` | Enable product for entity |

### 3c. Instruments (invoices)

| Method | Path | Description |
|---|---|---|
| GET | `/api/instruments?status=&entityId=` | List instruments filtered by status + entity |
| POST | `/api/instruments` | Create instrument |
| GET | `/api/instruments/[id]` | Get single instrument |
| PUT | `/api/instruments/[id]` | Update instrument |
| DELETE | `/api/instruments/[id]` | Soft-delete instrument |
| POST | `/api/instruments/[id]/status` | Trigger status transition |

### 3d. Programs

| Method | Path | Description |
|---|---|---|
| GET | `/api/programs?entityId=` | List programs for entity |
| POST | `/api/programs` | Create program |
| GET | `/api/programs/[id]` | Get program |
| PUT | `/api/programs/[id]` | Update program |
| DELETE | `/api/programs/[id]` | Soft-delete program |
| POST | `/api/programs/[id]/status` | Trigger program status transition |

---

## 4. Invoice Resolution Sequence

Implemented in `lib/invoices.ts` and called by both `app/invoices/page.tsx` (directly, no HTTP) and `GET /api/instruments` (HTTP route). No logic duplication — both paths share the same function.

1. **Read session** — extract `user_id`, `entity_id`, `driver_code`, `role_code` from the `tasconnect_session` cookie via `validateSession()`.
2. **Validate entity user** — query `entity_users` WHERE `user_id` = session user AND `user_status_code = 'ACTIVATED'` AND `login_enabled = 1`. Return `403` if not found.
3. **Resolve product** — query `products` WHERE `product_code = 'PF_DD'` (Dynamic Discounting). Confirm `entity_products` links the user's entity to this product; return `403` if no active link exists.
4. **Fetch instruments** — query `instruments` WHERE `entity_id` = session entity AND `product_id` = resolved product id AND `instrument_status_code` = requested status AND `is_deleted = 0`. Join `entities` on `counterparty_entity_id` for display name.
5. **Enrich status** — join `instrument_status_master` to return `instrument_status_name`.
6. **Resolve allowed actions** — query `instrument_transition_state` WHERE `entity_id` + `product_id` + `current_instrument_status_code` = current tab status. Map `action_code` values to button labels.
7. **Return** `{ invoices: Invoice[], statusName: string, allowedActions: ActionCode[] }`.

---

## 5. Status Change Flow

Triggered by `POST /api/instruments/[id]/status` with body `{ newStatusCode: string, remarks?: string }`:

1. Validate session (same as above).
2. Fetch current `instrument_status_code` from `instruments`.
3. Query `instrument_transition_state` — confirm transition from current → new status is allowed for this entity + product + role. Return `422` if invalid.
4. `UPDATE instruments SET instrument_status_code = newStatusCode, updated_at = now, updated_by_user_id = userId`.
5. `INSERT instrument_status_history` — `from_instrument_status_code`, `to_instrument_status_code`, `action_code`, `action_taken_by_user_id`, `action_taken_at`, `remarks`.
6. Return updated invoice list for the **new** status (so the frontend re-renders the correct tab).

---

## 6. Invoice Screen — UI Detail

**Tab bar:** Horizontal, full-width, underline-style active indicator. 6 tabs in status sequence order.

| # | Tab Label | Status Code |
|---|---|---|
| 1 | Available for Finance | `AVAILABLE_FOR_FINANCE` |
| 2 | Pending Approval | `PENDING_APPROVAL` |
| 3 | Approved | `APPROVED` |
| 4 | Submitted | `SUBMITTED` |
| 5 | Financed | `FINANCED` |
| 6 | Settled | `SETTLED` |

**Table columns:**

| Column | Source field |
|---|---|
| Invoice # | `source_document_number` |
| Counterparty | `entities.entity_name` (via `counterparty_entity_id`) |
| Document Date | `document_date` |
| Due Date | `due_date` (red if overdue) |
| Amount | `document_currency_amount` (formatted) |
| CCY | `currency_code` |
| Action | Rendered per `allowedActions` |

**Action buttons per tab:**

| Tab | Buttons |
|---|---|
| Available for Finance | Submit for Approval |
| Pending Approval | Approve, Reject |
| Approved | Submit to Bank |
| Submitted / Financed / Settled | — (view only) |

Clicking an action button calls `POST /api/instruments/[id]/status`, then calls `router.refresh()` to re-fetch server component data.

---

## 7. Frontend Components

| File | Type | Purpose |
|---|---|---|
| `components/dashboard/DashboardTile.tsx` | Client | Icon + title + subtitle card with hover effect |
| `components/invoices/InvoiceTabs.tsx` | Client | Tab bar — reads active tab from URL, updates on click |
| `components/invoices/InvoiceTable.tsx` | Client | Invoice data table |
| `components/invoices/StatusActionButton.tsx` | Client | Fires status transition API, triggers `router.refresh()` |

---

## 8. Sample Data (demo-data.sql additions)

The following additions are required to `database/demo-data.sql`:

1. **`entity_products`** — link FastParts (`ent-supp-fast-001`) to Dynamic Discounting (`prod-pf-dd-0001`).

2. **`instrument_transition_state`** — 6 allowed transitions for entity `ent-supp-fast-001` + product `prod-pf-dd-0001`:

   | From | To | Action |
   |---|---|---|
   | AVAILABLE_FOR_FINANCE | PENDING_APPROVAL | SUBMIT |
   | PENDING_APPROVAL | APPROVED | APPROVE |
   | PENDING_APPROVAL | AVAILABLE_FOR_FINANCE | REJECT |
   | APPROVED | SUBMITTED | SUBMIT |
   | SUBMITTED | FINANCED | FINANCE |
   | FINANCED | SETTLED | SETTLE |

3. **`instruments`** — 18 records: 3 invoices per status tab, all owned by FastParts (`ent-supp-fast-001`), counterparty TechCorp (`ent-anch-tech-001`), product Dynamic Discounting, mix of SGD / USD / MYR currencies.

---

## 9. Out of Scope (this feature)

- Filtering / search within a tab
- Pagination
- Invoice detail / drill-down view
- User Management and Manage Banks functional implementation
- Program creation from approved invoices


**Date:** 2026-04-18  
**Feature branch:** (to be created)  
**Status:** Approved, ready for implementation planning

---

## Overview

After successful login, the user lands on a dashboard showing three action tiles. Clicking **Manage Invoices** 