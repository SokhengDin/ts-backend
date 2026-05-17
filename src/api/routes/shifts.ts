import { type FastifyInstance } from "fastify"
import { Effect } from "effect"
import { ShiftService, type UpdateShiftInput } from "../../services/ShiftService"

export async function shiftRoutes(app: FastifyInstance) {
  app.get("/shifts", async (_req, reply) => {
    const data = await app.run(
      Effect.gen(function* () {
        const svc = yield* ShiftService
        return yield* svc.getAll()
      })
    )
    return reply.code(200).send(data)
  })

  app.get<{ Params: { id: string } }>("/shifts/:id", async (req, reply) => {
    const data = await app.run(
      Effect.gen(function* () {
        const svc = yield* ShiftService
        return yield* svc.getById(req.params.id)
      })
    )
    return reply.code(200).send(data)
  })

  app.post<{ Body: { name: string; start_time: string; end_time: string } }>(
    "/shifts",
    async (req, reply) => {
      const { name, start_time, end_time } = req.body
      const data = await app.run(
        Effect.gen(function* () {
          const svc = yield* ShiftService
          return yield* svc.create(name, start_time, end_time)
        })
      )
      return reply.code(201).send(data)
    }
  )

  app.patch<{ Params: { id: string }; Body: UpdateShiftInput }>(
    "/shifts/:id",
    async (req, reply) => {
      const data = await app.run(
        Effect.gen(function* () {
          const svc = yield* ShiftService
          return yield* svc.update(req.params.id, req.body)
        })
      )
      return reply.code(200).send(data)
    }
  )

  app.delete<{ Params: { id: string } }>("/shifts/:id", async (req, reply) => {
    await app.run(
      Effect.gen(function* () {
        const svc = yield* ShiftService
        return yield* svc.remove(req.params.id)
      })
    )
    return reply.code(204).send()
  })
}
