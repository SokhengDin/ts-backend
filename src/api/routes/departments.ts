import { type FastifyInstance } from "fastify"
import { Effect } from "effect"
import { DepartmentService } from "../../services/DepartmentService"

export async function departmentRoutes(app: FastifyInstance) {
  app.get("/departments", async (_req, reply) => {
    const data = await app.run(
      Effect.gen(function* () {
        const svc = yield* DepartmentService
        return yield* svc.getAll()
      })
    )
    return reply.code(200).send(data)
  })

  app.get<{ Params: { id: string } }>("/departments/:id", async (req, reply) => {
    const data = await app.run(
      Effect.gen(function* () {
        const svc = yield* DepartmentService
        return yield* svc.getById(req.params.id)
      })
    )
    return reply.code(200).send(data)
  })

  app.post<{ Body: { name: string } }>("/departments", async (req, reply) => {
    const data = await app.run(
      Effect.gen(function* () {
        const svc = yield* DepartmentService
        return yield* svc.create(req.body.name)
      })
    )
    return reply.code(201).send(data)
  })

  app.patch<{ Params: { id: string }; Body: { name: string } }>(
    "/departments/:id",
    async (req, reply) => {
      const data = await app.run(
        Effect.gen(function* () {
          const svc = yield* DepartmentService
          return yield* svc.update(req.params.id, req.body.name)
        })
      )
      return reply.code(200).send(data)
    }
  )

  app.delete<{ Params: { id: string } }>("/departments/:id", async (req, reply) => {
    await app.run(
      Effect.gen(function* () {
        const svc = yield* DepartmentService
        return yield* svc.remove(req.params.id)
      })
    )
    return reply.code(204).send()
  })
}
