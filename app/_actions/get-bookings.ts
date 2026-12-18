"use server"

import { shopId, quickSearchOptions } from "../_constants/search"
import { db } from "../_lib/prisma"
import { shopTime, slot } from "../_lib/slots"

export async function getBookings(day: string, serviceId: string) {
  if (
    typeof day !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    typeof serviceId !== "string"
  )
    throw new Error("Consulta inválida")
  if (!quickSearchOptions.some((item) => item.id === serviceId))
    throw new Error("Serviço indisponível")
  const bookings = await db.booking.findMany({
    where: {
      service: { barbershopId: shopId },
      date: { gte: slot(day, "00:00"), lte: slot(day, "23:59") },
    },
    select: { date: true },
  })
  return bookings.map(({ date }) => shopTime(date))
}
