import { type FastifyInstance } from "fastify"

export function registerRequestLogger(app: FastifyInstance) {
  app.addHook("onRequest", async (req, _reply) => {
    req.log.info(`${req.method} ${req.url}`)
  })
}