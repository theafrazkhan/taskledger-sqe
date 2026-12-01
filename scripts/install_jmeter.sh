#!/usr/bin/env bash
set -euo pipefail
PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
if command -v jmeter >/dev/null 2>&1; then jmeter --version; exit 0; fi
cd "$PROJECT_ROOT"
mkdir -p tools
if [[ -x tools/apache-jmeter-5.6.3/bin/jmeter ]]; then exit 0; fi
ARCHIVE_URL='https://archive.apache.org/dist/jmeter/binaries/apache-jmeter-5.6.3.tgz'
curl --fail --location --connect-timeout 15 --max-time 300 "$ARCHIVE_URL" -o tools/apache-jmeter-5.6.3.tgz
curl --fail --location --connect-timeout 15 --max-time 60 "$ARCHIVE_URL.sha512" -o tools/apache-jmeter-5.6.3.tgz.sha512
python3 - <<'PY'
import hashlib, re
from pathlib import Path
archive = Path('tools/apache-jmeter-5.6.3.tgz')
matches = re.findall(r'\b[0-9a-fA-F]{128}\b', Path(str(archive)+'.sha512').read_text())
if len(matches) != 1 or hashlib.sha512(archive.read_bytes()).hexdigest().lower() != matches[0].lower():
    raise SystemExit('JMeter SHA-512 verification failed; extraction cancelled.')
print('Official archive SHA-512 verified.')
PY
tar -xzf tools/apache-jmeter-5.6.3.tgz -C tools
tools/apache-jmeter-5.6.3/bin/jmeter --version
