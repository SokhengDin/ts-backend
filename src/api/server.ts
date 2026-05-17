import Fastify, { type FastifyInstance} from "fastify";
import cors from "@fastify/cors"
import helmet from "@fastify/helmet"
import { Effect, Layer, type ManagedRuntime } from "effect"
import { Config } from "../core/config";
import { AppLayer } from "../layers";
import { type AppError } from "../core/error";

type AppRuntime = ManagedRuntime.ManagedRuntime<Layer.Layer.Success<typeof AppLayer>, Layer.Layer.Error<typeof AppLayer>>
import { registerErrorHandler } from "../middleware/error-handler";
import { registerRequestLogger } from "../middleware/request-logger";
import { departmentRoutes } from "./routes/departments";
import { shiftRoutes } from "./routes/shifts";
import { employeeRoutes } from "./routes/employees";
import { attendanceRoutes } from "./routes/attendance";
import { leaveRoutes } from "./routes/leaves";

type AppServices = Layer.Layer.Success<typeof AppLayer>
export type RunFn = <T>(eff: Effect.Effect<T, AppError, AppServices>) => Promise<T>

declare module "fastify" {
    interface FastifyInstance {
        run: RunFn
    }
}

export async function buildServer(runtime: AppRuntime): Promise<FastifyInstance> {
    const app = Fastify({
        logger: {
            level: Config.isDev ? "info" : "warn",
            transport: Config.isDev
                ? { target: "pino-pretty", options: { colorize: true, ignore: "pid,hostname,reqId" }}
                : undefined
        },
        disableRequestLogging: true,
    })

    app.decorate("run", <T>(eff: Effect.Effect<T, AppError, AppServices>): Promise<T> =>
        runtime.runPromise(eff.pipe(Effect.catchAll((err) => Effect.die(err))))
    )

    await app.register(cors, { origin: true})
    await app.register(helmet)

    registerErrorHandler(app)
    registerRequestLogger(app)

    await app.register(departmentRoutes)
    await app.register(shiftRoutes)
    await app.register(employeeRoutes)
    await app.register(attendanceRoutes)
    await app.register(leaveRoutes)

    app.get("/health", async () => ({
        status: "ok",
        timestamp: new Date().toISOString(),
        env: Config.env
    }))

    return app
}
