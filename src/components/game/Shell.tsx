import { useLayoutEffect, useState, type ReactNode } from 'react'
import { postAuth } from '../../features/auth/forms'
const menu = [
  ['/dashboard', 'Painel'],
  ['/linguagens', 'Linguagens'],
  ['/mapa', 'Mapa'],
  ['/conquistas', 'Conquistas'],
  ['/ranking', 'Ranking'],
  ['/perfil', 'Perfil'],
]
export function Shell({
  active,
  children,
}: {
  active?: string
  children: ReactNode
}) {
  const [light, setLight] = useState(false)
  const [error, setError] = useState('')
  useLayoutEffect(() => {
    const saved = localStorage.getItem('logicquest-theme') === 'light'
    document.documentElement.dataset.theme = saved ? 'light' : 'dark'
    setLight(saved)
  }, [])
  async function logout() {
    try {
      if ((await postAuth('sign-out', {})).ok) {
        location.replace('/entrar')
        return
      }
    } catch {
      /* Erro exibido abaixo. */
    }
    setError('Falha ao sair. Tente novamente.')
  }
  return (
    <div className="world journey" data-light={light}>
      <a className="skip" href="#conteudo">
        Ir para o conteúdo
      </a>
      <header className="mast">
        <a className="brand" href="/">
          <span className="sigil" aria-hidden="true">
            ⌘
          </span>{' '}
          LogicQuest
        </a>
        <nav aria-label="Principal">
          {active ? (
            menu.map(([url, label]) => (
              <a
                key={url}
                href={url}
                aria-current={active === url ? 'page' : undefined}
              >
                {label}
              </a>
            ))
          ) : (
            <a href="/entrar">Entrar</a>
          )}
          <button
            aria-label="Tema claro"
            aria-pressed={light}
            title="Alternar tema"
            onClick={() => {
              const next = !light
              setLight(next)
              localStorage.setItem('logicquest-theme', next ? 'light' : 'dark')
              document.documentElement.dataset.theme = next ? 'light' : 'dark'
            }}
          >
            {light ? '☀' : '☾'}
          </button>
          {active && <button onClick={logout}>Sair</button>}
        </nav>
      </header>
      {error && <p role="alert">{error}</p>}
      <main id="conteudo">{children}</main>
      <footer className="credits">
        <span>
          LogicQuest · Fundado por <strong>Matheus Eduardo</strong>
        </span>
        <div>
          <a
            href="https://github.com/MatheusEduardo021"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <a
            href="https://www.instagram.com/maatheuss._/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram
          </a>
          <a
            href="https://github.com/MatheusEduardo021/logicquest"
            target="_blank"
            rel="noopener noreferrer"
          >
            Código-fonte
          </a>
        </div>
      </footer>
    </div>
  )
}
export function PageTitle({ label, title }: { label: string; title: string }) {
  return (
    <header className="page-title">
      <p className="eyebrow">{label}</p>
      <h1>{title}</h1>
    </header>
  )
}
