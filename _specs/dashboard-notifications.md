# Spec: Dashboard Notification Tile

## Metadata

| Field   | Value                                        |
|---------|----------------------------------------------|
| Feature | Dashboard Notification Tile                  |
| Slug    | dashboard-notifications                      |
| Branch  | claude/feature/dashboard-notifications       |
| Status  | Draft                                        |
| Created | 2026-04-19                                   |
| Author  | Claude (via /spec)                           |

---

## Figma Design Reference

**Source:** https://www.figma.com/design/EdGotVMpnM3hd1y7lTKlBT/SME-E-Invoice-Validation?node-id=338-10413

> Note: The Figma node resolved to the file cover page during extraction. The design tokens below are inferred from the TASConnect brand system visible on the cover and the existing app's Tailwind theme. Re-verify against the correct dashboard tile frame before implementation.

**Extracted design tokens:**
- **Brand primary:** `#8B1A1A` (deep crimson) — used for key brand surfaces; current app maps this to Tailwind `indigo-600`
- **Accent red:** `#E63C2F` — use for destructive actions, unread indicator badges
- **Surface:** white cards on `gray-50` page background (consistent with current dashboard)
- **Typography:** Inter/sans-serif; headers `font-semibold text-gray-900`, body `text-sm text-gray-600`
- **Border radius:** `rounded-2xl` for card containers, `rounded-md` for buttons and badges
- **Spacing:** 8px base grid; card padding `p-6`, row padding `px-4 py-3`
- **Action buttons:** Indigo primary (`bg-indigo-600 text-white`), outlined secondary (`border border-gray-300 text-gray-700`)
- **Unread row highlight:** light indigo tint `bg-indigo-50`; read rows plain white

---

## Overview

Add a fourth tile to the dashboard — **Notifications** — that navigates to a dedicated notifications page (`/notifications`). The page displays a filterable table of system-generated notifications for the logged-in user, with bulk selection and read/unread state management. All bulk actions (mark as read, mark as unread, export) are registered against the `action_codes_master` table.

---

## User Stories

- As a logged-in user, I want to see a Notifications tile on my dashboard so I can quickly navigate to my notification inbox.
- As a logged-in user, I want to see all system-generated notifications in a table with message, date, and read status so I can stay informed about platform activity.
- As a logged-in user, I want to select all or deselect all notifications at once so I can perform bulk actions efficiently.
- As a logged-in user, I want to mark selected notifications as read or unread so I can track which items I have actioned.
- As a logged-in user, I want to export my notifications so I can keep an offline record.
- As a logged-in user, I want unread notifications to be visually distinct so I can immediately spot what requires my attention.

---

## Functional Requirements

### Dashboard Tile

- A fourth tile labelled **Notifications** with a bell icon (🔔) is added to the 3-column dashboard grid alongside the existing tiles.
- The tile subtitle shows the count of unread notifications for the session user (e.g. "3 unread").
- Clicking the tile navigates to `/notifications`.

### Notifications Table Page (`/notifications`)

**Layout**
- Standard page shell: TASConnect header with Log Out button, breadcrumb `Dashboard › Notifications`.
- White card container with the table inside.

**Toolbar (above table)**
- Checkbox — Select All / Deselect All toggle (label changes based on current state).
- **Mark as Read** button — enabled only when ≥1 row is selected; marks selected notifications' `is_read = 1`.
- **Mark as Unread** button — enabled only when ≥1 row is selected; marks selected notifications' `is_read = 0`.
- **Export** button — always enabled; downloads the current page's notification data as a CSV file.

**Table columns**

| Column      | Source field           | Notes                                   |
|-------------|------------------------|-----------------------------------------|
| ☐ (select)  | client checkbox        | Per-row selection                       |
| #           | row index              | 1-based display order                   |
| Message     | `notifications.message`| Full text of the notification           |
| Date & Time | `notifications.created_at` | Formatted as `DD MMM YYYY HH:mm`   |
| Status      | `notifications.is_read`| Badge: "Unread" (indigo) / "Read" (gray)|

- Unread rows have a subtle `bg-indigo-50` row background.
- Rows are sorted newest-first by default.
- No pagination required for this phase (show all).

**Session scoping**
- Only notifications where `user_id` matches the session user are shown.
- Server component reads session cookie and queries DB directly (same pattern as dashboard and invoice pages).

---

## Backend Requirements

### New Database Table — `notifications`

```
notifications
  notification_id   TEXT PRIMARY KEY          -- UUID v4
  user_id           TEXT NOT NULL             -- FK → driver_users.user_id
  entity_id         TEXT                      -- FK → entities.entity_id (nullable)
  message           TEXT NOT NULL             -- Human-readable notification text
  data              TEXT                      -- JSON payload (nullable), for structured context
  is_read           INTEGER NOT NULL DEFAULT 0 -- 0 = unread, 1 = read
  created_at        TEXT NOT NULL DEFAULT datetime('now')
  updated_at        TEXT
  updated_by_user_id TEXT
  is_deleted        INTEGER NOT NULL DEFAULT 0
  deleted_at        TEXT
  deleted_by_user_id TEXT
```

- Add to `database/schema.sql`.
- Soft-delete pattern consistent with all other tables.

### New `action_codes_master` Rows

The following action codes must be seeded into `action_codes_master` (INSERT OR IGNORE):

| action_code     | action_name       | category        | description                                 |
|-----------------|-------------------|-----------------|---------------------------------------------|
| `MARK_READ`     | Mark as Read      | NOTIFICATION    | Mark one or more notifications as read      |
| `MARK_UNREAD`   | Mark as Unread    | NOTIFICATION    | Mark one or more notifications as unread    |
| `EXPORT`        | Export            | NOTIFICATION    | Export notification data to CSV             |
| `SELECT_ALL`    | Select All        | NOTIFICATION    | Select all visible rows in a list           |
| `DESELECT_ALL`  | Deselect All      | NOTIFICATION    | Deselect all selected rows in a list        |

### New API Routes

| Method | Path                                      | Description                                     |
|--------|-------------------------------------------|-------------------------------------------------|
| GET    | `/api/notifications`                      | List notifications for session user             |
| PATCH  | `/api/notifications/read-status`          | Bulk update `is_read` for given notification IDs|
| GET    | `/api/notifications/export`               | Stream CSV of session user's notifications      |

All routes validate session via `lib/session.ts`. PATCH body: `{ notificationIds: string[], isRead: boolean }`.

### Seed Demo Notifications

Add 5–8 sample notification rows linked to `usr-fast-cp-001` (Raj Kumar, FastParts) in `database/demo-data.sql`, covering representative system events such as invoice status changes and login activity.

---

## Out of Scope

- Real-time push notifications (WebSocket / SSE)
- Notification preferences or opt-out settings
- Pagination or infinite scroll
- Notification categories / filtering by type
- Delete notification (UI) — soft-delete only via API

---

## Open Questions

1. Should the dashboard tile badge count update live (polling) or only on page load? — Assume page-load only for this phase.
2. Should export include only selected rows or all rows? — Assume all rows in the current view unless at least one is selected (then export selected only).
3. What system events should automatically generate notifications? — Deferred; for now seed demo data only. Hook into invoice status transitions in a follow-up.
