const { PrismaClient } = require("@prisma/client")
const db = new PrismaClient()
async function prepare() {
  await db.$executeRaw`
    CREATE TABLE IF NOT EXISTS "OwnerCredential" (
      "id" TEXT PRIMARY KEY,
      "passwordHash" TEXT,
      "failures" INTEGER NOT NULL DEFAULT 0,
      "windowStart" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`
  await db.$executeRaw`
    INSERT INTO "OwnerCredential" ("id") VALUES ('owner')
    ON CONFLICT ("id") DO NOTHING`
}
prepare()
  .catch(() => {
    console.error(
      "Não foi possível preparar o painel. Confira a conexão e as permissões no banco.",
    )
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())
