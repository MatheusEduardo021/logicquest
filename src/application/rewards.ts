const titles = [
  [1, 'Novato'],
  [2, 'Aprendiz'],
  [4, 'Programador iniciante'],
  [8, 'Desenvolvedor'],
  [14, 'Mestre da lógica'],
  [22, 'Arquiteto de algoritmos'],
  [30, 'Lenda do código'],
] as const
export function playerRank(amount: number) {
  const xp = Math.max(0, amount)
  // Faixas de 100, 125, 150... XP. O nível não tem teto.
  const steps = Math.floor((Math.sqrt(49 + (8 * xp) / 25) - 7) / 2)
  const level = steps + 1
  const span = 100 + steps * 25
  const current = xp - (steps * (steps + 7) * 25) / 2
  const title = titles.filter(([minimum]) => level >= minimum).at(-1)![1]
  return { level, title, current, span, remaining: span - current }
}
export function xpEvents(
  languageId: string,
  level: number,
  base: number,
  perfect: boolean,
) {
  const key = languageId + ':' + level
  const events = [
    { eventKey: 'quest:' + key, amount: base },
    { eventKey: 'concept:' + level, amount: 5 },
  ]
  if (perfect) events.push({ eventKey: 'perfect:' + key, amount: 5 })
  if (level % 5 === 0) events.push({ eventKey: 'series:' + key, amount: 15 })
  if (level % 25 === 0) events.push({ eventKey: 'chapter:' + key, amount: 50 })
  if (level === 100) events.push({ eventKey: 'mastery:' + key, amount: 100 })
  return events
}
const reasons: Record<string, string> = {
  quest: 'Missão concluída',
  concept: 'Novo conceito',
  perfect: 'Primeira tentativa',
  series: 'Sequência de 5 níveis',
  chapter: 'Fim de capítulo',
  mastery: 'Domínio da trilha',
}
export function rewardName(key: string) {
  return reasons[key.split(':')[0]!] ?? 'Experiência'
}
export const studyTimeZone = 'America/Sao_Paulo'
const date = new Intl.DateTimeFormat('sv-SE', {
  timeZone: studyTimeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
export function studyDate(now: Date) {
  return date.format(now)
}
export function studyStats(days: string[], today = studyDate(new Date())) {
  const unique = [...new Set(days)].filter((d) => d <= today).sort()
  let last = -Infinity,
    chain = 0,
    best = 0
  for (const day of unique) {
    const value = Date.parse(day) / 86400000
    chain = value - last === 1 ? chain + 1 : 1
    best = Math.max(best, chain)
    last = value
  }
  return {
    streak: Date.parse(today) / 86400000 - last <= 1 ? chain : 0,
    best,
    days: unique.length,
  }
}
export function milestones(
  completed: number,
  longest: number,
  best: number,
  executed: boolean,
) {
  return {
    'first-run': [Number(executed), 1],
    'first-win': [completed, 1],
    'ten-wins': [completed, 10],
    quarter: [completed, 25],
    chapter: [longest, 25],
    'streak-five': [best, 5],
    mastery: [longest, 100],
  } satisfies Record<string, [number, number]>
}
export type Reward = {
  xp: number
  parts: { name: string; amount: number }[]
  achievements: string[]
  promotion: ReturnType<typeof playerRank> | null
}
export function emptyReward(): Reward {
  return { xp: 0, parts: [], achievements: [], promotion: null }
}
