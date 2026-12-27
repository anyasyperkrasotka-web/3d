import { pgTable, real, serial, timestamp, varchar } from 'drizzle-orm/pg-core'

export const wishes = pgTable('wishes', {
  id: serial('id').primaryKey(),
  nickname: varchar('nickname', { length: 24 }).notNull(),
  message: varchar('message', { length: 300 }).notNull(),
  positionX: real('position_x').notNull(),
  positionY: real('position_y').notNull(),
  positionZ: real('position_z').notNull(),
  rotation: real('rotation').notNull(),
  ipHash: varchar('ip_hash', { length: 64 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export type WishRow = typeof wishes.$inferSelect
