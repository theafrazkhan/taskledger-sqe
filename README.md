# TaskLedger — SE3002 Assignment 3

A local Flask/SQLite task manager with registration, sign-in, task creation, search, status changes and completed-task deletion.

| Group member | Student ID |
|---|---|
| Afraz Khan | 23p3034 |
| Shaheer Faisal | 23P-3000 |
| Ahmed | 23p-0607 |

## Run the application

Use Python 3.10 or newer. From the project directory:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m flask --app app seed-demo
python app.py
```

Open http://127.0.0.1:5000. Optional local demo credentials: `student@example.com` / `DemoPass123!`.

## Testing work and presentation

The [testing/assignment-3 branch](https://github.com/theafrazkhan/taskledger-sqe/tree/testing/assignment-3) contains the complete assignment artifacts and detailed execution instructions. Its changes are submitted through a feature-branch pull request for review.

Recorded local results: 32/32 functional cases, 4/4 white-box paths, 6/6 Selenium browser cases, and 37 passing assertions across 18 requests in both Postman desktop and Newman. JMeter completed 250 samples at 5 users and 1,000 at 20 users, with zero errors.

- [Testing report PDF](https://github.com/theafrazkhan/taskledger-sqe/blob/testing/assignment-3/reports/SE3002-Assignment-3-Testing-Report.pdf)
- [58-slide presentation PDF](https://github.com/theafrazkhan/taskledger-sqe/blob/testing/assignment-3/reports/SE3002-Assignment-3-Presentation.pdf)
- [Editable PowerPoint](https://github.com/theafrazkhan/taskledger-sqe/blob/testing/assignment-3/reports/SE3002-Assignment-3-Presentation.pptx)
- [Detailed setup and test instructions](https://github.com/theafrazkhan/taskledger-sqe/blob/testing/assignment-3/README.md)

Meaningful contributions and review by every group member remain to be completed and verified. The repository does not claim contributions by members who have not yet committed their work.
