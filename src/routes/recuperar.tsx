import { createFileRoute } from '@tanstack/react-router'
import { AuthForm } from '../features/auth/forms'
export const Route = createFileRoute('/recuperar')({
  component: () => <AuthForm mode="forgot" />,
})
