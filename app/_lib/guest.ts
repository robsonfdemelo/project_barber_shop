import { createHash, randomBytes } from "node:crypto"
import { cookies } from "next/headers"

const secure = process.env.NODE_ENV === "production"
const key = secure ? "__Host-booking" : "booking-dev"

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export function guestHash() {
  const token = cookies().get(key)?.value
  return token && /^[a-f0-9]{64}$/.test(token) ? digest(token) : null
}

export function ensureGuest() {
  const existing = guestHash()
  if (existing) return existing
  const token = randomBytes(32).toString("hex")
  cookies().set(key, token, {
    secure,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 180 * 86400,
  })
  return digest(token)
}
