import { jsonb, pgTable, text, timestamp, uuid, varchar, integer } from "drizzle-orm/pg-core";
import type { GalaxyState } from "@/lib/types";

export const galaxyStates = pgTable("galaxy_states", {
  visitorId: uuid("visitor_id").primaryKey(),
  data: jsonb("data").$type<GalaxyState>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const launchEvents = pgTable("launch_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  visitorId: uuid("visitor_id"),
  appName: varchar("app_name", { length: 160 }).notNull(),
  resource: text("resource").notNull(),
  engine: varchar("engine", { length: 24 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const linkEvents = pgTable("link_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  visitorId: uuid("visitor_id"),
  category: varchar("category", { length: 120 }).notNull(),
  destination: text("destination").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const visits = pgTable("visits", {
  id: uuid("id").defaultRandom().primaryKey(),
  visitorId: uuid("visitor_id"),
  path: varchar("path", { length: 240 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const pageViewSummary = pgTable("page_view_summary", {
  path: varchar("path", { length: 240 }).primaryKey(),
  count: integer("count").default(0).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const chatMessages = pgTable("chat_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  channel: varchar("channel", { length: 48 }).notNull().default("general"),
  visitorId: uuid("visitor_id"),
  author: varchar("author", { length: 40 }).notNull(),
  avatar: varchar("avatar", { length: 16 }).notNull().default("✦"),
  tag: varchar("tag", { length: 32 }),
  nameColor: varchar("name_color", { length: 80 }),
  ringEffect: varchar("ring_effect", { length: 32 }),
  accessory: varchar("accessory", { length: 32 }),
  replyTo: varchar("reply_to", { length: 140 }),
  body: text("body").notNull(),
  reactions: jsonb("reactions").$type<Record<string, number>>().default({}).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
