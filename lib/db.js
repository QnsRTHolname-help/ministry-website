import prisma from "@/lib/prisma";

export async function connectDb() {
  // Prisma connects lazily — just ensure the client is available
  return prisma;
}

export async function getDatabaseStatus() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      ok: true,
      name: "PostgreSQL (Neon)",
      host: "connected",
      storage: "postgresql"
    };
  } catch (error) {
    return {
      ok: false,
      name: "Local fallback",
      host: "PostgreSQL unavailable",
      storage: "local",
      message: error?.message || "Unable to connect to PostgreSQL"
    };
  }
}
