"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { shopId, quickSearchOptions } from "../_constants/search"
import { db } from "../_lib/prisma"
import { ensureGuest } from "../_lib/guest"
import { shopTime, times } from "../_lib/slots"

const input = z.object({
  serviceId: z.string().min(1).max(100),
  name: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .max(24)
    .regex(/^[+0-9(). -]+$/)
    .transform((value) =>
      value.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, ""),
    )
    .pipe(z.string().regex(/^[1-9]\d(?:9\d{8}|[2-5]\d{7})$/)),
  date: z.date(),
})

export async function createBooking(params: z.input<typeof input>) {
  const result = input.safeParse(params)
  if (!result.success) return "Informe seu nome e WhatsApp com DDD."
  const { serviceId, date, name, phone } = result.data
  if (
    date.getTime() <= Date.now() ||
    date.getTime() % 60000 !== 0 ||
    !times.includes(shopTime(date))
  ) {
    return "Escolha um horário futuro válido."
  }
  const guestHash = ensureGuest()
  try {
    const error = await db.$transaction(
      async (tx) => {
        const option = quickSearchOptions.find((item) => item.id === serviceId)
        if (!option) return "Serviço indisponível."
        await tx.barbershop.upsert({
          where: { id: shopId },
          update: {},
          create: {
            id: shopId,
            name: "Filip’s Barbearia",
            address: "",
            phones: [],
            description: "",
            imageUrl: "/banner_principal.png",
          },
        })
        const service = await tx.barbershopService.upsert({
          where: { id: serviceId },
          update: {},
          create: {
            id: serviceId,
            barbershopId: shopId,
            name: option.title,
            description: "",
            price: 0,
            imageUrl: option.imageUrl,
          },
        })
        if (service.barbershopId !== shopId) return "Serviço indisponível."
        const taken = await tx.booking.findFirst({
          where: { date, service: { barbershopId: shopId } },
          select: { id: true },
        })
        if (taken) return "Horário já reservado. Escolha outro."
        await tx.booking.create({
          data: {
            serviceId,
            date,
            guestHash,
            guestName: name,
            guestPhone: phone,
          },
        })
        return null
      },
      { isolationLevel: "Serializable" },
    )
    if (error) return error
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error.code === "P2034" || error.code === "P2002")
    ) {
      return "A agenda mudou. Selecione o horário novamente."
    }
    throw error
  }
  revalidatePath("/")
  revalidatePath("/bookings")
  return null
}
