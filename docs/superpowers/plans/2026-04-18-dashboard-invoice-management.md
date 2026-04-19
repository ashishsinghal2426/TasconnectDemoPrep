# Dashboard & Invoice Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a post-login dashboard with 3 action tiles and a fully wired invoice management screen with status tabs, live DB data, and server-side status transitions.

**Architecture:** Next.js 14 App Router server components for pages (read session via `cookies()` + query DB directly); thin client components for interactive elements (tab navigation, action buttons, logout); `?tab=<STATUS_CODE>` URL param drives active invoice tab. All API routes share a token-based session helper from `lib/session.ts`.

**Tech Stack:** Next.js 14 App Router, TypeScript, node:sqlite (DatabaseSync in `lib/db.ts`), Tailwind CSS, `next/headers` cookies for server components, `NextRequest.cookies` for API routes.

**Testing note:** No automated test runner is configured in this project. Each task includes manual verification steps (curl commands + dev server checks) following the project's existing test-plan.md pattern.

---

## File Map

### New files
| File | Responsibility |
|---|---|
| `lib/session.ts` | Token → SessionContext lookup, used by API routes and server components |
| `lib/invoices.ts` | Invoice query functions: list by status, validate entity/product, transition status |
| `lib/entities.ts` | Entity CRUD query functions |
| `lib/programs.ts` | Program CRUD query functions |
| `app/api/master/instrument-statuses/route.ts` | GET all instrument statuses |
| `app/api/master/currencies/route.ts` | GET all currencies |
| `app/api/master/roles/route.ts` | GET all roles |
| `app/api/master/products/route.ts` | GET all products |
| `app/api/entities/route.ts` | GET list, POST create |
| `app/api/entities/[id]/route.ts` | GET, PUT, DELETE single entity |
| `app/api/entities/[id]/users/route.ts` | GET list, POST create entity users |
| `app/api/entities/[id]/users/[userId]/route.ts` | GET, PUT, DELETE single entity user |
| `app/api/entities/[id]/roles/route.ts` | GET list, POST add role |
| `app/api/entities/[id]/bank-accounts/route.ts` | GET list, POST create bank account |
| `app/api/entities/[id]/products/route.ts` | GET list, POST enable product |
| `app/api/instruments/route.ts` | GET list (filtered), POST create |
| `app/api/instruments/[id]/route.ts` | GET, PUT, DELETE single instrument |
| `app/api/instruments/[id]/status/route.ts` | POST — trigger status transition |
| `app/api/programs/route.ts` | GET list, POST create |
| `app/api/programs/[id]/route.ts` | GET, PUT, DELETE single program |
| `app/api/programs/[id]/status/route.ts` | POST — trigger status transition |
| `components/dashboard/DashboardTile.tsx` | Clickable tile card (server component) |
| `components/dashboard/LogoutButton.tsx` | Client component — calls logout API |
| `components/invoices/InvoiceTabs.tsx` | Client component — tab bar with URL updates |
| `components/invoices/InvoiceTable.tsx` | Client component — invoice data table |
| `components/invoices/StatusActionButton.tsx` | Client component — fires status transition |
| `app/invoices/page.tsx` | Server component — invoice screen |
| `app/user-management/page.tsx` | Server component — "Coming Soon" placeholder |
| `app/manage-banks/page.tsx` | Server component — "Coming Soon" placeholder |

### Modified files
| File | Change |
|---|---|
| `.gitignore` | Add `/.next` |
| `database/demo-data.sql` | Add entity_products, instrument_transition_state, instruments (18 records) |
| `app/dashboard/page.tsx` | Replace client stub with server component + tiles |

---

## Task 1: Housekeeping — .gitignore and sample data

**Files:**
- Modify: `.gitignore`
- Modify: `database/demo-data.sql`

- [ ] **Step 1: Add `.next` to .gitignore**

Open `.gitignore` (create if missing) and add at the top:

```
/.next
```

- [ ] **Step 2: Append sample data to `database/demo-data.sql`**

Append the following to the end of `database/demo-data.sql`:

```sql
-- =============================================================================
-- 5. entity_products
--    Enable Dynamic Discounting for FastParts Malaysia
-- =============================================================================
INSERT OR IGNORE INTO entity_products (entity_id, product_id, start_date, status, created_by_user_id)
VALUES ('ent-supp-fast-001', 'prod-pf-dd-0001', date('now'), 'ACTIVE', 'SYSTEM');

-- =============================================================================
-- 6. instrument_transition_state
--    Allowed invoice workflow transitions for FastParts + Dynamic Discounting
-- =============================================================================
INSERT OR IGNORE INTO instrument_transition_state
    (entity_id, product_id, current_instrument_status_code, next_instrument_status_code,
     action_code, action_name, is_auto_transition, status, created_by_user_id)
VALUES
    ('ent-supp-fast-001','prod-pf-dd-0001','AVAILABLE_FOR_FINANCE','PENDING_APPROVAL', 'SUBMIT',  'Submit for Approval', 0,'ACTIVE','SYSTEM'),
    ('ent-supp-fast-001','prod-pf-dd-0001','PENDING_APPROVAL',      'APPROVED',         'APPROVE', 'Approve',             0,'ACTIVE','SYSTEM'),
    ('ent-supp-fast-001','prod-pf-dd-0001','PENDING_APPROVAL',      'AVAILABLE_FOR_FINANCE','REJECT','Reject',            0,'ACTIVE','SYSTEM'),
    ('ent-supp-fast-001','prod-pf-dd-0001','APPROVED',              'SUBMITTED',        'SUBMIT',  'Submit to Bank',      0,'ACTIVE','SYSTEM'),
    ('ent-supp-fast-001','prod-pf-dd-0001','SUBMITTED',             'FINANCED',         'FINANCE', 'Finance',             0,'ACTIVE','SYSTEM'),
    ('ent-supp-fast-001','prod-pf-dd-0001','FINANCED',              'SETTLED',          'SETTLE',  'Settle',              0,'ACTIVE','SYSTEM');

-- =============================================================================
-- 7. instruments
--    18 sample invoices — 3 per status — FastParts (supplier) → TechCorp (anchor)
-- =============================================================================

-- AVAILABLE_FOR_FINANCE (3)
INSERT OR IGNORE INTO instruments
    (instrument_id,instrument_type,source_document_number,entity_id,counterparty_entity_id,
     due_date,document_date,currency_code,document_currency_amount,outstanding_amount,financed_amount,
     company_code,fiscal_year,instrument_status_code,product_id,is_finance_eligible,created_by_user_id)
VALUES
    ('inv-af-001','INVOICE','INV-2024-0001','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+30 days'),date('now','-15 days'),'SGD',125000.00,125000.00,0,
     'FASTPARTS',2024,'AVAILABLE_FOR_FINANCE','prod-pf-dd-0001',1,'SYSTEM'),
    ('inv-af-002','INVOICE','INV-2024-0002','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+45 days'),date('now','-10 days'),'USD',87500.00,87500.00,0,
     'FASTPARTS',2024,'AVAILABLE_FOR_FINANCE','prod-pf-dd-0001',1,'SYSTEM'),
    ('inv-af-003','INVOICE','INV-2024-0003','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+60 days'),date('now','-5 days'),'MYR',210000.00,210000.00,0,
     'FASTPARTS',2024,'AVAILABLE_FOR_FINANCE','prod-pf-dd-0001',1,'SYSTEM');

-- PENDING_APPROVAL (3)
INSERT OR IGNORE INTO instruments
    (instrument_id,instrument_type,source_document_number,entity_id,counterparty_entity_id,
     due_date,document_date,currency_code,document_currency_amount,outstanding_amount,financed_amount,
     company_code,fiscal_year,instrument_status_code,product_id,submission_date,is_finance_eligible,created_by_user_id)
VALUES
    ('inv-pa-001','INVOICE','INV-2024-0004','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+25 days'),date('now','-20 days'),'SGD',95000.00,95000.00,0,
     'FASTPARTS',2024,'PENDING_APPROVAL','prod-pf-dd-0001',date('now','-2 days'),1,'SYSTEM'),
    ('inv-pa-002','INVOICE','INV-2024-0005','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+40 days'),date('now','-18 days'),'USD',63000.00,63000.00,0,
     'FASTPARTS',2024,'PENDING_APPROVAL','prod-pf-dd-0001',date('now','-3 days'),1,'SYSTEM'),
    ('inv-pa-003','INVOICE','INV-2024-0006','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+55 days'),date('now','-12 days'),'MYR',185000.00,185000.00,0,
     'FASTPARTS',2024,'PENDING_APPROVAL','prod-pf-dd-0001',date('now','-1 days'),1,'SYSTEM');

-- APPROVED (3)
INSERT OR IGNORE INTO instruments
    (instrument_id,instrument_type,source_document_number,entity_id,counterparty_entity_id,
     due_date,document_date,currency_code,document_currency_amount,outstanding_amount,financed_amount,
     company_code,fiscal_year,instrument_status_code,product_id,submission_date,approved_date,is_finance_eligible,created_by_user_id)
VALUES
    ('inv-ap-001','INVOICE','INV-2024-0007','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+20 days'),date('now','-25 days'),'SGD',142000.00,142000.00,0,
     'FASTPARTS',2024,'APPROVED','prod-pf-dd-0001',date('now','-7 days'),date('now','-5 days'),1,'SYSTEM'),
    ('inv-ap-002','INVOICE','INV-2024-0008','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+35 days'),date('now','-22 days'),'USD',78000.00,78000.00,0,
     'FASTPARTS',2024,'APPROVED','prod-pf-dd-0001',date('now','-6 days'),date('now','-4 days'),1,'SYSTEM'),
    ('inv-ap-003','INVOICE','INV-2024-0009','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+50 days'),date('now','-19 days'),'MYR',320000.00,320000.00,0,
     'FASTPARTS',2024,'APPROVED','prod-pf-dd-0001',date('now','-5 days'),date('now','-3 days'),1,'SYSTEM');

-- SUBMITTED (3)
INSERT OR IGNORE INTO instruments
    (instrument_id,instrument_type,source_document_number,entity_id,counterparty_entity_id,
     due_date,document_date,currency_code,document_currency_amount,outstanding_amount,financed_amount,
     company_code,fiscal_year,instrument_status_code,product_id,submission_date,approved_date,is_finance_eligible,created_by_user_id)
VALUES
    ('inv-sb-001','INVOICE','INV-2024-0010','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+15 days'),date('now','-30 days'),'SGD',198000.00,198000.00,0,
     'FASTPARTS',2024,'SUBMITTED','prod-pf-dd-0001',date('now','-12 days'),date('now','-10 days'),1,'SYSTEM'),
    ('inv-sb-002','INVOICE','INV-2024-0011','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+28 days'),date('now','-28 days'),'USD',55000.00,55000.00,0,
     'FASTPARTS',2024,'SUBMITTED','prod-pf-dd-0001',date('now','-10 days'),date('now','-8 days'),1,'SYSTEM'),
    ('inv-sb-003','INVOICE','INV-2024-0012','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+42 days'),date('now','-26 days'),'MYR',275000.00,275000.00,0,
     'FASTPARTS',2024,'SUBMITTED','prod-pf-dd-0001',date('now','-9 days'),date('now','-7 days'),1,'SYSTEM');

-- FINANCED (3)
INSERT OR IGNORE INTO instruments
    (instrument_id,instrument_type,source_document_number,entity_id,counterparty_entity_id,
     due_date,document_date,currency_code,document_currency_amount,outstanding_amount,financed_amount,
     company_code,fiscal_year,instrument_status_code,product_id,submission_date,approved_date,financed_date,is_finance_eligible,created_by_user_id)
VALUES
    ('inv-fn-001','INVOICE','INV-2024-0013','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+10 days'),date('now','-40 days'),'SGD',115000.00,115000.00,115000.00,
     'FASTPARTS',2024,'FINANCED','prod-pf-dd-0001',date('now','-20 days'),date('now','-18 days'),date('now','-15 days'),1,'SYSTEM'),
    ('inv-fn-002','INVOICE','INV-2024-0014','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+18 days'),date('now','-38 days'),'USD',92000.00,92000.00,92000.00,
     'FASTPARTS',2024,'FINANCED','prod-pf-dd-0001',date('now','-18 days'),date('now','-16 days'),date('now','-14 days'),1,'SYSTEM'),
    ('inv-fn-003','INVOICE','INV-2024-0015','ent-supp-fast-001','ent-anch-tech-001',
     date('now','+22 days'),date('now','-35 days'),'MYR',430000.00,430000.00,430000.00,
     'FASTPARTS',2024,'FINANCED','prod-pf-dd-0001',date('now','-16 days'),date('now','-14 days'),date('now','-12 days'),1,'SYSTEM');

-- SETTLED (3)
INSERT OR IGNORE INTO instruments
    (instrument_id,instrument_type,source_document_number,entity_id,counterparty_entity_id,
     due_date,document_date,currency_code,document_currency_amount,outstanding_amount,financed_amount,
     company_code,fiscal_year,instrument_status_code,product_id,submission_date,approved_date,financed_date,settled_date,is_finance_eligible,created_by_user_id)
VALUES
    ('inv-st-001','INVOICE','INV-2024-0016','ent-supp-fast-001','ent-anch-tech-001',
     date('now','-5 days'),date('now','-60 days'),'SGD',88000.00,0.00,88000.00,
     'FASTPARTS',2024,'SETTLED','prod-pf-dd-0001',date('now','-40 days'),date('now','-38 days'),date('now','-35 days'),date('now','-3 days'),1,'SYSTEM'),
    ('inv-st-002','INVOICE','INV-2024-0017','ent-supp-fast-001','ent-anch-tech-001',
     date('now','-3 days'),date('now','-58 days'),'USD',67500.00,0.00,67500.00,
     'FASTPARTS',2024,'SETTLED','prod-pf-dd-0001',date('now','-38 days'),date('now','-36 days'),date('now','-33 days'),date('now','-1 days'),1,'SYSTEM'),
    ('inv-st-003','INVOICE','INV-2024-0018','ent-supp-fast-001','ent-anch-tech-001',
     date('now','-1 days'),date('now','-55 days'),'MYR',165000.00,0.00,165000.00,
     'FASTPARTS',2024,'SETTLED','prod-pf-dd-0001',date('now','-35 days'),date('now','-33 days'),date('now','-30 days'),date('now'),1,'SYSTEM');
```

- [ ] **Step 3: Reset and reload the database**

```bash
cd "C:/Users/ashis/Agentic AI/Projects/TASConnectDemoPrep/TasconnectDemoPrep"
rm -f database/tasconnect.db database/tasconnect.db-shm database/tasconnect.db-wal
sqlite3 database/tasconnect.db < database/schema.sql
sqlite3 database/tasconnect.db < database/seed.sql
sqlite3 database/tasconnect.db < database/demo-data.sql
```

- [ ] **Step 4: Verify data loaded correctly**

```bash
sqlite3 database/tasconnect.db "SELECT instrument_status_code, COUNT(*) FROM instruments GROUP BY instrument_status_code;"
```

Expected output (6 rows, 3 each):
```
APPROVED|3
AVAILABLE_FOR_FINANCE|3
FINANCED|3
PENDING_APPROVAL|3
SETTLED|3
SUBMITTED|3
```

```bash
sqlite3 database/tasconnect.db "SELECT COUNT(*) FROM instrument_transition_state;"
# Expected: 6

sqlite3 database/tasconnect.db "SELECT COUNT(*) FROM entity_products;"
# Expected: 1
```

- [ ] **Step 5: Commit**

```bash
git add .gitignore database/demo-data.sql
git commit -m "chore: add .next to gitignore and instrument sample data"
```

---

## Task 2: lib/session.ts — Shared session validation

**Files:**
- Create: `lib/session.ts`

- [ ] **Step 1: Create `lib/session.ts`**

```typescript
import db from '@/lib/db'

const SESSION_COOKIE = 'tasconnect_session'
const IDLE_TIMEOUT_SECONDS = 600

export type SessionContext = {
  userId: string
  entityId: string
  roleCode: string
  driverCode: string
  userEmail: string
}

export { SESSION_COOKIE }

export function getSessionByToken(token: string): SessionContext | null {
  const session = db
    .prepare(
      `SELECT s.user_id, s.entity_id, s.role_code, s.driver_code,
              s.last_active_at, u.user_email
       FROM sessions s
       JOIN driver_users u ON u.user_id = s.user_id
       WHERE s.token = ? AND s.is_active = 1 AND s.is_deleted = 0`
    )
    .get(token) as Record<string, unknown> | undefined

  if (!session) return null

  const rawTs = (session.last_active_at as string).replace(' ', 'T') + 'Z'
  const idleSeconds = (Date.now() - new Date(rawTs).getTime()) / 1000

  if (idleSeconds > IDLE_TIMEOUT_SECONDS) {
    db.prepare(
      `UPDATE sessions
       SET is_active = 0, logged_out_at = datetime('now'), logged_out_reason = 'IDLE_TIMEOUT',
           updated_at = datetime('now'), updated_by_user_id = 'SYSTEM'
       WHERE token = ?`
    ).run(token)
    return null
  }

  db.prepare(
    `UPDATE sessions SET last_active_at = datetime('now'), updated_at = datetime('now') WHERE token = ?`
  ).run(token)

  return {
    userId: session.user_id as string,
    entityId: session.entity_id as string,
    roleCode: session.role_code as string,
    driverCode: session.driver_code as string,
    userEmail: session.user_email as string,
  }
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add lib/session.ts
git commit -m "feat: add shared session validation helper"
```

---

## Task 3: Master data API routes

**Files:**
- Create: `app/api/master/instrument-statuses/route.ts`
- Create: `app/api/master/currencies/route.ts`
- Create: `app/api/master/roles/route.ts`
- Create: `app/api/master/products/route.ts`

- [ ] **Step 1: Create `app/api/master/instrument-statuses/route.ts`**

```typescript
import { NextResponse } from 'next/server'
import db from '@/lib/db'

export async function GET() {
  try {
    const rows = db
      .prepare(
        `SELECT instrument_status_code, instrument_status_name, status_sequence,
                is_initial_state, is_terminal_state, description
         FROM instrument_status_master
         WHERE is_deleted = 0
         ORDER BY status_sequence`
      )
      .all() as Record<string, unknown>[]
    return NextResponse.json({ statuses: rows })
  } catch (err) {
    console.error('[master/instrument-statuses]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 2: Create `app/api/master/currencies/route.ts`**

```typescript
import { NextResponse } from 'next/server'
import db from '@/lib/db'

export async function GET() {
  try {
    const rows = db
      .prepare(
        `SELECT currency_code, currency_name, currency_symbol, decimal_precision
         FROM currencies_master
         WHERE status = 'ACTIVE' AND is_deleted = 0
         ORDER BY currency_code`
      )
      .all() as Record<string, unknown>[]
    return NextResponse.json({ currencies: rows })
  } catch (err) {
    console.error('[master/currencies]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 3: Create `app/api/master/roles/route.ts`**

```typescript
import { NextResponse } from 'next/server'
import db from '@/lib/db'

export async function GET() {
  try {
    const rows = db
      .prepare(
        `SELECT role_code, role_name, role_description, role_category
         FROM roles
         WHERE status = 'ACTIVE' AND is_deleted = 0
         ORDER BY role_code`
      )
      .all() as Record<string, unknown>[]
    return NextResponse.json({ roles: rows })
  } catch (err) {
    console.error('[master/roles]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 4: Create `app/api/master/products/route.ts`**

```typescript
import { NextResponse } from 'next/server'
import db from '@/lib/db'

export async function GET() {
  try {
    const rows = db
      .prepare(
        `SELECT product_id, product_code, product_name, product_family, product_variant, description
         FROM products
         WHERE status = 'ACTIVE' AND is_deleted = 0
         ORDER BY product_family, product_code`
      )
      .all() as Record<string, unknown>[]
    return NextResponse.json({ products: rows })
  } catch (err) {
    console.error('[master/products]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 5: Start dev server and verify all 4 routes**

```bash
npm run dev
```

In another terminal:
```bash
curl -s http://localhost:3000/api/master/instrument-statuses | grep -o '"instrument_status_code":"[^"]*"'
# Expected: 6 status codes

curl -s http://localhost:3000/api/master/currencies | grep -o '"currency_code":"[^"]*"'
# Expected: 14 currency codes

curl -s http://localhost:3000/api/master/roles | grep -o '"role_code":"[^"]*"'
# Expected: 4 role codes

curl -s http://localhost:3000/api/master/products | grep -o '"product_code":"[^"]*"'
# Expected: 7 product codes
```

- [ ] **Step 6: Commit**

```bash
git add app/api/master/
git commit -m "feat: add master data API routes (instrument-statuses, currencies, roles, products)"
```

---

## Task 4: lib/entities.ts + Entity CRUD API routes

**Files:**
- Create: `lib/entities.ts`
- Create: `app/api/entities/route.ts`
- Create: `app/api/entities/[id]/route.ts`
- Create: `app/api/entities/[id]/users/route.ts`
- Create: `app/api/entities/[id]/users/[userId]/route.ts`
- Create: `app/api/entities/[id]/roles/route.ts`
- Create: `app/api/entities/[id]/bank-accounts/route.ts`
- Create: `app/api/entities/[id]/products/route.ts`

- [ ] **Step 1: Create `lib/entities.ts`**

```typescript
import db from '@/lib/db'
import { v4 as uuidv4 } from 'uuid'

export type Entity = {
  entity_id: string
  entity_code: string
  entity_name: string
  entity_type_code: string
  status: string
  country_code: string | null
  email_id: string | null
}

export function listEntities(typeCode?: string): Entity[] {
  const sql = typeCode
    ? `SELECT entity_id, entity_code, entity_name, entity_type_code, status, country_code, email_id
       FROM entities WHERE entity_type_code = ? AND is_deleted = 0 ORDER BY entity_name`
    : `SELECT entity_id, entity_code, entity_name, entity_type_code, status, country_code, email_id
       FROM entities WHERE is_deleted = 0 ORDER BY entity_name`
  return (typeCode ? db.prepare(sql).all(typeCode) : db.prepare(sql).all()) as Entity[]
}

export function getEntityById(entityId: string): Record<string, unknown> | undefined {
  return db
    .prepare(`SELECT * FROM entities WHERE entity_id = ? AND is_deleted = 0`)
    .get(entityId) as Record<string, unknown> | undefined
}

export function createEntity(data: Record<string, unknown>): string {
  const entityId = `ent-${uuidv4().slice(0, 8)}`
  db.prepare(
    `INSERT INTO entities (entity_id, entity_code, entity_name, entity_description,
      entity_type_code, registration_number, tax_identifier, primary_contact_name,
      contact_phone, email_id, address_line_1, city, country_code, status, created_by_user_id)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'ACTIVE',?)`
  ).run(
    entityId, data.entity_code, data.entity_name, data.entity_description ?? null,
    data.entity_type_code, data.registration_number ?? null, data.tax_identifier ?? null,
    data.primary_contact_name ?? null, data.contact_phone ?? null, data.email_id ?? null,
    data.address_line_1 ?? null, data.city ?? null, data.country_code ?? null,
    data.created_by_user_id ?? 'SYSTEM'
  )
  return entityId
}

export function updateEntity(entityId: string, data: Record<string, unknown>, userId: string): boolean {
  const result = db.prepare(
    `UPDATE entities SET entity_name = ?, entity_description = ?, primary_contact_name = ?,
      contact_phone = ?, email_id = ?, address_line_1 = ?, city = ?, country_code = ?,
      updated_at = datetime('now'), updated_by_user_id = ?
     WHERE entity_id = ? AND is_deleted = 0`
  ).run(
    data.entity_name, data.entity_description ?? null, data.primary_contact_name ?? null,
    data.contact_phone ?? null, data.email_id ?? null, data.address_line_1 ?? null,
    data.city ?? null, data.country_code ?? null, userId, entityId
  )
  return (result as { changes: number }).changes > 0
}

export function softDeleteEntity(entityId: string, userId: string): boolean {
  const result = db.prepare(
    `UPDATE entities SET is_deleted = 1, deleted_at = datetime('now'), deleted_by_user_id = ?
     WHERE entity_id = ? AND is_deleted = 0`
  ).run(userId, entityId)
  return (result as { changes: number }).changes > 0
}

export function listEntityUsers(entityId: string): Record<string, unknown>[] {
  return db.prepare(
    `SELECT eu.user_id, eu.user_email, eu.first_name, eu.last_name, eu.role_code,
            eu.user_status_code, eu.login_enabled
     FROM entity_users eu
     WHERE eu.entity_id = ? AND eu.is_deleted = 0
     ORDER BY eu.first_name`
  ).all(entityId) as Record<string, unknown>[]
}

export function getEntityUser(entityId: string, userId: string): Record<string, unknown> | undefined {
  return db.prepare(
    `SELECT * FROM entity_users WHERE entity_id = ? AND user_id = ? AND is_deleted = 0`
  ).get(entityId, userId) as Record<string, unknown> | undefined
}

export function updateEntityUser(entityId: string, userId: string, data: Record<string, unknown>, actorId: string): boolean {
  const result = db.prepare(
    `UPDATE entity_users
     SET first_name = ?, last_name = ?, mobile_number = ?, login_enabled = ?,
         updated_at = datetime('now'), updated_by_user_id = ?
     WHERE entity_id = ? AND user_id = ? AND is_deleted = 0`
  ).run(
    data.first_name, data.last_name ?? null, data.mobile_number ?? null,
    data.login_enabled ?? 1, actorId, entityId, userId
  )
  return (result as { changes: number }).changes > 0
}

export function softDeleteEntityUser(entityId: string, userId: string, actorId: string): boolean {
  const result = db.prepare(
    `UPDATE entity_users SET is_deleted = 1, deleted_at = datetime('now'), deleted_by_user_id = ?
     WHERE entity_id = ? AND user_id = ? AND is_deleted = 0`
  ).run(actorId, entityId, userId)
  return (result as { changes: number }).changes > 0
}

export function listEntityRoles(entityId: string): Record<string, unknown>[] {
  return db.prepare(
    `SELECT er.role_code, r.role_name, er.role_scope, er.status
     FROM entity_roles er
     JOIN roles r ON r.role_code = er.role_code
     WHERE er.entity_id = ? AND er.is_deleted = 0`
  ).all(entityId) as Record<string, unknown>[]
}

export function addEntityRole(entityId: string, roleCode: string, roleScope: string, actorId: string): void {
  db.prepare(
    `INSERT OR IGNORE INTO entity_roles (entity_id, role_code, role_scope, status, created_by_user_id)
     VALUES (?, ?, ?, 'ACTIVE', ?)`
  ).run(entityId, roleCode, roleScope ?? null, actorId)
}

export function listEntityBankAccounts(entityId: string): Record<string, unknown>[] {
  return db.prepare(
    `SELECT entity_bank_account_pk, account_name, account_number_last4,
            swift_bic, currency_code, account_type, is_primary, status
     FROM entity_bank_accounts
     WHERE entity_id = ? AND is_deleted = 0`
  ).all(entityId) as Record<string, unknown>[]
}

export function listEntityProducts(entityId: string): Record<string, unknown>[] {
  return db.prepare(
    `SELECT ep.entity_product_pk, ep.product_id, p.product_name, p.product_code,
            ep.start_date, ep.end_date, ep.status
     FROM entity_products ep
     JOIN products p ON p.product_id = ep.product_id
     WHERE ep.entity_id = ? AND ep.is_deleted = 0`
  ).all(entityId) as Record<string, unknown>[]
}

export function enableEntityProduct(entityId: string, productId: string, actorId: string): void {
  db.prepare(
    `INSERT OR IGNORE INTO entity_products (entity_id, product_id, start_date, status, created_by_user_id)
     VALUES (?, ?, date('now'), 'ACTIVE', ?)`
  ).run(entityId, productId, actorId)
}
```

- [ ] **Step 2: Create `app/api/entities/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { listEntities, createEntity } from '@/lib/entities'

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    const typeCode = req.nextUrl.searchParams.get('type') ?? undefined
    return NextResponse.json({ entities: listEntities(typeCode) })
  } catch (err) {
    console.error('[entities GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    if (!body.entity_code || !body.entity_name || !body.entity_type_code) {
      return NextResponse.json({ error: 'entity_code, entity_name, and entity_type_code are required.' }, { status: 400 })
    }
    const entityId = createEntity({ ...body, created_by_user_id: session.userId })
    return NextResponse.json({ entityId }, { status: 201 })
  } catch (err) {
    console.error('[entities POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 3: Create `app/api/entities/[id]/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { getEntityById, updateEntity, softDeleteEntity } from '@/lib/entities'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    const entity = getEntityById(params.id)
    if (!entity) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ entity })
  } catch (err) {
    console.error('[entities/[id] GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    const updated = updateEntity(params.id, body, session.userId)
    if (!updated) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[entities/[id] PUT]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const deleted = softDeleteEntity(params.id, session.userId)
    if (!deleted) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[entities/[id] DELETE]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 4: Create `app/api/entities/[id]/users/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { listEntityUsers } from '@/lib/entities'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    return NextResponse.json({ users: listEntityUsers(params.id) })
  } catch (err) {
    console.error('[entities/[id]/users GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 5: Create `app/api/entities/[id]/users/[userId]/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { getEntityUser, updateEntityUser, softDeleteEntityUser } from '@/lib/entities'

export async function GET(req: NextRequest, { params }: { params: { id: string; userId: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    const user = getEntityUser(params.id, params.userId)
    if (!user) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ user })
  } catch (err) {
    console.error('[entities/[id]/users/[userId] GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string; userId: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    const updated = updateEntityUser(params.id, params.userId, body, session.userId)
    if (!updated) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[entities/[id]/users/[userId] PUT]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string; userId: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const deleted = softDeleteEntityUser(params.id, params.userId, session.userId)
    if (!deleted) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[entities/[id]/users/[userId] DELETE]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 6: Create `app/api/entities/[id]/roles/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { listEntityRoles, addEntityRole } from '@/lib/entities'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    return NextResponse.json({ roles: listEntityRoles(params.id) })
  } catch (err) {
    console.error('[entities/[id]/roles GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    if (!body.role_code) {
      return NextResponse.json({ error: 'role_code is required.' }, { status: 400 })
    }
    addEntityRole(params.id, body.role_code, body.role_scope ?? null, session.userId)
    return NextResponse.json({ success: true }, { status: 201 })
  } catch (err) {
    console.error('[entities/[id]/roles POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 7: Create `app/api/entities/[id]/bank-accounts/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { listEntityBankAccounts } from '@/lib/entities'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    return NextResponse.json({ bankAccounts: listEntityBankAccounts(params.id) })
  } catch (err) {
    console.error('[entities/[id]/bank-accounts GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 8: Create `app/api/entities/[id]/products/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { listEntityProducts, enableEntityProduct } from '@/lib/entities'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    return NextResponse.json({ products: listEntityProducts(params.id) })
  } catch (err) {
    console.error('[entities/[id]/products GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    if (!body.product_id) {
      return NextResponse.json({ error: 'product_id is required.' }, { status: 400 })
    }
    enableEntityProduct(params.id, body.product_id, session.userId)
    return NextResponse.json({ success: true }, { status: 201 })
  } catch (err) {
    console.error('[entities/[id]/products POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 9: Verify entity routes with curl (requires active session cookie)**

First, log in to get a session cookie:
```bash
curl -c cookies.txt -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"user_email":"james.chen@dbs.com","password":"Demo@1234!"}'
# Expected: {"userId":"usr-dbs-bank-001","roleCode":"BANK_USER",...}
```

Then test entity list:
```bash
curl -b cookies.txt -s http://localhost:3000/api/entities | grep -o '"entity_name":"[^"]*"'
# Expected: 4 entity names

curl -b cookies.txt -s http://localhost:3000/api/entities/ent-supp-fast-001/products
# Expected: {"products":[{"product_code":"PF_DD",...}]}
```

Clean up:
```bash
rm -f cookies.txt
```

- [ ] **Step 10: Commit**

```bash
git add lib/entities.ts app/api/entities/
git commit -m "feat: add entity CRUD API routes and lib/entities.ts"
```

---

## Task 5: lib/invoices.ts + Instrument API routes

**Files:**
- Create: `lib/invoices.ts`
- Create: `app/api/instruments/route.ts`
- Create: `app/api/instruments/[id]/route.ts`
- Create: `app/api/instruments/[id]/status/route.ts`

- [ ] **Step 1: Create `lib/invoices.ts`**

```typescript
import db from '@/lib/db'
import { v4 as uuidv4 } from 'uuid'

export const DD_PRODUCT_CODE = 'PF_DD'

export type Invoice = {
  instrument_id: string
  source_document_number: string
  counterparty_name: string
  document_date: string | null
  due_date: string
  document_currency_amount: number
  currency_code: string
  instrument_status_code: string
}

export type AllowedAction = {
  action_code: string
  action_name: string
  next_instrument_status_code: string
}

export function resolveDDProductId(): string | null {
  const row = db
    .prepare(`SELECT product_id FROM products WHERE product_code = ? AND is_deleted = 0`)
    .get(DD_PRODUCT_CODE) as { product_id: string } | undefined
  return row?.product_id ?? null
}

export function validateEntityProduct(entityId: string, productId: string): boolean {
  const row = db
    .prepare(
      `SELECT 1 FROM entity_products
       WHERE entity_id = ? AND product_id = ? AND status = 'ACTIVE' AND is_deleted = 0`
    )
    .get(entityId, productId)
  return !!row
}

export function validateEntityUser(entityId: string, userId: string): boolean {
  const row = db
    .prepare(
      `SELECT 1 FROM entity_users
       WHERE entity_id = ? AND user_id = ? AND user_status_code = 'ACTIVATED'
         AND login_enabled = 1 AND is_deleted = 0`
    )
    .get(entityId, userId)
  return !!row
}

export function getInvoicesByStatus(entityId: string, productId: string, statusCode: string): Invoice[] {
  return db
    .prepare(
      `SELECT
         i.instrument_id,
         i.source_document_number,
         e.entity_name AS counterparty_name,
         i.document_date,
         i.due_date,
         i.document_currency_amount,
         i.currency_code,
         i.instrument_status_code
       FROM instruments i
       JOIN entities e ON e.entity_id = i.counterparty_entity_id
       WHERE i.entity_id = ?
         AND i.product_id = ?
         AND i.instrument_status_code = ?
         AND i.is_deleted = 0
       ORDER BY i.due_date ASC`
    )
    .all(entityId, productId, statusCode) as Invoice[]
}

export function getAllowedActions(entityId: string, productId: string, statusCode: string): AllowedAction[] {
  return db
    .prepare(
      `SELECT action_code, action_name, next_instrument_status_code
       FROM instrument_transition_state
       WHERE entity_id = ? AND product_id = ? AND current_instrument_status_code = ?
         AND status = 'ACTIVE' AND is_deleted = 0`
    )
    .all(entityId, productId, statusCode) as AllowedAction[]
}

export function getInstrumentById(instrumentId: string): Record<string, unknown> | undefined {
  return db
    .prepare(`SELECT * FROM instruments WHERE instrument_id = ? AND is_deleted = 0`)
    .get(instrumentId) as Record<string, unknown> | undefined
}

export function transitionInstrumentStatus(
  instrumentId: string,
  newStatusCode: string,
  actionCode: string,
  actionName: string,
  userId: string,
  remarks?: string
): void {
  const current = getInstrumentById(instrumentId)
  if (!current) throw new Error(`Instrument ${instrumentId} not found`)

  db.prepare(
    `UPDATE instruments
     SET instrument_status_code = ?, updated_at = datetime('now'), updated_by_user_id = ?
     WHERE instrument_id = ?`
  ).run(newStatusCode, userId, instrumentId)

  db.prepare(
    `INSERT INTO instrument_status_history
       (instrument_id, from_instrument_status_code, to_instrument_status_code,
        action_code, action_name, action_taken_by_user_id, action_taken_at, remarks, created_by_user_id)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now'), ?, ?)`
  ).run(
    instrumentId,
    current.instrument_status_code,
    newStatusCode,
    actionCode,
    actionName,
    userId,
    remarks ?? null,
    userId
  )
}

export function listAllInstruments(entityId: string): Record<string, unknown>[] {
  return db
    .prepare(
      `SELECT i.*, e.entity_name AS counterparty_name
       FROM instruments i
       JOIN entities e ON e.entity_id = i.counterparty_entity_id
       WHERE i.entity_id = ? AND i.is_deleted = 0
       ORDER BY i.due_date ASC`
    )
    .all(entityId) as Record<string, unknown>[]
}

export function createInstrument(data: Record<string, unknown>): string {
  const instrumentId = `inv-${uuidv4().slice(0, 8)}`
  db.prepare(
    `INSERT INTO instruments
       (instrument_id, instrument_type, source_document_number, entity_id, counterparty_entity_id,
        due_date, document_date, currency_code, document_currency_amount, outstanding_amount,
        financed_amount, company_code, fiscal_year, instrument_status_code, product_id,
        is_finance_eligible, created_by_user_id)
     VALUES (?,?,?,?,?,?,?,?,?,?,0,?,?,?,'AVAILABLE_FOR_FINANCE',?,1,?)`
  ).run(
    instrumentId,
    data.instrument_type ?? 'INVOICE',
    data.source_document_number,
    data.entity_id,
    data.counterparty_entity_id,
    data.due_date,
    data.document_date ?? null,
    data.currency_code,
    data.document_currency_amount,
    data.document_currency_amount,
    data.company_code ?? null,
    data.fiscal_year ?? null,
    data.product_id ?? null,
    data.created_by_user_id ?? 'SYSTEM'
  )
  return instrumentId
}

export function updateInstrument(instrumentId: string, data: Record<string, unknown>, userId: string): boolean {
  const result = db.prepare(
    `UPDATE instruments
     SET due_date = ?, document_date = ?, document_currency_amount = ?,
         outstanding_amount = ?, currency_code = ?, remarks = ?,
         updated_at = datetime('now'), updated_by_user_id = ?
     WHERE instrument_id = ? AND is_deleted = 0`
  ).run(
    data.due_date,
    data.document_date ?? null,
    data.document_currency_amount,
    data.outstanding_amount ?? data.document_currency_amount,
    data.currency_code,
    data.remarks ?? null,
    userId,
    instrumentId
  )
  return (result as { changes: number }).changes > 0
}

export function softDeleteInstrument(instrumentId: string, userId: string): boolean {
  const result = db.prepare(
    `UPDATE instruments SET is_deleted = 1, deleted_at = datetime('now'), deleted_by_user_id = ?
     WHERE instrument_id = ? AND is_deleted = 0`
  ).run(userId, instrumentId)
  return (result as { changes: number }).changes > 0
}
```

- [ ] **Step 2: Create `app/api/instruments/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import {
  resolveDDProductId, validateEntityProduct, validateEntityUser,
  getInvoicesByStatus, getAllowedActions, listAllInstruments, createInstrument
} from '@/lib/invoices'

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    if (!validateEntityUser(session.entityId, session.userId)) {
      return NextResponse.json({ error: 'User not active for this entity.' }, { status: 403 })
    }

    const productId = resolveDDProductId()
    if (!productId || !validateEntityProduct(session.entityId, productId)) {
      return NextResponse.json({ error: 'Entity not enabled for Dynamic Discounting.' }, { status: 403 })
    }

    const statusCode = req.nextUrl.searchParams.get('status')
    if (!statusCode) {
      return NextResponse.json({ invoices: listAllInstruments(session.entityId) })
    }

    const invoices = getInvoicesByStatus(session.entityId, productId, statusCode)
    const allowedActions = getAllowedActions(session.entityId, productId, statusCode)
    return NextResponse.json({ invoices, allowedActions })
  } catch (err) {
    console.error('[instruments GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    if (!body.source_document_number || !body.counterparty_entity_id || !body.due_date || !body.currency_code || !body.document_currency_amount) {
      return NextResponse.json({ error: 'source_document_number, counterparty_entity_id, due_date, currency_code, and document_currency_amount are required.' }, { status: 400 })
    }

    const instrumentId = createInstrument({
      ...body,
      entity_id: session.entityId,
      created_by_user_id: session.userId,
    })
    return NextResponse.json({ instrumentId }, { status: 201 })
  } catch (err) {
    console.error('[instruments POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 3: Create `app/api/instruments/[id]/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { getInstrumentById, updateInstrument, softDeleteInstrument } from '@/lib/invoices'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    const instrument = getInstrumentById(params.id)
    if (!instrument) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ instrument })
  } catch (err) {
    console.error('[instruments/[id] GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    const updated = updateInstrument(params.id, body, session.userId)
    if (!updated) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[instruments/[id] PUT]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const deleted = softDeleteInstrument(params.id, session.userId)
    if (!deleted) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[instruments/[id] DELETE]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 4: Create `app/api/instruments/[id]/status/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import {
  getInstrumentById, getAllowedActions, transitionInstrumentStatus,
  getInvoicesByStatus, resolveDDProductId
} from '@/lib/invoices'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    const { newStatusCode, remarks } = body
    if (!newStatusCode) {
      return NextResponse.json({ error: 'newStatusCode is required.' }, { status: 400 })
    }

    const instrument = getInstrumentById(params.id)
    if (!instrument) return NextResponse.json({ error: 'Instrument not found.' }, { status: 404 })

    const productId = resolveDDProductId()
    if (!productId) return NextResponse.json({ error: 'Product not found.' }, { status: 500 })

    const allowedActions = getAllowedActions(session.entityId, productId, instrument.instrument_status_code as string)
    const matchedAction = allowedActions.find(a => a.next_instrument_status_code === newStatusCode)
    if (!matchedAction) {
      return NextResponse.json(
        { error: `Transition from ${instrument.instrument_status_code} to ${newStatusCode} is not allowed.` },
        { status: 422 }
      )
    }

    transitionInstrumentStatus(
      params.id, newStatusCode,
      matchedAction.action_code, matchedAction.action_name,
      session.userId, remarks
    )

    const updatedInvoices = getInvoicesByStatus(session.entityId, productId, newStatusCode)
    const nextAllowedActions = getNextAllowedActions(session.entityId, productId, newStatusCode)
    return NextResponse.json({ invoices: updatedInvoices, allowedActions: nextAllowedActions })
  } catch (err) {
    console.error('[instruments/[id]/status POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 5: Verify instrument API with curl**

```bash
# Login first
curl -c cookies.txt -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"user_email":"raj.kumar@fastparts.com.my","password":"Demo@1234!"}'

# List invoices for AVAILABLE_FOR_FINANCE tab
curl -b cookies.txt -s "http://localhost:3000/api/instruments?status=AVAILABLE_FOR_FINANCE" | \
  python -m json.tool
# Expected: {"invoices":[...],"allowedActions":[{"action_code":"SUBMIT",...}]}

# Transition first invoice to PENDING_APPROVAL
curl -b cookies.txt -s -X POST \
  "http://localhost:3000/api/instruments/inv-af-001/status" \
  -H "Content-Type: application/json" \
  -d '{"newStatusCode":"PENDING_APPROVAL"}' | python -m json.tool
# Expected: {"invoices":[3 PENDING_APPROVAL invoices],"allowedActions":[APPROVE, REJECT]}

rm -f cookies.txt
```

- [ ] **Step 6: Commit**

```bash
git add lib/invoices.ts app/api/instruments/
git commit -m "feat: add invoice data layer and instrument CRUD + status transition API"
```

---

## Task 6: lib/programs.ts + Program API routes

**Files:**
- Create: `lib/programs.ts`
- Create: `app/api/programs/route.ts`
- Create: `app/api/programs/[id]/route.ts`
- Create: `app/api/programs/[id]/status/route.ts`

- [ ] **Step 1: Create `lib/programs.ts`**

```typescript
import db from '@/lib/db'
import { v4 as uuidv4 } from 'uuid'

export function listPrograms(entityId: string): Record<string, unknown>[] {
  return db
    .prepare(
      `SELECT p.*, e.entity_name AS counterparty_name, b.entity_name AS bank_name,
              pr.product_name
       FROM programs p
       JOIN entities e ON e.entity_id = p.counterparty_entity_id
       JOIN entities b ON b.entity_id = p.bank_entity_id
       JOIN products pr ON pr.product_id = p.product_id
       WHERE p.entity_id = ? AND p.is_deleted = 0
       ORDER BY p.due_date ASC`
    )
    .all(entityId) as Record<string, unknown>[]
}

export function getProgramById(programId: string): Record<string, unknown> | undefined {
  return db
    .prepare(`SELECT * FROM programs WHERE program_id = ? AND is_deleted = 0`)
    .get(programId) as Record<string, unknown> | undefined
}

export function createProgram(data: Record<string, unknown>): string {
  const programId = `prog-${uuidv4().slice(0, 8)}`
  db.prepare(
    `INSERT INTO programs
       (program_id, entity_id, counterparty_entity_id, product_id, instrument_id,
        currency_code, submission_date, due_date, amount, bank_entity_id,
        program_status_code, created_by_user_id)
     VALUES (?,?,?,?,?,?,?,?,?,'CREATED',?)`
  ).run(
    programId,
    data.entity_id,
    data.counterparty_entity_id,
    data.product_id,
    data.instrument_id,
    data.currency_code,
    data.submission_date ?? null,
    data.due_date,
    data.amount,
    data.bank_entity_id,
    data.created_by_user_id ?? 'SYSTEM'
  )
  return programId
}

export function updateProgram(programId: string, data: Record<string, unknown>, userId: string): boolean {
  const result = db.prepare(
    `UPDATE programs
     SET due_date = ?, amount = ?, remarks = ?,
         updated_at = datetime('now'), updated_by_user_id = ?
     WHERE program_id = ? AND is_deleted = 0`
  ).run(data.due_date, data.amount, data.remarks ?? null, userId, programId)
  return (result as { changes: number }).changes > 0
}

export function softDeleteProgram(programId: string, userId: string): boolean {
  const result = db.prepare(
    `UPDATE programs SET is_deleted = 1, deleted_at = datetime('now'), deleted_by_user_id = ?
     WHERE program_id = ? AND is_deleted = 0`
  ).run(userId, programId)
  return (result as { changes: number }).changes > 0
}

export function getAllowedProgramTransitions(entityId: string, productId: string, statusCode: string): Record<string, unknown>[] {
  return db
    .prepare(
      `SELECT action_code, action_name, next_program_status_code
       FROM program_transition_state
       WHERE entity_id = ? AND product_id = ? AND current_program_status_code = ?
         AND status = 'ACTIVE' AND is_deleted = 0`
    )
    .all(entityId, productId, statusCode) as Record<string, unknown>[]
}

export function transitionProgramStatus(
  programId: string,
  entityId: string,
  newStatusCode: string,
  actionCode: string,
  actionName: string,
  userId: string,
  remarks?: string
): void {
  const current = getProgramById(programId)
  if (!current) throw new Error(`Program ${programId} not found`)

  db.prepare(
    `UPDATE programs
     SET program_status_code = ?, updated_at = datetime('now'), updated_by_user_id = ?
     WHERE program_id = ?`
  ).run(newStatusCode, userId, programId)

  db.prepare(
    `INSERT INTO program_status_history
       (program_pk, program_id, entity_id, from_program_status_code, to_program_status_code,
        action_code, action_name, action_taken_by_user_id, action_taken_at, remarks, created_by_user_id)
     VALUES (?,?,?,?,?,?,?,?,datetime('now'),?,?)`
  ).run(
    current.program_pk,
    programId,
    entityId,
    current.program_status_code,
    newStatusCode,
    actionCode,
    actionName,
    userId,
    remarks ?? null,
    userId
  )
}
```

- [ ] **Step 2: Create `app/api/programs/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { listPrograms, createProgram } from '@/lib/programs'

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    return NextResponse.json({ programs: listPrograms(session.entityId) })
  } catch (err) {
    console.error('[programs GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    if (!body.counterparty_entity_id || !body.product_id || !body.instrument_id || !body.currency_code || !body.amount || !body.due_date || !body.bank_entity_id) {
      return NextResponse.json({ error: 'counterparty_entity_id, product_id, instrument_id, currency_code, amount, due_date, and bank_entity_id are required.' }, { status: 400 })
    }
    const programId = createProgram({ ...body, entity_id: session.entityId, created_by_user_id: session.userId })
    return NextResponse.json({ programId }, { status: 201 })
  } catch (err) {
    console.error('[programs POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 3: Create `app/api/programs/[id]/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { getProgramById, updateProgram, softDeleteProgram } from '@/lib/programs'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !getSessionByToken(token)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
    const program = getProgramById(params.id)
    if (!program) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ program })
  } catch (err) {
    console.error('[programs/[id] GET]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    const updated = updateProgram(params.id, body, session.userId)
    if (!updated) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[programs/[id] PUT]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const deleted = softDeleteProgram(params.id, session.userId)
    if (!deleted) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[programs/[id] DELETE]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 4: Create `app/api/programs/[id]/status/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSessionByToken, SESSION_COOKIE } from '@/lib/session'
import { getProgramById, getAllowedProgramTransitions, transitionProgramStatus } from '@/lib/programs'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? getSessionByToken(token) : null
    if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

    const body = await req.json()
    const { newStatusCode, remarks } = body
    if (!newStatusCode) return NextResponse.json({ error: 'newStatusCode is required.' }, { status: 400 })

    const program = getProgramById(params.id)
    if (!program) return NextResponse.json({ error: 'Program not found.' }, { status: 404 })

    const allowedTransitions = getAllowedProgramTransitions(
      session.entityId, program.product_id as string, program.program_status_code as string
    )
    const matched = allowedTransitions.find((t: Record<string, unknown>) => t.next_program_status_code === newStatusCode)
    if (!matched) {
      return NextResponse.json(
        { error: `Transition from ${program.program_status_code} to ${newStatusCode} is not allowed.` },
        { status: 422 }
      )
    }

    transitionProgramStatus(
      params.id, session.entityId, newStatusCode,
      matched.action_code as string, matched.action_name as string,
      session.userId, remarks
    )
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[programs/[id]/status POST]', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
```

- [ ] **Step 5: Verify TypeScript compiles**

```bash
npx tsc --noEmit
# Expected: no errors
```

- [ ] **Step 6: Commit**

```bash
git add lib/programs.ts app/api/programs/
git commit -m "feat: add program CRUD API routes and lib/programs.ts"
```

---

## Task 7: Dashboard page — server component with tiles

**Files:**
- Modify: `app/dashboard/page.tsx`
- Create: `components/dashboard/DashboardTile.tsx`
- Create: `components/dashboard/LogoutButton.tsx`

- [ ] **Step 1: Create `components/dashboard/LogoutButton.tsx`**

```typescript
'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function LogoutButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleLogout() {
    setLoading(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      router.push('/login')
    }
  }

  return (
    <button
      onClick={handleLogout}
      disabled={loading}
      aria-label="Log out"
      className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2
                 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none
                 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2
                 disabled:opacity-50 disabled:cursor-not-allowed transition duration-150"
    >
      {loading ? (
        <>
          <svg className="animate-spin h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Signing out...
        </>
      ) : (
        <>
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Log Out
        </>
      )}
    </button>
  )
}
```

- [ ] **Step 2: Create `components/dashboard/DashboardTile.tsx`**

```typescript
import Link from 'next/link'

type Props = {
  href: string
  icon: string
  title: string
  subtitle: string
}

export default function DashboardTile({ href, icon, title, subtitle }: Props) {
  return (
    <Link
      href={href}
      className="group flex flex-col items-center gap-4 rounded-2xl border border-gray-100
                 bg-white p-8 shadow-sm hover:shadow-md hover:border-indigo-200
                 transition-all duration-200 cursor-pointer"
    >
      <span className="text-5xl" aria-hidden="true">{icon}</span>
      <div className="text-center">
        <p className="text-base font-semibold text-gray-900 group-hover:text-indigo-700 transition-colors">
          {title}
        </p>
        <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
      </div>
      <span className="text-indigo-400 group-hover:translate-x-1 transition-transform text-lg" aria-hidden="true">
        →
      </span>
    </Link>
  )
}
```

- [ ] **Step 3: Replace `app/dashboard/page.tsx` with server component**

```typescript
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import db from '@/lib/db'
import { getSessionByToken } from '@/lib/session'
import DashboardTile from '@/components/dashboard/DashboardTile'
import LogoutButton from '@/components/dashboard/LogoutButton'

const TILES = [
  {
    href: '/invoices',
    icon: '🧾',
    title: 'Manage Invoices',
    subtitle: 'View, approve and submit invoices for financing',
  },
  {
    href: '/user-management',
    icon: '👥',
    title: 'User Management',
    subtitle: 'Add and manage platform users',
  },
  {
    href: '/manage-banks',
    icon: '🏦',
    title: 'Manage Banks',
    subtitle: 'Configure bank accounts and relationships',
  },
]

export default async function DashboardPage() {
  const cookieStore = cookies()
  const token = cookieStore.get('tasconnect_session')?.value
  const session = token ? getSessionByToken(token) : null
  if (!session) redirect('/login')

  const userProfile = db
    .prepare(`SELECT first_name FROM entity_users WHERE user_id = ? AND is_deleted = 0`)
    .get(session.userId) as { first_name: string } | undefined
  const displayName = userProfile?.first_name ?? session.userEmail.split('@')[0]

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-indigo-600 font-bold text-xl tracking-tight">TASConnect</span>
            <span className="text-gray-300 text-lg">|</span>
            <span className="text-gray-600 text-sm font-medium">Working Capital Platform</span>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Welcome back, {displayName}</h1>
          <p className="mt-1 text-sm text-gray-500">What would you like to do today?</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {TILES.map((tile) => (
            <DashboardTile key={tile.href} {...tile} />
          ))}
        </div>
      </main>
    </div>
  )
}
```

- [ ] **Step 4: Verify in browser**

With the dev server running:
1. Navigate to `http://localhost:3000/login`
2. Log in with `raj.kumar@fastparts.com.my` / `Demo@1234!`
3. Confirm redirect to `/dashboard`
4. Confirm: welcome message shows "Welcome back, Raj"
5. Confirm: 3 tiles visible with icons, titles, subtitles
6. Confirm: clicking "User Management" goes to `/user-management` (may 404 until Task 10)
7. Confirm: Log Out button works

- [ ] **Step 5: Commit**

```bash
git add app/dashboard/page.tsx components/dashboard/
git commit -m "feat: replace dashboard stub with server component tile grid"
```

---

## Task 8: Invoice page + InvoiceTabs component

**Files:**
- Create: `app/invoices/page.tsx`
- Create: `components/invoices/InvoiceTabs.tsx`

- [ ] **Step 1: Create `components/invoices/InvoiceTabs.tsx`**

```typescript
'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

const TABS = [
  { code: 'AVAILABLE_FOR_FINANCE', label: 'Available for Finance' },
  { code: 'PENDING_APPROVAL',      label: 'Pending Approval' },
  { code: 'APPROVED',              label: 'Approved' },
  { code: 'SUBMITTED',             label: 'Submitted' },
  { code: 'FINANCED',              label: 'Financed' },
  { code: 'SETTLED',               label: 'Settled' },
]

export default function InvoiceTabs() {
  const searchParams = useSearchParams()
  const activeTab = searchParams.get('tab') ?? 'AVAILABLE_FOR_FINANCE'

  return (
    <div className="border-b border-gray-200 overflow-x-auto">
      <nav className="flex -mb-px min-w-max" aria-label="Invoice status tabs">
        {TABS.map((tab) => {
          const isActive = tab.code === activeTab
          return (
            <Link
              key={tab.code}
              href={`/invoices?tab=${tab.code}`}
              className={`whitespace-nowrap px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                isActive
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              {tab.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
```

- [ ] **Step 2: Create `app/invoices/page.tsx`**

```typescript
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getSessionByToken } from '@/lib/session'
import {
  resolveDDProductId, validateEntityProduct, validateEntityUser,
  getInvoicesByStatus, getAllowedActions
} from '@/lib/invoices'
import InvoiceTabs from '@/components/invoices/InvoiceTabs'
import InvoiceTable from '@/components/invoices/InvoiceTable'
import LogoutButton from '@/components/dashboard/LogoutButton'

type Props = {
  searchParams: { tab?: string }
}

const DEFAULT_TAB = 'AVAILABLE_FOR_FINANCE'

export default async function InvoicesPage({ searchParams }: Props) {
  const cookieStore = cookies()
  const token = cookieStore.get('tasconnect_session')?.value
  const session = token ? getSessionByToken(token) : null
  if (!session) redirect('/login')

  const activeTab = searchParams.tab ?? DEFAULT_TAB

  if (!validateEntityUser(session.entityId, session.userId)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-red-600">Your account is not active for this entity.</p>
      </div>
    )
  }

  const productId = resolveDDProductId()
  const productEnabled = productId ? validateEntityProduct(session.entityId, productId) : false

  const invoices = productId && productEnabled
    ? getInvoicesByStatus(session.entityId, productId, activeTab)
    : []
  const allowedActions = productId && productEnabled
    ? getAllowedActions(session.entityId, productId, activeTab)
    : []

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-indigo-600 font-bold text-xl tracking-tight">TASConnect</span>
            <span className="text-gray-300 text-lg">|</span>
            <span className="text-gray-600 text-sm font-medium">Working Capital Platform</span>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center gap-2 text-sm text-gray-500">
          <Link href="/dashboard" className="hover:text-indigo-600 transition-colors">
            Dashboard
          </Link>
          <span>›</span>
          <span className="text-gray-900 font-medium">Manage Invoices</span>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
          <div className="px-6 pt-6 pb-0">
            <h1 className="text-xl font-bold text-gray-900 mb-4">Manage Invoices</h1>
            <InvoiceTabs />
          </div>

          <div className="p-6">
            {!productEnabled ? (
              <p className="text-sm text-gray-500 py-8 text-center">
                Dynamic Discounting is not enabled for your entity.
              </p>
            ) : (
              <InvoiceTable
                invoices={invoices}
                allowedActions={allowedActions}
                activeTab={activeTab}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
```

- [ ] **Step 3: Verify page renders (InvoiceTable not yet built — will show import error)**

```bash
npx tsc --noEmit
# Will error on missing InvoiceTable — expected until Task 9
```

- [ ] **Step 4: Commit InvoiceTabs now (page commit deferred to Task 9)**

```bash
git add components/invoices/InvoiceTabs.tsx
git commit -m "feat: add InvoiceTabs client component"
```

---

## Task 9: InvoiceTable + StatusActionButton components

**Files:**
- Create: `components/invoices/StatusActionButton.tsx`
- Create: `components/invoices/InvoiceTable.tsx`
- Commit: `app/invoices/page.tsx` (created in Task 8)

- [ ] **Step 1: Create `components/invoices/StatusActionButton.tsx`**

```typescript
'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

type Props = {
  instrumentId: string
  actionCode: string
  actionName: string
  nextStatusCode: string
}

export default function StatusActionButton({ instrumentId, actionCode, actionName, nextStatusCode }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleClick() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/instruments/${instrumentId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newStatusCode: nextStatusCode }),
      })
      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? 'Action failed.')
        return
      }
      router.refresh()
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={loading}
        className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-1.5
                   text-xs font-medium text-white hover:bg-indigo-700 focus:outline-none
                   focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1
                   disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        aria-label={`${actionName} invoice`}
      >
        {loading ? (
          <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : null}
        {actionName}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}
```

- [ ] **Step 2: Create `components/invoices/InvoiceTable.tsx`**

```typescript
'use client'

import { Suspense } from 'react'
import StatusActionButton from './StatusActionButton'

type Invoice = {
  instrument_id: string
  source_document_number: string
  counterparty_name: string
  document_date: string | null
  due_date: string
  document_currency_amount: number
  currency_code: string
  instrument_status_code: string
}

type AllowedAction = {
  action_code: string
  action_name: string
  next_instrument_status_code: string
}

type Props = {
  invoices: Invoice[]
  allowedActions: AllowedAction[]
  activeTab: string
}

function formatAmount(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-SG', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

function isDueDateOverdue(dueDateStr: string): boolean {
  return new Date(dueDateStr) < new Date()
}

export default function InvoiceTable({ invoices, allowedActions, activeTab }: Props) {
  if (invoices.length === 0) {
    return (
      <p className="text-sm text-gray-400 py-12 text-center">
        No invoices in this status.
      </p>
    )
  }

  const hasActions = allowedActions.length > 0

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-100">
        <thead>
          <tr className="bg-gray-50">
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Invoice #
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Counterparty
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Doc Date
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Due Date
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Amount
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
              CCY
            </th>
            {hasActions && (
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Action
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50 bg-white">
          {invoices.map((inv) => (
            <tr key={inv.instrument_id} className="hover:bg-gray-50 transition-colors">
              <td className="px-4 py-3 text-sm font-medium text-gray-900">
                {inv.source_document_number}
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">
                {inv.counterparty_name}
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">
                {formatDate(inv.document_date)}
              </td>
              <td className={`px-4 py-3 text-sm font-medium ${
                isDueDateOverdue(inv.due_date) ? 'text-red-600' : 'text-gray-600'
              }`}>
                {formatDate(inv.due_date)}
              </td>
              <td className="px-4 py-3 text-sm text-right font-medium text-gray-900">
                {formatAmount(inv.document_currency_amount, inv.currency_code)}
              </td>
              <td className="px-4 py-3 text-sm text-gray-500">
                {inv.currency_code}
              </td>
              {hasActions && (
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Suspense fallback={null}>
                      {allowedActions.map((action) => (
                        <StatusActionButton
                          key={action.action_code}
                          instrumentId={inv.instrument_id}
                          actionCode={action.action_code}
                          actionName={action.action_name}
                          nextStatusCode={action.next_instrument_status_code}
                        />
                      ))}
                    </Suspense>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
# Expected: no errors
```

- [ ] **Step 4: Verify invoice screen in browser**

With dev server running, log in as `raj.kumar@fastparts.com.my` / `Demo@1234!`, then:

1. Click "Manage Invoices" from dashboard
2. Confirm `/invoices` page loads with 6 tabs
3. Default tab "Available for Finance" should show 3 invoices
4. Confirm table columns: Invoice #, Counterparty, Doc Date, Due Date, Amount, CCY, Action
5. Confirm "Submit for Approval" button visible on each row
6. Click "Submit for Approval" on one invoice — the row should disappear from this tab
7. Click "Pending Approval" tab — confirm 4 invoices now (3 original + 1 newly submitted)
8. Confirm "Approve" and "Reject" buttons on Pending Approval rows
9. Click other tabs (Approved, Submitted, Financed, Settled) — confirm correct counts
10. Confirm overdue due dates appear in red

- [ ] **Step 5: Commit**

```bash
git add app/invoices/page.tsx components/invoices/
git commit -m "feat: add invoice screen, InvoiceTable, and StatusActionButton"
```

---

## Task 10: Placeholder pages

**Files:**
- Create: `app/user-management/page.tsx`
- Create: `app/manage-banks/page.tsx`

- [ ] **Step 1: Create `app/user-management/page.tsx`**

```typescript
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getSessionByToken } from '@/lib/session'
import LogoutButton from '@/components/dashboard/LogoutButton'

export default async function UserManagementPage() {
  const cookieStore = cookies()
  const token = cookieStore.get('tasconnect_session')?.value
  const session = token ? getSessionByToken(token) : null
  if (!session) redirect('/login')

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-indigo-600 font-bold text-xl tracking-tight">TASConnect</span>
            <span className="text-gray-300 text-lg">|</span>
            <span className="text-gray-600 text-sm font-medium">Working Capital Platform</span>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center gap-2 text-sm text-gray-500">
          <Link href="/dashboard" className="hover:text-indigo-600 transition-colors">
            Dashboard
          </Link>
          <span>›</span>
          <span className="text-gray-900 font-medium">User Management</span>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
          <span className="text-5xl" aria-hidden="true">👥</span>
          <h1 className="mt-4 text-xl font-bold text-gray-900">User Management</h1>
          <p className="mt-2 text-sm text-gray-500">This feature is coming soon.</p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            ← Back to Dashboard
          </Link>
        </div>
      </main>
    </div>
  )
}
```

- [ ] **Step 2: Create `app/manage-banks/page.tsx`**

```typescript
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getSessionByToken } from '@/lib/session'
import LogoutButton from '@/components/dashboard/LogoutButton'

export default async function ManageBanksPage() {
  const cookieStore = cookies()
  const token = cookieStore.get('tasconnect_session')?.value
  const session = token ? getSessionByToken(token) : null
  if (!session) redirect('/login')

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-indigo-600 font-bold text-xl tracking-tight">TASConnect</span>
            <span className="text-gray-300 text-lg">|</span>
            <span className="text-gray-600 text-sm font-medium">Working Capital Platform</span>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center gap-2 text-sm text-gray-500">
          <Link href="/dashboard" className="hover:text-indigo-600 transition-colors">
            Dashboard
          </Link>
          <span>›</span>
          <span className="text-gray-900 font-medium">Manage Banks</span>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
          <span className="text-5xl" aria-hidden="true">🏦</span>
          <h1 className="mt-4 text-xl font-bold text-gray-900">Manage Banks</h1>
          <p className="mt-2 text-sm text-gray-500">This feature is coming soon.</p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            ← Back to Dashboard
          </Link>
        </div>
      </main>
    </div>
  )
}
```

- [ ] **Step 3: Final TypeScript check**

```bash
npx tsc --noEmit
# Expected: no errors
```

- [ ] **Step 4: Full end-to-end smoke test in browser**

Log in as `raj.kumar@fastparts.com.my` / `Demo@1234!`:

1. `/dashboard` → 3 tiles visible, welcome message "Welcome back, Raj"
2. Click "User Management" → `/user-management` → "Coming Soon" with back link
3. Back to dashboard → Click "Manage Banks" → `/manage-banks` → "Coming Soon" with back link
4. Back to dashboard → Click "Manage Invoices" → `/invoices`
5. Verify all 6 tabs, correct invoice counts per tab (3 each initially)
6. Submit one invoice for approval → count changes on both tabs
7. Log out → redirected to `/login`
8. Verify unauthenticated access to `/dashboard` redirects to `/login`

Also run:
```bash
sqlite3 database/tasconnect.db "PRAGMA foreign_key_check; PRAGMA integrity_check;"
# Expected: "ok" (integrity_check) and no rows (foreign_key_check)
```

- [ ] **Step 5: Final commit**

```bash
git add app/user-management/ app/manage-banks/
git commit -m "feat: add user-management and manage-banks placeholder pages"
```

---

## Summary

After all tasks complete:

| What | Count |
|---|---|
| New API routes | 20 |
| New lib files | 4 (`session.ts`, `invoices.ts`, `entities.ts`, `programs.ts`) |
| New pages | 3 (`/invoices`, `/user-management`, `/manage-banks`) |
| Modified pages | 1 (`/dashboard`) |
| New components | 5 (`DashboardTile`, `LogoutButton`, `InvoiceTabs`, `InvoiceTable`, `StatusActionButton`) |
| Sample instruments | 18 (3 per status tab) |
| Commits | 10 |
