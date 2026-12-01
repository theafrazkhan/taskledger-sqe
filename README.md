# TaskLedger

A small Flask and SQLite task manager for SE3002 Software Quality Engineering, Assignment 3.

| Group member | Student ID |
|---|---|
| Afraz Khan | 23p3034 |
| Shaheer Faisal | 23P-3000 |
| Ahmed | 23p-0607 |

Register, sign in, add tasks, search titles, move work through To do / In progress / Done, delete completed tasks, and sign out. The UI uses plain HTML, CSS and JavaScript; the server exposes REST APIs. No paid service or external database is needed.

## Current execution status

Real local software runs completed on 2 December 2026 (Asia/Karachi):

| Run | Recorded result |
|---|---|
| Flask functional cases | 32/32 passed; raw request/response records and CSV included |
| White-box basis paths | 4/4 passed for `deletion_error`; cyclomatic complexity 4 |
| JavaScript Selenium, visible Chrome | 6/6 passed; six browser screenshots included |
| Postman desktop Collection Runner | 18-request collection, 37 assertions passed, 0 failed, 0 skipped; screenshots included |
| Newman command-line collection run | 18 requests, 37 assertions, 0 failures; full JSON and console log included |
| Apache JMeter, 5 users | 250 samples; 3.004 ms average; 38.420 requests/s; 0% errors |
| Apache JMeter, 20 users | 1,000 samples; 3.131 ms average; 146.499 requests/s; 0% errors |

The JMeter endpoint is the local home page, with 50 loops per user, a 2-second ramp-up and 100 ms pacing for both configurations. Raw JTL files, JMeter HTML dashboards and dashboard screenshots are included. This short local measurement does not establish production capacity or performance of authenticated database operations.

The [public GitHub repository](https://github.com/theafrazkhan/taskledger-sqe) contains `main` and `testing/assignment-3`. [Pull request #1](https://github.com/theafrazkhan/taskledger-sqe/pull/1) submits the complete testing work for review. Afraz Khan's GitHub author association is verified; Shaheer Faisal and Ahmed's own contributions/review remain pending. The report records this status accurately.

## Setup on a normal local machine

Use Linux/macOS with Python 3.10+, Node.js 20+, Java 17+ and Google Chrome. A matching ChromeDriver must be installed or Selenium Manager must be able to download it. Install Python's venv support if `python3 -m venv` is unavailable. Run these commands in this directory:

```bash
bash scripts/setup.sh
source .venv/bin/activate
python -m flask --app app seed-demo
python app.py
```

Open http://127.0.0.1:5000. The optional demo account is `student@example.com` / `DemoPass123!`. You can also create your own account. Seeding is idempotent and never resets an existing account. Stop the server with Ctrl+C.

`setup.sh` installs the tested Python versions from `requirements-lock.txt`, JavaScript dependencies from `package-lock.json`, and Apache JMeter 5.6.3 into `tools/` if JMeter is not already available. The archive is verified against the official SHA-512 checksum. It needs internet access. `tools/` and all local databases are excluded from Git.

The database defaults to `instance/tasks.sqlite`. The optional `TASKLEDGER_DATABASE` environment variable selects another SQLite file. Set `TASKLEDGER_SECRET` to a random local secret if sessions should survive server restarts; the default is a fresh random key on every process start. Keep secrets out of Git. This prototype binds only to loopback and is intended for classroom use.

## Execute everything

Stop any existing server on port 5000, then run:

```bash
bash scripts/run_all.sh
```

The script runs the functional and path tests, starts its own Flask server using `instance/integration.sqlite`, executes Selenium and Newman, runs both JMeter configurations, captures the generated dashboards, builds the PDF, and stops only the server it started. A nonzero exit means a stage failed. The browser/API fixtures create unique disposable accounts. The integration database persists for inspection. Desktop Postman's separate UI run is documented in `evidence/postman/desktop/`; the shell runner does not repeat that desktop interaction.

To see the actual browser, run `HEADED=1 bash scripts/run_all.sh`. Optional `CHROME_BINARY` and `CHROMEDRIVER_PATH` variables select installed binaries. The six Selenium cases take PNG screenshots after execution. Existing evidence files are replaced by a fresh run; preserve evidence before rerunning if you need a historical comparison. JMeter JTLs are archived automatically before replacement.

## Run individual stages

Functional and white-box tests need no local server:

```bash
python -m tests.blackbox.run_cases
python -m tests.test_whitebox
```

For Selenium, Newman and JMeter, first start `python app.py` in another terminal:

```bash
npm run test:selenium
npm run test:postman
bash scripts/run_jmeter.sh
python scripts/build_report.py
```

Newman runs the exported Postman collection and saves JSON results. The separate Postman desktop run is also recorded with screenshots and captured runner text. For another desktop run, follow `docs/tool-execution.md`. The installed JMeter GUI can open `tests/jmeter/taskledger.jmx`; the load script uses JMeter's non-GUI engine and generates HTML dashboards.

## Assignment files

| Requirement | Files |
|---|---|
| Test scenarios and six techniques | `docs/test-design.md`, `tests/blackbox/cases.json` |
| CFG, complexity and independent paths | `docs/diagrams/deletion-cfg.svg`, `tests/test_whitebox.py`, PDF |
| Execution and defects | `evidence/blackbox/results.json`, `execution.csv`, `docs/defects.md` |
| Selenium JavaScript | `tests/selenium/taskledger.cjs`, `evidence/selenium/` |
| Postman collection and local environment | `tests/postman/TaskLedger.desktop-export.postman_collection.json` (exported from Postman), source collection/environment in the same directory, `evidence/postman/` |
| JMeter plan and results directory | `tests/jmeter/taskledger.jmx`, `evidence/jmeter/` |
| Collaboration steps and suggested work | `docs/collaboration.md`, `.github/pull_request_template.md` |
| Testing report and final summary | `reports/SE3002-Assignment-3-Testing-Report.pdf`, `docs/final-summary.md` |
| Observed tool versions and server log | `evidence/environment/` |

`python scripts/build_report.py` rebuilds the PDF and final summary from saved evidence. It does not execute tests. `python scripts/package_submission.py` creates a submission ZIP and Git bundle beside this project. Regenerate the report and package after new test runs or GitHub work.

## Presentation

The detailed presentation is available as an editable PowerPoint and a matching PDF:

- `reports/SE3002-Assignment-3-Presentation.pptx`
- `reports/SE3002-Assignment-3-Presentation.pdf`

It contains 58 slides with speaker notes, live application walkthrough captures, all six original Selenium screenshots, actual Postman desktop and JMeter captures, selected source code, commands, result tables, CFG/state diagrams, native performance charts and a complete 32-case appendix. The original 23-page testing report is in the same directory. `presentation/slide-index.json` records each slide's title, source references and notes.

The additional UI demonstration captures in `presentation/assets/` use a separate SQLite database. The original measured test-run artifacts remain in `evidence/`.

To rebuild the deck from the included evidence and captures:

```bash
npm install --prefix tools/presentation-builder pptxgenjs@4.0.1 --no-audit --no-fund
node scripts/build_presentation.cjs
libreoffice -env:UserInstallation=file:///tmp/taskledger-slides-libreoffice --headless --convert-to pdf --outdir reports reports/SE3002-Assignment-3-Presentation.pptx
```

The build uses Lato, Liberation Serif and DejaVu Sans Mono. The PDF preserves the rendered layout. LibreOffice is needed for the PDF conversion, while PowerPoint can open the PPTX directly.

## REST interface

| Method | Path | Expected successful response |
|---|---|---|
| GET | `/api/health` | 200, application identity |
| POST | `/api/register` | 201, public user fields |
| POST | `/api/login` | 200, public user fields and session cookie |
| POST | `/api/logout` | 200, signed-out message |
| GET | `/api/me` | 200, signed-in identity |
| GET | `/api/tasks?q=term&status=todo` | 200, current user's tasks and count |
| POST | `/api/tasks` | 201, new task; JSON title and optional priority |
| PATCH | `/api/tasks/<id>` | 200, updated task; JSON status only |
| DELETE | `/api/tasks/<id>` | 204, empty body; completed task only |

Errors have `{"error":"message"}` JSON bodies. A title must contain 3–80 characters after trimming; a password must contain 8–64 characters. Priority is low/medium/high. Lifecycle transitions are todo ↔ in_progress ↔ done. A deletion request for an existing task returns 401 without a session, 403 for another user, 409 for an unfinished task, or 204 for its completed owner. An unknown task ID returns 404. See the design document for full expectations and scope limits.

## GitHub submission

Repository: [theafrazkhan/taskledger-sqe](https://github.com/theafrazkhan/taskledger-sqe).

Complete assignment files: [testing/assignment-3](https://github.com/theafrazkhan/taskledger-sqe/tree/testing/assignment-3).

Feature-branch review: [Pull request #1](https://github.com/theafrazkhan/taskledger-sqe/pull/1), from `testing/assignment-3` into `main`.

`main` contains the application and setup README. The complete scripts, evidence, reports and presentation are on the testing branch while the PR is open. Follow `docs/collaboration.md` to complete each member's own contribution and review. `docs/submission.json` contains the verified links, and `evidence/github/publication.json` records the API verification.
