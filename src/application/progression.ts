type Progress = { levelNumber: number; completedAt: Date | null }
export function frontier(progress: Progress[]) {
  const completed = new Set(
    progress.filter((p) => p.completedAt).map((p) => p.levelNumber),
  )
  let number = 1
  while (completed.has(number)) number++
  return number
}
export function mapStatus(
  number: number,
  limit: number,
  started: boolean,
  published: boolean,
) {
  if (number > limit) return 'Bloqueado'
  if (!published) return 'Em preparação'
  if (number < limit) return 'Concluído'
  return started ? 'Em andamento' : 'Disponível'
}
export function assess(
  token: string,
  answers: string[],
  expectedToken: string,
  outputs: string[],
) {
  const correctToken = token === expectedToken
  const cases = outputs.map((value, index) => {
    const actual = (answers[index] ?? '').normalize('NFC').trim()
    if (value === 'nao' || value === 'sim')
      return actual.toLowerCase().replace('não', 'nao') === value
    if (/^[\w-]+([,/][\w-]+)+$/.test(value))
      return actual.replace(/\s*([,/])\s*/g, '$1') === value
    return actual === value
  })
  const passed = correctToken && cases.length === 2 && cases.every(Boolean)
  return { correctToken, cases, passed, score: passed ? 100 : 0 }
}
