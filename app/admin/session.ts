import { createHash, randomBytes, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { db } from "../_lib/prisma"
const secure = process.env.NODE_ENV === "production"
const name = secure ? "__Host-filips-owner" : "filips-owner-dev"
const digest = (s: string) => createHash("sha256").update(s).digest("hex")
const key = () => process.env.FILIPS_ADMIN_HASH || ""
export const configured = () => /^[a-f0-9]{64}$/.test(key())
const sessionHash = (token: string) => digest(token + ":" + key())
export async function signedIn() {
  const token = (await cookies()).get(name)?.value
  if (!configured() || !token || !/^[a-f0-9]{64}$/.test(token)) return false
  const entry = await db.ownerSession.findUnique({
    where: { hash: sessionHash(token) },
  })
  return Boolean(entry && entry.expiresAt.getTime() > Date.now())
}
export async function startSession(password: string) {
  if (
    !configured() ||
    !timingSafeEqual(Buffer.from(key()), Buffer.from(digest(password)))
  )
    return false
  const token = randomBytes(32).toString("hex")
  const ttl = 12 * 3600
  await db.ownerSession.deleteMany({
    where: { expiresAt: { lte: new Date() } },
  })
  await db.ownerSession.create({
    data: {
      hash: sessionHash(token),
      expiresAt: new Date(Date.now() + ttl * 1000),
    },
  })
  ;(await cookies()).set(name, token, {
    path: "/",
    secure,
    httpOnly: true,
    sameSite: "lax",
    maxAge: ttl,
  })
  return true
}
export async function endSession() {
  const token = (await cookies()).get(name)?.value
  if (token)
    await db.ownerSession.deleteMany({ where: { hash: sessionHash(token) } })
  ;(await cookies()).set(name, "", {
    path: "/",
    secure,
    httpOnly: true,
    sameSite: "lax",
    maxAge: 0,
  })
}
