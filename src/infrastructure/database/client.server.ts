import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../../generated/prisma/client'
export function connectDatabase(url = process.env.DATABASE_URL) {
  if (!url) throw new Error('Configure DATABASE_URL para acessar o PostgreSQL.')
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) })
}
