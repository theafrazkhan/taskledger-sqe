"""Summarize real CSV JTL samples. Never generates synthetic samples."""
import csv
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def summarize(filename, users):
    with filename.open(newline="") as handle:
        rows = list(csv.DictReader(handle))
    if not rows:
        raise ValueError(f"No measured samples in {filename}")
    required = {"timeStamp", "elapsed", "success", "label"}
    if not required.issubset(rows[0]):
        raise ValueError(f"Required CSV JTL columns absent: {required - rows[0].keys()}")
    start = min(int(row["timeStamp"]) for row in rows)
    end = max(int(row["timeStamp"]) + int(row["elapsed"]) for row in rows)
    seconds = (end - start) / 1000
    if seconds <= 0:
        raise ValueError("Cannot calculate throughput over a zero-length interval")
    failures = sum(row["success"].lower() != "true" for row in rows)
    return {"users": users, "samples": len(rows), "expected_samples": users * 50,
            "average_ms": round(sum(int(row["elapsed"]) for row in rows) / len(rows), 3),
            "throughput_per_second": round(len(rows) / seconds, 3),
            "errors": failures, "error_rate_percent": round(failures * 100 / len(rows), 3),
            "observed_seconds": round(seconds, 3), "source": str(filename.relative_to(ROOT))}


def main():
    output = ROOT / "evidence/jmeter"
    summaries = [summarize(output / f"users-{users}.jtl", users) for users in (5, 20)]
    comparison = {"recorded_at_utc": datetime.now(timezone.utc).isoformat(), "runs": summaries,
                  "throughput_definition": "Samples divided by seconds from first sample start to last sample end.",
                  "error_definition": "Unsuccessful JMeter samples, including response-assertion failures."}
    (output / "comparison.json").write_text(json.dumps(comparison, indent=2) + "\n")
    text = ["# Measured JMeter comparison", "", "| Users | Samples | Average (ms) | Throughput (requests/s) | Error rate |", "|---|---:|---:|---:|---:|"]
    for run in summaries:
        text.append(f"| {run['users']} | {run['samples']} | {run['average_ms']} | {run['throughput_per_second']} | {run['error_rate_percent']}% |")
    a, b = summaries
    text += ["", f"Observed average response time changed by {b['average_ms'] - a['average_ms']:.3f} ms; throughput changed by {b['throughput_per_second'] - a['throughput_per_second']:.3f} requests/s.",
             "", "Both measured runs use GET /, 50 loops per user, 2-second ramp-up, 100 ms pacing, the same timeouts and the same local Flask server. Warm-up samples are excluded. More users can increase simultaneous work and request throughput; contention can also increase latency and failures. These measurements alone cannot establish the cause of a change. The short local run and shared client/server machine do not establish production capacity."]
    (output / "comparison.md").write_text("\n".join(text) + "\n")
    print(json.dumps(comparison, indent=2))
    return 0 if all(run["samples"] == run["expected_samples"] for run in summaries) else 1


if __name__ == "__main__":
    raise SystemExit(main())
