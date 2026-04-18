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
     VALUES (?,?,?,?,?,?,?,?,?,?,'CREATED',?)`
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
