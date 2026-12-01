# Defects and execution limitations

No application defects were detected in the saved 32-case functional run or the four selected-function path tests. This statement is limited to those tests. Browser behavior, network integration, concurrency and performance remain unverified. No defect screenshots exist because no failing application behavior was captured in a browser.

The following are execution-environment blockers, not defects in TaskLedger:

| ID | Observation | Evidence | Effect |
|---|---|---|---|
| ENV01 | Creating a local TCP socket raises PermissionError: Operation not permitted | `evidence/environment/server.log`, `environment.json` | Flask cannot serve a browser or external tool in this workspace |
| ENV02 | npm/Apache download hosts could not be resolved | `evidence/environment/npm-install.log`, `jmeter-install.log` | Missing JavaScript runner packages and JMeter could not be installed |
| ENV03 | Selenium package, Newman package and JMeter executable absent | Individual runner startup logs and status JSON | No completed Selenium, Postman collection or JMeter load run |

If an actual defect is found, add a report with a unique ID, short title, affected build/commit, severity with a reason, environment, preconditions, exact input, numbered reproduction steps, expected result, actual result, reproducibility, linked test case, relevant screenshot/log, and status. Record the original failure before fixing it; rerun the failed case after the fix and keep both results. Do not report expected validation errors from negative tests as defects.
