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
