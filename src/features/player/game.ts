import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { db, userId } from './data.server'
import {
  activity,
  collection,
  leaderboard,
} from '../../infrastructure/database/game.server'
export const loadRanking = createServerFn({ method: 'GET' }).handler(async () =>
  leaderboard(db(), await userId()),
)
export const loadAwards = createServerFn({ method: 'GET' }).handler(async () =>
  collection(db(), await userId()),
)
export const pageNumber = z.coerce.number().int().min(1).max(1000000).catch(1)
export const loadActivity = createServerFn({ method: 'GET' })
  .validator(pageNumber)
  .handler(async ({ data }) => activity(db(), await userId(), data))
