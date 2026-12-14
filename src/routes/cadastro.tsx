import { createFileRoute } from '@tanstack/react-router'
import { AuthForm } from '../features/auth/forms'
export const Route = createFileRoute('/cadastro')({
  component: () => <AuthForm mode="signup" />,
})
