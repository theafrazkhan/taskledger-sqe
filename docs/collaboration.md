# Git and GitHub collaboration

Local history has a main branch for the initial Flask application and a testing/assignment-3 branch for testing artifacts. The configured local Git identity is used for local commits. This does not establish contributions by every group member or a GitHub pull request.

## Publish and open a real pull request

Create an empty GitHub repository named `taskledger-sqe` under the chosen group owner's account. Do not initialize it with another README. In this project directory, use the exact repository URL returned by GitHub:

```bash
git remote add origin YOUR_ACTUAL_REPOSITORY_URL
git push -u origin main
git push -u origin testing/assignment-3
```

Open a pull request from testing/assignment-3 into main. Explain the test design, observed results and pending runs using the provided template. Have another member review the changes and check the evidence before merging. Update `docs/submission.json` with the actual repository URL and PR URL. Publicly accessible repositories are convenient for grading; choose access according to the instructor's submission rules.

## Meaningful work by each member

Suggested division, still to be performed and reviewed by the group:

| Member | Suggested work | Evidence to commit |
|---|---|---|
| Afraz Khan | Review the application, requirements and functional test cases | Application changes or reviewed test improvements with run evidence |
| Shaheer Faisal | Run/review Selenium and Postman, investigate failures | Scripts if corrected, real screenshots, JSON runner results and notes |
| Ahmed | Run/review JMeter and check white-box/report calculations | Real JTLs, dashboards or relevant summaries, comparison and report corrections |

Each member should clone the repository, configure their own real Git name/email, create a branch, make a meaningful change based on work actually performed, commit, push and open a pull request. Avoid adding token text edits solely to manufacture a contribution. No member's commit, review or approval should be created by impersonating their identity.

Before submission, verify the GitHub Contributors/Commits view, at least one feature branch, a real pull request and review, setup instructions, and downloadable test artifacts. Record actual PR links in the PDF. Local branches and a draft PR description alone do not satisfy Task 7.
