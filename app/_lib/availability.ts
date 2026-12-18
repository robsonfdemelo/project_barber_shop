import { Prisma } from "@prisma/client"
import { z } from "zod"
import { shopId, quickSearchOptions } from "../_constants/search"
import { shopDate, shopTime, slot } from "./slots"

export const professional = shopId + "-principal"
export const starts = Array.from(
  { length: 48 },
  (_, i) =>
    String(Math.floor(i / 2)).padStart(2, "0") + (i % 2 ? ":30" : ":00"),
)
export const ends = [...starts.slice(1), "24:00"]
export const days = [
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
  "Domingo",
]
export const validDay = (day: string) =>
  typeof day === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  Number.isFinite(slot(day, "12:00").getTime()) &&
  shopDate(slot(day, "12:00")) === day
const fields = z.object({
  open: z.boolean(),
  start: z.string(),
  end: z.string(),
  pause: z.boolean(),
  from: z.string(),
  until: z.string(),
})
export const weekSchema = z
  .array(
    fields.refine(
      (r) =>
        !r.open ||
        (starts.includes(r.start) &&
          ends.includes(r.end) &&
          r.start < r.end &&
          (!r.pause ||
            (starts.includes(r.from) &&
              starts.includes(r.until) &&
              r.start < r.from &&
              r.from < r.until &&
              r.until < r.end))),
    ),
  )
  .length(7)
export async function week(tx: Prisma.TransactionClient) {
  const saved = await tx.workWeek.findUnique({ where: { professional } })
  return saved
    ? weekSchema.parse(saved.rules)
    : days.map(() => ({
        open: false,
        start: "08:00",
        end: "18:00",
        pause: false,
        from: "12:00",
        until: "13:00",
      }))
}
export async function agenda(tx: Prisma.TransactionClient, day: string) {
  if (!validDay(day)) throw new Error("Data inválida")
  const rules = await week(tx)
  const rule = rules[(slot(day, "12:00").getUTCDay() + 6) % 7]
  const block = await tx.dayBlock.findUnique({
    where: { professional_day: { professional, day } },
  })
  const working = starts.filter(
    (t) =>
      rule.open &&
      t >= rule.start &&
      t < rule.end &&
      (!rule.pause || t < rule.from || t >= rule.until),
  )
  const appointments = await tx.booking.findMany({
    where: {
      cancelledAt: null,
      service: { barbershopId: shopId },
      date: { gte: slot(day, "00:00"), lte: slot(day, "23:59") },
    },
    select: { date: true, duration: true },
    orderBy: { date: "asc" },
  })
  const busy = appointments.flatMap((a) => {
    const i = starts.indexOf(shopTime(a.date))
    return starts.slice(i, i + a.duration / 30)
  })
  const free = working.filter(
    (t) =>
      !block?.closed &&
      !block?.times.includes(t) &&
      !busy.includes(t) &&
      slot(day, t).getTime() > Date.now(),
  )
  return { working, free, busy, block }
}

export function windows(free: string[], minutes: number) {
  return free.filter((time) => {
    const start = starts.indexOf(time)
    const range = starts.slice(start, start + minutes / 30)
    return range.length === minutes / 30 && range.every((t) => free.includes(t))
  })
}
export async function catalog(tx: Prisma.TransactionClient) {
  const rows = await tx.barbershopService.findMany({
    where: { barbershopId: shopId },
    select: { id: true, price: true },
  })
  return quickSearchOptions.map((item) => ({
    ...item,
    cents: Math.round(
      Number(rows.find((row) => row.id === item.id)?.price || 0) * 100,
    ),
  }))
}
export async function calendar(tx: Prisma.TransactionClient) {
  const [rules, blocks, services] = await Promise.all([
    week(tx),
    tx.dayBlock.findMany({
      where: { professional, closed: true, day: { gte: shopDate(new Date()) } },
      select: { day: true },
    }),
    catalog(tx),
  ])
  return {
    open: rules.map((r) => r.open),
    closed: blocks.map((b) => b.day),
    services,
  }
}
export async function ensureShop(tx: Prisma.TransactionClient) {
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
}
