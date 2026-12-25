import { PrismaPg } from "@prisma/adapter-pg"
import { Prisma, PrismaClient } from "@/app/generated/prisma/client"
import { DomainError } from "@/lib/errors"
import { postgresPoolOptions, runtimeDatabaseUrl } from "@/lib/db-config"

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export type DbClient = Prisma.TransactionClient | PrismaClient

export function getPrisma(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient()
  }
  return globalForPrisma.prisma
}

export async function runSerializable<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  const prisma = getPrisma()
  // Postgres aborts the loser of a write conflict instead of queueing it, so bookings that arrive
  // together need several tries, spread out by a random delay.
  const attempts = 8

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await prisma.$transaction(work, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5_000,
        timeout: 10_000,
      })
    } catch (error) {
      if (error instanceof DomainError || attempt === attempts || !isRetryableTransaction(error)) {
        throw error
      }
      await new Promise((resolve) => setTimeout(resolve, Math.random() * 40 * attempt))
    }
  }

  throw new Error("Serializable transaction failed")
}

export function isUniqueConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
}

function createPrismaClient(): PrismaClient {
  const connectionString = runtimeDatabaseUrl()
  if (!connectionString) {
    throw new Error("Set DATABASE_URL or DATABASE_URL_POOLED")
  }

  const adapter = new PrismaPg(postgresPoolOptions(connectionString))
  return new PrismaClient({ adapter })
}

function isRetryableTransaction(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034"
}
