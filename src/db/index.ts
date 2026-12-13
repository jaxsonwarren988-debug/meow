import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/**
 * The database is OPTIONAL.
 *
 * Omen runs fully without Postgres: preferences, bookmarks, VFS files and
 * plugins live in localStorage / IndexedDB and sync across tabs via
 * BroadcastChannel. When DATABASE_URL is set, the same state is also
 * persisted server-side for cross-device sync.
 *
 * Previously this module threw at import time when DATABASE_URL was missing,
 * which broke `next build` (page-data collection) and made the site
 * undeployable without a database. Now importing this module never throws:
 * `db` is a stub that throws only when actually queried, and every API route
 * already catches that and degrades to local-only mode.
 */

const databaseUrl = process.env.DATABASE_URL;

export const hasDatabase = Boolean(databaseUrl);

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

let pool: Pool | null = null;

if (databaseUrl) {
  pool =
    globalForDb.__arenaNextJsPostgresqlPool ??
    new Pool({
      connectionString: databaseUrl,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.__arenaNextJsPostgresqlPool = pool;
  }
}

const unavailableDb = new Proxy(
  {},
  {
    get() {
      throw new Error(
        "DATABASE_URL is not configured — database features are disabled. Local storage is used instead."
      );
    },
  }
);

type Db = ReturnType<typeof drizzle>;

export const db = (pool ? drizzle(pool) : unavailableDb) as Db;
