"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { DayPicker } from "react-day-picker"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Check, Clock } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import type { calendar } from "../_lib/availability"
import { money } from "../_constants/search"
import { getBookings } from "../_actions/get-bookings"
import { createBooking } from "../_actions/create-booking"
import { slot, shopDate } from "../_lib/slots"
import { Button } from "./ui/button"
import { Input } from "./ui/input"

export default function Schedule({
  open,
  closed,
  services,
}: Awaited<ReturnType<typeof calendar>>) {
  const router = useRouter()
  const [id, choose] = useState(services[0].id)
  const service = services.find((s) => s.id === id)!
  const [date, setDate] = useState<Date>()
  const [time, setTime] = useState("")
  const [options, setOptions] = useState<string[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [revision, reload] = useState(0)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const day = date && format(date, "yyyy-MM-dd")
  const today = new Date(shopDate(new Date()) + "T00:00:00")
  const available = day
    ? (options?.filter((t) => slot(day, t).getTime() > Date.now()) ?? [])
    : []
  function resetSlots() {
    setTime("")
    setOptions(null)
    setFailed(false)
    setMessage("")
    reload((n) => n + 1)
  }
  useEffect(() => {
    if (!day) return
    let active = true
    getBookings(day, service.id)
      .then((rows) => {
        if (active) setOptions(rows)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [day, service.id, revision])

  async function confirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!day || !time || saving) return
    const fields = new FormData(event.currentTarget)
    setSaving(true)
    setMessage("")
    try {
      const error = await createBooking({
        serviceId: service.id,
        cents: service.cents,
        date: slot(day, time),
        name: String(fields.get("name")),
        phone: String(fields.get("phone")),
      })
      if (error) {
        if (!error.includes("WhatsApp")) resetSlots()
        setMessage(error)
        return
      }
      resetSlots()
      setDate(undefined)
      toast.success("Reserva confirmada!")
      router.push("/bookings#reservas")
      router.refresh()
    } catch {
      setMessage(
        "Não foi possível confirmar. Confira suas reservas antes de tentar novamente.",
      )
    } finally {
      setSaving(false)
    }
  }
  return (
    <main className="schedule mx-auto max-w-6xl px-4 py-6 sm:px-8 md:py-10">
      <div className="grid items-start gap-6 md:grid-cols-2 md:gap-10">
        <section>
          <Image
            src="/banner_principal.png"
            priority
            width={1536}
            height={1024}
            sizes="(min-width: 768px) 50vw, 100vw"
            className="h-auto w-full rounded-2xl"
            alt="Barbeiro aparando a barba de um cliente"
          />
          <h1 className="mt-5 font-serif text-3xl sm:text-4xl">
            Agende seu horário
          </h1>
          <p className="mb-4 mt-2 text-sm text-stone-400">
            Escolha o serviço e um dia no calendário.
          </p>
          <div role="group" aria-label="Serviço" className="grid gap-2">
            {services.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={saving}
                aria-pressed={item.id === service.id}
                onClick={() => {
                  if (service !== item) {
                    choose(item.id)
                    resetSlots()
                  }
                }}
                className="flex items-center gap-3 rounded-xl border bg-card px-4 py-4 font-semibold hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
              >
                <Image src={item.imageUrl} width={23} height={23} alt="" />
                <span className="flex-1 text-left">{item.title}</span>
                {item.cents > 0 && (
                  <span className="text-sm">{money(item.cents)}</span>
                )}
                {service === item && <Check size={16} />}
              </button>
            ))}
          </div>
        </section>
        <section className="min-w-0 rounded-2xl border bg-card p-4 sm:p-6">
          <DayPicker
            mode="single"
            locale={ptBR}
            today={today}
            defaultMonth={today}
            startMonth={today}
            disabled={(d) =>
              saving ||
              d < today ||
              !open[(d.getDay() + 6) % 7] ||
              closed.includes(format(d, "yyyy-MM-dd"))
            }
            selected={date}
            onSelect={(d) => {
              setDate(d)
              resetSlots()
            }}
          />
          <div className="mt-4 border-t pt-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <Clock size={17} className="text-primary" />
              Horários disponíveis
            </h2>
            <div aria-live="polite" className="mt-3 text-sm text-stone-400">
              {!date ? (
                "Selecione um dia habilitado para ver os horários."
              ) : failed ? (
                <Button variant="outline" onClick={resetSlots}>
                  Tentar novamente
                </Button>
              ) : !options ? (
                "Consultando agenda…"
              ) : !available.length ? (
                "Sem horários livres neste dia. Escolha outra data."
              ) : (
                <div className="grid grid-cols-4 gap-2 lg:grid-cols-5">
                  {available.map((t) => (
                    <Button
                      key={t}
                      className="px-1"
                      aria-pressed={t === time}
                      variant={time === t ? "default" : "outline"}
                      disabled={saving}
                      onClick={() => {
                        setTime(t)
                        setMessage("")
                      }}
                    >
                      {t}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </div>
          {date && time && (
            <form
              onSubmit={confirm}
              className="mt-5 space-y-4 border-t pt-5 text-sm"
            >
              <strong>
                {service.title}
                {service.cents > 0 && " · " + money(service.cents)} ·{" "}
                {format(date, "dd/MM/yyyy")} às {time}
              </strong>
              <label className="block">
                Nome
                <Input
                  className="mt-1"
                  name="name"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={100}
                />
              </label>
              <label className="block">
                WhatsApp com DDD
                <Input
                  className="mt-1"
                  name="phone"
                  autoComplete="tel"
                  type="tel"
                  required
                  maxLength={24}
                  placeholder="(62) 99999-9999"
                />
              </label>
              <p className="text-xs text-stone-400">
                Para consultar ou cancelar, abra Agendamentos neste mesmo
                navegador.
              </p>
              <Button className="w-full" disabled={saving}>
                {saving ? "Reservando…" : "Confirmar reserva"}
              </Button>
            </form>
          )}
          {message && (
            <p role="alert" className="mt-3 text-sm text-red-300">
              {message}
            </p>
          )}
        </section>
      </div>
    </main>
  )
}
