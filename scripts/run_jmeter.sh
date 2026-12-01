#!/usr/bin/env bash
set -euo pipefail
PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"
mkdir -p evidence/jmeter
PYTHON_BIN=python3
if [[ -x .venv/bin/python ]]; then PYTHON_BIN="$PROJECT_ROOT/.venv/bin/python"; fi
if [[ -n "${JMETER_BIN:-}" ]]; then
  JMETER_COMMAND="$JMETER_BIN"
elif command -v jmeter >/dev/null 2>&1; then
  JMETER_COMMAND="$(command -v jmeter)"
elif [[ -x tools/apache-jmeter-5.6.3/bin/jmeter ]]; then
  JMETER_COMMAND="$PROJECT_ROOT/tools/apache-jmeter-5.6.3/bin/jmeter"
else
  "$PYTHON_BIN" - <<'PY'
import json
from datetime import datetime, timezone
from pathlib import Path
Path('evidence/jmeter/status.json').write_text(json.dumps({'status':'BLOCKED', 'recorded_at_utc':datetime.now(timezone.utc).isoformat(), 'reason':'Apache JMeter is not installed. No virtual users or measured samples were executed.'},indent=2)+'\n')
PY
  echo 'JMeter is missing. Run bash scripts/install_jmeter.sh on a network-enabled machine.' >&2
  exit 1
fi
record_jmeter_failure() {
  JMETER_EXIT=$?
  if [[ "$JMETER_EXIT" != 0 ]]; then
    "$PYTHON_BIN" - <<'PY'
import json
from datetime import datetime, timezone
from pathlib import Path
Path('evidence/jmeter/status.json').write_text(json.dumps({'status':'FAILED', 'recorded_at_utc':datetime.now(timezone.utc).isoformat(), 'reason':'JMeter run or result processing failed. Inspect run.log and JMeter logs; any previous comparison is not a completed current run.'},indent=2)+'\n')
PY
  fi
}
trap record_jmeter_failure EXIT
"$PYTHON_BIN" - <<'PY'
import json
from datetime import datetime, timezone
from pathlib import Path
Path('evidence/jmeter/status.json').write_text(json.dumps({'status':'RUNNING', 'recorded_at_utc':datetime.now(timezone.utc).isoformat(), 'reason':'Measured configurations have not both completed yet.'},indent=2)+'\n')
PY
"$JMETER_COMMAND" --version > evidence/jmeter/version.log 2>&1
curl --fail --silent --max-time 5 http://127.0.0.1:5000/api/health >/dev/null
# Warm the same endpoint before each measured configuration; warm-up samples are separate.
RUN_STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
for USERS in 5 20; do
  if [[ -e "evidence/jmeter/users-$USERS.jtl" ]]; then
    mkdir -p "evidence/jmeter/archive/$RUN_STAMP"
    mv "evidence/jmeter/users-$USERS.jtl" "evidence/jmeter/archive/$RUN_STAMP/"
    if [[ -d "evidence/jmeter/dashboard-$USERS" ]]; then mv "evidence/jmeter/dashboard-$USERS" "evidence/jmeter/archive/$RUN_STAMP/"; fi
  fi
  "$JMETER_COMMAND" -n -t tests/jmeter/taskledger.jmx -Jthreads=1 -Jloops=10 -Jramp=2 \
    -l "evidence/jmeter/warmup-$USERS-$RUN_STAMP.jtl" -j "evidence/jmeter/warmup-$USERS.log" \
    -Jjmeter.save.saveservice.output_format=csv -Jjmeter.save.saveservice.print_field_names=true
  "$JMETER_COMMAND" -n -t tests/jmeter/taskledger.jmx -Jthreads="$USERS" -Jloops=50 -Jramp=2 \
    -l "evidence/jmeter/users-$USERS.jtl" -j "evidence/jmeter/users-$USERS.log" \
    -Jjmeter.save.saveservice.output_format=csv -Jjmeter.save.saveservice.print_field_names=true \
    -e -o "evidence/jmeter/dashboard-$USERS"
done
"$PYTHON_BIN" scripts/summarize_jmeter.py
"$PYTHON_BIN" - <<'PY'
import json
from datetime import datetime, timezone
from pathlib import Path
Path('evidence/jmeter/status.json').write_text(json.dumps({'status':'COMPLETED', 'recorded_at_utc':datetime.now(timezone.utc).isoformat(), 'reason':'Both configurations completed; see comparison.json for measured error rates.'},indent=2)+'\n')
PY
