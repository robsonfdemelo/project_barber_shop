import { db } from "./_lib/prisma"
import { calendar } from "./_lib/availability"
export const dynamic = "force-dynamic"
import Header from "./_components/header"
import Schedule from "./_components/schedule"
export default async function Home() {
  return (
    <>
      <Header />
      <Schedule {...await calendar(db)} />
    </>
  )
}
