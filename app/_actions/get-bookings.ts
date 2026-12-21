"use server"

import { quickSearchOptions } from "../_constants/search"
import { db } from "../_lib/prisma"
import { agenda, windows } from "../_lib/availability"

export async function getBookings(day: string, serviceId: string) {
  if (
    typeof day !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    typeof serviceId !== "string"
  )
    throw new Error("Consulta inválida")
  const service = quickSearchOptions.find((item) => item.id === serviceId)
  if (!service) throw new Error("Serviço indisponível")
  return windows((await agenda(db, day)).free, service.duration)
}
