import { createFileRoute } from '@tanstack/react-router'
import { AuthForm } from '../features/auth/forms'
export const Route = createFileRoute('/entrar')({
  validateSearch: (input: Record<string, unknown>): { senha?: string } =>
    input.senha === 'alterada' ? { senha: 'alterada' } : {},
  component: Login,
})
function Login() {
  const { senha } = Route.useSearch()
  return (
    <AuthForm
      mode="login"
      notice={senha ? 'Senha alterada. Entre com a nova senha.' : undefined}
    />
  )
}
