import { guestHash } from "../_lib/guest"

import { db } from "../_lib/prisma"

export const getConcludedBookings = async () => {
  const hash = await guestHash()
  if (!hash) return []
  return db.booking.findMany({
    where: {
      guestHash: hash,
      OR: [
        { date: { lt: new Date() } },
        { cancelledAt: { not: null } },
        { completedAt: { not: null } },
      ],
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
      date: "desc",
    },
  })
}
