import { guestHash } from "../_lib/guest"

import { db } from "../_lib/prisma"

export const getConfirmedBookings = async () => {
  const hash = await guestHash()
  if (!hash) return []
  return db.booking.findMany({
    where: {
      guestHash: hash,
      cancelledAt: null,
      completedAt: null,
      date: { gte: new Date() },
    },
    select: {
      id: true,
      cancelledAt: true,
      completedAt: true,
      duration: true,
      priceCents: true,
      date: true,
      service: {
        include: {
          barbershop: true,
        },
      },
    },
    orderBy: {
      date: "asc",
    },
  })
}
