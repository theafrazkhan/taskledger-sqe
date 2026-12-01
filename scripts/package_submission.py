"""Package source and recorded evidence; exclude databases, secrets and tools."""
import hashlib
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
excluded = {".git", ".venv", "node_modules", "__pycache__", "instance", "tools", ".run_all.lock"}
files = sorted(filename for filename in ROOT.rglob("*") if filename.is_file()
               and not excluded.intersection(filename.relative_to(ROOT).parts)
               and filename.name not in {".env", ".coverage", "manifest.sha256", "jmeter.log"}
               and filename.suffix not in {".pyc", ".sqlite", ".sqlite-shm", ".sqlite-wal"})
manifest = ROOT / "evidence/manifest.sha256"
manifest.parent.mkdir(exist_ok=True)
manifest.write_text("".join(f"{hashlib.sha256(filename.read_bytes()).hexdigest()}  {filename.relative_to(ROOT).as_posix()}\n" for filename in files))
archive = ROOT.parent / "TaskLedger-SE3002-Assignment3.zip"
with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED) as output:
    for filename in [*files, manifest]:
        output.write(filename, Path("taskledger") / filename.relative_to(ROOT))
bundle = ROOT.parent / "TaskLedger-local-history.bundle"
subprocess.run(["git", "bundle", "create", str(bundle), "--all"], cwd=ROOT, check=True)
print(f"Source and evidence: {archive}")
print(f"Local Git branches/history: {bundle}")
print("See the testing report for completed runs and pending requirements.")
