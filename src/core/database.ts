import { Context, Effect, Layer } from "effect";
import { Pool, type PoolClient } from "pg";
import { Config } from "./config";
import { DatabaseError, NotFoundError } from "./error";

export const pool = new Pool(Config.db)

pool.on("error", (err) => {
    console.error("Idle pool client error:", err)
})

export interface DBService {
    query: <T>(sql: string, params?: unknown[]) => Effect.Effect<T[], DatabaseError>
    queryOne: <T>(sql: string, params?: unknown[], entity?: string, id?: string) => Effect.Effect<T, DatabaseError | NotFoundError>
    execute: (sql: string, params?: unknown[]) => Effect.Effect<void, DatabaseError>
    withTransaction: <T>(fn: (client: PoolClient) => Promise<T>) => Effect.Effect<T, DatabaseError>
}

export class Database extends Context.Tag("Database")<Database, DBService>() {}

export const DatabaseLive = Layer.effect(
  Database,
    Effect.gen(function* () {
    yield* Effect.tryPromise({
        try:   () => pool.query("SELECT 1"),
        catch: (e) => new DatabaseError({ cause: e, message: "Database connection failed" }),
    })

    yield* Effect.log("Database connected")

    return {
        query: <T>(sql: string, params: unknown[] = []) =>
        Effect.tryPromise({
            try:   () => pool.query(sql, params).then(r => r.rows as T[]),
            catch: (e) => new DatabaseError({ cause: e, message: String(e) }),
        }),

        queryOne: <T>(sql: string, params: unknown[] = [], entity = "Record", id = "") =>
        Effect.tryPromise({
            try: () =>
            pool.query(sql, params).then(r => {
                if (r.rowCount === 0) throw new NotFoundError({ entity, id })
                return r.rows[0] as T
            }),
            catch: (e) => {
            if (e instanceof NotFoundError) return e
            return new DatabaseError({ cause: e, message: String(e) })
            },
        }),

        execute: (sql: string, params: unknown[] = []) =>
        Effect.tryPromise({
            try:   () => pool.query(sql, params).then(() => undefined),
            catch: (e) => new DatabaseError({ cause: e, message: String(e) }),
        }),

        withTransaction: <T>(fn: (client: PoolClient) => Promise<T>) =>
        Effect.tryPromise({
            try: async () => {
                const client = await pool.connect()
                try {
                    await client.query("BEGIN")
                    const result = await fn(client)
                    await client.query("COMMIT")
                    return result
                } catch (e) {
                    await client.query("ROLLBACK")
                    throw e
                } finally {
                    client.release()
                }
            },
            catch: (e) => new DatabaseError({ cause: e, message: String(e) }),
        }),
    }
  })
)
