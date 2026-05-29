import { Type, type FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox'
import { and, eq } from 'drizzle-orm'
import { todos } from '../db/schema.js'
import type { Todo } from '../db/schema.js'

const Priority = Type.Union([
  Type.Literal('low'),
  Type.Literal('medium'),
  Type.Literal('high'),
])

const TodoResponse = Type.Object({
  id: Type.String(),
  title: Type.String(),
  completed: Type.Boolean(),
  priority: Priority,
  dueDate: Type.Union([Type.String(), Type.Null()]),
  createdAt: Type.String(),
  updatedAt: Type.String(),
})

const CreateBody = Type.Object({
  title: Type.String({ minLength: 1, maxLength: 255 }),
  priority: Type.Optional(Priority),
  dueDate: Type.Optional(Type.Union([Type.String(), Type.Null()])),
})

const UpdateBody = Type.Partial(
  Type.Object({
    title: Type.String({ minLength: 1, maxLength: 255 }),
    completed: Type.Boolean(),
    priority: Priority,
    dueDate: Type.Union([Type.String(), Type.Null()]),
  }),
)

const IdParam = Type.Object({ id: Type.String() })

const ListQuery = Type.Object({
  completed: Type.Optional(Type.Boolean()),
  priority: Type.Optional(Priority),
})

const serialize = (todo: Todo) => ({
  ...todo,
  dueDate: todo.dueDate?.toISOString() ?? null,
  createdAt: todo.createdAt.toISOString(),
  updatedAt: todo.updatedAt.toISOString(),
})

const todosPlugin: FastifyPluginAsyncTypebox = async (app) => {
  app.get('/', {
    schema: {
      querystring: ListQuery,
      response: { 200: Type.Array(TodoResponse) },
    },
  }, async (req) => {
    const { completed, priority } = req.query

    const conditions = []
    if (completed !== undefined) conditions.push(eq(todos.completed, completed))
    if (priority !== undefined) conditions.push(eq(todos.priority, priority))

    const results = await app.db
      .select()
      .from(todos)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(todos.createdAt)

    return results.map(serialize)
  })

  app.get('/:id', {
    schema: {
      params: IdParam,
      response: { 200: TodoResponse },
    },
  }, async (req, reply) => {
    const [todo] = await app.db
      .select()
      .from(todos)
      .where(eq(todos.id, req.params.id))
      .limit(1)

    if (!todo) return reply.notFound(`Todo ${req.params.id} not found`)
    return serialize(todo)
  })

  app.post('/', {
    schema: {
      body: CreateBody,
      response: { 201: TodoResponse },
    },
  }, async (req, reply) => {
    const { title, priority, dueDate } = req.body

    const [todo] = await app.db
      .insert(todos)
      .values({
        title,
        priority: priority ?? 'medium',
        dueDate: dueDate ? new Date(dueDate) : null,
      })
      .returning()

    return reply.status(201).send(serialize(todo))
  })

  app.patch('/:id', {
    schema: {
      params: IdParam,
      body: UpdateBody,
      response: { 200: TodoResponse },
    },
  }, async (req, reply) => {
    if (Object.keys(req.body).length === 0) {
      return reply.badRequest('Request body must not be empty')
    }

    const { dueDate, ...rest } = req.body

    const [todo] = await app.db
      .update(todos)
      .set({
        ...rest,
        ...(dueDate !== undefined ? { dueDate: dueDate ? new Date(dueDate) : null } : {}),
        updatedAt: new Date(),
      })
      .where(eq(todos.id, req.params.id))
      .returning()

    if (!todo) return reply.notFound(`Todo ${req.params.id} not found`)
    return serialize(todo)
  })

  app.delete('/:id', {
    schema: {
      params: IdParam,
    },
  }, async (req, reply) => {
    const [todo] = await app.db
      .delete(todos)
      .where(eq(todos.id, req.params.id))
      .returning()

    if (!todo) return reply.notFound(`Todo ${req.params.id} not found`)
    return reply.status(204).send()
  })
}

export default todosPlugin
