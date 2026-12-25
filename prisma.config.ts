import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Migrations need a direct (non-pooled) connection. Neon's Vercel integration sets
    // DATABASE_URL_UNPOOLED; a plain Postgres server only needs DATABASE_URL.
    // Empty is allowed so `prisma generate` runs on install without a database.
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "",
  },
});
