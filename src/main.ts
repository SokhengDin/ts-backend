import { Effect, ManagedRuntime } from "effect";
import { buildServer } from "./api/server";
import { Config } from "./core/config";
import { pool } from "./core/database";
import { AppLayer } from "./layers";

const runtime = ManagedRuntime.make(AppLayer)

const program = Effect.gen(function* () {
  yield* Effect.log("Starting attendance API...")

  const app = yield* Effect.tryPromise({
    try:   () => buildServer(runtime),
    catch: (e) => new Error(`Failed to build server: ${e}`),
  })

  yield* Effect.tryPromise({
    try:   () => app.listen({ port: Config.port, host: "0.0.0.0" }),
    catch: (e) => new Error(`Failed to start server: ${e}`),
  })

  yield* Effect.log(`Server running on port ${Config.port}`)

  yield* Effect.async<never>(() => {
    const shutdown = async (signal: string) => {
      console.log(`\nReceived ${signal}, shutting down...`)
      try {
        await app.close()           // stop accepting new requests
        await runtime.dispose()     // wait for in-flight effects to finish
        await pool.end()            // release all db connections
        console.log("Shutdown complete")
        process.exit(0)
      } catch (e) {
        console.error("Shutdown error:", e)
        process.exit(1)
      }
    }
    process.on("SIGINT",  () => shutdown("SIGINT"))
    process.on("SIGTERM", () => shutdown("SIGTERM"))
  })
})

Effect.runPromise(
  program.pipe(
    Effect.catchAllDefect((defect) =>
      Effect.gen(function* () {
        yield* Effect.logError("Fatal error", defect)
        process.exit(1)
      })
    )
  )
)
