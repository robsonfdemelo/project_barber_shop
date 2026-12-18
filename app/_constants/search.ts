export const shopId = "filips-barbearia"
export const quickSearchOptions = [
  {
    id: "filips-cabelo",
    imageUrl: "/cabelo.svg",
    title: "Cabelo",
    duration: 30,
  },
  { id: "filips-barba", imageUrl: "/barba.svg", title: "Barba", duration: 30 },
  {
    id: "filips-combo",
    imageUrl: "/cabelo.svg",
    title: "Cabelo + Barba",
    duration: 60,
  },
]
export const money = (cents: number) =>
  cents
    ? (cents / 100).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      })
    : "A consultar"
