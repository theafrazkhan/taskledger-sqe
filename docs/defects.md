# Defects and execution limitations

No application defects were detected in the executed scope: 32 functional cases, four selected-function path tests, six Selenium browser cases, and the 18-request collection in both Postman desktop and Newman. All 37 collection assertions passed in each runner. Both JMeter configurations completed with zero failed samples. Expected validation errors in negative tests are passing outcomes.

No product-defect report or defect screenshot is applicable to these observations. The Selenium and Postman captures show successful negative-case handling, rather than unexpected application failures. The tests do not cover every input, concurrent task updates, production deployment, recovery, or long-running load.

The first attempt was blocked by local socket and download restrictions. Access was enabled on 2 December 2026, dependencies were installed, and the software runs completed. Initial download failures are preserved under `evidence/environment/initial-restrictions/`; current run logs and `environment.json` show the working environment. The earlier local Git commits retain the original blocked-run evidence.

If an actual defect is found, add a report with a unique ID, short title, affected build/commit, severity with a reason, environment, preconditions, exact input, numbered reproduction steps, expected result, actual result, reproducibility, linked test case, relevant screenshot/log, and status. Record the original failure before fixing it; rerun the failed case after the fix and keep both results. Do not report expected validation errors from negative tests as defects.
