import { useState, type FormEvent, type ReactNode } from 'react'
const titles = {
  login: 'Entrar',
  signup: 'Criar conta',
  forgot: 'Recuperar senha',
  reset: 'Redefinir senha',
} as const
type Mode = keyof typeof titles
const paths = {
  login: 'sign-in/email',
  signup: 'sign-up/email',
  forgot: 'request-password-reset',
  reset: 'reset-password',
}
export function AuthFrame({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="world">
      <header className="mast">
        <a className="brand" href="/">
          <span className="sigil" aria-hidden="true">
            ⌘
          </span>{' '}
          LogicQuest
        </a>
      </header>
      <main className="auth-panel">
        <h1>{title}</h1>
        {children}
      </main>
    </div>
  )
}
export async function postAuth(path: string, body: Record<string, string>) {
  return fetch('/api/auth/' + path, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}
export function AuthForm({ mode, notice }: { mode: Mode; notice?: string }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const body: Record<string, string> = {}
    for (const [key, value] of fields) body[key] = String(value)
    if (mode === 'reset') {
      body.token =
        new URLSearchParams(location.hash.slice(1)).get('token') || ''
      if (!body.token) {
        setMessage('Link inválido. Solicite um novo e-mail de recuperação.')
        return
      }
    }
    setBusy(true)
    setMessage('')
    try {
      const res = await postAuth(paths[mode], body)
      if (res.ok) {
        if (mode === 'forgot')
          setMessage(
            'Se houver uma conta com esse e-mail, você receberá um link válido por 15 minutos.',
          )
        else if (mode === 'reset') {
          location.replace('/entrar?senha=alterada')
        } else location.assign('/dashboard')
      } else if (res.status === 429)
        setMessage(
          'Muitas tentativas. Aguarde um minuto antes de tentar novamente.',
        )
      else if (res.status >= 500)
        setMessage('Serviço indisponível. Tente novamente mais tarde.')
      else
        setMessage(
          {
            login: 'E-mail ou senha incorretos.',
            signup: 'Não foi possível criar a conta com esses dados.',
            forgot: 'Confira o e-mail e tente novamente.',
            reset: 'Link inválido ou expirado. Solicite um novo e-mail.',
          }[mode],
        )
    } catch {
      setMessage('Falha de conexão. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <AuthFrame title={titles[mode]}>
      {notice && <p role="note">{notice}</p>}
      <form onSubmit={submit}>
        {mode === 'signup' && (
          <label>
            Nome do jogador
            <input
              name="name"
              required
              maxLength={80}
              autoComplete="nickname"
            />
          </label>
        )}
        {mode !== 'reset' && (
          <label>
            E-mail
            <input name="email" type="email" required autoComplete="email" />
          </label>
        )}
        {mode !== 'forgot' && (
          <label>
            {mode === 'reset' ? 'Nova senha' : 'Senha'}
            <input
              type="password"
              required
              name={mode === 'reset' ? 'newPassword' : 'password'}
              minLength={mode === 'login' ? 1 : 12}
              maxLength={128}
              autoComplete={
                mode === 'login' ? 'current-password' : 'new-password'
              }
            />
            {mode !== 'login' && <small>Use pelo menos 12 caracteres.</small>}
          </label>
        )}
        <button disabled={busy}>
          {busy ? 'Aguarde…' : mode === 'forgot' ? 'Enviar link' : titles[mode]}
        </button>
      </form>
      <p role="status">{message}</p>
      <nav aria-label="Acesso à conta">
        {mode !== 'login' && <a href="/entrar">Entrar</a>}
        {mode === 'login' && <a href="/cadastro">Criar conta</a>}
        {(mode === 'login' || mode === 'reset') && (
          <a href="/recuperar">Recuperar senha</a>
        )}
      </nav>
    </AuthFrame>
  )
}
