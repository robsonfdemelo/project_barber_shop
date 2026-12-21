"use server"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { db } from "../_lib/prisma"
import {
  professional,
  days,
  starts,
  validDay,
  weekSchema,
} from "../_lib/availability"
import { signedIn, startSession, endSession, rotatePassword } from "./session"
export async function login(form: FormData) {
  const status = await startSession(String(form.get("password") || ""))
  redirect(status === "ok" ? "/admin" : "/admin?status=" + status)
}
export async function changePassword(form: FormData) {
  if (!(await signedIn())) redirect("/admin")
  const field = (name: string) => {
    const value = form.get(name)
    return typeof value === "string" ? value : ""
  }
  const status = await rotatePassword(
    field("current"),
    field("next"),
    field("confirm"),
  )
  if (status === "expired") redirect("/admin")
  if (status === "changed") {
    revalidatePath("/admin", "layout")
    redirect("/admin?status=changed")
  }
  redirect("/admin/senha?status=" + status)
}
export async function logout() {
  await endSession()
  redirect("/admin")
}
function finish(day: string, status: string): never {
  revalidatePath("/admin")
  revalidatePath("/")
  revalidatePath("/bookings")
  const tab =
    status === "week" || status.startsWith("error")
      ? "week"
      : status.startsWith("price")
        ? "price"
        : status === "block"
          ? "block"
          : "agenda"
  redirect(
    "/admin?day=" +
      encodeURIComponent(day) +
      "&tab=" +
      tab +
      "&status=" +
      status,
  )
}
export async function saveWeek(form: FormData) {
  if (!(await signedIn())) redirect("/admin")
  const day = String(form.get("day"))
  if (!validDay(day)) redirect("/admin")
  const rules = weekSchema.safeParse(
    days.map((_, i) => ({
      open: form.has("open" + i),
      start: form.get("start" + i),
      end: form.get("end" + i),
      pause: form.has("pause" + i),
      from: form.get("from" + i),
      until: form.get("until" + i),
    })),
  )
  if (!rules.success)
    finish(day, "error" + String(rules.error.issues[0].path[0]))
  await db.workWeek.upsert({
    where: { professional },
    create: { professional, rules: rules.data },
    update: { rules: rules.data },
  })
  finish(day, "week")
}
export async function saveBlock(form: FormData) {
  if (!(await signedIn())) redirect("/admin")
  const day = String(form.get("day"))
  if (!validDay(day)) redirect("/admin")
  const times = starts.filter((t) => form.getAll("blocked").includes(t))
  const data = { times, closed: form.has("closed") }
  await db.dayBlock.upsert({
    where: { professional_day: { professional, day } },
    create: { professional, day, ...data },
    update: data,
  })
  finish(day, "block")
}

import { shopId, quickSearchOptions } from "../_constants/search"
import { ensureShop } from "../_lib/availability"
import { reserve } from "../_lib/reserve"
import { slot } from "../_lib/slots"

async function ownerDay(form: FormData) {
  if (!(await signedIn())) redirect("/admin")
  const day = String(form.get("day"))
  if (!validDay(day)) redirect("/admin")
  return day
}

export async function savePrices(form: FormData) {
  const day = await ownerDay(form)
  const rows = quickSearchOptions.map((item) => {
    const raw = String(form.get(item.id)).trim().replace(",", ".")
    if (raw && !/^\d{1,6}(\.\d{1,2})?$/.test(raw)) finish(day, "priceInvalid")
    return { ...item, price: Number(raw) }
  })
  await db.$transaction(async (tx) => {
    await ensureShop(tx)
    for (const row of rows)
      await tx.barbershopService.upsert({
        where: { id: row.id },
        update: { price: row.price },
        create: {
          id: row.id,
          barbershopId: shopId,
          name: row.title,
          imageUrl: row.imageUrl,
          description: "",
          price: row.price,
        },
      })
  })
  finish(day, "prices")
}

export async function manual(form: FormData) {
  const day = await ownerDay(form)
  const time = String(form.get("time"))
  if (!starts.includes(time)) finish(day, "unavailable")
  const [serviceId, price] = String(form.get("service")).split(":")
  const error = await reserve(
    {
      serviceId,
      cents: Number(price),
      date: slot(day, time),
      name: String(form.get("name") || ""),
      phone: String(form.get("phone") || ""),
    },
    null,
  )
  finish(
    day,
    !error ? "created" : error.includes("WhatsApp") ? "phone" : "unavailable",
  )
}

export async function changeBooking(form: FormData) {
  const day = await ownerDay(form)
  const id = String(form.get("id"))
  const action = form.get("action")
  const now = new Date()
  if (action !== "cancel" && action !== "complete") finish(day, "conflict")
  const result = await db.booking.updateMany({
    where: {
      id,
      cancelledAt: null,
      completedAt: null,
      service: { barbershopId: shopId },
      date: {
        gte: slot(day, "00:00"),
        lte: slot(day, "23:59"),
        ...(action === "complete" ? { lt: now } : {}),
      },
    },
    data: action === "cancel" ? { cancelledAt: now } : { completedAt: now },
  })
  finish(day, result.count ? String(action) : "conflict")
}
