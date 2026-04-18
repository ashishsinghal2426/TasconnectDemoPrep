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
