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
