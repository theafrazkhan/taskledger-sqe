# TaskLedger testing design

SE3002 — Software Quality Engineering, Assignment 3

Group: Afraz Khan (23p3034), Shaheer Faisal (23P-3000), Ahmed (23p-0607).

This plan defines expected behavior before execution. Actual observations belong in `evidence/blackbox/results.json`; the plan is not evidence of a successful run.

## Application contract

TaskLedger is a local Flask application with SQLite persistence. Users register, sign in, create tasks, search their own titles, change task status, delete completed tasks, and sign out. REST endpoints support GET, POST, PATCH and DELETE. Every account sees only its own task list. This is a classroom prototype; there is no password recovery, email verification, rate limiting, multi-device session management, or production deployment configuration.

| Feature | Rule |
|---|---|
| Registration | Name is trimmed and has 1–50 characters. Email is trimmed, normalized to lowercase, matches the documented basic email format and is unique. Password has 8–64 characters. Passwords are hashed. |
| Sign in | Correct registered email and password establish a session. Incorrect credentials return 401. |
| Create task | Trimmed title has 3–80 characters. Priority is low, medium or high. New status is todo. |
| Search | Literal, case-insensitive substring of the current user's task title. Empty search returns all their tasks. Optional status filter. |
| Change status | todo ↔ in_progress ↔ done. Skipping directly between todo and done, or repeating the same status, returns 409. |
| Delete | A signed-in owner may delete only a done task. Successful deletion returns 204. |
| Sign out | Clear session. Protected requests then return 401. Saved tasks remain. |

Length means Python Unicode code points after `str.strip()` for names and titles. Passwords are not trimmed. Email validation is deliberately basic, not a claim of full RFC compliance. Error and status expectations refer to the REST API; the UI displays the corresponding message. Numeric IDs in requests are captured from fixture responses.

## Scenarios and feature selection

| ID | Scenario | Why it was selected | Cases |
|---|---|---|---|
| S01 | Register an account | Valid/invalid classes, length boundaries and duplicate handling | TC01–TC07 |
| S02 | Authenticate | Positive/negative partitions and an injection-shaped input | TC08–TC09, TC30 |
| S03 | Create and validate tasks | Finite priority classes, bounded title and malformed input | TC10–TC17, TC31–TC32 |
| S04 | Find a task | Matching and nonmatching search classes | TC18–TC19 |
| S05 | Change task state | Allowed forward/reverse transitions and a forbidden transition | TC20–TC23 |
| S06 | Delete a task | Three conditions jointly control deletion | TC24–TC27 |
| S07 | Sign out and restore access | Session state and persisted data across a user journey | TC29 |
| S08 | Finish a task from start to end | Combined business workflow rather than an isolated field | TC28 |

## Equivalence partitioning

Select representatives from classes expected to behave alike. These tests sample classes; they do not exhaust every possible string.

| Input | Valid class and representative | Invalid class and representative | Cases |
|---|---|---|---|
| Email syntax | basic address: afraz.test@example.com | missing @: afraz.example.com | TC01–TC02 |
| Credentials | registered email with correct password | registered email with wrong password | TC08–TC09 |
| Priority | low, medium, high; medium used at creation, high in workflow | outside enumeration: urgent | TC11, TC17, TC28 |
| Search | substring occurs, ignoring case: rEvIeW | substring absent: unfindable | TC18–TC19 |
| Title JSON type | string: xxx | array: ["not", "text"] | TC11, TC31 |

## Boundary value analysis

For the task-title interval [3,80], use the six boundary representatives 2, 3, 4, 79, 80, 81. Hold priority=medium, authentication valid and all other fields constant. TC10–TC15 respectively test these six values. The four password boundary representatives are 7, 8, 64, 65 for [8,64] (TC03–TC06). Values below/above the interval must not create an account or task. Accepted passwords are also used to log in; accepted titles must be returned unchanged.

| Field | Below min | Min | Min+1 | Max−1 | Max | Above max |
|---|---:|---:|---:|---:|---:|---:|
| Task title | 2 / reject | 3 / accept | 4 / accept | 79 / accept | 80 / accept | 81 / reject |
| Password (selected boundaries) | 7 / reject | 8 / accept | — | — | 64 / accept | 65 / reject |

## Decision table: deleting an existing task

The endpoint first resolves the task ID. This table assumes the task exists. A dash means the condition does not affect the outcome after an earlier rule fails. The four columns are a reduced decision table covering all feasible combinations, including early rejection.

| Condition / action | R1 | R2 | R3 | R4 |
|---|---|---|---|---|
| Authenticated? | No | Yes | Yes | Yes |
| Owns the task? | — | No | Yes | Yes |
| Task done? | — | — | No | Yes |
| HTTP status | 401 | 403 | 409 | 204 |
| Delete persisted row? | No | No | No | Yes |
| Derived case | TC24 | TC25 | TC26 | TC27 |

## State transition testing

Task creation enters todo. Allowed transitions are todo → in_progress, in_progress → todo, in_progress → done, and done → in_progress. Completed deletion exits the task lifecycle. Authentication is a separate state machine: signed out → signed in → signed out.

| Current state | Event | Next state / outcome | Case |
|---|---|---|---|
| todo | Start | in_progress, 200 | TC20 |
| in_progress | Complete | done, 200 | TC21 |
| todo | Complete directly | remain todo, 409 | TC22 |
| done | Reopen | in_progress, 200 | TC23 |
| in_progress | Return to To do | todo, 200 | TC23 |
| done | Owner deletes | deleted, 204 | TC27 |
| signed in | Sign out, then access tasks | signed out, protected request 401 | TC29 |

`docs/diagrams/task-states.svg` contains the state diagram. TC20, TC21 and TC23 cover every allowed directed task-state transition. TC22 covers one prohibited transition; this is not exhaustive invalid-transition coverage.

## Scenario-based testing and error guessing

TC28 follows a student's real journey: register → sign in → add a high-priority submission task → find it → start → finish → delete → verify the empty list. TC29 checks leaving and returning to a session without losing a saved task.

Experience suggests trying invisible titles, duplicate email case/space variations, SQL-shaped credentials, wrong JSON types and truncated requests. These yield TC07, TC16, TC30–TC32. TC30 checks one injection-shaped login input; it is not a security audit.

## Test case specification and execution

All 32 cases, including preconditions, inputs, steps and expected outcomes, are stored in `tests/blackbox/cases.json` and reproduced in the PDF. Each automated API case uses a fresh temporary database and only public HTTP endpoints through Flask's test client. Account creation and sign-in requests are fixture setup except where they are themselves under test. Test passwords and emails are disposable fictional data. Response bodies, HTTP statuses, persisted list checks and assertion errors are saved per case. A passing result requires every assertion in that case to pass.

## White-box selection

Selected function: `app.deletion_error(actor_id, owner_id, status)`. Its three sequential decisions implement the deletion table. There are no loops or compound Boolean decisions in this function.

CFG nodes: 1 entry; 2 actor_id is None?; 3 return 401; 4 actor_id != owner_id?; 5 return 403; 6 status != done?; 7 return 409; 8 return None; 9 exit. Edges: 1→2, 2T→3, 3→9, 2F→4, 4T→5, 5→9, 4F→6, 6T→7, 7→9, 6F→8, 8→9.

Cyclomatic complexity V(G)=E−N+2P=11−9+2(1)=4. Cross-check: 3 decision nodes + 1 = 4.

| Independent path | Nodes | Input (actor, owner, status) | Expected return |
|---|---|---|---|
| P1 | 1–2T–3–9 | (None,1,done) | (Authentication required,401) |
| P2 | 1–2F–4T–5–9 | (2,1,done) | (You do not own this task,403) |
| P3 | 1–2F–4F–6T–7–9 | (1,1,todo) | (Complete the task before deleting it,409) |
| P4 | 1–2F–4F–6F–8–9 | (1,1,done) | None |

Each additional path introduces a previously unused decision outcome. The four unit tests in `tests/test_whitebox.py` execute these paths. The runner also records the actual executed source lines. Branch/path claims apply only to the selected function. See `docs/diagrams/deletion-cfg.svg`.
