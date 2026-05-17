import { type FastifyInstance } from "fastify"
import { Effect } from "effect"
import { AttendanceService } from "../../services/AttendanceService"

export async function attendanceRoutes(app: FastifyInstance) {
  app.post<{ Body: { employee_id: string } }>(
    "/attendance/check-in",
    async (req, reply) => {
      const data = await app.run(
        Effect.gen(function* () {
          const svc = yield* AttendanceService
          return yield* svc.checkIn(req.body.employee_id)
        })
      )
      return reply.code(201).send(data)
    }
  )

  app.post<{ Body: { employee_id: string } }>(
    "/attendance/check-out",
    async (req, reply) => {
      const data = await app.run(
        Effect.gen(function* () {
          const svc = yield* AttendanceService
          return yield* svc.checkOut(req.body.employee_id)
        })
      )
      return reply.code(200).send(data)
    }
  )

  app.get<{ Params: { date: string } }>(
    "/attendance/date/:date",
    async (req, reply) => {
      const data = await app.run(
        Effect.gen(function* () {
          const svc = yield* AttendanceService
          return yield* svc.getByDate(req.params.date)
        })
      )
      return reply.code(200).send(data)
    }
  )

  app.get<{ Params: { id: string } }>(
    "/attendance/employee/:id",
    async (req, reply) => {
      const data = await app.run(
        Effect.gen(function* () {
          const svc = yield* AttendanceService
          return yield* svc.getByEmployee(req.params.id)
        })
      )
      return reply.code(200).send(data)
    }
  )
}
