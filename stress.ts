const BASE = "http://localhost:3000"
const CONCURRENCY = 100
const ITERATIONS = 200

type Result = { ok: boolean; status: number; label: string; ms: number }

async function req(method: string, path: string, body?: unknown): Promise<{ status: number; data: unknown }> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  return { status: res.status, data: res.status !== 204 ? await res.json() : null }
}

function id(data: unknown): string {
  return (data as { id: string }).id
}

function rand(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

async function runSession(): Promise<Result[]> {
  const results: Result[] = []

  const t = (label: string, ok: boolean, status: number, start: number) =>
    results.push({ label, ok, status, ms: Date.now() - start })

  // create department
  let s = Date.now()
  const deptRes = await req("POST", "/departments", { name: rand("dept") })
  t("POST /departments", deptRes.status === 201, deptRes.status, s)
  if (deptRes.status !== 201) return results
  const deptId = id(deptRes.data)

  // create shift
  s = Date.now()
  const shiftRes = await req("POST", "/shifts", {
    name: rand("shift"),
    start_time: pick(["08:00", "09:00", "13:00", "22:00"]),
    end_time:   pick(["17:00", "18:00", "22:00", "06:00"]),
  })
  t("POST /shifts", shiftRes.status === 201, shiftRes.status, s)
  if (shiftRes.status !== 201) return results
  const shiftId = id(shiftRes.data)

  // create employee
  s = Date.now()
  const empRes = await req("POST", "/employees", {
    name:          rand("emp"),
    email:         `${rand("user")}@test.com`,
    department_id: deptId,
    shift_id:      shiftId,
  })
  t("POST /employees", empRes.status === 201, empRes.status, s)
  if (empRes.status !== 201) return results
  const empId = id(empRes.data)

  // check-in
  s = Date.now()
  const checkinRes = await req("POST", "/attendance/check-in", { employee_id: empId })
  t("POST /attendance/check-in", checkinRes.status === 201, checkinRes.status, s)

  // read attendance
  s = Date.now()
  const today = new Date().toISOString().slice(0, 10)
  const attDateRes = await req("GET", `/attendance/date/${today}`)
  t("GET /attendance/date/:date", attDateRes.status === 200, attDateRes.status, s)

  s = Date.now()
  const attEmpRes = await req("GET", `/attendance/employee/${empId}`)
  t("GET /attendance/employee/:id", attEmpRes.status === 200, attEmpRes.status, s)

  // check-out
  s = Date.now()
  const checkoutRes = await req("POST", "/attendance/check-out", { employee_id: empId })
  t("POST /attendance/check-out", checkoutRes.status === 200, checkoutRes.status, s)

  // create leave
  const startDate = "2026-06-01"
  const endDate   = "2026-06-05"
  s = Date.now()
  const leaveRes = await req("POST", "/leaves", {
    employee_id: empId,
    start_date:  startDate,
    end_date:    endDate,
    reason:      rand("reason"),
  })
  t("POST /leaves", leaveRes.status === 201, leaveRes.status, s)

  if (leaveRes.status === 201) {
    const leaveId = id(leaveRes.data)

    s = Date.now()
    const approveRes = await req("PATCH", `/leaves/${leaveId}/approve`)
    t("PATCH /leaves/:id/approve", approveRes.status === 200, approveRes.status, s)
  }

  // read lists
  for (const path of ["/departments", "/shifts", "/employees", "/leaves"]) {
    s = Date.now()
    const r = await req("GET", path)
    t(`GET ${path}`, r.status === 200, r.status, s)
  }

  // update employee
  s = Date.now()
  const patchEmpRes = await req("PATCH", `/employees/${empId}`, { name: rand("emp_updated") })
  t("PATCH /employees/:id", patchEmpRes.status === 200, patchEmpRes.status, s)

  // cleanup
  s = Date.now()
  const delEmpRes = await req("DELETE", `/employees/${empId}`)
  t("DELETE /employees/:id", delEmpRes.status === 204, delEmpRes.status, s)

  s = Date.now()
  const delDeptRes = await req("DELETE", `/departments/${deptId}`)
  t("DELETE /departments/:id", delDeptRes.status === 204, delDeptRes.status, s)

  s = Date.now()
  const delShiftRes = await req("DELETE", `/shifts/${shiftId}`)
  t("DELETE /shifts/:id", delShiftRes.status === 204, delShiftRes.status, s)

  return results
}

async function batch(n: number): Promise<Result[]> {
  const sessions = Array.from({ length: n }, () => runSession())
  const all = await Promise.allSettled(sessions)
  return all.flatMap(r => r.status === "fulfilled" ? r.value : [])
}

// --- run ---
console.log(`\nStress test: ${ITERATIONS} iterations × ${CONCURRENCY} concurrent sessions\n`)

const allResults: Result[] = []
let iter = 0

while (iter < ITERATIONS) {
  const chunk = Math.min(CONCURRENCY, ITERATIONS - iter)
  const results = await batch(chunk)
  allResults.push(...results)
  iter += chunk
  process.stdout.write(`\r  Sessions: ${iter}/${ITERATIONS}`)
}

console.log("\n")

// --- summary ---
const byLabel = new Map<string, { pass: number; fail: number; times: number[] }>()

for (const r of allResults) {
  if (!byLabel.has(r.label)) byLabel.set(r.label, { pass: 0, fail: 0, times: [] })
  const entry = byLabel.get(r.label)!
  r.ok ? entry.pass++ : entry.fail++
  entry.times.push(r.ms)
}

const GREEN = "\x1b[32m"
const RED   = "\x1b[31m"
const DIM   = "\x1b[2m"
const RESET = "\x1b[0m"

let totalPass = 0
let totalFail = 0

console.log("  Endpoint                           Pass  Fail  Avg    P95")
console.log("  " + "─".repeat(62))

for (const [label, { pass, fail, times }] of byLabel) {
  times.sort((a, b) => a - b)
  const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length)
  const p95 = times[Math.floor(times.length * 0.95)] ?? avg
  const color = fail > 0 ? RED : GREEN
  console.log(
    `  ${color}${label.padEnd(35)}${RESET}` +
    `${DIM}${String(pass).padStart(4)}  ${String(fail).padStart(4)}  ${String(avg).padStart(4)}ms  ${String(p95).padStart(4)}ms${RESET}`
  )
  totalPass += pass
  totalFail += fail
}

console.log("  " + "─".repeat(62))
console.log(`  Total: ${GREEN}${totalPass} passed${RESET}  ${totalFail > 0 ? RED : DIM}${totalFail} failed${RESET}\n`)
