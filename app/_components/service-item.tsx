"use client"

import { Barbershop, BarbershopService } from "@prisma/client"
import Image from "next/image"
import { Button } from "./ui/button"
import { Card, CardContent } from "./ui/card"
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "./ui/sheet"

import { ptBR } from "date-fns/locale"
import { useEffect, useState } from "react"
import { format } from "date-fns"
import { times, slot, shopDate } from "../_lib/slots"
import { Input } from "./ui/input"
import { createBooking } from "../_actions/create-booking"
import { toast } from "sonner"
import { getBookings } from "../_actions/get-bookings"
import BookingSummary from "./booking-summary"
import { useRouter } from "next/navigation"
import { Calendar } from "./ui/calendar"

interface ServiceItemProps {
  service: BarbershopService
  barbershop: Pick<Barbershop, "name">
}

const ServiceItem = ({ service, barbershop }: ServiceItemProps) => {
  const router = useRouter()
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [saving, setSaving] = useState(false)
  const [selectedDay, setSelectedDay] = useState<Date>()
  const [selectedTime, setSelectedTime] = useState<string>()
  const [busy, setBusy] = useState<string[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [revision, refresh] = useState(0)
  const day = selectedDay && format(selectedDay, "yyyy-MM-dd")
  const [bookingSheetIsOpen, setBookingSheetIsOpen] = useState(false)

  useEffect(() => {
    if (!day) return
    let active = true
    setFailed(false)
    getBookings(day, service.id)
      .then((rows) => {
        if (active) setBusy(rows)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [day, service.id, revision])

  const selectedDate =
    day && selectedTime ? new Date(day + "T" + selectedTime) : undefined
  const handleBookingClick = () => setBookingSheetIsOpen(true)
  const handleBookingSheetOpenChange = () => {
    setSelectedDay(undefined)
    setSelectedTime(undefined)
    setBusy(null)
    setName("")
    setPhone("")
    setBookingSheetIsOpen(false)
  }

  const handleDateSelect = (date: Date | undefined) => {
    if (date?.getTime() === selectedDay?.getTime()) return
    setBusy(null)
    setSelectedTime(undefined)
    setSelectedDay(date)
  }

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time)
  }

  const handleCreateBooking = async () => {
    try {
      if (!day || !selectedTime || saving) return
      setSaving(true)
      const error = await createBooking({
        cents: Math.round(Number(service.price) * 100),
        serviceId: service.id,
        name,
        phone,
        date: slot(day, selectedTime),
      })
      if (error) {
        toast.error(error)
        setSelectedTime(undefined)
        setBusy(null)
        refresh((n) => n + 1)
        return
      }
      handleBookingSheetOpenChange()
      toast.success("Reserva criada com sucesso!", {
        action: {
          label: "Ver agendamentos",
          onClick: () => router.push("/bookings"),
        },
      })
    } catch (error) {
      console.error(error)
      toast.error("Erro ao criar reserva!")
    } finally {
      setSaving(false)
    }
  }

  const timeList =
    day && busy
      ? times.filter(
          (time) =>
            !busy.includes(time) && slot(day, time).getTime() > Date.now(),
        )
      : []
  return (
    <>
      <Card>
        <CardContent className="flex items-center gap-3 p-3">
          <div className="relative max-h-[110px] min-h-[110px] min-w-[110px] max-w-[110px]">
            <Image
              alt={service.name}
              src={service.imageUrl}
              fill
              className="rounded-lg object-cover"
            />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">{service.name}</h3>
            <p className="text-sm text-gray-400">{service.description}</p>
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-primary">
                {Intl.NumberFormat("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }).format(Number(service.price))}
              </p>

              <Sheet
                open={bookingSheetIsOpen}
                onOpenChange={handleBookingSheetOpenChange}
              >
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleBookingClick}
                >
                  Reservar
                </Button>

                <SheetContent className="overflow-y-auto px-0">
                  <SheetHeader>
                    <SheetTitle>Fazer Reserva</SheetTitle>
                  </SheetHeader>

                  <div className="border-b border-solid py-5">
                    <Calendar
                      mode="single"
                      locale={ptBR}
                      selected={selectedDay}
                      onSelect={handleDateSelect}
                      disabled={(date) =>
                        format(date, "yyyy-MM-dd") < shopDate(new Date())
                      }
                      classNames={{
                        head_row: "flex",
                        head_cell:
                          "w-9 text-[0.8rem] font-normal text-muted-foreground capitalize",
                        row: "flex w-full mt-2",
                        cell: "h-9 w-9 text-center p-0 relative",
                        day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100",
                        nav_button_previous: "absolute left-1 h-8 w-8",
                        nav_button_next: "absolute right-1 h-8 w-8",
                        caption:
                          "flex justify-center pt-1 relative items-center capitalize",
                      }}
                    />
                  </div>

                  {selectedDay && (
                    <div className="flex gap-3 overflow-x-auto border-b border-solid p-5 [&::-webkit-scrollbar]:hidden">
                      {failed ? (
                        <Button onClick={() => refresh((n) => n + 1)}>
                          Tentar novamente
                        </Button>
                      ) : !busy ? (
                        <p>Buscando horários…</p>
                      ) : timeList.length > 0 ? (
                        timeList.map((time) => (
                          <Button
                            key={time}
                            variant={
                              selectedTime === time ? "default" : "outline"
                            }
                            className="rounded-full"
                            onClick={() => handleTimeSelect(time)}
                          >
                            {time}
                          </Button>
                        ))
                      ) : (
                        <p className="text-xs">
                          Não há horários disponíveis para este dia.
                        </p>
                      )}
                    </div>
                  )}

                  {selectedDate && (
                    <div className="space-y-4 p-5">
                      <label className="block text-sm">
                        Nome
                        <Input
                          autoComplete="name"
                          required
                          maxLength={100}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                        />
                      </label>
                      <label className="block text-sm">
                        WhatsApp com DDD
                        <Input
                          type="tel"
                          autoComplete="tel"
                          placeholder="(62) 99999-9999"
                          required
                          maxLength={24}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </label>
                      <p className="text-xs text-gray-400">
                        Para consultar ou cancelar, volte a Agendamentos neste
                        navegador e mantenha os cookies.
                      </p>
                      <BookingSummary
                        barbershop={barbershop}
                        service={service}
                        selectedDate={selectedDate}
                      />
                    </div>
                  )}

                  <SheetFooter className="mt-5 px-5">
                    <Button
                      onClick={handleCreateBooking}
                      disabled={
                        saving ||
                        !selectedTime ||
                        name.trim().length < 2 ||
                        !phone.trim()
                      }
                    >
                      {saving ? "Reservando…" : "Confirmar reserva"}
                    </Button>
                  </SheetFooter>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  )
}

export default ServiceItem
