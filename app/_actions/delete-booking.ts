"use server"

import { revalidatePath } from "next/cache"
import { db } from "../_lib/prisma"
import { guestHash } from "../_lib/guest"

export const deleteBooking = async (bookingId: string) => {
  const hash = guestHash()
  if (!hash || typeof bookingId !== "string")
    throw new Error("Reserva indisponível")
  const { count } = await db.booking.deleteMany({
    where: { id: bookingId, guestHash: hash, date: { gt: new Date() } },
  })
  if (!count) throw new Error("Reserva indisponível")
  revalidatePath("/")
  revalidatePath("/bookings")
}
