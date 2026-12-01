"""Execute the designed HTTP cases through Flask's in-process WSGI test client.

This is real application execution, but does not exercise a browser, TCP, or a
deployed WSGI server. Each case gets a separate temporary SQLite database.
"""
import csv
import json
import sys
import tempfile
import time
import traceback
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from app import create_app

PASSWORD = "StudyPass123!"
EMAIL = "afraz.test@example.com"


class Case:
    def __init__(self, client, app):
        self.client, self.app, self.requests = client, app, []

    def send(self, method, path, expected=None, *, client=None, **kwargs):
        response = (client or self.client).open(path, method=method, **kwargs)
        body = response.get_json(silent=True)
        self.requests.append({"method": method, "path": path,
                              "input": kwargs.get("json", kwargs.get("data")),
                              "status": response.status_code, "response": body})
        if expected is not None:
            assert response.status_code == expected, f"{method} {path}: expected {expected}; got {response.status_code}: {body}"
        return body

    def register(self, *, email=EMAIL, password=PASSWORD, expected=201):
        return self.send("POST", "/api/register", expected,
                         json={"name": "Afraz Test", "email": email, "password": password})

    def login(self, *, email=EMAIL, password=PASSWORD, expected=200, client=None):
        return self.send("POST", "/api/login", expected, client=client,
                         json={"email": email, "password": password})

    def signed_in(self):
        user = self.register()["user"]
        self.login()
        return user

    def task(self, title="Review test scenarios", expected=201, priority="medium"):
        return self.send("POST", "/api/tasks", expected, json={"title": title, "priority": priority})

    def move(self, task_id, status, expected=200):
        return self.send("PATCH", f"/api/tasks/{task_id}", expected, json={"status": status})

    def tasks(self, query=""):
        return self.send("GET", f"/api/tasks{query}", 200)

    def done_task(self):
        task = self.task()["task"]
        self.move(task["id"], "in_progress")
        self.move(task["id"], "done")
        return task["id"]

    def run(self, number):
        if number == 1:
            user = self.register()["user"]
            assert user["email"] == EMAIL and "password_hash" not in user
            self.login()
        elif number == 2:
            assert self.register(email="afraz.example.com", expected=400)["error"] == "Enter a valid email address"
        elif number in (3, 4, 5, 6):
            size, status = {3: (7, 400), 4: (8, 201), 5: (64, 201), 6: (65, 400)}[number]
            result = self.register(password="p" * size, expected=status)
            if status == 400:
                assert result["error"] == "Password must contain 8–64 characters"
            else:
                self.login(password="p" * size)
        elif number == 7:
            self.register()
            result = self.register(email="  AFRAZ.TEST@EXAMPLE.COM  ", expected=409)
            assert result["error"] == "Email is already registered"
        elif number == 8:
            user = self.register()["user"]
            assert self.login()["user"] == user
            assert self.send("GET", "/api/me", 200)["user"] == user
        elif number == 9:
            self.register()
            assert self.login(password="WrongPass123!", expected=401)["error"] == "Email or password is incorrect"
            self.send("GET", "/api/me", 401)
        elif number in range(10, 16):
            size, status = {10: (2, 400), 11: (3, 201), 12: (4, 201), 13: (79, 201), 14: (80, 201), 15: (81, 400)}[number]
            self.signed_in()
            result = self.task(title="x" * size, expected=status)
            if status == 201:
                assert result["task"]["title"] == "x" * size and result["task"]["status"] == "todo"
            else:
                assert result["error"] == "Title must contain 3–80 characters"
            assert self.tasks()["count"] == (1 if status == 201 else 0)
        elif number == 16:
            self.signed_in()
            assert self.task(title="   \t   ", expected=400)["error"] == "Title must contain 3–80 characters"
            assert self.tasks()["count"] == 0
        elif number == 17:
            self.signed_in()
            assert self.task(priority="urgent", expected=400)["error"] == "Priority must be low, medium or high"
            assert self.tasks()["count"] == 0
        elif number == 18:
            self.signed_in()
            first = self.task(title="Review API collection")["task"]
            self.task(title="Write report")
            result = self.tasks("?q=rEvIeW")
            assert result["count"] == 1 and result["tasks"][0]["id"] == first["id"]
        elif number == 19:
            self.signed_in()
            self.task()
            assert self.tasks("?q=unfindable") == {"tasks": [], "count": 0}
        elif number in (20, 21, 22, 23):
            self.signed_in()
            task_id = self.task()["task"]["id"]
            if number == 22:
                assert self.move(task_id, "done", 409)["error"] == "That status transition is not allowed"
                assert self.tasks()["tasks"][0]["status"] == "todo"
            else:
                assert self.move(task_id, "in_progress")["task"]["status"] == "in_progress"
                if number in (21, 23):
                    assert self.move(task_id, "done")["task"]["status"] == "done"
                if number == 23:
                    assert self.move(task_id, "in_progress")["task"]["status"] == "in_progress"
                    assert self.move(task_id, "todo")["task"]["status"] == "todo"
        elif number in (24, 25, 26, 27):
            self.signed_in()
            task_id = self.task()["task"]["id"] if number == 26 else self.done_task()
            client = None
            status = {24: 401, 25: 403, 26: 409, 27: 204}[number]
            if number == 24:
                client = self.app.test_client()
            elif number == 25:
                self.register(email="shaheer.test@example.com")
                client = self.app.test_client()
                self.login(email="shaheer.test@example.com", client=client)
            self.send("DELETE", f"/api/tasks/{task_id}", status, client=client)
            assert self.tasks()["count"] == (0 if status == 204 else 1)
        elif number == 28:
            self.signed_in()
            task = self.task(title="Prepare SQE submission", priority="high")["task"]
            assert self.tasks("?q=SQE")["tasks"][0]["id"] == task["id"]
            self.move(task["id"], "in_progress")
            self.move(task["id"], "done")
            self.send("DELETE", f"/api/tasks/{task['id']}", 204)
            assert self.tasks()["count"] == 0
        elif number == 29:
            self.signed_in()
            self.task()
            self.send("POST", "/api/logout", 200)
            self.send("GET", "/api/tasks", 401)
            self.send("POST", "/api/tasks", 401, json={"title": "Unauthorized task"})
            self.login()
            assert self.tasks()["count"] == 1
        elif number == 30:
            self.register()
            self.login(email="' OR 1=1 --", expected=401)
            self.send("GET", "/api/tasks", 401)
        elif number == 31:
            self.signed_in()
            assert self.send("POST", "/api/tasks", 400, json={"title": ["not", "text"]})["error"] == "Title must be a string"
            assert self.tasks()["count"] == 0
        elif number == 32:
            self.signed_in()
            assert self.send("POST", "/api/tasks", 400, data='{"title":', content_type="application/json")["error"] == "Title must be a string"
            assert self.tasks()["count"] == 0
        else:
            raise ValueError(number)


def main():
    catalog = json.loads((ROOT / "tests/blackbox/cases.json").read_text())
    output = ROOT / "evidence/blackbox"
    output.mkdir(parents=True, exist_ok=True)
    results = []
    for case in catalog:
        start = datetime.now(timezone.utc).isoformat()
        timer = time.perf_counter()
        with tempfile.TemporaryDirectory(prefix="taskledger-case-") as directory:
            app = create_app({"TESTING": True, "SECRET_KEY": "isolated-test-key", "DATABASE": str(Path(directory) / "test.sqlite")})
            execution = Case(app.test_client(), app)
            try:
                execution.run(int(case["id"][2:]))
                status, detail = "PASS", "All status, response-field and persistence assertions passed."
            except Exception:
                status, detail = "FAIL", traceback.format_exc()
            result = {**case, "started_at_utc": start, "duration_ms": round((time.perf_counter()-timer)*1000, 2),
                      "status": status, "actual": detail, "requests": execution.requests}
            results.append(result)
            print(f"{case['id']} {status}: {case['name']}", flush=True)
    report = {"runner": "Python / Flask in-process WSGI test client", "network_transport_tested": False,
              "total": len(results), "passed": sum(r["status"] == "PASS" for r in results), "cases": results}
    (output / "results.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    with (output / "execution.csv").open("w", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=["id", "technique", "name", "input", "expected", "actual", "status"], lineterminator="\n")
        writer.writeheader()
        for result in results:
            actual = "; ".join(f"{r['method']} {r['path']}: {r['status']} {json.dumps(r['response'], ensure_ascii=False)}" for r in result["requests"])
            writer.writerow({**{key: result[key] for key in writer.fieldnames if key != "actual"}, "actual": actual})
    print(f"{report['passed']}/{report['total']} passed. Evidence: {output}")
    return int(report["passed"] != report["total"])


if __name__ == "__main__":
    raise SystemExit(main())
