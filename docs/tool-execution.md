# Running the required software

The recorded run completed on 2 December 2026: six Selenium cases passed in visible Chrome; the 18-request collection passed all 37 assertions in Postman desktop and separately in Newman; Apache JMeter completed 250 samples at 5 users and 1,000 samples at 20 users, with no errors. The following steps describe how to repeat those runs.

These steps must be performed on the actual applications. Prepared files and startup errors are not successful executions. Capture screenshots only after the corresponding action has really run.

## Selenium WebDriver with JavaScript

1. Install dependencies with `npm install` and start `python app.py` in another terminal.
2. Run `HEADED=1 npm run test:selenium` to watch Chrome. Omit HEADED for headless mode.
3. The script navigates to the application, types in fields, clicks controls and checks results using explicit waits. It runs TC08, TC09, TC10, TC18, TC28 and TC29, including positive and negative cases.
4. Check `evidence/selenium/results.json` and the real `TCxx-pass.png` / `TCxx-fail.png` screenshots. A missing driver, failed fixture or startup error is a failed/blocked run, not a pass.

Browser setup uses a fresh disposable account per case. Fixture account creation happens through the REST API; login and the case-specific behavior happen in the browser. The browser variant of TC29 verifies workspace hiding and task persistence; the functional API variant additionally asserts unauthorized HTTP status codes.

## Postman desktop

1. Open Postman. Import `tests/postman/TaskLedger.postman_collection.json` and `tests/postman/local.postman_environment.json`.
2. Select the TaskLedger local environment with baseUrl=http://127.0.0.1:5000. The Flask server must be running locally. If using the web UI, select the desktop agent so it can reach loopback.
3. Run all 18 requests in order in the Collection Runner, one iteration. Keep the cookie jar enabled; login establishes a session used by subsequent requests. The first request resets the session. Every run generates a unique account email.
4. Inspect the request statuses and Tests tab. There are GET, POST, PATCH and DELETE requests, positive/negative cases, status assertions and selected field assertions.
5. Export/download the actual runner results if supported by your Postman version, and save them under `evidence/postman/desktop/`. Capture the actual runner summary and a negative request's test results. Do not substitute screenshots of an imported but unexecuted collection.
6. For reproducible command-line evidence, `npm run test:postman` runs the same collection through the official Newman runner and saves its JSON output. The PDF automatically reads that output. The recorded desktop run also has screenshots, visible runner text, and `runner-results.json` derived from its actual summary. The generator reads `evidence/postman/desktop/status.json`; update that file only from a completed observed desktop run.

The collection has 18 requests and 37 assertions: 18 status checks and 19 response checks. Response failures can stop later workflow steps from succeeding; inspect the earliest failed request. Using a fresh account makes reruns independent of existing task data. Test accounts remain in the local database; use a disposable integration database for repeated runs.

## Apache JMeter

1. Install Java, then run `bash scripts/install_jmeter.sh` if needed. This downloads the actual Apache JMeter distribution with its official checksum. Start the Flask server.
2. Optionally open JMeter and load `tests/jmeter/taskledger.jmx` to inspect the Thread Group, HTTP sampler, pacing timer and assertions. The endpoint is fixed to http://127.0.0.1:5000/.
3. Run `bash scripts/run_jmeter.sh`. The script runs a separate 10-request warm-up before each measurement, then 5 users and 20 users sequentially. Both measured runs use 50 loops per user, a 2-second ramp-up, a 100 ms timer, 5-second connection timeout and 10-second response timeout. Only the user count changes. It samples the HTML endpoint without fetching static assets.
4. The expected measured sample counts are 250 and 1,000. Verify the actual sample counts and errors in the JTL files, not just the process exit code. The assertions require status 200 and the text TaskLedger. Warm-up files are excluded from comparison.
5. Read `evidence/jmeter/comparison.md`, `comparison.json`, `users-5.jtl` and `users-20.jtl`. Open `dashboard-5/index.html` and `dashboard-20/index.html`; capture their actual statistics tables if screenshots are needed.
6. Record the machine used and avoid unrelated heavy workloads. Both client and server run on one local machine. This short comparison does not estimate production capacity. If the machine cannot handle the workload, document any reduction and apply the same non-user settings to both runs.

Average response time is the arithmetic mean of JMeter elapsed milliseconds. Throughput is sample count divided by the elapsed interval from the first sample start to the last sample end. Error rate is unsuccessful samples divided by total samples, multiplied by 100. A faster or slower result must be explained from the measured data; do not assume that more users necessarily worsens latency.

## Finish the evidence

Run `python scripts/build_report.py` after the real runs. Check each status and screenshot, add the verified GitHub URLs to `docs/submission.json`, and run `python scripts/package_submission.py`. Keep original logs/JTL files. The PDF should be submitted only after the pending requirements have been completed and the group has reviewed it.
