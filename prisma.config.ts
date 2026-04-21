
import { defineConfig } from "prisma/config";
import { resolve } from "node:path";

process.loadEnvFile(resolve(__dirname, ".env"));
const databaseUrl = process.env["DATABASE_URL"];

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: databaseUrl,
  },
});
