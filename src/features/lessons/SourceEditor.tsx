import { useEffect, useRef } from 'react'
import { minimalSetup } from 'codemirror'
import { EditorState, Compartment } from '@codemirror/state'
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
} from '@codemirror/view'
import { indentWithTab } from '@codemirror/commands'
import {
  StreamLanguage,
  indentUnit,
  indentOnInput,
  bracketMatching,
} from '@codemirror/language'
import { oneDark } from '@codemirror/theme-one-dark'
import { setDiagnostics } from '@codemirror/lint'
import type { LanguageId } from '../../application/execution'
async function mode(language: LanguageId) {
  if (language === 'python')
    return (await import('@codemirror/lang-python')).python()
  if (language === 'java') return (await import('@codemirror/lang-java')).java()
  if (language === 'csharp')
    return StreamLanguage.define(
      (await import('@codemirror/legacy-modes/mode/clike')).csharp,
    )
  return (await import('@codemirror/lang-javascript')).javascript({
    typescript: language === 'typescript',
  })
}
export default function SourceEditor({
  language,
  value,
  onChange,
  error,
  disabled,
}: {
  language: LanguageId
  value: string
  onChange: (value: string) => void
  error: string
  disabled: boolean
}) {
  const host = useRef<HTMLDivElement>(null)
  const editor = useRef<EditorView | null>(null)
  const lock = useRef(new Compartment())
  const initial = useRef(value)
  useEffect(() => {
    const parent = host.current!
    const colors = new Compartment()
    const syntax = new Compartment()
    const page = parent.closest('.journey')
    const theme = () =>
      page?.getAttribute('data-light') === 'true' ? [] : oneDark
    const view = new EditorView({
      parent,
      doc: initial.current,
      extensions: [
        minimalSetup,
        lineNumbers(),
        highlightActiveLine(),
        bracketMatching(),
        indentOnInput(),
        syntax.of([]),
        colors.of(theme()),
        lock.current.of([]),
        EditorView.contentAttributes.of({
          'aria-label': 'Código da missão',
          spellcheck: 'false',
        }),
        EditorView.lineWrapping,
        indentUnit.of(language === 'python' ? '    ' : '  '),
        keymap.of([indentWithTab]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChange(update.state.doc.toString())
        }),
      ],
    })
    const observer = new MutationObserver(() =>
      view.dispatch({ effects: colors.reconfigure(theme()) }),
    )
    if (page)
      observer.observe(page, {
        attributes: true,
        attributeFilter: ['data-light'],
      })
    editor.current = view
    mode(language)
      .then((extension) => {
        if (editor.current === view)
          view.dispatch({ effects: syntax.reconfigure(extension) })
      })
      .catch(() => {
        if (editor.current === view) parent.dataset.offline = 'true'
      })
    return () => {
      observer.disconnect()
      view.destroy()
      editor.current = null
    }
  }, [language, onChange])
  useEffect(() => {
    const view = editor.current
    if (view && view.state.doc.toString() !== value)
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: value },
      })
  }, [value])
  useEffect(() => {
    editor.current?.dispatch({
      effects: lock.current.reconfigure([
        EditorState.readOnly.of(disabled),
        EditorView.editable.of(!disabled),
      ]),
    })
  }, [disabled])
  useEffect(() => {
    const view = editor.current
    if (!view) return
    const index = Number(
      error.match(/(?:line |\.(?:java|py|js|cs|ts)[:(])(\d+)/i)?.[1],
    )
    const line =
      index > 0 && index <= view.state.doc.lines
        ? view.state.doc.line(index)
        : null
    view.dispatch(
      setDiagnostics(
        view.state,
        line
          ? [
              {
                from: line.from,
                to: line.to,
                severity: 'error',
                message: error,
              },
            ]
          : [],
      ),
    )
  }, [error])
  return <div className="source-editor" ref={host} />
}
