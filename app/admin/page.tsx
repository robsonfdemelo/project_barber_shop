import Link from "next/link"
import Image from "next/image"
import {
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
} from "lucide-react"
import Manual from "./manual"
import { money } from "../_constants/search"
import { catalog, windows } from "../_lib/availability"
import { changeBooking, savePrices } from "./actions"
import { db } from "../_lib/prisma"
import { shopId } from "../_constants/search"
import { shopDate, shopTime, slot } from "../_lib/slots"
import {
  agenda,
  days,
  ends,
  starts,
  validDay,
  week,
} from "../_lib/availability"
import { signedIn, configured } from "./session"
import { login, logout, saveWeek, saveBlock } from "./actions"
import { Button } from "../_components/ui/button"
import { Input } from "../_components/ui/input"

const card = "rounded-2xl border bg-card p-4 sm:p-6 space-y-4"
function field(label: string, name: string, value: string) {
  return (
    <label className="grid min-w-0 gap-1 text-xs text-stone-400">
      {label}
      <select
        className="h-10 w-full rounded-lg border bg-background px-1 text-sm text-white"
        name={name}
        defaultValue={value}
      >
        {(name.startsWith("end") ? ends : starts).map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
    </label>
  )
}
export default async function Admin({
  searchParams: query,
}: {
  searchParams: Promise<{ day?: string; status?: string; tab?: string }>
}) {
  const searchParams = await query
  const status = String(searchParams.status || "")
  const brand = (
    <Link href="/" className="flex items-center gap-2 font-serif text-2xl">
      <Image
        alt="Filip’s Barbearia"
        src="/logo-filips.png"
        width={86}
        height={86}
        priority
        className="rounded-xl"
      />
    </Link>
  )
  if (!(await signedIn()))
    return (
      <main className="mx-auto max-w-md space-y-6 px-5 pt-24">
        {brand}
        <form action={login} className={card}>
          <h1 className="text-xl">Área do barbeiro</h1>
          {(await configured()) ? (
            <>
              <label className="block">
                Senha
                <Input
                  className="mt-2"
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              {status === "invalid" && <p role="alert">Senha incorreta.</p>}
              {status === "limited" && (
                <p role="alert">
                  Muitas tentativas. Aguarde um minuto e tente novamente.
                </p>
              )}
              {status === "changed" && (
                <p role="status" className="text-primary">
                  Senha alterada. Entre com a nova senha.
                </p>
              )}
              <Button className="w-full">Entrar</Button>
            </>
          ) : (
            <p>O acesso administrativo ainda não foi configurado.</p>
          )}
        </form>
      </main>
    )
  const day =
    searchParams.day && validDay(searchParams.day)
      ? searchParams.day
      : shopDate(new Date())
  const [rules, { working, block, free }, bookings, services] =
    await Promise.all([
      week(db),
      agenda(db, day),
      db.booking.findMany({
        where: {
          service: { barbershopId: shopId },
          date: { gte: slot(day, "00:00"), lte: slot(day, "23:59") },
        },
        select: {
          id: true,
          duration: true,
          completedAt: true,
          cancelledAt: true,
          priceCents: true,
          date: true,
          guestName: true,
          guestPhone: true,
          service: { select: { name: true } },
        },
        orderBy: { date: "asc" },
      }),
      catalog(db),
    ])
  const error = /^error[0-6]$/.test(status)
    ? days[Number(status.slice(-1))]
    : null
  const tabs = [
    ["agenda", "Agenda"],
    ["block", "Bloqueios"],
    ["week", "Semana"],
    ["price", "Preços"],
  ]
  const tab = tabs.find(([k]) => k === searchParams.tab)?.[0] || "agenda"
  const href = (k: string, d = day) => "/admin?day=" + d + "&tab=" + k
  const move = (n: number) =>
    href(tab, shopDate(new Date(slot(day, "12:00").getTime() + n * 86400000)))
  const active = bookings.filter((b) => !b.cancelledAt)
  const cancelled = bookings.filter((b) => b.cancelledAt)
  const done = active.filter((b) => b.completedAt).length
  const now = Date.now()
  const alerts: Record<string, string> = {
    week: "Semana salva.",
    block: "Bloqueios salvos. As reservas existentes foram mantidas.",
    prices: "Preços salvos.",
    priceInvalid: "Confira os preços antes de salvar.",
    cancel: "Reserva cancelada.",
    complete: "Atendimento finalizado.",
    conflict: "A reserva mudou ou ainda não chegou a hora de finalizar.",
    phone: "Confira o nome e o WhatsApp com DDD.",
    unavailable: "Horário indisponível ou preço alterado. Confira a agenda.",
    created: "Cliente agendado.",
  }
  const list = starts.filter(
    (t) => working.includes(t) || active.some((b) => shopTime(b.date) === t),
  )
  const label = slot(day, "12:00").toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    weekday: "long",
    day: "numeric",
    month: "long",
  })
  const dateField = <input type="hidden" name="day" value={day} />
  return (
    <main
      key={day + tab}
      className="mx-auto max-w-5xl space-y-5 px-3 pb-8 pt-3 text-sm [color-scheme:dark] sm:px-6 [&_input]:accent-primary"
    >
      <header className="flex items-center gap-4">
        {brand}
        <div className="flex-1">
          <span className="text-xs uppercase tracking-widest text-primary">
            Painel
          </span>
          <h1 className="font-serif text-xl sm:text-3xl">Minha agenda</h1>
        </div>
        <div className="flex flex-col items-center gap-1 sm:flex-row sm:gap-4">
          <Link
            href="/admin/senha"
            prefetch={false}
            className="py-2 text-sm font-semibold text-primary"
          >
            Alterar senha
          </Link>
          <form action={logout}>
            <Button variant="outline">Sair</Button>
          </form>
        </div>
      </header>
      <nav className="grid grid-cols-4 rounded-xl border bg-card p-1">
        {tabs.map(([key, title]) => (
          <Link
            key={key}
            prefetch={false}
            href={href(key)}
            aria-current={tab === key ? "page" : undefined}
            className="rounded-lg py-3 text-center text-xs font-semibold text-stone-300 aria-[current=page]:bg-primary aria-[current=page]:text-black sm:text-sm"
          >
            {title}
          </Link>
        ))}
      </nav>
      {error ? (
        <p role="alert" className="text-red-300">
          {error} • Confira o expediente e o intervalo. A semana não foi salva.
        </p>
      ) : (
        Object.hasOwnProperty.call(alerts, status) && (
          <p role="status" className="text-primary">
            {alerts[status]}
          </p>
        )
      )}
      {(tab === "agenda" || tab === "block") && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
            <Link
              href={move(-1)}
              aria-label="Dia anterior"
              className="rounded-lg border p-2"
            >
              <ChevronLeft size={18} />
            </Link>
            <h2 className="font-serif text-lg first-letter:uppercase sm:text-2xl">
              {label}
            </h2>
            <Link
              href={move(1)}
              aria-label="Próximo dia"
              className="rounded-lg border p-2"
            >
              <ChevronRight size={18} />
            </Link>
          </div>
          <form
            className="flex w-full items-center gap-2 sm:w-auto"
            action="/admin"
          >
            <input type="hidden" name="tab" value={tab} />
            <Input
              name="day"
              type="date"
              aria-label="Data"
              defaultValue={day}
              required
              className="min-w-0"
            />
            <Button variant="outline">Ver dia</Button>
            <Link
              href={href(tab, shopDate(new Date()))}
              className="p-2 text-primary"
            >
              Hoje
            </Link>
          </form>
        </div>
      )}
      {tab === "agenda" && (
        <>
          <div className="grid grid-cols-3 gap-2">
            {[
              [active.length, active.length === 1 ? "Reserva" : "Reservas"],
              [
                free.length,
                free.length === 1 ? "Horário livre" : "Horários livres",
              ],
              [done, done === 1 ? "Finalizado" : "Finalizados"],
            ].map(([n, k]) => (
              <div key={k} className="rounded-xl border bg-card p-3 sm:px-5">
                <strong className="block text-2xl text-primary">{n}</strong>
                <span className="text-xs text-stone-300 sm:text-sm">{k}</span>
              </div>
            ))}
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl">Atendimentos</h2>
                <a
                  className="flex items-center gap-2 p-2 text-xs text-stone-300"
                  href={href(tab)}
                >
                  <RefreshCw size={14} />
                  Atualizar
                </a>
              </div>
              <details
                key={active.map((b) => b.id).join(",")}
                className="rounded-xl border border-primary/40 bg-card p-4"
              >
                <summary className="cursor-pointer font-semibold text-primary">
                  <Plus size={17} className="mr-2 inline" />
                  Agendamento manual
                </summary>
                <Manual
                  day={day}
                  options={services.map((s) => ({
                    ...s,
                    times: windows(free, s.duration),
                  }))}
                />
              </details>
              {!active.length && (
                <p className="py-5 text-stone-400">
                  Nenhuma reserva para este dia.
                </p>
              )}
              {active.map((b) => (
                <article className={card} key={b.id}>
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xl">{shopTime(b.date)}</strong>
                    <span
                      className={
                        b.completedAt ? "text-emerald-300" : "text-sky-300"
                      }
                    >
                      {b.completedAt ? "Finalizado" : "Reservado"}
                    </span>
                  </div>
                  <div>
                    <h3 className="break-words text-lg font-semibold">
                      {b.guestName || "Cliente"}
                    </h3>
                    <p className="text-stone-300">
                      {b.service.name} · {b.duration} min
                      {(b.priceCents ?? 0) > 0 &&
                        " · " + money(b.priceCents ?? 0)}
                    </p>
                  </div>
                  {b.guestPhone && (
                    <a
                      href={"https://wa.me/55" + b.guestPhone}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 text-emerald-300"
                    >
                      <MessageCircle size={18} />
                      WhatsApp · {b.guestPhone}
                    </a>
                  )}
                  {!b.completedAt && (
                    <div className="flex flex-wrap items-start gap-3 border-t pt-4">
                      {b.date.getTime() <= now && (
                        <form action={changeBooking}>
                          {dateField}
                          <input name="id" type="hidden" value={b.id} />
                          <Button name="action" value="complete">
                            Finalizar
                          </Button>
                        </form>
                      )}
                      <details>
                        <summary className="cursor-pointer py-2.5 text-red-300">
                          Cancelar reserva
                        </summary>
                        <form action={changeBooking}>
                          {dateField}
                          <input name="id" type="hidden" value={b.id} />
                          <p className="mb-2 text-xs">
                            O cliente não receberá mensagem automática.
                          </p>
                          <Button
                            variant="destructive"
                            name="action"
                            value="cancel"
                          >
                            Confirmar cancelamento
                          </Button>
                        </form>
                      </details>
                    </div>
                  )}
                </article>
              ))}
              {cancelled.length > 0 && (
                <details className="rounded-lg border p-4">
                  <summary className="cursor-pointer">
                    Cancelamentos ({cancelled.length})
                  </summary>
                  {cancelled.map((b) => (
                    <p className="mt-2 text-stone-400" key={b.id}>
                      {shopTime(b.date)} · {b.guestName} · {b.service.name}
                    </p>
                  ))}
                </details>
              )}
            </section>
            <aside className={card}>
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl">Horários</h2>
                <Link className="text-primary" href={href("block")}>
                  Editar bloqueios
                </Link>
              </div>
              {block?.closed && <p>Dia fechado para novas reservas.</p>}
              {!working.length && (
                <Link href={href("week")} className="block text-primary">
                  Sem expediente. Configurar semana
                </Link>
              )}
              <div className="divide-y">
                {list.map((t) => {
                  const at = slot(day, t).getTime()
                  const b = active.find(
                    (b) =>
                      b.date.getTime() <= at &&
                      b.date.getTime() + b.duration * 60000 > at,
                  )
                  const [text, color] = b
                    ? [
                        b.completedAt ? "Finalizado" : "Reservado",
                        "text-sky-300",
                      ]
                    : block?.closed || block?.times.includes(t)
                      ? ["Bloqueado", "text-red-300"]
                      : at <= now
                        ? ["Encerrado", "text-stone-500"]
                        : ["Disponível", "text-emerald-300"]
                  return (
                    <div className="flex items-center gap-3 py-2.5" key={t}>
                      <strong>{t}</strong>
                      <span className="min-w-0 flex-1 truncate text-xs">
                        {b?.guestName}
                      </span>
                      <span className={color}>{text}</span>
                    </div>
                  )
                })}
              </div>
            </aside>
          </div>
        </>
      )}
      {tab === "week" && (
        <form action={saveWeek} className={card} key={JSON.stringify(rules)}>
          <h2 className="font-serif text-3xl">Semana de trabalho</h2>
          <p className="text-stone-400">
            Ative os dias de atendimento. Os atendimentos terminam até o fim do
            expediente. Horário de Brasília.
          </p>
          <input type="hidden" name="day" value={day} />
          {rules.map((r, i) => (
            <fieldset className="min-w-0 border-t pt-4" key={i}>
              <div className="mb-3 flex justify-between">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    name={"open" + i}
                    defaultChecked={r.open}
                  />
                  {days[i]}
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name={"pause" + i}
                    defaultChecked={r.pause}
                  />
                  Usar pausa
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {field("Início", "start" + i, r.start)}
                {field("Fim", "end" + i, r.end)}
                {field("Pausa", "from" + i, r.from)}
                {field("Retorno", "until" + i, r.until)}
              </div>
            </fieldset>
          ))}
          <Button className="w-full">Salvar semana</Button>
        </form>
      )}
      {tab === "block" && (
        <form
          action={saveBlock}
          className={card}
          key={day + JSON.stringify(block)}
        >
          <h2 className="font-serif text-2xl">
            Bloqueios de {day.split("-").reverse().join("/")}
          </h2>
          <input type="hidden" name="day" value={day} />
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="closed"
              defaultChecked={block?.closed}
            />
            Fechar o dia inteiro
          </label>
          <p className="text-stone-400">
            Marque os horários que deseja bloquear. Desmarque para liberar. As
            reservas confirmadas continuam válidas.
          </p>
          {!working.length && (
            <p>Sem expediente. Configure a semana de trabalho.</p>
          )}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {starts
              .filter((t) => working.includes(t) || block?.times.includes(t))
              .map((t) => (
                <label
                  key={t}
                  className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border py-2.5 has-[:checked]:border-primary has-[:checked]:text-primary"
                >
                  <input
                    type="checkbox"
                    name="blocked"
                    value={t}
                    defaultChecked={block?.times.includes(t)}
                  />
                  {t}
                </label>
              ))}
          </div>
          <Button className="w-full" variant="outline">
            Salvar bloqueios
          </Button>
        </form>
      )}
      {tab === "price" && (
        <form action={savePrices} className={card}>
          {dateField}
          <h2 className="font-serif text-2xl">Preços dos serviços</h2>
          <p>
            Deixe o valor em branco para ocultar o preço. Os preços das reservas
            existentes serão mantidos.
          </p>
          {services.map((s) => (
            <label
              className="flex items-center justify-between gap-2 border-t pt-4"
              key={s.id}
            >
              <span>
                {s.title} · {s.duration} min
              </span>
              <span className="flex items-center gap-2">
                R$
                <Input
                  className="w-24"
                  name={s.id}
                  inputMode="decimal"
                  placeholder="0,00"
                  defaultValue={
                    s.cents ? (s.cents / 100).toFixed(2).replace(".", ",") : ""
                  }
                />
              </span>
            </label>
          ))}
          <Button>Salvar preços</Button>
        </form>
      )}
    </main>
  )
}
