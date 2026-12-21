import { db } from "../_lib/prisma"
import { calendar } from "../_lib/availability"
export const dynamic = "force-dynamic"
import Header from "../_components/header"
import Schedule from "../_components/schedule"
import BookingItem from "../_components/booking-item"
import { getConfirmedBookings } from "../_data/get-confirmed-bookings"
import { getConcludedBookings } from "../_data/get-concluded-bookings"

const Bookings = async () => {
  const confirmedBookings = await getConfirmedBookings()
  const concludedBookings = await getConcludedBookings()

  return (
    <>
      <Header />
      <Schedule {...await calendar(db)} />
      <div
        id="reservas"
        className="mx-auto max-w-6xl space-y-3 px-4 pb-6 sm:px-8"
      >
        <h2 className="text-xl font-bold">Minhas reservas</h2>
        <p className="text-sm text-gray-400">
          Reservas feitas neste navegador. Toque em uma reserva para ver os
          detalhes.
        </p>
        {confirmedBookings.length === 0 && concludedBookings.length === 0 && (
          <p className="text-gray-400">Você não tem agendamentos.</p>
        )}
        {confirmedBookings.length > 0 && (
          <>
            <h2 className="mb-3 mt-6 text-xs font-bold uppercase text-gray-400">
              Confirmados
            </h2>
            {confirmedBookings.map((booking) => (
              <BookingItem
                key={booking.id}
                booking={JSON.parse(JSON.stringify(booking))}
              />
            ))}
          </>
        )}
        {concludedBookings.length > 0 && (
          <>
            <h2 className="mb-3 mt-6 text-xs font-bold uppercase text-gray-400">
              Histórico
            </h2>
            {concludedBookings.map((booking) => (
              <BookingItem
                key={booking.id}
                booking={JSON.parse(JSON.stringify(booking))}
              />
            ))}
          </>
        )}
      </div>
    </>
  )
}

export default Bookings
