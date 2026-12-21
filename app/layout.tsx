import type { Metadata } from "next"
import "react-day-picker/style.css"
import "./globals.css"
import { Toaster } from "sonner"
import Footer from "./_components/footer"

export const metadata: Metadata = {
  title: "Filip’s Barbearia",
  description: "Escolha um serviço e reserve seu horário.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body>
        <div className="flex h-full flex-col">
          <div className="flex-1">{children}</div>
          <Footer />
        </div>
        <Toaster />
      </body>
    </html>
  )
}
