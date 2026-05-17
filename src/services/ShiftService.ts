import { Context, Effect, Layer } from "effect"
import { Database } from "../core/database"
import { DatabaseError, NotFoundError } from "../core/error"

export interface Shift {
  id:         string
  name:       string
  start_time: string
  end_time:   string
  created_at: string
  updated_at: string
}

export interface UpdateShiftInput {
  name?:       string
  start_time?: string
  end_time?:   string
}

export interface ShiftServiceApi {
  getAll:  () => Effect.Effect<Shift[], DatabaseError>
  getById: (id: string) => Effect.Effect<Shift, DatabaseError | NotFoundError>
  create:  (name: string, start_time: string, end_time: string) => Effect.Effect<Shift, DatabaseError | NotFoundError>
  update:  (id: string, data: UpdateShiftInput) => Effect.Effect<Shift, DatabaseError | NotFoundError>
  remove:  (id: string) => Effect.Effect<void, DatabaseError>
}

export class ShiftService extends Context.Tag("ShiftService")<
  ShiftService,
  ShiftServiceApi
>() {}

export const ShiftServiceLive = Layer.effect(
  ShiftService,
  Effect.gen(function* () {
    const db = yield* Database

    return {
      getAll: () =>
        db.query<Shift>("SELECT * FROM shifts ORDER BY created_at DESC"),

      getById: (id) =>
        db.queryOne<Shift>(
          "SELECT * FROM shifts WHERE id = $1",
          [id], "Shift", id
        ),

      create: (name, start_time, end_time) =>
        db.queryOne<Shift>(
          "INSERT INTO shifts (name, start_time, end_time) VALUES ($1, $2, $3) RETURNING *",
          [name, start_time, end_time]
        ),

      update: (id, { name, start_time, end_time }) =>
        db.queryOne<Shift>(
          `UPDATE shifts SET
             name       = COALESCE($2, name),
             start_time = COALESCE($3, start_time),
             end_time   = COALESCE($4, end_time)
           WHERE id = $1 RETURNING *`,
          [id, name ?? null, start_time ?? null, end_time ?? null],
          "Shift", id
        ),

      remove: (id) =>
        db.execute("DELETE FROM shifts WHERE id = $1", [id]),
    }
  })
)