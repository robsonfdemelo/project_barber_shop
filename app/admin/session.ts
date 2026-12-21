import { createHash, randomBytes, timingSafeEqual, scrypt } from "node:crypto"
import { cookies } from "next/headers"
import { db } from "../_lib/prisma"

const secure = process.env.NODE_ENV === "production"
const name = secure ? "__Host-filips-owner" : "filips-owner-dev"
const digest = (s: string) => createHash("sha256").update(s).digest("hex")
const key = () => process.env.FILIPS_ADMIN_HASH || ""
const valid = (value: string) => /^[a-f0-9]{64}$/.test(value)
const sessionHash = (token: string) => digest(token + ":" + key())
const owner = { id: "owner" }
const ttl = 12 * 3600

export async function configured() {
  return (
    valid(key()) ||
    Boolean(
      (await db.ownerCredential.findUnique({ where: owner }))?.passwordHash,
    )
  )
}
function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      salt,
      32,
      { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (error, result) => (error ? reject(error) : resolve(result)),
    )
  })
}
async function matches(password: string, stored: string | null) {
  if (!password || password.length > 256) return false
  if (stored === null)
    return (
      valid(key()) &&
      timingSafeEqual(Buffer.from(key()), Buffer.from(digest(password)))
    )
  const [version, salt, hash] = stored.split(":")
  return (
    version === "scrypt1" &&
    /^[a-f0-9]{32}$/.test(salt) &&
    valid(hash) &&
    timingSafeEqual(await derive(password, salt), Buffer.from(hash, "hex"))
  )
}
async function currentHash() {
  const token = (await cookies()).get(name)?.value
  return token && valid(token) ? sessionHash(token) : null
}
export async function signedIn() {
  const hash = await currentHash()
  if (!hash) return false
  const entry = await db.ownerSession.findUnique({ where: { hash } })
  return Boolean(entry && entry.expiresAt.getTime() > Date.now())
}
async function cookie(token: string) {
  const jar = await cookies()
  jar.set(name, token, {
    path: "/",
    secure,
    httpOnly: true,
    sameSite: "lax",
    maxAge: token ? ttl : 0,
  })
}

// Serialize login and rotation so a concurrent login cannot keep an old session alive.
async function authenticate(password: string, replacement?: string) {
  const hash = await currentHash()
  const token = randomBytes(32).toString("hex")
  const result = await db.$transaction(
    async (tx) => {
      const row = await tx.ownerCredential.update({
        where: owner,
        data: { failures: { increment: 0 } },
      })
      const now = new Date()
      if (replacement) {
        const session =
          hash && (await tx.ownerSession.findUnique({ where: { hash } }))
        if (!session || session.expiresAt <= now) return "expired"
      }
      const restart = now.getTime() - row.windowStart.getTime() >= 60000
      if (!restart && row.failures >= 8) return "limited"
      if (!(await matches(password, row.passwordHash))) {
        await tx.ownerCredential.update({
          where: owner,
          data: restart
            ? { failures: 1, windowStart: now }
            : { failures: { increment: 1 } },
        })
        return "invalid"
      }
      if (replacement) {
        const salt = randomBytes(16).toString("hex")
        const passwordHash =
          "scrypt1:" +
          salt +
          ":" +
          (await derive(replacement, salt)).toString("hex")
        await tx.ownerCredential.update({
          where: owner,
          data: { passwordHash, failures: 0, windowStart: now },
        })
        await tx.ownerSession.deleteMany({})
        return "changed"
      }
      await tx.ownerCredential.update({
        where: owner,
        data: { failures: 0, windowStart: now },
      })
      await tx.ownerSession.deleteMany({ where: { expiresAt: { lte: now } } })
      await tx.ownerSession.create({
        data: {
          hash: sessionHash(token),
          expiresAt: new Date(now.getTime() + ttl * 1000),
        },
      })
      return "ok"
    },
    { timeout: 10000 },
  )
  if (result === "ok") await cookie(token)
  if (result === "changed" || result === "expired") await cookie("")
  return result
}
export async function startSession(password: string) {
  return authenticate(password)
}
export async function rotatePassword(
  current: string,
  next: string,
  confirm: string,
) {
  if (next.trim().length < 12 || next.length > 128) return "length"
  if (next !== confirm) return "mismatch"
  if (next === current) return "same"
  return authenticate(current, next)
}
export async function endSession() {
  const hash = await currentHash()
  if (hash) await db.ownerSession.deleteMany({ where: { hash } })
  await cookie("")
}
