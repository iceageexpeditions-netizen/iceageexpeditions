import type { PoolConfig } from "pg"

/**
 * Pooled URL for the running app. Vercel's Prisma Postgres integration sets DATABASE_URL_POOLED;
 * DATABASE_URL overrides it for any other server.
 */
export function runtimeDatabaseUrl(): string | undefined {
  return process.env.DATABASE_URL || process.env.DATABASE_URL_POOLED || undefined
}

/**
 * Direct URL for migrations, which must not go through a pooler. The integration sets POSTGRES_URL.
 * Falls back to the runtime URL for a plain Postgres server that has only one address.
 */
export function directDatabaseUrl(): string | undefined {
  return process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL || runtimeDatabaseUrl()
}

/** Each Vercel function instance owns a pool, so it stays small. */
export function postgresPoolOptions(connectionString: string): PoolConfig {
  return {
    connectionString,
    max: 5,
    // A free-tier database that has scaled to zero needs a moment to wake up.
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 10_000,
  }
}

export function describeDatabaseFailure(error: unknown): { code: string; detail: string; summary: string } {
  const detail = redact(collectErrorText(error))
  if (/ENOTFOUND|EAI_AGAIN/i.test(detail)) {
    return {
      code: "ENOTFOUND",
      detail,
      summary: "The database host in the connection string does not resolve. Paste a fresh connection string, then restart the server.",
    }
  }
  if (/P1000|P1010|28P01|28000|authentication failed/i.test(detail)) {
    return {
      code: "AUTH",
      detail,
      summary: "The database rejected the username or password in the connection string.",
    }
  }
  if (/P2021|P2022|42P01/i.test(detail)) {
    return {
      code: "SCHEMA",
      detail,
      summary: "The database is reachable but its tables are missing or out of date. Run `npm run db:deploy`.",
    }
  }
  if (/P1001|P1002|P1008|P1017|ETIMEDOUT|ECONNREFUSED|ECONNRESET|timeout|terminated/i.test(detail)) {
    return {
      code: "UNREACHABLE",
      detail,
      summary: "The database did not accept a connection. Confirm it is running, then try again.",
    }
  }
  return {
    code: "UNKNOWN",
    detail,
    summary: "The desk could not be reached. Try again in a moment.",
  }
}

function collectErrorText(error: unknown): string {
  const parts: string[] = []
  const seen = new Set<unknown>()
  let current: unknown = error
  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current)
    if (current instanceof Error) parts.push(current.message)
    const record = current as { code?: unknown; cause?: unknown }
    if (typeof record.code === "string") parts.push(record.code)
    current = record.cause
  }
  if (parts.length === 0) parts.push(String(error))
  return parts.join(" ")
}

function redact(value: string): string {
  return value.replace(/postgres(ql)?:\/\/\S+/gi, "postgresql://***").replace(/password[=:][^\s]+/gi, "password=***")
}
