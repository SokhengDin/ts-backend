import { type FastifyInstance } from "fastify"
import { Effect } from "effect"
import { LeaveService, type CreateLeaveInput } from "../../services/LeaveService"

export async function leaveRoutes(app: FastifyInstance) {
  app.get("/leaves", async (_req, reply) => {
    const data = await app.run(
      Effect.gen(function* () {
        const svc = yield* LeaveService
        return yield* svc.getAll()
      })
    )
    return reply.code(200).send(data)
  })

  app.get<{ Params: { id: string } }>("/leaves/:id", async (req, reply) => {
    const data = await app.run(
      Effect.gen(function* () {
        const svc = yield* LeaveService
        return yield* svc.getById(req.params.id)
      })
    )
    return reply.code(200).send(data)
  })

  app.get<{ Params: { id: string } }>(
    "/leaves/employee/:id",
    async (req, reply) => {
      const data = await app.run(
        Effect.gen(function* () {
          const svc = yield* LeaveService
          return yield* svc.getByEmployee(req.params.id)
        })
      )
      return reply.code(200).send(data)
    }
  )

  app.post<{ Body: CreateLeaveInput }>("/leaves", async (req, reply) => {
    const data = await app.run(
      Effect.gen(function* () {
        const svc = yield* LeaveService
        return yield* svc.create(req.body)
      })
    )
    return reply.code(201).send(data)
  })

  app.patch<{ Params: { id: string } }>("/leaves/:id/approve", async (req, reply) => {
    const data = await app.run(
      Effect.gen(function* () {
        const svc = yield* LeaveService
        return yield* svc.approve(req.params.id)
      })
    )
    return reply.code(200).send(data)
  })

  app.patch<{ Params: { id: string } }>("/leaves/:id/reject", async (req, reply) => {
    const data = await app.run(
      Effect.gen(function* () {
        const svc = yield* LeaveService
        return yield* svc.reject(req.params.id)
      })
    )
    return reply.code(200).send(data)
  })
}
