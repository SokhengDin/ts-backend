import { Context, Effect, Layer } from "effect"
import { Database } from "../core/database"
import { DatabaseError, NotFoundError } from "../core/error"

export interface Leave {
  id:            string
  employee_id:   string
  employee_name: string | null
  start_date:    string
  end_date:      string
  reason:        string | null
  status:        string
  created_at:    string
  updated_at:    string
}

export interface CreateLeaveInput {
  employee_id: string
  start_date:  string
  end_date:    string
  reason?:     string
}

export interface LeaveServiceApi {
  getAll:        () => Effect.Effect<Leave[], DatabaseError>
  getById:       (id: string) => Effect.Effect<Leave, DatabaseError | NotFoundError>
  getByEmployee: (employeeId: string) => Effect.Effect<Leave[], DatabaseError>
  create:        (data: CreateLeaveInput) => Effect.Effect<Leave, DatabaseError | NotFoundError>
  approve:       (id: string) => Effect.Effect<Leave, DatabaseError | NotFoundError>
  reject:        (id: string) => Effect.Effect<Leave, DatabaseError | NotFoundError>
}

export class LeaveService extends Context.Tag("LeaveService")<
  LeaveService,
  LeaveServiceApi
>() {}

const SELECT_LEAVE = `
  SELECT
    l.id,
    l.employee_id,
    e.name  AS employee_name,
    l.start_date,
    l.end_date,
    l.reason,
    l.status,
    l.created_at,
    l.updated_at
  FROM leaves l
  JOIN employees e ON l.employee_id = e.id
`

export const LeaveServiceLive = Layer.effect(
  LeaveService,
  Effect.gen(function* () {
    const db = yield* Database

    return {
      getAll: () =>
        db.query<Leave>(`${SELECT_LEAVE} ORDER BY l.created_at DESC`),

      getById: (id) =>
        db.queryOne<Leave>(
          `${SELECT_LEAVE} WHERE l.id = $1`,
          [id], "Leave", id
        ),

      getByEmployee: (employeeId) =>
        db.query<Leave>(
          `${SELECT_LEAVE} WHERE l.employee_id = $1 ORDER BY l.created_at DESC`,
          [employeeId]
        ),

      create: ({ employee_id, start_date, end_date, reason }) =>
        db.queryOne<Leave>(
          `INSERT INTO leaves (employee_id, start_date, end_date, reason)
           VALUES ($1, $2, $3, $4) RETURNING *`,
          [employee_id, start_date, end_date, reason ?? null]
        ),

      approve: (id) =>
        db.queryOne<Leave>(
          "UPDATE leaves SET status = 'approved' WHERE id = $1 RETURNING *",
          [id], "Leave", id
        ),

      reject: (id) =>
        db.queryOne<Leave>(
          "UPDATE leaves SET status = 'rejected' WHERE id = $1 RETURNING *",
          [id], "Leave", id
        ),
    }
  })
)