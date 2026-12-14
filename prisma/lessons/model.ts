export const languages = [
  'python',
  'javascript',
  'typescript',
  'java',
  'csharp',
] as const
export type Language = (typeof languages)[number]
export type Syntax = Record<Language, string>
export type Exercise = readonly [input: string, output: string]
export type Lesson = {
  theory: string
  example: string
  prompt: string
  cases: [Exercise, Exercise]
  hint: string
  syntax: Syntax
}
export function lesson(
  theory: string,
  example: string,
  prompt: string,
  first: Exercise,
  second: Exercise,
  hint: string,
  syntax: Syntax,
): Lesson {
  return { theory, example, prompt, cases: [first, second], hint, syntax }
}
// A palavra ou o operador entre « » vira a lacuna na versão do aluno.
export function code(
  python: string,
  javascript: string,
  typescript: string,
  java: string,
  csharp: string,
): Syntax {
  return { python, javascript, typescript, java, csharp }
}
export function numberExpression(expression: string, python = expression) {
  return code(
    'resultado = ' + python,
    'const resultado = ' + expression + ';',
    'const resultado: number = ' + expression + ';',
    'int resultado = ' + expression + ';',
    'var resultado = ' + expression + ';',
  )
}
export function condition(
  expression: string,
  python = expression,
  typed = expression,
) {
  return code(
    'ok = ' + python,
    'const ok = ' + expression + ';',
    'const ok: boolean = ' + expression + ';',
    'boolean ok = ' + typed + ';',
    'bool ok = ' + typed + ';',
  )
}
