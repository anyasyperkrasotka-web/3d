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
    globalForSchema.wishSchemaPromise = pool.query(CREATE_WISHES_TABLE).then(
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
