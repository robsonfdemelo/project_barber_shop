export const times = Array.from(
  { length: 21 },
  (_, i) =>
    String(8 + Math.floor(i / 2)).padStart(2, "0") + (i % 2 ? ":30" : ":00"),
)

export function slot(day: string, time: string) {
  return new Date(day + "T" + time + ":00-03:00")
}

export function shopDate(date: Date) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(date)
}

export function shopTime(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date)
}
