import Image from "next/image"
import Link from "next/link"
import { CalendarDays } from "lucide-react"

export default function Header() {
  return (
    <header className="border-b border-white/10 bg-black">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-1 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 font-serif text-xl font-bold sm:text-3xl"
        >
          <Image
            alt="The Filip’s Barbearia"
            src="/logo-filips-poste.png"
            priority
            width={150}
            height={100}
            className="h-auto w-[126px] sm:w-[150px]"
          />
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
