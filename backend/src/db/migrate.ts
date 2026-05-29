import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required')
}

const __dirname = dirname(fileURLToPath(import.meta.url))

const sql = postgres(process.env.DATABASE_URL, { max: 1 })
const db = drizzle(sql)

console.log('Running migrations...')
await migrate(db, { migrationsFolder: join(__dirname, '../../drizzle') })
console.log('Migrations complete.')

await sql.end()
