import "dotenv/config";
import { defineConfig } from "prisma/config";
import { directDatabaseUrl } from "./lib/db-config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Empty is allowed so `prisma generate` runs on install without a database.
    url: directDatabaseUrl() ?? "",
  },
});
