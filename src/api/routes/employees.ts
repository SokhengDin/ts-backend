import { type FastifyInstance } from "fastify"
import { Effect } from "effect"
import { EmployeeService, type CreateEmployeeInput, type UpdateEmployeeInput } from "../../services/EmployeeService"

export async function employeeRoutes(app: FastifyInstance) {
  app.get("/employees", async (_req, reply) => {
    const data = await app.run(
      Effect.gen(function* () {
        const svc = yield* EmployeeService
        return yield* svc.getAll()
      })
    )
    return reply.code(200).send(data)
  })

  app.get<{ Params: { id: string } }>("/employees/:id", async (req, reply) => {
    const data = await app.run(
      Effect.gen(function* () {
        const svc = yield* EmployeeService
        return yield* svc.getById(req.params.id)
      })
    )
    return reply.code(200).send(data)
  })

  app.post<{ Body: CreateEmployeeInput }>("/employees", async (req, reply) => {
    const data = await app.run(
      Effect.gen(function* () {
        const svc = yield* EmployeeService
        return yield* svc.create(req.body)
      })
    )
    return reply.code(201).send(data)
  })

  app.patch<{ Params: { id: string }; Body: UpdateEmployeeInput }>(
    "/employees/:id",
    async (req, reply) => {
      const data = await app.run(
        Effect.gen(function* () {
          const svc = yield* EmployeeService
          return yield* svc.update(req.params.id, req.body)
        })
      )
      return reply.code(200).send(data)
    }
  )

  app.delete<{ Params: { id: string } }>("/employees/:id", async (req, reply) => {
    await app.run(
      Effect.gen(function* () {
        const svc = yield* EmployeeService
        return yield* svc.remove(req.params.id)
      })
    )
    return reply.code(204).send()
  })
}
