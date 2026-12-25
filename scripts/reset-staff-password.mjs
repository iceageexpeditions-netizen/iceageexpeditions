/**
 * Set or replace a staff password hash.
 * Usage: node --experimental-strip-types scripts/reset-staff-password.mjs <email> <password>
 * The password is hashed with the same scrypt format as lib/passwords.ts.
 * The log prints the email and whether the row was created or updated. It does not print the password or the hash.
 */
import "dotenv/config"
import { randomBytes } from "node:crypto"
import pg from "pg"
import { runtimeDatabaseUrl } from "../lib/db-config.ts"
import { hashPassword, verifyPassword } from "../lib/passwords.ts"

const email = process.argv[2]?.trim().toLowerCase() ?? ""
const password = process.argv[3] ?? ""

if (!email.includes("@") || password.length < 8) {
  console.error("Usage: node --experimental-strip-types scripts/reset-staff-password.mjs <email> <password>")
  console.error("Password must be at least 8 characters. It is not written to the log.")
  process.exit(1)
}

const connectionString = runtimeDatabaseUrl()
if (!connectionString) {
  console.error("Set DATABASE_URL or DATABASE_URL_POOLED")
  process.exit(1)
}

try {
  await resetStaffPassword(connectionString, email, password)
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  console.error(message)
  process.exit(1)
}

async function resetStaffPassword(connectionString, email, password) {
  const client = new pg.Client(connectionString)
  await client.connect()
  try {
    const hash = await hashPassword(password)
    const updated = await client.query(
      `UPDATE "StaffUser" SET "passwordHash" = $1, "isActive" = true, "updatedAt" = now() AT TIME ZONE 'UTC' WHERE "email" = $2`,
      [hash, email],
    )
    if (updated.rowCount === 0) {
      const id = `c${randomBytes(12).toString("hex")}`
      await client.query(
        `INSERT INTO "StaffUser" ("id", "email", "name", "role", "isActive", "passwordHash", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, 'OPS_ADMIN', true, $4, now() AT TIME ZONE 'UTC', now() AT TIME ZONE 'UTC')`,
        [id, email, "Ops admin", hash],
      )
      console.log(`Created OPS_ADMIN ${email}`)
    } else {
      console.log(`Updated password hash for ${email}`)
    }
    const stored = await client.query(`SELECT "passwordHash" FROM "StaffUser" WHERE "email" = $1`, [email])
    const matches = await verifyPassword(password, stored.rows[0]?.passwordHash ?? null)
    if (!matches) throw new Error("Hash was written but verification failed")
    console.log("Verification against the stored hash succeeded")
  } finally {
    await client.end()
  }
}
