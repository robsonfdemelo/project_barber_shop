import { guestHash } from "../_lib/guest"

import { db } from "../_lib/prisma"

export const getConcludedBookings = async () => {
  const hash = guestHash()
  if (!hash) return []
  return db.booking.findMany({
    where: {
      guestHash: hash,
      date: {
        lt: new Date(),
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
