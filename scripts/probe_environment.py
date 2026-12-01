"""Record observed versions and whether this process may create a TCP socket."""
import importlib.metadata
import json
import os
import platform
import shutil
import socket
import subprocess
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
output = ROOT / "evidence/environment"
output.mkdir(parents=True, exist_ok=True)
record = {"recorded_at_utc": datetime.now(timezone.utc).isoformat(), "platform": platform.platform(),
          "python": platform.python_version(), "packages": {}, "tools": {}}
record["hardware"] = {"logical_cpus": os.cpu_count(), "available_cpus": len(os.sched_getaffinity(0)) if hasattr(os, "sched_getaffinity") else os.cpu_count()}
if Path('/proc/meminfo').exists():
    record["hardware"]["memory"] = Path('/proc/meminfo').read_text().splitlines()[0]
if Path('/proc/cpuinfo').exists():
    record["hardware"]["processor"] = next((line.split(':',1)[1].strip() for line in Path('/proc/cpuinfo').read_text().splitlines() if line.startswith('model name')), platform.processor())
for name in ("Flask", "Werkzeug", "reportlab"):
    try:
        record["packages"][name] = importlib.metadata.version(name)
    except importlib.metadata.PackageNotFoundError:
        record["packages"][name] = "not installed"
for name, arguments in {"node": ["--version"], "npm": ["--version"], "google-chrome": ["--version"], "java": ["-version"], "git": ["--version"], "jmeter": ["--version"]}.items():
    executable = shutil.which(name)
    if executable is None and name == "jmeter":
        local = ROOT / "tools/apache-jmeter-5.6.3/bin/jmeter"
        executable = str(local) if local.exists() else None
    if not executable:
        record["tools"][name] = {"installed": False}
        continue
    try:
        result = subprocess.run([executable, *arguments], capture_output=True, text=True, timeout=15)
        record["tools"][name] = {"installed": True, "path": executable, "exit_code": result.returncode,
                                  "version_output": (result.stdout + result.stderr).strip()[:3000]}
    except (OSError, subprocess.TimeoutExpired) as exception:
        record["tools"][name] = {"installed": True, "error": str(exception)}
record["tools"]["postman"] = {"installed": bool(shutil.which("postman")), "path": shutil.which("postman")}
postman_package = Path('/snap/postman/current/usr/share/postman/resources/app/package.json')
if postman_package.exists():
    record["tools"]["postman"]["version"] = json.loads(postman_package.read_text()).get('version')
for package in ('selenium-webdriver', 'newman'):
    package_file = ROOT / 'node_modules' / package / 'package.json'
    record["packages"][package] = json.loads(package_file.read_text())['version'] if package_file.exists() else 'not installed'
try:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as server:
        server.bind(("127.0.0.1", 0))
    record["local_socket"] = {"available": True}
except OSError as exception:
    record["local_socket"] = {"available": False, "error": str(exception)}
(output / "environment.json").write_text(json.dumps(record, indent=2) + "\n")
print(json.dumps(record, indent=2))
