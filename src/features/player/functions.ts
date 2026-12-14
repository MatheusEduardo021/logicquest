import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import {
  publicOverview,
  choose,
  playerOverview,
  mapData,
  rememberLevel,
} from './data.server'
export const loadCatalog = createServerFn({ method: 'GET' }).handler(() =>
  publicOverview(),
)
export const loadPlayer = createServerFn({ method: 'GET' }).handler(() =>
  playerOverview(),
)
export const loadMap = createServerFn({ method: 'GET' }).handler(() =>
  mapData(),
)
const languageKey = z.string().regex(/^[a-z][a-z0-9-]{0,31}$/)
export const saveMapPosition = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      languageId: languageKey,
      levelNumber: z.number().int().positive(),
    }),
  )
  .handler(({ data }) => rememberLevel(data.languageId, data.levelNumber))
export const chooseLanguage = createServerFn({ method: 'POST' })
  .validator(languageKey)
  .handler(({ data }) => choose(data))
export const privateHeaders = () => ({ 'Cache-Control': 'private, no-store' })
