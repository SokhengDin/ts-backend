import { Data } from "effect"

export class DatabaseError extends Data.TaggedError("DatabaseError")<{
    cause: unknown
    message: string
}> {}

export class NotFoundError extends Data.TaggedError("NotFoundError")<{
    entity: string
    id: string
}> {}

export class ConflictError extends Data.TaggedError("ConflictError")<{
    message: string
}> {}

export class ValidationError extends Data.TaggedError("ValidationError")<{
    message: string
}> {}

export type AppError = 
    | DatabaseError
    | NotFoundError
    | ConflictError
    | ValidationError