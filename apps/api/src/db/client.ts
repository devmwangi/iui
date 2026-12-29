import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.js";

export type IuiDatabase = NodePgDatabase<typeof schema>;

export function createDatabase(connectionString: string): { pool: Pool; db: IuiDatabase } {
  const pool = new Pool({ connectionString });
  const db = drizzle(pool, { schema });
  return { pool, db };
}

/**
 * Runs a callback inside a transaction scoped to a single tenant via PostgreSQL RLS.
 * SET LOCAL ensures the tenant setting never leaks across pooled connections.
 */
export async function withTenantTransaction<T>(
  db: IuiDatabase,
  organisationId: string,
  fn: (tx: Parameters<Parameters<IuiDatabase["transaction"]>[0]>[0]) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.current_tenant', ${organisationId}, true)`);
    return fn(tx);
  });
}
