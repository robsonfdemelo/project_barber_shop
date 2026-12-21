"use client"
import { useState } from "react"
import { manual } from "./actions"
import { money } from "../_constants/search"
import { Button } from "../_components/ui/button"
import { Input } from "../_components/ui/input"
type Option = { id: string; title: string; cents: number; times: string[] }
export default function Manual({
  day,
  options,
}: {
  day: string
  options: Option[]
}) {
  const [index, select] = useState(0)
  const current = options[index]
  return (
    <form action={manual} className="mt-4 space-y-3">
      <input type="hidden" name="day" value={day} />
      <label className="block">
        Serviço
        <select
          name="service"
          className="mt-1 h-11 w-full rounded-lg border bg-background px-2"
          value={current.id + ":" + current.cents}
          onChange={(e) => select(e.target.selectedIndex)}
        >
          {options.map((o) => (
            <option key={o.id} value={o.id + ":" + o.cents}>
              {o.title}
              {o.cents > 0 && " · " + money(o.cents)}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        Horário
        <select
          className="mt-1 h-11 w-full rounded-lg border bg-background px-2"
          name="time"
          required
          key={current.id}
        >
          {current.times.map((t) => (
            <option key={t}>{t}</option>
          ))}
          {!current.times.length && (
            <option value="">Sem horário disponível</option>
          )}
        </select>
      </label>
      <label className="block">
        Nome
        <Input name="name" required minLength={2} maxLength={100} />
      </label>
      <label className="block">
        WhatsApp com DDD
        <Input name="phone" type="tel" required maxLength={24} />
      </label>
      <Button className="w-full" disabled={!current.times.length}>
        Agendar cliente
      </Button>
    </form>
  )
}
