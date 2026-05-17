import { pool } from "./database";
import { readFileSync } from "fs";
import { join } from "path";


const sql = readFileSync(
    join(import.meta.dir, "../../migrations/001_init.sql"),
    "utf8"
)

await pool.query(sql)
console.log("Migration completed")
await pool.end()