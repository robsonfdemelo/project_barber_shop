import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { signedIn } from "../session"
import { changePassword } from "../actions"
import { Button } from "../../_components/ui/button"
import { Input } from "../../_components/ui/input"

const errors = new Map([
  ["invalid", "Senha atual incorreta."],
  ["mismatch", "A confirmação precisa ser igual à nova senha."],
  ["length", "Use de 12 a 128 caracteres na nova senha."],
  ["same", "Escolha uma senha diferente da atual."],
  ["limited", "Muitas tentativas. Aguarde um minuto e tente novamente."],
])
export default async function Password({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  if (!(await signedIn())) redirect("/admin")
  const error = errors.get((await searchParams).status || "")
  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-2 py-2 text-sm text-primary"
      >
        <ArrowLeft size={16} />
        Voltar à agenda
      </Link>
      <form
        action={changePassword}
        className="space-y-5 rounded-2xl border bg-card p-5 text-sm sm:p-7"
      >
        <h1 className="font-serif text-3xl">Alterar senha</h1>
        <label className="block">
          Senha atual
          <Input
            className="mt-2 h-11 text-base"
            type="password"
            name="current"
            autoComplete="current-password"
            required
            maxLength={256}
          />
        </label>
        <label className="block">
          Nova senha
          <Input
            className="mt-2 h-11 text-base"
            type="password"
            name="next"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            aria-describedby="hint"
          />
          <span id="hint" className="mt-2 block text-xs text-stone-300">
            Use de 12 a 128 caracteres. Uma frase longa é mais fácil de lembrar.
          </span>
        </label>
        <label className="block">
          Confirmar nova senha
          <Input
            className="mt-2 h-11 text-base"
            type="password"
            name="confirm"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
          />
        </label>
        {error && (
          <p className="text-red-300" role="alert">
            {error}
          </p>
        )}
        <p className="text-stone-300">
          Ao salvar, você sairá do painel em todos os aparelhos. Entre novamente
          com a nova senha.
        </p>
        <Button className="h-11 w-full">Salvar nova senha</Button>
      </form>
    </main>
  )
}
