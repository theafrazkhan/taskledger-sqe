"""Four basis paths for deletion_error; unittest plus executed-line evidence."""
import ast
import inspect
import json
import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path

from app import deletion_error

ROOT = Path(__file__).resolve().parents[1]


class DeletionPaths(unittest.TestCase):
    def test_p1_unauthenticated(self):
        self.assertEqual(deletion_error(None, 1, "done"), ("Authentication required", 401))

    def test_p2_not_owner(self):
        self.assertEqual(deletion_error(2, 1, "done"), ("You do not own this task", 403))

    def test_p3_not_completed(self):
        self.assertEqual(deletion_error(1, 1, "todo"), ("Complete the task before deleting it", 409))

    def test_p4_allowed(self):
        self.assertIsNone(deletion_error(1, 1, "done"))


def execute():
    paths = [("P1", (None, 1, "done")), ("P2", (2, 1, "done")),
             ("P3", (1, 1, "todo")), ("P4", (1, 1, "done"))]
    source, start = inspect.getsourcelines(deletion_error)
    decisions = [node for node in ast.walk(ast.parse("".join(source))) if isinstance(node, ast.If)]
    evidence = []
    for name, arguments in paths:
        executed = []
        def tracer(frame, event, arg):
            if frame.f_code is deletion_error.__code__ and event == "line":
                executed.append(frame.f_lineno)
            return tracer
        try:
            sys.settrace(tracer)
            result = deletion_error(*arguments)
        finally:
            sys.settrace(None)
        evidence.append({"path": name, "input": arguments, "output": result, "executed_lines": executed})
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(DeletionPaths)
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    target = ROOT / "evidence/whitebox"
    target.mkdir(parents=True, exist_ok=True)
    (target / "results.json").write_text(json.dumps({
        "executed_at_utc": datetime.now(timezone.utc).isoformat(),
        "function": "app.deletion_error", "source": "".join(source), "source_start_line": start,
        "decision_count": len(decisions), "cyclomatic_complexity": len(decisions) + 1,
        "cfg_nodes": 9, "cfg_edges": 11, "tests_run": result.testsRun,
        "failures": len(result.failures), "errors": len(result.errors), "paths": evidence,
        "scope": "Basis paths of deletion_error only; not whole-application coverage."
    }, indent=2) + "\n")
    return not result.wasSuccessful()


if __name__ == "__main__":
    raise SystemExit(execute())
