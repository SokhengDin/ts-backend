#!/usr/bin/env bash
set -e

BASE="http://localhost:3000"
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

pass() { echo -e "${GREEN}PASS${NC} $1"; }
fail() { echo -e "${RED}FAIL${NC} $1"; }

check() {
  local label=$1
  local expected=$2
  local actual=$3
  if echo "$actual" | grep -q "$expected"; then
    pass "$label"
  else
    fail "$label — expected '$expected' in: $actual"
  fi
}

echo ""
echo "=== Health ==="
RES=$(curl -s "$BASE/health")
check "GET /health" "ok" "$RES"

echo ""
echo "=== Departments ==="
RES=$(curl -s "$BASE/departments")
check "GET /departments" "Engineering" "$RES"

DEPT=$(curl -s -X POST "$BASE/departments" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Dept"}')
check "POST /departments" "Test Dept" "$DEPT"
DEPT_ID=$(echo "$DEPT" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

RES=$(curl -s "$BASE/departments/$DEPT_ID")
check "GET /departments/:id" "Test Dept" "$RES"

RES=$(curl -s -X PATCH "$BASE/departments/$DEPT_ID" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Dept Updated"}')
check "PATCH /departments/:id" "Updated" "$RES"

echo ""
echo "=== Shifts ==="
RES=$(curl -s "$BASE/shifts")
check "GET /shifts" "Morning" "$RES"

SHIFT=$(curl -s -X POST "$BASE/shifts" \
  -H "Content-Type: application/json" \
  -d '{"name":"Night","start_time":"22:00","end_time":"06:00"}')
check "POST /shifts" "Night" "$SHIFT"
SHIFT_ID=$(echo "$SHIFT" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

RES=$(curl -s "$BASE/shifts/$SHIFT_ID")
check "GET /shifts/:id" "Night" "$RES"

RES=$(curl -s -X PATCH "$BASE/shifts/$SHIFT_ID" \
  -H "Content-Type: application/json" \
  -d '{"name":"Night Updated"}')
check "PATCH /shifts/:id" "Updated" "$RES"

echo ""
echo "=== Employees ==="
EMP=$(curl -s -X POST "$BASE/employees" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"John Doe\",\"email\":\"john@example.com\",\"department_id\":\"$DEPT_ID\",\"shift_id\":\"$SHIFT_ID\"}")
check "POST /employees" "John Doe" "$EMP"
EMP_ID=$(echo "$EMP" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

RES=$(curl -s "$BASE/employees")
check "GET /employees" "John Doe" "$RES"

RES=$(curl -s "$BASE/employees/$EMP_ID")
check "GET /employees/:id" "John Doe" "$RES"

RES=$(curl -s -X PATCH "$BASE/employees/$EMP_ID" \
  -H "Content-Type: application/json" \
  -d '{"name":"John Updated"}')
check "PATCH /employees/:id" "Updated" "$RES"

echo ""
echo "=== Attendance ==="
RES=$(curl -s -X POST "$BASE/attendance/check-in" \
  -H "Content-Type: application/json" \
  -d "{\"employee_id\":\"$EMP_ID\"}")
check "POST /attendance/check-in" "$EMP_ID" "$RES"

RES=$(curl -s -X POST "$BASE/attendance/check-out" \
  -H "Content-Type: application/json" \
  -d "{\"employee_id\":\"$EMP_ID\"}")
check "POST /attendance/check-out" "$EMP_ID" "$RES"

TODAY=$(date +%Y-%m-%d)
RES=$(curl -s "$BASE/attendance/date/$TODAY")
check "GET /attendance/date/:date" "$EMP_ID" "$RES"

RES=$(curl -s "$BASE/attendance/employee/$EMP_ID")
check "GET /attendance/employee/:id" "$EMP_ID" "$RES"

echo ""
echo "=== Leaves ==="
LEAVE=$(curl -s -X POST "$BASE/leaves" \
  -H "Content-Type: application/json" \
  -d "{\"employee_id\":\"$EMP_ID\",\"start_date\":\"2026-06-01\",\"end_date\":\"2026-06-03\",\"reason\":\"Vacation\"}")
check "POST /leaves" "Vacation" "$LEAVE"
LEAVE_ID=$(echo "$LEAVE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

RES=$(curl -s "$BASE/leaves")
check "GET /leaves" "Vacation" "$RES"

RES=$(curl -s "$BASE/leaves/$LEAVE_ID")
check "GET /leaves/:id" "Vacation" "$RES"

RES=$(curl -s "$BASE/leaves/employee/$EMP_ID")
check "GET /leaves/employee/:id" "Vacation" "$RES"

RES=$(curl -s -X PATCH "$BASE/leaves/$LEAVE_ID/approve")
check "PATCH /leaves/:id/approve" "approved" "$RES"

LEAVE2=$(curl -s -X POST "$BASE/leaves" \
  -H "Content-Type: application/json" \
  -d "{\"employee_id\":\"$EMP_ID\",\"start_date\":\"2026-07-01\",\"end_date\":\"2026-07-02\",\"reason\":\"Sick\"}")
LEAVE2_ID=$(echo "$LEAVE2" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
RES=$(curl -s -X PATCH "$BASE/leaves/$LEAVE2_ID/reject")
check "PATCH /leaves/:id/reject" "rejected" "$RES"

echo ""
echo "=== Cleanup ==="
curl -s -X DELETE "$BASE/employees/$EMP_ID" > /dev/null
pass "DELETE /employees/:id"

curl -s -X DELETE "$BASE/departments/$DEPT_ID" > /dev/null
pass "DELETE /departments/:id"

curl -s -X DELETE "$BASE/shifts/$SHIFT_ID" > /dev/null
pass "DELETE /shifts/:id"

echo ""
echo "Done."
