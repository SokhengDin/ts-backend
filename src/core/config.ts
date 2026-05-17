export const Config = {
  db: {
    user:                process.env.DB_USER ?? "",
    host:                process.env.DB_HOST ?? "localhost",
    database:            process.env.DB_NAME ?? "",
    password:            process.env.DB_PASS ?? "",
    port:                Number(process.env.DB_PORT ?? 5432),
    max:                 50,
    idleTimeoutMillis:   30_000,
    connectionTimeoutMillis: 5_000,
    statement_timeout:   10_000,
  },
  port:    Number(process.env.PORT ?? 3000),
  env:     process.env.NODE_ENV ?? "development",
  isDev:   process.env.NODE_ENV !== "production",
} as const