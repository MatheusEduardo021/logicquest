import { expect, it } from 'vitest'
import { judgeRunner } from '../src/infrastructure/execution/judge.server'
import { supported } from '../src/application/execution'
import { templates } from '../src/features/lessons/templates'
const examples = {
  python: 'str(int(entrada) + 2)',
  javascript: 'String(Number(entrada)+2)',
  typescript: 'String(Number(entrada)+2)',
  java: 'String.valueOf(Integer.parseInt(entrada)+2)',
  csharp: '(int.Parse(entrada)+2).ToString()',
}
it.each(supported)(
  'programa mínimo em %s pelo serviço isolado',
  async (language) => {
    const source = templates[language].replace(
      'return ""',
      'return ' + examples[language],
    )
    const result = await judgeRunner().run(language, source, '7')
    expect(result, JSON.stringify(result)).toMatchObject({
      status: 'ok',
      stdout: '9\n',
    })
  },
  30000,
)
