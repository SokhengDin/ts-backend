# Attendance API

REST API for employee attendance tracking built with **Bun**, **Fastify**, **Effect**, and **PostgreSQL**.

## Stack

| Layer   | Tool              |
|---------|-------------------|
| Runtime | Bun               |
| HTTP    | Fastify           |
| DI / FP | Effect            |
| DB      | PostgreSQL + pg   |
| Logger  | pino-pretty (dev) |

## Database Schema

```
departments
  id (PK), name (unique)

shifts
  id (PK), name, start_time, end_time

employees
  id (PK), name, email (unique)
  department_id → departments.id  (SET NULL on delete)
  shift_id      → shifts.id       (SET NULL on delete)

attendance
  id (PK), employee_id → employees.id  (CASCADE on delete)
  date, checked_in, checked_out, status
  UNIQUE (employee_id, date)            -- one record per employee per day

leaves
  id (PK), employee_id → employees.id  (CASCADE on delete)
  start_date, end_date, reason, status
  CHECK (end_date >= start_date)
```

## Setup

```bash
# 1. install deps
bun install

# 2. copy and fill env
cp .env.example .env

# 3. run migration
bun migrate

# 4. start dev server
bun dev
```

## Environment Variables

```env
DB_USER=postgres
DB_HOST=localhost
DB_NAME=attendance_db
DB_PASS=yourpassword
DB_PORT=5432
PORT=3000
NODE_ENV=development
```

## API Endpoints

### Departments
```
GET    /departments
GET    /departments/:id
POST   /departments        { name }
PATCH  /departments/:id    { name }
DELETE /departments/:id
```

### Shifts
```
GET    /shifts
GET    /shifts/:id
POST   /shifts             { name, start_time, end_time }
PATCH  /shifts/:id         { name?, start_time?, end_time? }
DELETE /shifts/:id
```

### Employees
```
GET    /employees
GET    /employees/:id
POST   /employees          { name, email, department_id?, shift_id? }
PATCH  /employees/:id      { name?, email?, department_id?, shift_id? }
DELETE /employees/:id
```

### Attendance
```
POST   /attendance/check-in       { employee_id }
POST   /attendance/check-out      { employee_id }
GET    /attendance/date/:date     (YYYY-MM-DD)
GET    /attendance/employee/:id
```

### Leaves
```
GET    /leaves
GET    /leaves/:id
GET    /leaves/employee/:id
POST   /leaves             { employee_id, start_date, end_date, reason? }
PATCH  /leaves/:id/approve
PATCH  /leaves/:id/reject
```

### Health
```
GET    /health
```

## Testing

```bash
# functional test (server must be running)
./test.sh

# stress test
bun stress.ts
```
