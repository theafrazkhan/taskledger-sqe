"""Build diagrams and an evidence-driven PDF. This script never executes tests."""
import json
import re
import subprocess
from datetime import datetime, timezone
from html import escape
from pathlib import Path

from reportlab.graphics import renderSVG
from reportlab.graphics.shapes import Circle, Drawing, Line, Polygon, Rect, String
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    HRFlowable, Image, KeepTogether, PageBreak, Paragraph, Preformatted,
    SimpleDocTemplate, Spacer, Table, TableStyle,
)

ROOT = Path(__file__).resolve().parents[1]
INK = colors.HexColor("#173b36")
GREEN = colors.HexColor("#e9f0e9")
MUTED = colors.HexColor("#536d67")
LINE = colors.HexColor("#cdd9d3")
WIDTH = 174 * mm
FONT_DIR = Path("/usr/share/fonts/truetype/liberation2")
if not FONT_DIR.exists():
    FONT_DIR = Path("/usr/share/fonts/truetype/liberation")
for name, filename in [("Report", "LiberationSans-Regular.ttf"), ("ReportBold", "LiberationSans-Bold.ttf"),
                       ("ReportItalic", "LiberationSans-Italic.ttf"), ("ReportMono", "LiberationMono-Regular.ttf")]:
    if (FONT_DIR / filename).exists():
        pdfmetrics.registerFont(TTFont(name, str(FONT_DIR / filename)))
    else:
        raise SystemExit(f"Missing report font {FONT_DIR / filename}; install Liberation fonts or update FONT_DIR.")
pdfmetrics.registerFontFamily("Report", normal="Report", bold="ReportBold", italic="ReportItalic", boldItalic="ReportBold")
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name="ReportBody", fontName="Report", fontSize=9.5, leading=14, spaceAfter=7, textColor=INK))
styles.add(ParagraphStyle(name="ReportSmall", parent=styles["ReportBody"], fontSize=8, leading=11, spaceAfter=3))
styles.add(ParagraphStyle(name="ReportH1", fontName="ReportBold", fontSize=19, leading=24, spaceBefore=15, spaceAfter=10, textColor=INK, keepWithNext=True))
styles.add(ParagraphStyle(name="ReportH2", parent=styles["ReportH1"], fontSize=13, leading=18, spaceBefore=12, spaceAfter=7))
styles.add(ParagraphStyle(name="ReportTitle", fontName="ReportBold", fontSize=35, leading=40, textColor=INK, spaceAfter=20))
styles.add(ParagraphStyle(name="ReportCode", fontName="ReportMono", fontSize=8, leading=12, textColor=INK))


def load(relative, default=None):
    filename = ROOT / relative
    return json.loads(filename.read_text()) if filename.exists() else default


def markup(text):
    text = escape(str(text))
    text = re.sub(r"`([^`]+)`", r'<font name="ReportMono">\1</font>', text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", text)
    return text.replace("\n", "<br/>")


def para(text, small=False):
    return Paragraph(markup(text), styles["ReportSmall" if small else "ReportBody"])


def rich(text, small=False):
    return Paragraph(text, styles["ReportSmall" if small else "ReportBody"])


def heading(text, level=1):
    return Paragraph(escape(text), styles["ReportH1" if level == 1 else "ReportH2"])


def table(rows, widths=None):
    converted = [[cell if isinstance(cell, Paragraph) else para(cell, True) for cell in row] for row in rows]
    result = Table(converted, colWidths=widths or [WIDTH / len(rows[0])] * len(rows[0]), repeatRows=1, hAlign="LEFT")
    result.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), GREEN), ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEBELOW", (0, 0), (-1, 0), .8, INK), ("LINEBELOW", (0, 1), (-1, -1), .35, LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 7), ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))
    return result


def markdown(text):
    """Render the simple prose/tables used by this report's own design document."""
    result, lines, index = [], text.splitlines(), 0
    while index < len(lines):
        line = lines[index].strip()
        if not line:
            index += 1
        elif line.startswith("|"):
            rows = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                cells = [value.strip() for value in lines[index].strip().strip("|").split("|")]
                if not all(re.fullmatch(r":?-+:?", value.replace(" ", "")) for value in cells):
                    rows.append(cells)
                index += 1
            result += [table(rows), Spacer(1, 8)]
        elif line.startswith("#"):
            result.append(heading(line.lstrip("# "), 2))
            index += 1
        else:
            paragraph = []
            while index < len(lines) and lines[index].strip() and not lines[index].startswith(("#", "|")):
                paragraph.append(lines[index].strip()); index += 1
            result.append(para(" ".join(paragraph)))
    return result


def label(drawing, x, y, text, size=9, centered=True):
    drawing.add(String(x, y, text, fontName="Report", fontSize=size, fillColor=INK,
                       textAnchor="middle" if centered else "start"))


def arrow(drawing, x1, y1, x2, y2, text=None):
    import math
    drawing.add(Line(x1, y1, x2, y2, strokeColor=INK, strokeWidth=1))
    angle = math.atan2(y2-y1, x2-x1)
    points = [x2, y2]
    for delta in (.5, -.5):
        points += [x2-7*math.cos(angle+delta), y2-7*math.sin(angle+delta)]
    drawing.add(Polygon(points, fillColor=INK, strokeColor=INK))
    if text:
        label(drawing, (x1+x2)/2+12, (y1+y2)/2+5, text, 8)


def box(drawing, cx, cy, text, width=116, height=34):
    drawing.add(Rect(cx-width/2, cy-height/2, width, height, rx=5, fillColor=GREEN, strokeColor=INK))
    label(drawing, cx, cy-3, text)


def diamond(drawing, cx, cy, number, text):
    drawing.add(Polygon([cx,cy+28,cx+100,cy,cx,cy-28,cx-100,cy], fillColor=colors.white, strokeColor=INK))
    label(drawing, cx, cy+3, f"{number}: {text}", 8)


def cfg_diagram():
    d = Drawing(490, 490)
    box(d, 150, 462, "1: Entry", 84, 28)
    diamond(d, 150, 390, 2, "actor is None?")
    diamond(d, 150, 275, 4, "actor != owner?")
    diamond(d, 150, 160, 6, "status != done?")
    box(d, 390, 390, "3: Return 401")
    box(d, 390, 275, "5: Return 403")
    box(d, 390, 160, "7: Return 409")
    box(d, 150, 62, "8: Return None")
    box(d, 390, 62, "9: Exit", 84, 28)
    arrow(d, 150, 448, 150, 418)
    arrow(d, 150, 362, 150, 303, "F")
    arrow(d, 150, 247, 150, 188, "F")
    arrow(d, 150, 132, 150, 79, "F")
    arrow(d, 250, 390, 332, 390, "T")
    arrow(d, 250, 275, 332, 275, "T")
    arrow(d, 250, 160, 332, 160, "T")
    arrow(d, 208, 62, 348, 62)
    # Separate right-side return routes converge at the single exit node.
    d.add(Line(448,390,478,390,strokeColor=INK)); d.add(Line(478,390,478,62,strokeColor=INK)); arrow(d,478,62,432,62)
    d.add(Line(448,275,464,275,strokeColor=INK)); d.add(Line(464,275,464,90,strokeColor=INK)); arrow(d,464,90,420,72)
    arrow(d,390,143,390,76)
    return d


def state_diagram():
    d = Drawing(490, 190)
    d.add(Circle(16, 113, 5, fillColor=INK))
    box(d, 88, 113, "To do", 90)
    box(d, 246, 113, "In progress", 116)
    box(d, 410, 113, "Done", 90)
    arrow(d, 21, 113, 43, 113)
    arrow(d, 133, 123, 188, 123); label(d, 160, 140, "Start", 8)
    arrow(d, 188, 103, 133, 103); label(d, 160, 80, "Return", 8)
    arrow(d, 304, 123, 365, 123); label(d, 334, 140, "Complete", 8)
    arrow(d, 365, 103, 304, 103); label(d, 334, 80, "Reopen", 8)
    box(d, 410, 30, "Deleted", 90, 28); arrow(d, 410, 96, 410, 44)
    label(d, 353, 57, "Owner deletes", 8)
    label(d, 245, 177, "Direct To do / Done transitions are rejected (409).", 9)
    return d


def actual_text(case):
    requests = case["requests"]
    number = int(case["id"][2:])
    if number >= 10 and number != 30:
        requests = requests[2:]
    elif number in (8, 9, 30):
        requests = requests[1:]
    output = []
    for request in requests:
        body = request["response"]
        detail = "empty body"
        if isinstance(body, dict):
            if "error" in body:
                detail = body["error"]
            elif "task" in body:
                task = body["task"]
                detail = f"title length={len(task['title'])}; status={task['status']}; priority={task['priority']}"
            elif "tasks" in body:
                detail = f"count={body['count']}; " + "; ".join(f"{t['title'][:30]} [{t['status']}]" for t in body["tasks"])
            elif "user" in body:
                detail = "user.email=" + body["user"]["email"]
            elif "message" in body:
                detail = body["message"]
        output.append(f"{request['method']} {request['path']}: {request['status']}; {detail}")
    if case["status"] != "PASS":
        output.append(case["actual"])
    return "\n".join(output)


def footer(canvas, document):
    canvas.saveState(); canvas.setStrokeColor(LINE)
    canvas.line(18*mm, 15*mm, 192*mm, 15*mm)
    canvas.setFont("Report", 8); canvas.setFillColor(MUTED)
    canvas.drawString(18*mm, 10.5*mm, "SE3002 / TaskLedger / Assignment 3")
    canvas.drawRightString(192*mm, 10.5*mm, str(document.page))
    canvas.restoreState()


def main():
    metadata = load("docs/submission.json")
    catalog = load("tests/blackbox/cases.json", [])
    blackbox = load("evidence/blackbox/results.json", {"passed": 0, "total": 0, "cases": []})
    whitebox = load("evidence/whitebox/results.json", {})
    selenium = load("evidence/selenium/results.json", {"status": "NOT RUN", "cases": []})
    postman = load("evidence/postman/status.json", {"status": "NOT RUN"})
    jmeter = load("evidence/jmeter/status.json", {"status": "NOT RUN"})
    comparison = load("evidence/jmeter/comparison.json") if jmeter["status"] == "COMPLETED" else None
    external_complete = (selenium["status"] == "PASS" and len(selenium.get("cases", [])) >= 3
                         and postman["status"] == "PASS" and comparison is not None)
    collaboration_complete = bool(metadata["repository_url"] and metadata["pull_request_urls"]
                                  and len(metadata["verified_member_contributions"]) >= len(metadata["members"]))
    complete = (external_complete and collaboration_complete and blackbox["passed"] == len(catalog)
                and whitebox.get("tests_run") == 4 and not whitebox.get("failures") and not whitebox.get("errors"))
    environment = load("evidence/environment/environment.json", {})
    design = (ROOT / "docs/test-design.md").read_text()
    plan, wb_design = design.split("## White-box selection", 1)
    generated = datetime.now(timezone.utc).strftime("%d %B %Y, %H:%M UTC")
    (ROOT / "reports").mkdir(exist_ok=True)
    diagrams = ROOT / "docs/diagrams"
    diagrams.mkdir(exist_ok=True)
    cfg, states = cfg_diagram(), state_diagram()
    cfg.scale(.9, .9)
    cfg.width *= .9
    cfg.height *= .9
    renderSVG.drawToFile(cfg, str(diagrams / "deletion-cfg.svg"))
    renderSVG.drawToFile(states, str(diagrams / "task-states.svg"))
    summary = (f"Equivalence partitioning, boundary value analysis, decision tables, state transitions, scenario-based testing and error guessing were applied across eight scenarios and {len(catalog)} designed cases. "
               f"The recorded Flask test-client execution passed {blackbox['passed']}/{blackbox['total']} cases. "
               f"The selected deletion function has cyclomatic complexity 4; {whitebox.get('tests_run', 0)} basis-path tests ran with {whitebox.get('failures', 0)} failures and {whitebox.get('errors', 0)} errors. ")
    if blackbox["passed"] == blackbox["total"] and blackbox["total"]:
        summary += "No application defects were detected in that executed scope. "
    else:
        summary += "Investigate the recorded failed or unexecuted functional cases. "
    summary += (f"Selenium status: {selenium['status']}. Postman/Newman status: {postman['status']}. JMeter status: {jmeter['status']}. ")
    if jmeter["status"] != "COMPLETED":
        summary += "No measured load comparison is available. "
    if complete:
        summary += "The required testing and collaboration artifacts are recorded. The results assess this small classroom application and the measured local workload; they do not establish production readiness."
    else:
        summary += "The recorded results support the tested backend rules. Required external-tool and GitHub evidence must be completed and reviewed before a final overall quality assessment."
    (ROOT / "docs/final-summary.md").write_text("# Final testing summary\n\n" + summary + "\n\nThis summary reflects saved evidence, not completion of every assignment requirement.\n")
    story = [Spacer(1, 23*mm), para("SOFTWARE QUALITY ENGINEERING / SE3002"),
             Paragraph("TaskLedger<br/>Testing Report", styles["ReportTitle"]),
             heading("Assignment 3", 2), para("Testing report based on recorded execution evidence." if complete else "Working report — required external-tool runs and GitHub evidence remain to be completed."), Spacer(1, 7*mm),
             table([["Group member", "Student ID"], *[[member["name"], member["student_id"]] for member in metadata["members"]]], [WIDTH*.6, WIDTH*.4]),
             Spacer(1, 10*mm), para(f"Report generated: {generated}"),
             para("Application: local Flask/SQLite task manager with accounts, search, task creation, status updates and completed-task deletion."),
             para("Evidence is kept with the source code. Passing in-process tests are not browser, Postman or JMeter results."), PageBreak(),
             heading("Execution status and scope"), para("The report distinguishes designed tests, executed assertions and blocked tool runs. A negative test passes when the application rejects the input as specified. A missing executable or a failed server startup is an environment blocker, not a successful test."),
             table([["Area", "Recorded outcome", "Evidence"],
                    ["Functional cases", f"{blackbox['passed']}/{blackbox['total']} passed via Flask test client", "evidence/blackbox/results.json; execution.csv; run.log"],
                    ["Selected function", f"{whitebox.get('tests_run', 0)} path tests; {whitebox.get('failures', 0)} failures", "evidence/whitebox/results.json; run.log"],
                    ["Selenium", selenium["status"], "evidence/selenium/results.json; run.log"],
                    ["Postman / Newman", postman["status"], "evidence/postman/status.json; run.log"],
                    ["JMeter", jmeter["status"], "evidence/jmeter/status.json; run.log"],
                    ["GitHub", metadata["collaboration_status"], metadata["repository_url"] or "No verified repository URL yet"]], [WIDTH*.22, WIDTH*.36, WIDTH*.42]),
             heading("Observed environment", 2), para(f"Python {environment.get('python', 'not recorded')}; {environment.get('platform', 'platform not recorded')}. Packages: " + ", ".join(f"{key} {value}" for key,value in environment.get("packages", {}).items()) + "."),
             para("Local socket probe: " + json.dumps(environment.get("local_socket", {})))]
    if not environment.get("local_socket", {}).get("available", False):
        story.append(para("The Flask startup failed because socket creation is denied. Dependency downloads also failed. Browser, API-runner and load tests cannot reach a server in this workspace. See evidence/environment/server.log and the install logs. Browser captures and load measurements remain pending."))
    story += [PageBreak(), heading("Task 1 — Scenarios and black-box design")]
    story += markdown(plan[plan.index("## Application contract"):])
    story += [heading("Task state diagram", 2), states, heading("Test case specifications", 2),
              para("Each case starts with a separate temporary database. Common valid fixture data: name Afraz Test, email afraz.test@example.com, password StudyPass123!. A second account is used only for the ownership rejection. Inputs are fictional local test data.")]
    rows = [["Case", "Preconditions, procedure and expected result"]]
    for case in catalog:
        body = (f"<b>{escape(case['name'])}</b><br/>{escape(case['scenario'])} / {escape(case['technique'])}<br/>"
                f"<b>Preconditions:</b> {escape(case['preconditions'])}<br/><b>Input:</b> {escape(case['input'])}<br/>"
                f"<b>Steps:</b> {escape(case['steps'])}<br/><b>Expected:</b> {escape(case['expected'])}")
        rows.append([case["id"], rich(body, True)])
    story += [table(rows, [WIDTH*.12, WIDTH*.88]), PageBreak(), heading("Task 2 — Basic white-box testing")]
    story += markdown(wb_design)
    story += [heading("Selected source function", 2), Preformatted(whitebox.get("source", "Source execution not recorded"), styles["ReportCode"]),
              heading("Control flow graph", 2), cfg,
              para("The right-hand return routes converge on node 9. Line bends are drawing geometry, not additional CFG nodes."),
              heading("Recorded basis-path execution", 2)]
    path_rows = [["Path", "Input", "Actual return", "Executed source lines"]]
    for path in whitebox.get("paths", []):
        path_rows.append([path["path"], str(path["input"]), str(path["output"]), str(path["executed_lines"])])
    story += [table(path_rows, [WIDTH*.1, WIDTH*.27, WIDTH*.4, WIDTH*.23]), para("All four paths cover every true/false outcome of the three decisions in this function. This does not measure whole-application coverage."),
              PageBreak(), heading("Task 3 — Test execution and defects"),
              para("Method: invoke actual Flask routing, validation, sessions and SQLite operations through its in-process WSGI test client. This bypasses TCP and a browser. Every response is real application output. Tests check HTTP statuses, selected fields and task persistence as specified. All fixture and verification requests, including full inputs and outputs, are preserved in results.json; execution.csv provides the same request observations in tabular form."),
              para(f"Recorded outcome: {blackbox['passed']}/{blackbox['total']} passed. The following actual results are derived from saved request records; expected results and input data appear in Task 1 and in execution.csv.")]
    execution_rows = [["Case", "Actual observed HTTP results", "Status"]]
    for case in blackbox["cases"]:
        execution_rows.append([case["id"], actual_text(case), case["status"]])
    story += [table(execution_rows, [WIDTH*.1, WIDTH*.8, WIDTH*.1]), heading("Defect reporting", 2)]
    failures = [case for case in blackbox["cases"] if case["status"] != "PASS"]
    if failures:
        for failure in failures:
            story += [heading(f"Failure: {failure['id']}", 2), para(failure["steps"]), para("Expected: " + failure["expected"]), para("Actual: " + failure["actual"])]
    else:
        story.append(para("No application defect was detected in these executed cases. Expected validation failures (400/401/403/409) are passing negative tests. No defect screenshot was captured. Environment blockers are documented separately in docs/defects.md and are not counted as product defects."))
    story += [PageBreak(), heading("Task 4 — Selenium WebDriver with JavaScript"),
              para("Source: tests/selenium/taskledger.cjs. Six cases: TC08 correct login, TC09 incorrect login, TC10 short title, TC18 mixed-case search, TC28 complete workflow, TC29 sign out and return. Fixture registration uses the API; the tested actions use Chrome through Selenium. The script uses explicit element/visibility/text waits, positive and negative assertions, per-case logging and real PNG screenshots after execution."),
              para(f"Recorded status: {selenium['status']}. Cases actually recorded: {len(selenium.get('cases', []))}."),
              para(selenium.get("reason", "See the recorded per-case results.")),
              para("Run: npm install; start python app.py in another terminal; run HEADED=1 npm run test:selenium. Rebuild this report after the run.")]
    for case in selenium.get("cases", []):
        story.append(para(f"{case['id']}: {case['status']} — {case['name']}"))
        if case.get("error"):
            story.append(para(case["error"], True))
        screenshot = ROOT / "evidence/selenium" / case.get("screenshot", "missing")
        if screenshot.is_file():
            image = Image(str(screenshot)); factor = min(WIDTH/image.imageWidth, 100*mm/image.imageHeight)
            image.drawWidth = image.imageWidth*factor; image.drawHeight = image.imageHeight*factor
            story += [image, para(f"Actual Selenium capture: {screenshot.name}", True)]
    story += [heading("Task 5 — Postman API testing"),
              para("The exported v2.1 collection contains 18 ordered requests using GET, POST, PATCH and DELETE. It includes invalid email/password/title inputs, forbidden transitions, rejected deletion and access after logout. All requests assert status codes; selected response fields and the empty 204 body are also checked (37 assertions in total). A unique account and a session cookie isolate the workflow."),
              para("Collection: tests/postman/TaskLedger.postman_collection.json. Environment: tests/postman/local.postman_environment.json."),
              para(f"Recorded Newman status: {postman['status']}. " + postman.get("reason", postman.get("error", "See saved runner statistics.")))]
    if postman.get("statistics"):
        story.append(para("Actual runner statistics: " + json.dumps(postman["statistics"])))
    story += [para("A Newman run is a real command-line execution of the Postman collection, not a desktop GUI run. Desktop Postman execution is not evidenced here. Import both JSON files, run the collection in order using the local environment and cookie jar, and save the actual runner results/screenshots. See docs/tool-execution.md."),
              heading("Task 6 — Apache JMeter performance testing"),
              para("Plan: tests/jmeter/taskledger.jmx. Target: GET http://127.0.0.1:5000/ (the local HTML endpoint). Both runs keep 50 iterations per user, a 2-second ramp-up, a 100 ms constant timer, keep-alive, connection/response timeouts and response assertions identical. Only concurrency changes: 5 versus 20 users. Each measured run has a separate, excluded 10-sample warm-up. Expected measured counts are 250 and 1,000."),
              para(f"Recorded status: {jmeter['status']}. {jmeter.get('reason', '')}")]
    if comparison:
        rows = [["Users", "Samples", "Average ms", "Requests/s", "Error %"]]
        for run in comparison["runs"]:
            rows.append([str(run[key]) for key in ("users", "samples", "average_ms", "throughput_per_second", "error_rate_percent")])
        story += [table(rows), *markdown((ROOT / "evidence/jmeter/comparison.md").read_text())]
    else:
        story += [table([["Users", "Average response time", "Throughput", "Error rate"], ["5", "Not measured", "Not measured", "Not measured"], ["20", "Not measured", "Not measured", "Not measured"]]),
                  para("No performance trend can be inferred without measured JTL samples. The XML plan being well-formed does not establish that JMeter has loaded or executed it.")]
    story += [para("Metrics: mean elapsed sample time (ms); samples divided by first-start-to-last-end duration (requests/s); unsuccessful samples divided by total samples (%). A short single-machine run measures this setup only. Repetition, stable hardware and additional workloads would be needed for broader capacity conclusions."),
              heading("Task 7 — Git and GitHub collaboration"),
              para("A real local repository has main and testing/assignment-3 branches. The application baseline and testing artifacts have separate commits. Local commits alone do not demonstrate the required GitHub collaboration."),
              para("Repository: " + (metadata["repository_url"] or "Pending publication")),
              para("Pull requests: " + (", ".join(metadata["pull_request_urls"]) or "Pending")),
              para("Verified member contributions: " + (", ".join(metadata["verified_member_contributions"]) or "Not yet verified on GitHub")),
              para("Each member must make their own meaningful contribution and review an actual feature-branch pull request. docs/collaboration.md provides the workflow. Add verified links to docs/submission.json and regenerate this report."),
              heading("Task 8 — Final testing summary"), para(summary),
              heading("Evidence and submission checklist", 2),
              para("Included: application source, test design, diagrams, 32 functional case specifications and real request records, four white-box path results, six Selenium case scripts, Postman collection/environment, JMeter plan, runner startup logs, report generator, README and collaboration guide."),
              para("Review every recorded result and the linked GitHub history before submission." if complete else "Still required for a complete submission: successful real browser automation with screenshots/logs; executed Postman requests and results; actual JMeter JTLs and a measured comparison; GitHub repository/PR links and verified contributions from every member. Regenerate the PDF and ZIP after completing them.")]
    filename = ROOT / "reports/SE3002-Assignment-3-Testing-Report.pdf"
    doc = SimpleDocTemplate(str(filename), pagesize=(210*mm, 297*mm), rightMargin=18*mm, leftMargin=18*mm,
                            topMargin=18*mm, bottomMargin=22*mm,
                            title="SE3002 Assignment 3 — TaskLedger Testing Report",
                            author=", ".join(member["name"] for member in metadata["members"]))
    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    print(f"Generated {filename}")
    print("Generated two SVG diagrams and docs/final-summary.md from recorded evidence.")


if __name__ == "__main__":
    main()
