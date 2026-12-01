#!/usr/bin/env bash
# Starts a local server, runs the actual tools and regenerates the report.
set -euo pipefail
PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"
PYTHON_BIN=python3
if [[ -x .venv/bin/python ]]; then PYTHON_BIN="$PROJECT_ROOT/.venv/bin/python"; fi
mkdir -p evidence/environment evidence/blackbox evidence/whitebox evidence/selenium evidence/postman evidence/jmeter
if ! mkdir .run_all.lock 2>/dev/null; then echo 'Another run is active; remove .run_all.lock only if that process has stopped.' >&2; exit 1; fi
SERVER_PID=''
cleanup() {
  if [[ -n "$SERVER_PID" ]]; then kill "$SERVER_PID" 2>/dev/null || true; wait "$SERVER_PID" 2>/dev/null || true; fi
  rmdir .run_all.lock 2>/dev/null || true
}
trap cleanup EXIT
"$PYTHON_BIN" scripts/probe_environment.py
"$PYTHON_BIN" -m tests.blackbox.run_cases | tee evidence/blackbox/run.log
"$PYTHON_BIN" -m tests.test_whitebox 2>&1 | tee evidence/whitebox/run.log
if curl --silent --max-time 2 http://127.0.0.1:5000/api/health >/dev/null 2>&1; then
  echo 'Port 5000 is already serving HTTP. Stop that server before this isolated integration run.' >&2
  exit 1
fi
TASKLEDGER_DATABASE="$PROJECT_ROOT/instance/integration.sqlite" "$PYTHON_BIN" app.py > evidence/environment/server.log 2>&1 &
SERVER_PID=$!
READY=0
for ATTEMPT in $(seq 1 50); do
  if curl --fail --silent --max-time 1 http://127.0.0.1:5000/api/health >/dev/null 2>&1; then READY=1; break; fi
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then break; fi
  sleep 0.2
done
if [[ "$READY" != 1 ]]; then cat evidence/environment/server.log >&2; echo 'Server could not start; integration tools were not run.' >&2; exit 1; fi
FAILED=0
npm run test:selenium 2>&1 | tee evidence/selenium/run.log || FAILED=1
npm run test:postman 2>&1 | tee evidence/postman/run.log || FAILED=1
if bash scripts/run_jmeter.sh 2>&1 | tee evidence/jmeter/run.log; then
  node scripts/capture_jmeter_dashboards.cjs 2>&1 | tee evidence/jmeter/capture.log || FAILED=1
else
  FAILED=1
fi
"$PYTHON_BIN" scripts/build_report.py
exit "$FAILED"
