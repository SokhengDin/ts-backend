import { Context, Effect, Layer } from "effect"
import { Database } from "../core/database"
import { DatabaseError, NotFoundError } from "../core/error"

export interface Attendance {
  id:            string
  employee_id:   string
  employee_name: string | null
  date:          string
  checked_in:    string
  checked_out:   string | null
  status:        string
  created_at:    string
  updated_at:    string
}

export interface AttendanceServiceApi {
  checkIn:       (employeeId: string) => Effect.Effect<Attendance, DatabaseError | NotFoundError>
  checkOut:      (employeeId: string) => Effect.Effect<Attendance, DatabaseError | NotFoundError>
  getByDate:     (date: string) => Effect.Effect<Attendance[], DatabaseError>
  getByEmployee: (employeeId: string) => Effect.Effect<Attendance[], DatabaseError>
}

export class AttendanceService extends Context.Tag("AttendanceService")<
  AttendanceService,
  AttendanceServiceApi
>() {}

const SELECT_ATTENDANCE = `
  SELECT
    a.id,
    a.employee_id,
    e.name  AS employee_name,
    a.date,
    a.checked_in,
    a.checked_out,
    a.status,
    a.created_at,
    a.updated_at
  FROM attendance a
  JOIN employees e ON a.employee_id = e.id
`

export const AttendanceServiceLive = Layer.effect(
  AttendanceService,
  Effect.gen(function* () {
    const db = yield* Database

    return {
      checkIn: (employeeId) =>
        db.queryOne<Attendance>(
          `INSERT INTO attendance (employee_id)
           VALUES ($1)
           ON CONFLICT (employee_id, date) DO UPDATE SET checked_in = now()
           RETURNING *`,
          [employeeId], "Attendance", employeeId
        ),

      checkOut: (employeeId) =>
        db.queryOne<Attendance>(
          `UPDATE attendance
           SET checked_out = now()
           WHERE employee_id = $1
             AND date        = CURRENT_DATE
             AND checked_out IS NULL
           RETURNING *`,
          [employeeId], "Attendance", employeeId
        ),

      getByDate: (date) =>
        db.query<Attendance>(
          `${SELECT_ATTENDANCE} WHERE a.date = $1 ORDER BY a.checked_in`,
          [date]
        ),

      getByEmployee: (employeeId) =>
        db.query<Attendance>(
          `${SELECT_ATTENDANCE} WHERE a.employee_id = $1 ORDER BY a.date DESC`,
          [employeeId]
        ),
    }
  })
)