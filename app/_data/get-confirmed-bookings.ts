import { guestHash } from "../_lib/guest"

import { db } from "../_lib/prisma"

export const getConfirmedBookings = async () => {
  const hash = guestHash()
  if (!hash) return []
  return db.booking.findMany({
    where: {
      guestHash: hash,
      date: {
        gte: new Date(),
      },
    },
    select: {
      id: true,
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
