import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

export type Database = ReturnType<typeof createDb>;

export function createDb(databaseUrl: string) {
  if (!databaseUrl) {
    throw new Error("createDb() needs a DATABASE_URL.");
  }

  return drizzle(neon(databaseUrl), { schema });
}

export * from "./schema";
export { schema };
