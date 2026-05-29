import Fastify from 'fastify'
import cors from '@fastify/cors'
import sensible from '@fastify/sensible'
import { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import dbPlugin from './plugins/db.js'
import todosPlugin from './routes/todos.js'

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? 'info',
    },
  }).withTypeProvider<TypeBoxTypeProvider>()

  await app.register(cors, {
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  })

  await app.register(sensible)
  await app.register(dbPlugin)
  await app.register(todosPlugin, { prefix: '/todos' })

  return app
}
