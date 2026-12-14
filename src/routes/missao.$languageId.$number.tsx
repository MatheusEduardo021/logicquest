import { createFileRoute, redirect } from '@tanstack/react-router'
import { fetchLesson } from '../features/lessons/functions'
import { lessonKey } from '../features/lessons/validation'
import { privateHeaders } from '../features/player/functions'
import { Mission } from '../features/lessons/Mission'
export const Route = createFileRoute('/missao/$languageId/$number')({
  headers: privateHeaders,
  loader: async ({ params }) => {
    const input = lessonKey.safeParse({
      languageId: params.languageId,
      levelNumber: Number(params.number),
    })
    if (!input.success) throw redirect({ to: '/mapa' })
    const lesson = await fetchLesson({ data: input.data })
    if (!lesson) throw redirect({ to: '/mapa' })
    return { lesson, scope: input.data }
  },
  component: LessonPage,
})
function LessonPage() {
  const { lesson, scope } = Route.useLoaderData()
  return (
    <Mission
      key={scope.languageId + scope.levelNumber}
      lesson={lesson}
      scope={scope}
    />
  )
}
