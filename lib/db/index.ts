import 'server-only'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const globalForDb = globalThis as unknown as { wishPool?: Pool }

// Reuse one pool across hot reloads and warm serverless invocations.
export const pool =
  globalForDb.wishPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 8_000,
  })

if (process.env.NODE_ENV !== 'production') globalForDb.wishPool = pool

export const db = drizzle(pool, { schema })

// Idempotent bootstrap so a fresh database works without running migrations
// by hand. Mirrors the `wishes` table in ./schema.ts.
const globalForSchema = globalThis as unknown as { wishSchemaPromise?: Promise<void> }

const CREATE_WISHES_TABLE = `
CREATE TABLE IF NOT EXISTS "wishes" (
  "id" serial PRIMARY KEY NOT NULL,
  "nickname" varchar(24) NOT NULL,
  "message" varchar(300) NOT NULL,
  "position_x" real NOT NULL,
  "position_y" real NOT NULL,
  "position_z" real NOT NULL,
  "rotation" real NOT NULL,
  "ip_hash" varchar(64),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
)`

export function ensureSchema(): Promise<void> {
  if (!globalForSchema.wishSchemaPromise) {
    // Serialize creation across concurrent requests and serverless instances:
    // CREATE TABLE IF NOT EXISTS can still raise a unique violation on pg_class
    // when several backends run it at the same time on a fresh database.
    const run = async () => {
      const client = await pool.connect()
      try {
        await client.query('BEGIN')
        await client.query("SELECT pg_advisory_xact_lock(hashtext('elka_wishes_schema_v1'))")
        await client.query(CREATE_WISHES_TABLE)
        await client.query('COMMIT')
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {})
        const code = (error as { code?: string }).code
        // 42P07 duplicate_table / 23505 duplicate pg_class entry from a race
        // with an older instance: the table exists, which is all we need.
        if (code === '42P07' || code === '23505') return
        throw error
      } finally {
        client.release()
      }
    }

    globalForSchema.wishSchemaPromise = run().then(
      () => undefined,
      (error) => {
        // Allow a later request to retry if the database was temporarily down.
        globalForSchema.wishSchemaPromise = undefined
        throw error
      },
    )
  }
  return globalForSchema.wishSchemaPromise
}
