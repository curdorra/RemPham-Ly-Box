import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a session connection; on Vercel DATABASE_URL is Supabase's transaction pooler.
    url: process.env.DIRECT_URL || env("DATABASE_URL"),
    // Local `prisma dev` servers run a single database, so migrate needs the
    // separate shadow server they provide.
    ...(process.env.SHADOW_DATABASE_URL && { shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL }),
  },
});
