/* eslint-disable @typescript-eslint/no-require-imports */
// Uses Node.js built-in sqlite (Node 22.5+) — no native compilation required.
import path from 'path'

// node:sqlite is experimental; types are not yet in @types/node — use dynamic require.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: any }

const DB_PATH = process.env.DB_PATH ?? 'database/tasconnect.db'

declare global {
  // eslint-disable-next-line no-var
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  var _db: any
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function openDb(): any {
  const dbPath = path.isAbsolute(DB_PATH) ? DB_PATH : path.join(process.cwd(), DB_PATH)
  const db = new DatabaseSync(dbPath)
  db.exec('PRAGMA foreign_keys = ON')
  db.exec('PRAGMA journal_mode = WAL')
  return db
}

// Reuse across Next.js hot-reloads in development
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db: any = global._db ?? openDb()
if (process.env.NODE_ENV !== 'production') {
  global._db = db
}

export default db
