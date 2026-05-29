import fp from 'fastify-plugin'
import type { FastifyPluginAsync } from 'fastify'
import { db, type Database } from '../db/index.js'

declare module 'fastify' {
  interface FastifyInstance {
    db: Database
  }
}

const dbPlugin: FastifyPluginAsync = async (app) => {
  app.decorate('db', db)
}

export default fp(dbPlugin)
