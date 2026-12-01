"""TaskLedger: a local Flask/SQLite task manager for SE3002 testing."""
import os
import re
import secrets
import sqlite3
from functools import wraps
from pathlib import Path

import click
from flask import Flask, g, jsonify, render_template, request, session
from werkzeug.security import check_password_hash, generate_password_hash

STATES = ("todo", "in_progress", "done")
TRANSITIONS = {
    "todo": ("in_progress",),
    "in_progress": ("todo", "done"),
    "done": ("in_progress",),
}


def deletion_error(actor_id, owner_id, status):
    """Return the first failed deletion rule, or None when deletion is allowed."""
    if actor_id is None:
        return "Authentication required", 401
    if actor_id != owner_id:
        return "You do not own this task", 403
    if status != "done":
        return "Complete the task before deleting it", 409
    return None


def create_app(config=None):
    app = Flask(__name__)
    app.config.update(
        SECRET_KEY=os.environ.get("TASKLEDGER_SECRET", secrets.token_hex(32)),
        DATABASE=os.environ.get("TASKLEDGER_DATABASE", str(Path(app.instance_path) / "tasks.sqlite")),
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        MAX_CONTENT_LENGTH=16 * 1024,
    )
    if config:
        app.config.update(config)
    Path(app.config["DATABASE"]).parent.mkdir(parents=True, exist_ok=True)

    def db():
        if "db" not in g:
            g.db = sqlite3.connect(app.config["DATABASE"], timeout=10)
            g.db.row_factory = sqlite3.Row
            g.db.execute("PRAGMA foreign_keys = ON")
        return g.db

    @app.teardown_appcontext
    def close_db(_error):
        connection = g.pop("db", None)
        if connection is not None:
            connection.close()

    with app.app_context():
        db().executescript("""
            PRAGMA journal_mode = WAL;
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY, name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES users(id),
                title TEXT NOT NULL CHECK(length(title) BETWEEN 3 AND 80),
                priority TEXT NOT NULL CHECK(priority IN ('low', 'medium', 'high')),
                status TEXT NOT NULL DEFAULT 'todo' CHECK(status IN ('todo', 'in_progress', 'done')),
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
        """)

    def error(message, status):
        return jsonify(error=message), status

    def payload():
        data = request.get_json(silent=True)
        return data if isinstance(data, dict) else None

    def login_required(function):
        @wraps(function)
        def wrapped(*args, **kwargs):
            if "user_id" not in session:
                return error("Authentication required", 401)
            return function(*args, **kwargs)
        return wrapped

    @app.after_request
    def headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Content-Security-Policy"] = "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; frame-ancestors 'none'"
        response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/")
    def index():
        return render_template("index.html")

    @app.get("/api/health")
    def health():
        return jsonify(status="ok", application="TaskLedger")

    @app.post("/api/register")
    def register():
        data = payload()
        if data is None:
            return error("A JSON object is required", 400)
        if not all(isinstance(data.get(key), str) for key in ("name", "email", "password")):
            return error("Name, email and password must be strings", 400)
        name, email, password = data["name"].strip(), data["email"].strip().lower(), data["password"]
        if not 1 <= len(name) <= 50:
            return error("Name must contain 1–50 characters", 400)
        if len(email) > 254 or re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email) is None:
            return error("Enter a valid email address", 400)
        if not 8 <= len(password) <= 64:
            return error("Password must contain 8–64 characters", 400)
        try:
            cursor = db().execute("INSERT INTO users(name,email,password_hash) VALUES(?,?,?)",
                                  (name, email, generate_password_hash(password)))
            db().commit()
        except sqlite3.IntegrityError:
            return error("Email is already registered", 409)
        return jsonify(user={"id": cursor.lastrowid, "name": name, "email": email}), 201

    @app.post("/api/login")
    def login():
        data = payload()
        if data is None or not all(isinstance(data.get(key), str) for key in ("email", "password")):
            return error("Email and password must be strings", 400)
        user = db().execute("SELECT * FROM users WHERE email=?", (data["email"].strip().lower(),)).fetchone()
        if user is None or not check_password_hash(user["password_hash"], data["password"]):
            return error("Email or password is incorrect", 401)
        session.clear()
        session["user_id"] = user["id"]
        return jsonify(user={"id": user["id"], "name": user["name"], "email": user["email"]})

    @app.post("/api/logout")
    def logout():
        session.clear()
        return jsonify(message="Signed out")

    @app.get("/api/me")
    @login_required
    def me():
        user = db().execute("SELECT id,name,email FROM users WHERE id=?", (session["user_id"],)).fetchone()
        return jsonify(user=dict(user))

    @app.get("/api/tasks")
    @login_required
    def list_tasks():
        query = request.args.get("q", "").strip()
        state = request.args.get("status", "")
        if state and state not in STATES:
            return error("Unknown task status", 400)
        rows = db().execute("SELECT * FROM tasks WHERE owner_id=? ORDER BY id DESC", (session["user_id"],)).fetchall()
        tasks = [dict(row) for row in rows if query.casefold() in row["title"].casefold()
                 and (not state or row["status"] == state)]
        return jsonify(tasks=tasks, count=len(tasks))

    @app.post("/api/tasks")
    @login_required
    def create_task():
        data = payload()
        if data is None or not isinstance(data.get("title"), str):
            return error("Title must be a string", 400)
        title = data["title"].strip()
        if not 3 <= len(title) <= 80:
            return error("Title must contain 3–80 characters", 400)
        priority = data.get("priority", "medium")
        if priority not in ("low", "medium", "high"):
            return error("Priority must be low, medium or high", 400)
        cursor = db().execute("INSERT INTO tasks(owner_id,title,priority) VALUES(?,?,?)", (session["user_id"], title, priority))
        db().commit()
        task = db().execute("SELECT * FROM tasks WHERE id=?", (cursor.lastrowid,)).fetchone()
        return jsonify(task=dict(task)), 201

    @app.patch("/api/tasks/<int:task_id>")
    @login_required
    def update_task(task_id):
        task = db().execute("SELECT * FROM tasks WHERE id=? AND owner_id=?", (task_id, session["user_id"])).fetchone()
        if task is None:
            return error("Task not found", 404)
        data = payload()
        if data is None or set(data) != {"status"} or data["status"] not in STATES:
            return error("Supply one valid status field", 400)
        if data["status"] not in TRANSITIONS[task["status"]]:
            return error("That status transition is not allowed", 409)
        db().execute("UPDATE tasks SET status=? WHERE id=?", (data["status"], task_id))
        db().commit()
        return jsonify(task=dict(db().execute("SELECT * FROM tasks WHERE id=?", (task_id,)).fetchone()))

    @app.delete("/api/tasks/<int:task_id>")
    def delete_task(task_id):
        task = db().execute("SELECT * FROM tasks WHERE id=?", (task_id,)).fetchone()
        if task is None:
            return error("Task not found", 404)
        failure = deletion_error(session.get("user_id"), task["owner_id"], task["status"])
        if failure:
            return error(*failure)
        db().execute("DELETE FROM tasks WHERE id=?", (task_id,))
        db().commit()
        return "", 204

    @app.cli.command("seed-demo")
    def seed_demo():
        """Add a disposable demonstration account. Never run on a public service."""
        email = "student@example.com"
        existing = db().execute("SELECT id FROM users WHERE email=?", (email,)).fetchone()
        if existing:
            click.echo("Demo account already exists; no changes made.")
            return
        cursor = db().execute("INSERT INTO users(name,email,password_hash) VALUES(?,?,?)",
                              ("Student", email, generate_password_hash("DemoPass123!")))
        for title, priority, status in [("Review the test scenarios", "high", "todo"),
                                        ("Prepare the API collection", "medium", "in_progress"),
                                        ("Choose the project scope", "low", "done")]:
            db().execute("INSERT INTO tasks(owner_id,title,priority,status) VALUES(?,?,?,?)", (cursor.lastrowid, title, priority, status))
        db().commit()
        click.echo("Demo: student@example.com / DemoPass123!")

    return app


if __name__ == "__main__":
    create_app().run(host="127.0.0.1", port=5000, threaded=True, debug=False)
