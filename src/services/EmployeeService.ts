import { Context, Effect, Layer } from "effect"
import { Database } from "../core/database"
import { DatabaseError, NotFoundError } from "../core/error"

export interface Employee {
  id:              string
  name:            string
  email:           string
  department_id:   string | null
  department_name: string | null
  shift_id:        string | null
  shift_name:      string | null
  created_at:      string
  updated_at:      string
}

export interface CreateEmployeeInput {
  name:           string
  email:          string
  department_id?: string
  shift_id?:      string
}

export interface UpdateEmployeeInput {
  name?:          string
  department_id?: string
  shift_id?:      string
}

export interface EmployeeServiceApi {
  getAll:  () => Effect.Effect<Employee[], DatabaseError>
  getById: (id: string) => Effect.Effect<Employee, DatabaseError | NotFoundError>
  create:  (data: CreateEmployeeInput) => Effect.Effect<Employee, DatabaseError | NotFoundError>
  update:  (id: string, data: UpdateEmployeeInput) => Effect.Effect<Employee, DatabaseError | NotFoundError>
  remove:  (id: string) => Effect.Effect<void, DatabaseError>
}

export class EmployeeService extends Context.Tag("EmployeeService")<
  EmployeeService,
  EmployeeServiceApi
>() {}

const SELECT_EMPLOYEE = `
  SELECT
    e.id,
    e.name,
    e.email,
    e.department_id,
    d.name  AS department_name,
    e.shift_id,
    s.name  AS shift_name,
    e.created_at,
    e.updated_at
  FROM employees e
  LEFT JOIN departments d ON e.department_id = d.id
  LEFT JOIN shifts      s ON e.shift_id      = s.id
`

export const EmployeeServiceLive = Layer.effect(
  EmployeeService,
  Effect.gen(function* () {
    const db = yield* Database

    return {
      getAll: () =>
        db.query<Employee>(`${SELECT_EMPLOYEE} ORDER BY e.created_at DESC`),

      getById: (id) =>
        db.queryOne<Employee>(
          `${SELECT_EMPLOYEE} WHERE e.id = $1`,
          [id], "Employee", id
        ),

      create: ({ name, email, department_id, shift_id }) =>
        db.queryOne<Employee>(
          `INSERT INTO employees (name, email, department_id, shift_id)
           VALUES ($1, $2, $3, $4) RETURNING *`,
          [name, email, department_id ?? null, shift_id ?? null]
        ),

      update: (id, { name, department_id, shift_id }) =>
        db.queryOne<Employee>(
          `UPDATE employees SET
             name          = COALESCE($2, name),
             department_id = COALESCE($3, department_id),
             shift_id      = COALESCE($4, shift_id)
           WHERE id = $1 RETURNING *`,
          [id, name ?? null, department_id ?? null, shift_id ?? null],
          "Employee", id
        ),

      remove: (id) =>
        db.execute("DELETE FROM employees WHERE id = $1", [id]),
    }
  })
)