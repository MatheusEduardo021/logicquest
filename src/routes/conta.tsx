import { createFileRoute, redirect } from '@tanstack/react-router'
import { useState } from 'react'
import { currentPlayer } from '../features/auth/session'
import { AuthFrame, postAuth } from '../features/auth/forms'
export const Route = createFileRoute('/conta')({
  headers: () => ({ 'Cache-Control': 'private, no-store' }),
  loader: async () => {
    const player = await currentPlayer()
    if (!player) throw redirect({ to: '/entrar' })
    return player
  },
  component: Account,
})
function Account() {
  const player = Route.useLoaderData()
  const [error, setError] = useState('')
  async function logout() {
    try {
      if ((await postAuth('sign-out', {})).ok) {
        location.replace('/entrar')
        return
      }
    } catch {
      /* Mostra a opção de tentar novamente. */
    }
    setError('Não foi possível sair. Tente novamente.')
  }
  return (
    <AuthFrame title="Minha conta">
      <h2>{player.name}</h2>
      <p>{player.email}</p>
      <a href="/dashboard">Abrir painel do jogador →</a>
      <button onClick={logout}>Sair</button>
      <p role="status">{error}</p>
    </AuthFrame>
  )
}
