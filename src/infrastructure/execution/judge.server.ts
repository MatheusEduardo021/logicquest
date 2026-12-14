import { setTimeout as delay } from 'node:timers/promises'
import { z } from 'zod'
import type {
  CodeRunner,
  LanguageId,
  Execution,
} from '../../application/execution'

const ids: Record<LanguageId, number> = {
  python: 100,
  javascript: 102,
  typescript: 101,
  java: 91,
  csharp: 51,
}
const submitted = z.object({ token: z.uuid() })
const encoded = z.string().nullish()
const report = z.object({
  status: z.object({ id: z.number().int() }),
  stdout: encoded,
  stderr: encoded,
  compile_output: encoded,
})
const encode = (v: string) => Buffer.from(v, 'utf8').toString('base64')
const decode = (v?: string | null) =>
  Buffer.from(v ?? '', 'base64')
    .toString('utf8')
    .slice(0, 4096)
    .replaceAll('\0', '�')
    .replace(/[\uD800-\uDBFF]$/, '�')
export function providerUrl() {
  const url = new URL(process.env.JUDGE0_URL || 'https://ce.judge0.com')
  if (
    url.protocol !== 'https:' &&
    !(
      url.protocol === 'http:' &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
    )
  )
    throw new Error('URL de execução inválida')
  if (url.username || url.password || url.search || url.hash)
    throw new Error('URL de execução inválida')
  return url
}
export function judgeRunner(): CodeRunner {
  const endpoint = providerUrl()
  const base = endpoint.href.replace(/\/$/, '')
  const token = process.env.JUDGE0_URL ? process.env.JUDGE0_TOKEN : undefined
  return {
    async run(language, source, stdin): Promise<Execution> {
      const signal = AbortSignal.timeout(25000)
      async function request(path: string, body?: object) {
        const response = await fetch(base + path, {
          method: body ? 'POST' : 'GET',
          redirect: 'error',
          signal,
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'X-Auth-Token': token } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        })
        if (!response.ok) throw new Error('Serviço indisponível')
        return response.json() as Promise<unknown>
      }
      const job = submitted.parse(
        await request('/submissions?base64_encoded=true', {
          language_id: ids[language],
          source_code: encode(source),
          stdin: encode(stdin + '\n'),
          cpu_time_limit: 3,
          wall_time_limit: 6,
          memory_limit: 262144,
          max_processes_and_or_threads: 48,
          max_file_size: 64,
          enable_network: false,
          number_of_runs: 1,
        }),
      )
      for (let i = 0; i < 18; i++) {
        await delay(i < 3 ? 500 : 1200, undefined, { signal })
        const data = report.parse(
          await request(
            '/submissions/' +
              job.token +
              '?base64_encoded=true&fields=status,stdout,stderr,compile_output',
          ),
        )
        const id = data.status.id
        if (id === 1 || id === 2) continue
        if (id < 3 || id > 12) throw new Error('Falha interna no provedor')
        const output = decode(data.stdout)
        const diagnostic = decode(data.compile_output) || decode(data.stderr)
        if (id === 3)
          return {
            status: 'ok',
            stdout: output,
            diagnostic: decode(data.stderr),
          }
        if (id === 5 || id === 8)
          return {
            status: 'limit',
            stdout: output,
            diagnostic:
              id === 5
                ? 'Tempo de execução excedido. Confira a condição de parada.'
                : 'Saída excessiva. Imprima somente o resultado.',
          }
        return {
          status: id === 6 ? 'compilation' : 'runtime',
          stdout: output,
          diagnostic:
            diagnostic ||
            'O programa parou antes de terminar. Verifique índices, conversões e uso de memória.',
        }
      }
      throw new Error('Tempo de espera esgotado')
    },
  }
}
