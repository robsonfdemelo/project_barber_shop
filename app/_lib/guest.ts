import { createHash, randomBytes } from "node:crypto"
import { cookies } from "next/headers"

const secure = process.env.NODE_ENV === "production"
const key = secure ? "__Host-booking" : "booking-dev"

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export async function guestHash() {
  const token = (await cookies()).get(key)?.value
  return token && /^[a-f0-9]{64}$/.test(token) ? digest(token) : null
}

export async function ensureGuest() {
  const existing = await guestHash()
  if (existing) return existing
  const token = randomBytes(32).toString("hex")
  ;(await cookies()).set(key, token, {
    secure,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 180 * 86400,
  })
  return digest(token)
}
