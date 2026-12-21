"use server"
import type { z } from "zod"
import { reserve, input } from "../_lib/reserve"
import { ensureGuest } from "../_lib/guest"
export async function createBooking(params: z.input<typeof input>) {
  return reserve(params, await ensureGuest())
}
