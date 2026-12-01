# Git and GitHub collaboration

## Published repository and pull request

- Public repository: https://github.com/theafrazkhan/taskledger-sqe
- Complete testing branch: https://github.com/theafrazkhan/taskledger-sqe/tree/testing/assignment-3
- Pull request #1: https://github.com/theafrazkhan/taskledger-sqe/pull/1

The main branch contains the Flask application and setup README. The testing/assignment-3 branch contains the test design, scripts, actual execution records, reports and presentation. PR #1 submits that work into main and remains open for review.

GitHub's API verified the repository visibility, branch names, PR author/state and Afraz Khan's commit association with theafrazkhan. See evidence/github/publication.json. Contributions or approvals by Shaheer Faisal and Ahmed have not yet been verified. Their remaining work is recorded in docs/submission.json and in the report.

After cloning the public repository, switch to the testing branch to access the complete assignment files:

```bash
git clone https://github.com/theafrazkhan/taskledger-sqe.git
cd taskledger-sqe
git switch testing/assignment-3
```

## Meaningful work by each member

Suggested division, still to be performed and reviewed by the group:

| Member | Suggested work | Evidence to commit |
|---|---|---|
| Afraz Khan | Review the application, requirements and functional test cases | Application changes or reviewed test improvements with run evidence |
| Shaheer Faisal | Run/review Selenium and Postman, investigate failures | Scripts if corrected, real screenshots, JSON runner results and notes |
| Ahmed | Run/review JMeter and check white-box/report calculations | Real JTLs, dashboards or relevant summaries, comparison and report corrections |

Each member should clone the repository, configure their own real Git name/email, create a branch, make a meaningful change based on work actually performed, commit, push and open a pull request. Avoid adding token text edits solely to manufacture a contribution. No member's commit, review or approval should be created by impersonating their identity.

Before submission, verify the GitHub Contributors/Commits view, at least one feature branch, a real pull request and review, setup instructions, and downloadable test artifacts. Record actual PR links in the PDF. Local branches and a draft PR description alone do not satisfy Task 7.
