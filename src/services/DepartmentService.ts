import { Context, Effect, Layer } from "effect";
import { Database } from "../core/database";
import { DatabaseError, NotFoundError } from "../core/error";

export interface Department {
    id: string
    name: string
    created_at: string
    updated_at: string
}

export interface DepartmentServiceApi {
    getAll: () => Effect.Effect<Department[], DatabaseError>
    getById: (id: string) => Effect.Effect<Department, DatabaseError | NotFoundError>
    create: (name: string) => Effect.Effect<Department, DatabaseError | NotFoundError>
    update: (id: string, name: string) => Effect.Effect<Department, DatabaseError | NotFoundError>
    remove: (id: string) => Effect.Effect<void, DatabaseError>
}

export class DepartmentService extends Context.Tag("DepartmentService")<
  DepartmentService,
  DepartmentServiceApi
>() {}

export const DepartmentServiceLive = Layer.effect(
  DepartmentService,
  Effect.gen(function* () {
    const db = yield* Database

    return {
      getAll: () =>
        db.query<Department>(
          "SELECT * FROM departments ORDER BY created_at DESC"
        ),

      getById: (id) =>
        db.queryOne<Department>(
          "SELECT * FROM departments WHERE id = $1",
          [id], "Department", id
        ),

      create: (name) =>
        db.queryOne<Department>(
          "INSERT INTO departments (name) VALUES ($1) RETURNING *",
          [name]
        ),

      update: (id, name) =>
        db.queryOne<Department>(
          "UPDATE departments SET name = $2 WHERE id = $1 RETURNING *",
          [id, name], "Department", id
        ),

      remove: (id) =>
        db.execute(
          "DELETE FROM departments WHERE id = $1", [id]
        ),
    }
  })
)