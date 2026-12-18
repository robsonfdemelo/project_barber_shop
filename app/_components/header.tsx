import Link from "next/link"
import { CalendarDays, Scissors } from "lucide-react"

export default function Header() {
  return (
    <header className="border-b border-white/10">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-5 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 font-serif text-xl font-bold sm:text-3xl"
        >
          <Scissors className="text-primary" />
          Filip’s Barbearia
        </Link>
        <Link
          href="/bookings"
          className="flex items-center gap-2 text-xs font-medium hover:text-primary sm:text-sm"
        >
          <CalendarDays size={16} />
          Agendamentos
        </Link>
      </div>
    </header>
  )
}
