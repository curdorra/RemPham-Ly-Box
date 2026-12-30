import { expect, it } from "vitest";
import { prisma } from "../src/lib/db.js";

it("every table has row-level security, so Supabase's public API can't reach it", async () => {
  const open = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename::text FROM pg_tables WHERE schemaname = current_schema() AND NOT rowsecurity`;
  // A new table needs `ALTER TABLE "Name" ENABLE ROW LEVEL SECURITY;` in its migration.
  expect(open).toEqual([]);
});
