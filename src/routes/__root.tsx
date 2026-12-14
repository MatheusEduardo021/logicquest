import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
} from '@tanstack/react-router'
import css from '../styles/app.css?url'
import { themeNonce } from '../features/player/theme'
export const Route = createRootRoute({
  notFoundComponent: () => (
    <main className="world fallback">
      <h1>Página não encontrada</h1>
      <a href="/">Voltar ao início</a>
    </main>
  ),
  errorComponent: () => (
    <main className="world fallback">
      <h1>Não foi possível abrir esta página</h1>
      <p>Tente novamente em alguns instantes.</p>
      <a href="/">Voltar ao início</a>
    </main>
  ),
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'LogicQuest · Trilhas de programação' },
    ],
    links: [{ rel: 'stylesheet', href: css }],
  }),
  component: () => (
    <html lang="pt-BR">
      <head>
        <script
          nonce={themeNonce()}
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('logicquest-theme')==='light')document.documentElement.dataset.theme='light'}catch{}",
          }}
        />
        <HeadContent />
      </head>
      <body>
        <Outlet />
        <Scripts />
      </body>
    </html>
  ),
})
