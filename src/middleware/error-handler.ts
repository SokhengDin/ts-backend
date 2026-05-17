import { type FastifyInstance } from "fastify";
import { DatabaseError, NotFoundError, ConflictError, ValidationError } from "../core/error";

export function registerErrorHandler(app: FastifyInstance) {
    app.setErrorHandler((error, _req, reply)=> {
        app.log.error(error)
        
        if (error instanceof NotFoundError) {
            return reply.code(404).send({
                statusCode: 404,
                error: "NotFound",
                message:    `${error.entity} with id ${error.id} not found`,
            })
        }

        if (error instanceof ConflictError) {
            return reply.code(409).send({
                statusCode: 409,
                error: "Conflict",
                message: error.message
            })
        }

        if (error instanceof ValidationError) {
            return reply.code(422).send({
                statusCode: 422,
                error: "ValidationError",
                message: error.message
            })
        }

        if (error instanceof DatabaseError) {
            return reply.code(500).send({
                statusCode: 500,
                error: "InternalServerError",
                message: error.message
            })
        }

        const err = error instanceof Error ? error : new Error(String(error))
        const statusCode = (error as { statusCode?: number }).statusCode ?? 500
        return reply.code(statusCode).send({
            statusCode,
            error: "InternalServerError",
            message: err.message
        })
    })
}