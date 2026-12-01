#!/usr/bin/env bash
set -euo pipefail
PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt -r requirements-report.txt
npm install
bash scripts/install_jmeter.sh
echo 'Setup complete. Run: bash scripts/run_all.sh'
