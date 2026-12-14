import { createIsomorphicFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'

export const themeNonce = createIsomorphicFn()
  .server(() => getRequestHeader('x-logicquest-nonce'))
  .client(
    () => document.querySelector<HTMLScriptElement>('script[nonce]')?.nonce,
  )
