import type { PoolConfig } from "pg"

/**
 * Pool options for DATABASE_URL.
 * On Vercel each function instance owns a pool, so it stays small and DATABASE_URL should be the
 * provider's pooled endpoint (on Neon, the host containing `-pooler`).
 */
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
      summary: "The database host in DATABASE_URL does not resolve. Paste a fresh connection string, then restart the server.",
    }
  }
  if (/P1000|P1010|28P01|28000|authentication failed/i.test(detail)) {
    return {
      code: "AUTH",
      detail,
      summary: "The database rejected the username or password in DATABASE_URL.",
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
