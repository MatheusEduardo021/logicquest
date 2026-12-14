export const supported = [
  'python',
  'javascript',
  'typescript',
  'java',
  'csharp',
] as const
export type LanguageId = (typeof supported)[number]
export type Execution = {
  status: 'ok' | 'compilation' | 'runtime' | 'limit'
  stdout: string
  diagnostic: string
}
export interface CodeRunner {
  run(language: LanguageId, source: string, stdin: string): Promise<Execution>
}
export type ProgramTest = {
  stdin: string
  expectedOutput: string
  hidden: boolean
}
export type CaseResult =
  | { hidden: true; passed: boolean }
  | (Execution & {
      hidden: false
      passed: boolean
      input: string
      expected: string
    })

export async function evaluateProgram(
  runner: CodeRunner,
  language: LanguageId,
  source: string,
  tests: ProgramTest[],
) {
  if (
    tests.length !== 3 ||
    tests[0]?.hidden ||
    tests[1]?.hidden ||
    !tests[2]?.hidden
  )
    throw new Error('Conjunto de testes incompleto')
  const results = await Promise.all(
    tests.map(async (test): Promise<CaseResult> => {
      const result = await runner.run(language, source, test.stdin)
      const output = result.stdout
        .replace(/\r\n/g, '\n')
        .replace(/\n$/, '')
        .normalize('NFC')
      const passed = result.status === 'ok' && output === test.expectedOutput
      if (test.hidden) return { hidden: true, passed }
      return {
        hidden: false,
        passed,
        ...result,
        input: test.stdin,
        expected: test.expectedOutput,
      }
    }),
  )
  const passed = results.every((r) => r.passed)
  return { kind: 'program' as const, passed, score: passed ? 100 : 0, results }
}
export type ProgramFeedback = Awaited<ReturnType<typeof evaluateProgram>>
