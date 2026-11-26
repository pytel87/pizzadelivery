import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { pg?: postgres.Sql };

// Reuse one pool per process (Fluid Compute shares instances between requests;
// in dev this survives hot reloads).
const client =
  globalForDb.pg ??
  postgres(process.env.DATABASE_URL!, {
    max: 5,
    // Neon's pooled endpoint (PgBouncer, transaction mode) does not support prepared statements.
    prepare: false,
  });
if (process.env.NODE_ENV !== "production") globalForDb.pg = client;

export const db = drizzle(client, { schema });
