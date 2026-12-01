/* Build an editable, evidence-based SE3002 presentation from the project files. */
const fs = require('node:fs');
const path = require('node:path');
const PptxGenJS = require('../tools/presentation-builder/node_modules/pptxgenjs');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'reports');
const assets = path.join(root, 'presentation/assets');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read(file));
const bb = json('evidence/blackbox/results.json');
const wb = json('evidence/whitebox/results.json');
const se = json('evidence/selenium/results.json');
const pm = json('evidence/postman/status.json');
const desktop = json('evidence/postman/desktop/status.json');
const nm = json('evidence/postman/newman-results.json');
const perf = json('evidence/jmeter/comparison.json');
const group = json('docs/submission.json');
const githubPublished=Boolean(group.repository_url);
const remainingMembers=group.members.filter(m=>!group.verified_member_contributions.includes(m.name)).map(m=>m.name);
const githubRemaining=githubPublished?'Remaining: '+remainingMembers.join(' and ')+' contributions/review.':'Remaining: GitHub repository, PR and member contributions.';
const env = json('evidence/environment/environment.json');
const collection = json('tests/postman/TaskLedger.postman_collection.json');
const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE';
pptx.author = group.members.map(m => m.name).join(', ');
pptx.subject = 'SE3002 Assignment 3: application, testing methods, actual software execution and evidence';
pptx.title = 'TaskLedger — Software Quality Engineering';
pptx.company = 'SE3002 Group Project';
pptx.lang = 'en-GB';
pptx.theme = {headFontFace:'Liberation Serif', bodyFontFace:'Lato', lang:'en-GB'};
const C = {paper:'F5F7F5', ink:'173B36', muted:'536D67', line:'CDD9D3', lime:'C9E67A', olive:'6C8D32', white:'FFFFFF', code:'102C27', red:'A12626'};
const W=13.333333, H=7.5;
const index=[];
function text(slide, content, x,y,w,h, size=20, opts={}) {
  slide.addText(String(content), {x,y,w,h,fontFace:'Lato',fontSize:size,color:C.ink,margin:0,breakLine:false,
    valign:'top',paraSpaceAfterPt:0,fit:'shrink',...opts});
}
function line(slide,x1,y1,x2,y2,color=C.line,width=1,arrow=false) {
  slide.addShape('line',{x:x1,y:y1,w:x2-x1,h:y2-y1,line:{color,width,...(arrow?{endArrowType:'triangle'}:{})}});
}
function rect(slide,x,y,w,h,fill=C.white,border=C.line) {
  slide.addShape('rect',{x,y,w,h,line:{color:border,width:.6},fill:{color:fill}});
}
function base(section,title,source='',notes='',subtitle='') {
  const s=pptx.addSlide();s.background={color:C.paper};
  const n=index.length+1;
  text(s,section.toUpperCase(),.48,.24,10,.22,10.5,{bold:true,charSpacing:1.8,color:C.muted});
  text(s,'TASKLEDGER / SE3002',10.55,.24,2.3,.22,9.5,{align:'right',color:C.muted});
  text(s,title,.48,.68,12.35,.69,32,{fontFace:'Liberation Serif',bold:false});
  if(subtitle) text(s,subtitle,.49,1.31,12.25,.32,14,{color:C.muted});
  line(s,.48,7.08,12.86,7.08);
  text(s,source,.49,7.18,11.8,.18,8.6,{color:C.muted});
  text(s,String(n).padStart(2,'0'),12.35,7.16,.48,.22,11,{align:'right',bold:true});
  const fullNotes=notes+'\n\nEvidence / source: '+source;
  s.addNotes(fullNotes);
  index.push({number:n,section,title,source,notes:fullNotes});
  return s;
}
function paragraph(s,content,x=.52,y=1.65,w=12.15,h=.72,size=21,opts={}) {text(s,content,x,y,w,h,size,opts);}
function points(s,items,x,y,w,step=.95,size=20) {
  items.forEach((item,i)=>{
    text(s,String(i+1).padStart(2,'0'),x,y+i*step,.35,.3,11,{bold:true,color:C.olive});
    text(s,item,x+.49,y-.02+i*step,w-.49,step-.13,size);
  });
}
function tag(s,content,x,y,w=2.0,fill=C.lime) {
  rect(s,x,y,w,.36,fill,fill);text(s,content,x+.1,y+.07,w-.2,.2,11,{bold:true});
}
function image(s,filename,x,y,w,h,caption='') {
  const file=filename.startsWith('/')?filename:path.join(root,filename);
  if(!fs.existsSync(file)) throw new Error('Missing slide image: '+file);
  const dimensions=require('../tools/presentation-builder/node_modules/image-size').imageSize(fs.readFileSync(file));
  const scale=Math.min(w/dimensions.width,h/dimensions.height);
  const iw=dimensions.width*scale,ih=dimensions.height*scale;
  s.addImage({path:file,x:x+(w-iw)/2,y:y+(h-ih)/2,w:iw,h:ih});
  if(caption)text(s,caption,x,y+h+.05,w,.3,11,{color:C.muted});
}
function photo(s,filename,x,y,w,h,caption='') {image(s,path.join(assets,filename),x,y,w,h,caption);}
function code(s,content,x,y,w,h,title='',size=15.3) {
  rect(s,x,y,w,h,C.code,C.code);
  if(title) {
    text(s,title,x+.18,y+.13,w-.36,.28,11,{color:C.lime,fontFace:'DejaVu Sans Mono'});
    line(s,x+.18,y+.49,x+w-.18,y+.49,'33574C',.7);
  }
  text(s,content,x+.18,y+(title?.65:.2),w-.36,h-(title?.83:.4),size,{
    fontFace:'DejaVu Sans Mono',color:'EFF5F0',lineSpacingMultiple:1.04,breakLine:false});
}
function command(s,content,x,y,w,h=.65) {
  rect(s,x,y,w,h,C.code,C.code);
  text(s,content,x+.15,y+.10,w-.30,h-.20,15.5,{fontFace:'DejaVu Sans Mono',color:'EFF5F0',lineSpacingMultiple:1.04});
}
function table(s,headers,rows,x=.5,y=1.67,widths=null,rowH=.55,size=16) {
  widths=widths||headers.map(()=>12.32/headers.length);
  const data=[
    headers.map(value=>({text:String(value),options:{bold:true,color:C.white,fill:{color:C.ink}}})),
    ...rows.map((row,i)=>row.map(value=>({text:String(value),options:{fill:{color:i%2===0?C.white:'EAF0EB'}}})))
  ];
  s.addTable(data,{x,y,w:widths.reduce((a,b)=>a+b,0),colW:widths,rowH,fontFace:'Lato',fontSize:size,
    color:C.ink,margin:[.075,.10,.065,.10],border:{type:'solid',pt:.35,color:C.line},autoPage:false,
    valign:'mid',bold:false,paraSpaceAfterPt:0});
}
function twoPhoto(section,title,left,right,labels,notes,source) {
  const s=base(section,title,source,notes);
  photo(s,left,.5,1.65,6.02,4.76,labels[0]);photo(s,right,6.8,1.65,6.02,4.76,labels[1]);return s;
}
function excerpt(file,start,end) {return read(file).split('\n').slice(start-1,end).join('\n');}
function box(s,label,x,y,w=2.1,h=.65,fill=C.white,size=18) {
  rect(s,x,y,w,h,fill,C.ink);text(s,label,x+.09,y+.12,w-.18,h-.18,size,{align:'center'});
}
function note(s,label,x,y,w=12.1) {text(s,label,x,y,w,.5,14,{color:C.muted});}

// Opening and application demonstration.
{
 const s=base('Assignment 3','', 'Recorded software runs: 2 December 2026 (Asia/Karachi)',
 'Introduce the project as a small local Flask/SQLite task manager. The presentation covers the actual application, derivation of test cases, source-level reasoning, real Selenium and Postman execution, and measured JMeter load. '+group.collaboration_status);
 s.background={color:C.ink};
 rect(s,0,0,W,H,C.ink,C.ink);
 text(s,'SE3002 · SOFTWARE QUALITY ENGINEERING',.7,.54,11,.3,13,{bold:true,color:C.lime,charSpacing:2.4});
 text(s,'TaskLedger.',.68,1.44,11,1.3,77,{fontFace:'Liberation Serif',color:C.white});
 text(s,'From application rules\nto tested behaviour.',.73,3.05,10,1.34,35,{fontFace:'Liberation Serif',color:C.white});
 line(s,.73,5.16,12.55,5.16,'6B8A79');
 group.members.forEach((m,i)=>{text(s,m.name,.75+i*4.08,5.53,3.6,.35,20,{color:C.white,bold:true});text(s,m.student_id,.75+i*4.08,6.02,3.6,.3,16,{color:C.lime});});
 text(s,'Assignment 3 / Detailed presentation with code, commands, results and screenshots',.75,6.86,11.7,.24,12,{color:'CDDED2'});
 index[0].title='TaskLedger — Software Quality Engineering';
}
{
 const s=base('Results at a glance','What actually ran','evidence/{blackbox,whitebox,selenium,postman,jmeter}/',
 'Each row refers to a different executed layer. Do not add the counts together as if all were the same kind of test. Thirty-two functional cases use Flask in process; six browser cases use JavaScript Selenium; the API collection has eighteen requests and thirty-seven assertions per run. Postman desktop and Newman are separate successful runs. The load samples are HTTP requests, not functional cases.');
 table(s,['Executed layer','Recorded result','Evidence'],[
  ['Functional cases',bb.passed+'/'+bb.total+' passed','Request / response JSON + CSV'],
  ['White-box basis paths','4 / 4 passed; V(G) = 4','Executed-line traces + unit log'],
  ['Selenium in visible Chrome','6 / 6 passed','Browser screenshots + JS runner log'],
  ['Postman desktop','18 requests · 37 assertions passed','Collection Runner screenshots + summary'],
  ['Newman','18 requests · 37 assertions passed','Full execution JSON + console output'],
  ['Apache JMeter','5 and 20 users · 0% errors','250 + 1,000 measured JTL samples']
 ],.5,1.72,[3.05,4.2,5.07],.66,17);
 note(s,'No application defect was detected within the executed scope. '+(githubPublished?'Public repository and PR are online; remaining member contributions need verification.':'GitHub collaboration remains pending.'),.53,6.52);
}
{
 const s=base('Assignment coverage','The eight required tasks','Assignment brief; docs/submission.json; docs/test-design.md',
 'Use this as the presentation roadmap. Marks are copied from the assignment brief, not a predicted grade. Tasks one through six and the testing summary have evidence. Task seven status: '+group.collaboration_status);
 table(s,['Task','Marks','Prepared / recorded work'],[
  ['1. Black-box testing','35','8 scenarios, 6 techniques, 32 designed and executed cases'],
  ['2. White-box testing','10','Selected function, CFG, complexity and 4 independent paths'],
  ['3. Execution and defects','10','Expected / actual results, pass/fail, defect assessment'],
  ['4. Selenium JavaScript','15','6 browser cases, waits, assertions, logs and captures'],
  ['5. Postman','10','18 requests across GET, POST, PATCH and DELETE'],
  ['6. JMeter','10','5/20 users, matched workload, measured comparison'],
  ['7. Git and GitHub','5',githubPublished?'Public repository + open PR; remaining member contributions pending':'Local branches/commits; hosted collaboration still pending'],
  ['8. Final summary','5','Results, scope, limitations and overall assessment']
 ],.5,1.65,[3.45,.85,8.02],.57,15.5);
}
{
 const s=base('Application','A small project with testable rules','app.py; templates/index.html; static/app.js',
 'Explain why a task manager is suitable: accounts expose valid and invalid credential classes; task titles have explicit boundaries; deletion combines conditions; status changes create a state machine; search and a full completion journey provide realistic scenarios.');
 points(s,['Register and sign in.','Create tasks and choose priority.','Search and filter saved tasks.','Start, complete, reopen or delete work.'],.54,1.85,3.65,1.02,20);
 photo(s,'ui-board.png',4.38,1.58,8.45,5.05,'Live application: separate presentation demonstration account.');
}
{
 const s=base('Application architecture','A browser, a Flask service and SQLite','app.py; static/app.js; requirements-lock.txt',
 'Browser actions call fetch against REST endpoints. Flask performs input checks, session checks, state validation and persistence. SQLite stores users and tasks with an owner foreign key. The diagram is an explanation of the actual code, not a distributed production deployment.');
 box(s,'HTML / CSS / JavaScript',.65,1.88,3.25,.86);
 box(s,'Flask routes + validation',5.03,1.88,3.25,.86,C.lime);
 box(s,'SQLite users + tasks',9.42,1.88,3.25,.86);
 line(s,3.91,2.31,5.0,2.31,C.ink,1.8,true);line(s,8.3,2.31,9.4,2.31,C.ink,1.8,true);
 table(s,['Operation','REST endpoint','Behaviour'],[
  ['Accounts','POST /api/register, /api/login','Public user fields; signed session cookie on login'],
  ['List / search','GET /api/tasks?q=…&status=…','Return only the signed-in user’s matching tasks'],
  ['Create','POST /api/tasks','Validate title/priority; create in todo state'],
  ['Update','PATCH /api/tasks/<id>','Allow only an approved status transition'],
  ['Delete','DELETE /api/tasks/<id>','Signed-in owner + completed task required']
 ],.64,3.26,[2.0,4.85,5.2],.59,15);
}
twoPhoto('Application walkthrough','Register, then sign in','ui-register.png','ui-login.png',
 ['Registration takes name, email and password.','Login establishes the session used by protected requests.'],
 'These are additional real UI captures taken for this presentation. The initial seven-character registration entry is used on the next slide to demonstrate validation. The accounts and email addresses are fictional local test data.',
 'presentation/assets/ui-captures.json; app.py:107–146');
{
 const s=base('Application walkthrough','Validation appears where the user works','presentation/assets/ui-register-negative.png; app.py:107–131',
 'The seven-character password belongs just below the accepted interval. The server returns a 400 JSON error; the UI displays the message. The front-end form uses novalidate so the application’s response can be observed directly. This is expected negative-case behaviour, not a defect.');
 photo(s,'ui-register-negative.png',.5,1.58,8.7,5.04);
 tag(s,'NEGATIVE CASE',9.52,1.94,2.55);
 points(s,['Input: 7 characters.','Allowed: 8–64.','Actual: 400 + validation message.'],9.48,2.62,3.35,1.04,19);
}
{
 const s=base('Application walkthrough','Create tasks with explicit boundaries','presentation/assets/ui-title-negative.png; tests/blackbox/cases.json: TC10–TC17',
 'Task creation trims outer whitespace and requires three to eighty Unicode code points. Priority must be low, medium or high. Here xx has length two, so the API rejects it and no task is inserted. Boundary tests later verify accepted values as well as rejections.');
 photo(s,'ui-title-negative.png',.5,1.57,8.7,5.03);
 paragraph(s,'A two-character title is rejected.',9.5,1.95,3.2,1.2,24,{fontFace:'Liberation Serif'});
 points(s,['3–80 characters after trimming.','low / medium / high priority.','No saved row on invalid input.'],9.46,3.37,3.4,.93,18.5);
}
twoPhoto('Application walkthrough','Start a task, then complete it','ui-in-progress.png','ui-done.png',
 ['To do → In progress','In progress → Done'],
 'The same submission task moves through the supported lifecycle. Counters are recalculated from saved tasks. A done task may be reopened or deleted; the application does not allow skipping directly from todo to done.',
 'presentation/assets/ui-captures.json; app.py:13–18, 180–194');
{
 const s=base('Application walkthrough','Search is literal and case-insensitive','presentation/assets/ui-search.png; evidence/selenium/TC18-pass.png',
 'The search input rEvIeW matches Review API collection. Search affects the visible task list; the summary counters remain totals for the entire account. The recorded Selenium case independently verified this behaviour on another disposable account.');
 photo(s,'ui-search.png',.5,1.6,9.25,5.04);
 points(s,['Query: rEvIeW','One matching title.','Total counters remain account-wide.'],10.0,2.0,2.8,1.2,18);
}
twoPhoto('Application walkthrough','Deletion obeys the completion rule','ui-delete-blocked.png','ui-deleted.png',
 ['Unfinished task: 409, task remains saved.','Completed task: 204, saved task removed.'],
 'The left capture is an intentional rejected deletion. The right capture is after successful deletion while the Done filter is selected: the visible list is empty, but two other tasks remain in the account. Explain the difference between filtered count and total count.',
 'presentation/assets/ui-captures.json; app.py:197–209');
// Black-box design.
{
 const s=base('Task 1 · Black-box design','Six techniques, chosen for suitable features','docs/test-design.md; tests/blackbox/cases.json',
 'Start from observable rules and derive inputs before execution. A technique is selected because it fits the feature. Equivalence classes fit formats and enumerations, boundaries fit lengths, a decision table fits deletion, transitions fit task status, journeys fit a full workflow, and error guessing probes likely mistakes.');
 table(s,['Technique','Selected feature','Derived cases'],[
  ['Equivalence partitioning','Email, credentials, priority, search, JSON title type','TC01–02, 08–09, 17–19, 31'],
  ['Boundary value analysis','Password length and trimmed task-title length','TC03–06, TC10–15'],
  ['Decision table','Authentication + ownership + completion for deletion','TC24–27'],
  ['State transition testing','todo ↔ in_progress ↔ done','TC20–23'],
  ['Scenario-based testing','Complete a task; sign out and return','TC28–29'],
  ['Error guessing','Duplicate email, whitespace, SQL-shaped input, broken JSON','TC07, 16, 30, 32']
 ],.5,1.72,[3.0,5.22,4.1],.69,16);
}
{
 const s=base('Task 1 · Scenarios','Eight observable test scenarios','docs/test-design.md — Scenarios and feature selection',
 'At least five scenarios were required. The project defines eight, separating the deletion decision from task transitions and distinguishing session behaviour from a full completion journey.');
 table(s,['ID','Scenario','Why test it?','Cases'],[
  ['S01','Register an account','Syntax, length and duplicate input','TC01–07'],
  ['S02','Authenticate','Valid credentials and rejection paths','TC08–09, 30'],
  ['S03','Create and validate tasks','Bounded title, allowed priority, malformed data','TC10–17, 31–32'],
  ['S04','Find a task','Matching and nonmatching search classes','TC18–19'],
  ['S05','Change task state','Forward, reverse and forbidden moves','TC20–23'],
  ['S06','Delete a task','Combined authentication/owner/state rules','TC24–27'],
  ['S07','Leave and restore a session','Protection after logout, data persistence','TC29'],
  ['S08','Finish a student’s task','End-to-end business journey','TC28']
 ],.5,1.67,[.65,3.0,5.7,2.97],.57,15.2);
}
{
 const s=base('Task 1 · Equivalence partitioning','Choose representatives from input classes','tests/blackbox/cases.json; docs/test-design.md — Equivalence partitioning',
 'The tested representative stands for an expected class of similar behaviour; it does not prove every value in the class. Valid partitions are sampled as well as invalid partitions.');
 table(s,['Input','Valid representative','Invalid representative','Expected'],[
  ['Email syntax','afraz.test@example.com','afraz.example.com','201 / 400'],
  ['Credentials','Registered email + correct password','Registered email + wrong password','200 / 401'],
  ['Priority','medium; high in full workflow','urgent','201 / 400'],
  ['Search','rEvIeW occurs in a title','unfindable is absent','1 result / 0 results'],
  ['JSON title type','A string, such as xxx','An array: [\"not\", \"text\"]','201 / 400']
 ],.5,1.77,[1.55,3.75,4.65,2.37],.8,16);
 note(s,'Invalid input must be rejected without creating a task or establishing an authenticated session.',.54,6.25);
}
{
 const s=base('Task 1 · Boundary value analysis','Task title: test both sides of each boundary','app.py:162–178; TC10–TC15',
 'The valid interval is inclusive: three through eighty after trimming. Six tests use min−1, min, min+1, max−1, max, max+1. Other inputs are held valid. Accepted cases assert exact saved title and todo status; rejected cases assert the list is still empty.');
 table(s,['Case','Title length','Position','Expected HTTP / saved count','Observed'],[
  ['TC10','2','min − 1','400 / 0 tasks','PASS'],
  ['TC11','3','minimum','201 / 1 task','PASS'],
  ['TC12','4','min + 1','201 / 1 task','PASS'],
  ['TC13','79','max − 1','201 / 1 task','PASS'],
  ['TC14','80','maximum','201 / 1 task','PASS'],
  ['TC15','81','max + 1','400 / 0 tasks','PASS']
 ],.65,1.77,[1.0,1.7,2.4,5.0,1.95],.62,17);
 command(s,'title = data["title"].strip()\nif not 3 <= len(title) <= 80: ...',.68,6.03,11.95,.72);
}
{
 const s=base('Task 1 · Boundary value analysis','Password: accepted and rejected edge values','TC03–TC06; app.py:122–123',
 'Four selected password boundaries are seven, eight, sixty-four and sixty-five characters. The accepted passwords are then used for login, which confirms they were usable credentials rather than just a successful registration status.');
 table(s,['Case','Characters','Expected registration','Additional check','Observed'],[
  ['TC03','7','400','Length error','PASS'],
  ['TC04','8','201','Login with same password → 200','PASS'],
  ['TC05','64','201','Login with same password → 200','PASS'],
  ['TC06','65','400','Length error','PASS']
 ],.65,1.85,[1.0,1.5,3.0,4.75,1.8],.77,18);
 paragraph(s,'Passwords are not trimmed. Title boundaries are evaluated after trimming.',.7,5.49,11.7,.8,23,{fontFace:'Liberation Serif'});
}
{
 const s=base('Task 1 · Decision table','Deletion is controlled by three conditions','TC24–TC27; app.deletion_error',
 'The table assumes the task ID exists. A dash is a don’t-care condition after an earlier failure. Anonymous deletion is rejected first, then a non-owner, then an owner of an unfinished task. The fourth rule permits deletion. An unknown ID is a separate 404 outcome outside this reduced table.');
 table(s,['Condition / outcome','R1','R2','R3','R4'],[
  ['Authenticated?','No','Yes','Yes','Yes'],
  ['Owns task?','—','No','Yes','Yes'],
  ['Task is done?','—','—','No','Yes'],
  ['HTTP response','401','403','409','204'],
  ['Remove saved row?','No','No','No','Yes'],
  ['Test case','TC24','TC25','TC26','TC27']
 ],.7,1.84,[4.2,1.85,1.85,1.85,1.85],.61,18);
 note(s,'All four derived cases passed. Rejected deletion cases also checked that the task remained saved.',.72,6.32);
}
{
 const s=base('Task 1 · State transitions','Test the lifecycle, not only individual buttons','app.py:13–18; TC20–TC23, TC27, TC29',
 'Four directed task-state transitions are allowed: todo to in_progress, in_progress to todo, in_progress to done, done to in_progress. Cases twenty, twenty-one and twenty-three cover every allowed directed move. Case twenty-two checks one forbidden jump. This is not exhaustive coverage of every invalid transition.');
 box(s,'To do',.85,2.45,2.5,.95);box(s,'In progress',5.4,2.45,2.5,.95,C.lime);box(s,'Done',9.95,2.45,2.5,.95);
 line(s,3.37,2.66,5.35,2.66,C.ink,1.8,true);line(s,5.35,3.18,3.37,3.18,C.ink,1.8,true);
 line(s,7.94,2.66,9.9,2.66,C.ink,1.8,true);line(s,9.9,3.18,7.94,3.18,C.ink,1.8,true);
 text(s,'Start · TC20',3.5,2.08,1.7,.28,15);text(s,'Return · TC23',3.45,3.48,1.9,.32,15);
 text(s,'Complete · TC21',8.0,2.08,1.95,.28,15);text(s,'Reopen · TC23',8.04,3.48,1.9,.32,15);
 box(s,'Deleted',9.95,5.07,2.5,.75);
 line(s,11.2,3.43,11.2,5.0,C.ink,1.5,true);
 text(s,'Owner deletes\nTC27',9.02,4.04,2.0,.6,16);
 paragraph(s,'Direct To do → Done: 409, and the saved status stays todo (TC22).',.85,5.04,7.45,1.05,24,{fontFace:'Liberation Serif'});
}
{
 const s=base('Task 1 · Scenario-based testing','Follow the student’s complete journey','TC28 and TC29; tests/blackbox/run_cases.py',
 'Case twenty-eight combines the features into a user journey and checks identity while searching, valid status changes, successful deletion and the final empty list. Case twenty-nine signs out, verifies protected GET and POST requests are rejected, signs in again and confirms the original task is still present.');
 const labels=['Register','Sign in','Create task','Find it','Start','Complete','Delete'];
 labels.forEach((label,i)=>{box(s,label,.58+i*1.82,2.1,1.55,.68,i===6?C.lime:C.white,16);if(i<6)line(s,2.15+i*1.82,2.44,2.35+i*1.82,2.44,C.ink,1.3,true);});
 tag(s,'TC28',.65,3.25,1.15);
 paragraph(s,'Create “Prepare SQE submission” with high priority; find it using SQE; finish and remove it.',2.08,3.24,10.3,.9,23);
 tag(s,'TC29',.65,4.74,1.15);
 paragraph(s,'Sign out → protected GET/POST return 401 → sign back in → saved task remains.',2.08,4.72,10.3,1.04,23);
}
{
 const s=base('Task 1 · Error guessing','Try mistakes that ordinary users and clients make','TC07, TC16, TC30, TC32; evidence/blackbox/results.json',
 'These inputs were chosen from likely implementation mistakes. Normalization should prevent duplicate addresses, trimming should prevent invisible titles, parameterized login should reject an injection-shaped email, and malformed JSON should receive a controlled client error. A single injection-shaped case is not a security audit.');
 table(s,['Case','Guessed error','Input / precondition','Expected and observed'],[
  ['TC07','Duplicate normalization','Second email has uppercase letters + spaces','409; duplicate account rejected'],
  ['TC16','Invisible task title','Whitespace-only title','400; no task inserted'],
  ['TC30','Authentication bypass attempt',"Email: ' OR 1=1 --",'401; protected task list also rejected'],
  ['TC32','Truncated request body','Content-Type JSON; body ends after title key','400; no task inserted']
 ],.5,1.87,[.8,2.7,4.8,4.02],.98,16.5);
}
// Execution and white-box reasoning.
{
 const s=base('Tasks 1 & 3 · Execution method','Run the real Flask application in process','tests/blackbox/run_cases.py:26–44, 176–210',
 'This runner invokes actual Flask routes, sessions, validation and SQLite persistence through Flask’s WSGI test client. It does not use a browser or a TCP server. Every case gets a new temporary database. Fixture requests are saved along with verification requests. This prevents state leaking across cases.');
 const source=read('tests/blackbox/run_cases.py');
 const recorder=source.slice(source.indexOf('    def send('),source.indexOf('    def register(')).trimEnd().split('\n').map(row=>row.startsWith('    ')?row.slice(4):row).join('\n');
 code(s,recorder,.52,1.7,8.1,3.98,'Actual request recorder / assertion helper',14.6);
 points(s,['Fresh SQLite database per case.','Expected status is asserted.','Actual JSON and statuses are saved.'],9.0,1.97,3.8,1.1,19);
 command(s,'.venv/bin/python -m tests.blackbox.run_cases',.55,6.03,12.2,.62);
}
{
 const s=base('Task 3 · Execution report','All 32 designed functional cases passed','evidence/blackbox/run.log; evidence/blackbox/execution.csv',
 'This is the actual saved runner output. Each case passes only if all its status, response-field and persistence assertions pass. The CSV stores input, expected result, actual HTTP observations and pass/fail. Full request bodies are available in results.json.');
 const recorded=read('evidence/blackbox/run.log').trim().split('\n').map(row=>row.startsWith('TC')?row.split(':')[0]:row);
 code(s,recorded.slice(0,16).join('\n'),.53,1.7,6.06,4.98,'Recorded IDs / statuses · first half',16.2);
 code(s,recorded.slice(16).join('\n'),6.82,1.7,5.99,4.98,'Recorded IDs / statuses · remaining',16.2);
}
{
 const s=base('Task 3 · An auditable example','TC22: reject a skipped state and verify persistence','evidence/blackbox/results.json — TC22',
 'Read the expected rule first: a new task is todo and cannot become done directly. Then follow the actual request record. The PATCH returns 409; the following GET returns the same task still in todo. This is stronger than checking only a response code.');
 const c=bb.cases.find(item=>item.id==='TC22');const requests=c.requests.slice(2);
 const patch=requests.find(r=>r.method==='PATCH'),get=requests[requests.length-1];
 const trace={input:patch.input,PATCH_status:patch.status,PATCH_response:patch.response,GET_status:get.status,
   saved_count:get.response.count,saved_task_status:get.response.tasks[0].status};
 code(s,JSON.stringify(trace,null,2),.53,1.72,8.18,4.94,'Selected actual request / response fields',16.7);
 points(s,['Given: a new todo task.','When: PATCH status = done.','Then: 409; saved state still todo.','Observed result: PASS.'],9.04,1.98,3.72,1.07,19);
}
{
 const s=base('Task 3 · Defects','No defect was found in the executed scope','docs/defects.md; evidence/selenium/TC09-pass.png',
 'Do not count a correct 400, 401, 403 or 409 response as a defect. The executed suites found no unexpected application behaviour. That is scoped evidence, not a statement that the application has no possible bugs. If a real defect is found later, record its reproduction steps, expected/actual behaviour, affected build and screenshot before fixing it.');
 image(s,'evidence/selenium/TC09-pass.png',.52,1.66,7.85,4.85,'Recorded negative login case: expected rejection.');
 points(s,['Correct rejection = passing negative test.','No product defect report was applicable.','Untested scope includes long load, recovery and concurrent updates.'],8.78,1.92,4.0,1.45,20);
}
{
 const s=base('Task 2 · White-box selection','Inspect the deletion guard in the actual source','app.py:21–29; evidence/whitebox/results.json',
 'The selected function contains three sequential decisions and early returns. It is small enough to draw and reason about completely. It directly corresponds to the deletion decision table. The editor screenshot is an actual source-file view; the editable text on this slide is the same function.');
 code(s,wb.source,.52,1.7,7.68,4.73,'app.deletion_error(actor_id, owner_id, status)',15.8);
 photo(s,'code-whitebox.png',8.45,1.73,4.35,3.67,'Actual VS Code source view.');
 text(s,'3 decisions\n4 independent paths',8.65,5.97,4.0,.75,23,{fontFace:'Liberation Serif'});
}
{
 const s=base('Task 2 · Control flow','CFG: nine nodes, eleven edges','docs/test-design.md — White-box selection; app.py:21–29',
 'The single exit is an abstract CFG node. Return branches join there. Count only the numbered nodes; line bends are not nodes. There is one connected component, so E−N+2 is eleven minus nine plus two, equal to four. Cross-check with the three decisions plus one.');
 const cx=3.3, rx=7.95;
 box(s,'1 · Entry',cx-1.0,1.67,2,.5,C.lime,16);
 const ys=[2.78,4.03,5.28], questions=['2 · actor is None?','4 · actor != owner?','6 · status != done?'];
 const returns=['3 · Return 401','5 · Return 403','7 · Return 409'];
 ys.forEach((y,i)=>{
  s.addShape('diamond',{x:cx-1.65,y:y-.38,w:3.3,h:.76,line:{color:C.ink,width:1},fill:{color:C.white}});
  text(s,questions[i],cx-1.42,y-.12,2.84,.29,16,{align:'center'});
  box(s,returns[i],rx-1.18,y-.3,2.36,.6,C.white,16);
  line(s,cx+1.69,y,rx-1.22,y,C.ink,1.15,true);text(s,'T',5.2,y-.27,.3,.22,12,{bold:true});
  if(i<2){line(s,cx,y+.4,cx,ys[i+1]-.43,C.ink,1.15,true);text(s,'F',cx+.12,y+.56,.3,.22,12,{bold:true});}
 });
 line(s,cx,2.19,cx,2.36,C.ink,1.15,true);
 box(s,'8 · Return None',cx-1.1,6.28,2.2,.5,C.lime,16);
 line(s,cx,5.69,cx,6.23,C.ink,1.15,true);text(s,'F',cx+.12,5.9,.3,.22,12,{bold:true});
 box(s,'9 · Exit',rx-1.0,6.28,2,.5,C.lime,16);line(s,cx+1.15,6.53,rx-1.04,6.53,C.ink,1.15,true);
 ys.forEach((y,i)=>{const channel=10.05+i*.28;line(s,rx+1.2,y,channel,y,C.ink,1);line(s,channel,y,channel,6.53,C.ink,1);line(s,channel,6.53,rx+1.04,6.53,C.ink,1,true);});
 text(s,'V(G)\n= E − N + 2P\n= 11 − 9 + 2\n= 4',10.95,2.44,1.88,2.56,23,{fontFace:'Liberation Serif'});
 text(s,'P = 1 connected\ncomponent',10.95,4.52,1.88,.54,13,{color:C.muted});
 text(s,'Cross-check:\n3 decisions + 1\n= 4',10.95,5.32,1.88,1.1,17,{bold:true});
}
{
 const s=base('Task 2 · Independent paths','Four basis paths cover every decision outcome','tests/test_whitebox.py; evidence/whitebox/results.json',
 'Each added path introduces a previously unused decision outcome. P1 returns at the authentication guard. P2 passes authentication but fails ownership. P3 is the owner but has an unfinished task. P4 passes all three guards and returns None. Coverage statements here apply to this function only.');
 table(s,['Path','Branch sequence','Input: actor, owner, status','Actual return','Lines executed'],wb.paths.map((p,i)=>[
  p.path,['T','F → T','F → F → T','F → F → F'][i],
  '('+p.input.map(v=>v===null?'None':String(v)).join(', ')+')',
  p.output===null?'None':p.output[1]+' / '+p.output[0],
  p.executed_lines.join(', ')
 ]),.5,1.86,[.65,2.15,3.05,4.24,2.23],.98,15.4);
 note(s,'Observed: 4 tests run, 0 failures, 0 errors. This is selected-function basis-path coverage.',.58,6.33);
}
{
 const s=base('Task 2 · Execute the path tests','Run unittest and save the actual line traces','tests/test_whitebox.py; evidence/whitebox/run.log',
 'The script uses unittest for expected-return assertions and a Python line tracer for the selected function. It records the actual executed source lines in results.json. The zero-second display in this tiny unit suite is unittest’s rounded duration, not a claim of zero computational cost.');
 command(s,'.venv/bin/python -m tests.test_whitebox',.54,1.8,12.23,.63);
 code(s,read('evidence/whitebox/run.log').trim(),.54,2.72,8.4,3.67,'Recorded unittest output',17);
 points(s,['4 assertions of basis-path results.','Source lines recorded per path.','Complexity cross-checked from the source.'],9.32,2.91,3.42,1.04,18.5);
}
// Selenium.
{
 const s=base('Task 4 · Selenium WebDriver','A real browser runs the selected cases','tests/selenium/taskledger.cjs; package-lock.json; evidence/selenium/results.json',
 'The required automation language is JavaScript. Node loads selenium-webdriver, builds a Chrome session and navigates to the local Flask app. Fixture registration uses the REST API; login and the case-specific interaction are performed in the browser. Recorded Chrome version is taken from WebDriver capabilities.');
 table(s,['Tool / setting','Recorded configuration'],[
  ['JavaScript runtime','Node '+env.tools.node.version_output],
  ['WebDriver package','selenium-webdriver '+env.packages['selenium-webdriver']],
  ['Actual browser','Chrome '+se.browser],
  ['Browser mode in saved run','Visible Chrome (HEADED=1)'],
  ['Timeout strategy','Explicit waits; implicit timeout = 0'],
  ['Result capture','Per-case PASS/FAIL log + PNG screenshot']
 ],.54,1.83,[3.6,8.65],.59,17);
 command(s,'HEADED=1 npm run test:selenium',.58,6.0,12.12,.64);
}
{
 const s=base('Task 4 · Waits and interactions','Wait for observable browser state','tests/selenium/taskledger.cjs — waitFor, element, fill and textIs',
 'Explain why a fixed sleep is weaker than waiting for the exact UI condition. elementLocated waits for existence, elementIsVisible waits for visibility, and textIs waits for the actual expected text. The row helper searches again after a re-render to avoid relying on stale elements.');
 const source=read('tests/selenium/taskledger.cjs');
 code(s,source.slice(source.indexOf('const waitFor'),source.indexOf('async function api')).trimEnd(),.55,1.76,7.75,4.82,'Actual explicit-wait helpers',15.7);
 points(s,['Locate the expected element.','Wait until it is visible.','Type / click through WebDriver.','Wait for the verified result.'],8.69,1.98,4.02,1.05,20);
}
{
 const s=base('Task 4 · Positive and negative cases','The script asserts both acceptance and rejection','tests/selenium/taskledger.cjs — TC08 and TC09 (selected case entries)',
 'The login-positive test verifies the personal workspace and sign-out control. The negative login test asserts the visible error message and that the workspace is hidden. The short-title test then checks both validation text and an empty task list. These are actual script excerpts, not pseudocode.');
 const source=read('tests/selenium/taskledger.cjs');
 code(s,source.slice(source.indexOf("['TC08'"),source.indexOf("['TC09'")).trimEnd(),.52,1.77,6.06,3.53,'Positive login · TC08',14.6);
 code(s,source.slice(source.indexOf("['TC09'"),source.indexOf("['TC10'")).trimEnd(),6.8,1.77,6.01,3.53,'Negative login · TC09',14.6);
 paragraph(s,'Verification checks the resulting state, not just whether a click completed.',.64,5.85,11.9,.8,25,{fontFace:'Liberation Serif'});
}
{
 const s=base('Task 4 · Recorded browser results','Six automated cases passed','evidence/selenium/results.json; evidence/selenium/TC10-pass.png',
 'The table is loaded from the saved WebDriver results. Screenshots are captured after the case executes. The negative title screenshot proves the expected validation state, while the JSON and log retain the case outcome. The browser variant of TC29 checks workspace hiding and persistence; the API case additionally checks unauthorized HTTP statuses.');
 table(s,['Case','Automated behaviour','Result'],se.cases.map(c=>[c.id,c.name,c.status]),.5,1.81,[.75,5.05,.9],.65,15.3);
 image(s,'evidence/selenium/TC10-pass.png',7.0,1.8,5.82,4.03,'Original saved Selenium screenshot.');
 note(s,'All six original captures are in the appendix.',7.04,6.45,5.74);
}
// Postman and Newman.
for(const start of [0,9]){
 const s=base('Task 5 · API request coverage','Four HTTP methods, positive and negative requests'+(start?' · continued':''),'tests/postman/TaskLedger.postman_collection.json; evidence/postman/newman-results.json',
 'These requests were executed in order. Login creates the cookie-based session for the protected requests. The first request resets any prior session. A unique account email makes repeated runs independent. Status assertions alone are supplemented by checks of selected JSON fields and the empty 204 body.');
 const executions=nm.run.executions.slice(start,start+9);
 table(s,['Request','Method','Actual status','Assertions'],executions.map(e=>[
  e.item.name,e.request.method,e.response.code,
  e.assertions.filter(a=>!a.error).length+'/'+e.assertions.length+' passed'
 ]),.5,1.68,[7.35,1.3,1.65,2.02],.49,15.3);
}
{
 const s=base('Task 5 · Postman desktop','Import the collection and run the full sequence','evidence/postman/desktop/runner-configuration.png; tests/postman/TaskLedger.desktop-export.postman_collection.json',
 'This is the actual Postman desktop Collection Runner configuration used before execution. All eighteen requests are selected; one iteration is used. The collection-level baseUrl already points to localhost, so the saved desktop run uses no separate selected environment. A local environment file is also supplied for reuse.');
 image(s,'evidence/postman/desktop/runner-configuration.png',.5,1.57,9.22,5.12);
 points(s,['18 requests selected.','1 iteration.','Local Flask server.','Cookie jar retains login.'],10.03,1.95,2.8,1.08,18.5);
}
{
 const s=base('Task 5 · Postman desktop results','37 passed · 0 failed · 0 skipped','evidence/postman/desktop/{status.json,runner-summary.png,runner-results.json}',
 'The screenshot is the actual desktop run, separate from Newman. The negative registration request receives 400 and both its status assertion and email-validation assertion pass. runner-results.json is explicitly derived from the captured desktop run-summary text. The Postman native collection export is included and was independently revalidated in Newman.');
 image(s,'evidence/postman/desktop/runner-summary.png',.5,1.56,9.45,5.14);
 text(s,'37',10.16,2.03,2.25,.97,60,{fontFace:'Liberation Serif'});
 text(s,'assertions passed',10.2,3.08,2.45,.66,22);
 text(s,'18 requests\n1 iteration\n0 failures',10.2,4.16,2.45,1.3,20,{color:C.muted});
}
{
 const s=base('Task 5 · Response assertions','Verify status codes and selected response fields','tests/postman/TaskLedger.postman_collection.json — requests 03, 08, 15',
 'Show the actual tests attached to requests. Register validates a numeric user identity and that the password hash is private. The negative title request checks the specific error field. DELETE checks the 204 response and an empty body. The collection contains thirty-seven assertions in total.');
 const scripts=[2,7,14].map(i=>collection.item[i].event.find(e=>e.listen==='test').script.exec.join('\n\n')
   .replace(/function \(\) \{ /g,'function () {\n  ').replace(/; /g,';\n  ').replace(/ \}\);/g,'\n});'));
 code(s,scripts[0],.53,1.76,6.05,4.97,'Register: identity / private fields',14.3);
 code(s,scripts[1],6.8,1.76,6.0,2.34,'Negative title: HTTP 400 + error',14.3);
 code(s,scripts[2],6.8,4.35,6.0,2.38,'DELETE: HTTP 204 + empty body',14.3);
}
{
 const s=base('Task 5 · Newman','Repeat the exported collection from the command line','evidence/postman/run.log; evidence/postman/newman-results.json; scripts/run_postman.cjs',
 'Newman is the command-line collection runner. The full JSON output saves each response, assertion and timing. In addition to the source collection run shown here, the collection exported by the desktop app was revalidated separately: eighteen requests and thirty-seven assertions passed again. That validation is saved under desktop-export-validation.');
 command(s,'npm run test:postman',.55,1.76,12.21,.62);
 const summaryLines=read('evidence/postman/run.log').trim().split('\n').filter(row=>/executed|iterations|assertions|total run duration|average response time|total data received/.test(row)||/│\s+requests\s+│/.test(row));
 code(s,summaryLines.join('\n'),.55,2.7,9.03,3.97,'Selected lines from the recorded Newman summary',16.3);
 points(s,['18 requests.','37 assertions.','0 failures.','Full JSON export.'],9.98,2.92,2.8,.84,19);
}
// JMeter.
{
 const s=base('Task 6 · Apache JMeter','The actual Thread Group configuration','presentation/assets/jmeter-gui-plan.png; tests/jmeter/taskledger.jmx',
 'This is a real JMeter GUI view of the saved plan, opened for the presentation. It is not a new load run. The threads parameter defaults to five; the CLI overrides it with five or twenty. Ramp defaults to two seconds, loops to fifty. The actual measurements were performed using JMeter’s non-GUI engine.');
 photo(s,'jmeter-gui-plan.png',.5,1.67,9.02,4.87);
 points(s,['Users: 5 or 20.','Ramp-up: 2 seconds.','50 loops per user.','100 ms pacing.'],9.89,1.98,2.9,1.09,19);
}
{
 const s=base('Task 6 · Matched workloads','Change users; keep the other settings consistent','scripts/run_jmeter.sh; tests/jmeter/taskledger.jmx',
 'The two invocations shown are the measured configurations after shell variables are resolved. The wrapper also performs a separate ten-sample warm-up before each run and excludes it from comparison. Only localhost is targeted. Expected counts are five times fifty and twenty times fifty.');
 code(s,'tools/apache-jmeter-5.6.3/bin/jmeter -n \\\n  -t tests/jmeter/taskledger.jmx \\\n  -Jthreads=5 -Jloops=50 -Jramp=2 \\\n  -l evidence/jmeter/users-5.jtl \\\n  -e -o evidence/jmeter/dashboard-5',.54,1.78,6.03,2.56,'Measured configuration A',15);
 code(s,'tools/apache-jmeter-5.6.3/bin/jmeter -n \\\n  -t tests/jmeter/taskledger.jmx \\\n  -Jthreads=20 -Jloops=50 -Jramp=2 \\\n  -l evidence/jmeter/users-20.jtl \\\n  -e -o evidence/jmeter/dashboard-20',6.8,1.78,6.0,2.56,'Measured configuration B',15);
 table(s,['Common setting','Value'],[
  ['Target','GET http://127.0.0.1:5000/'],
  ['Pacing / timeout','100 ms / connect 5 s / response 10 s'],
  ['Response assertions','HTTP 200; body contains TaskLedger']
 ],.63,4.78,[3.1,9.05],.5,16);
}
{
 const s=base('Task 6 · From samples to metrics','The comparison is calculated from real JTL rows','evidence/jmeter/users-{5,20}.jtl; scripts/summarize_jmeter.py',
 'The JTL is JMeter’s CSV sample output. Elapsed is the measured response time in milliseconds; success includes response-assertion outcomes. Throughput uses the interval from the first sample start to the last sample end. This matches the values in JMeter’s generated statistics.json. Warm-up rows are stored separately and excluded.');
 const lines=read('evidence/jmeter/users-5.jtl').split('\n'),headers=lines[0].split(',');
 const columns=['timeStamp','elapsed','responseCode','success','allThreads'];
 const raw=[columns.join(','),...lines.slice(1,5).map(row=>{const values=row.split(',');return columns.map(key=>values[headers.indexOf(key)]).join(',');})].join('\n');
 code(s,raw,.54,1.8,12.23,1.92,'Selected columns from the first four real JTL samples',14.7);
 table(s,['Metric','Calculation'],[
  ['Average response time','Sum of elapsed milliseconds ÷ measured sample count'],
  ['Throughput','Measured samples ÷ (last sample end − first sample start), in seconds'],
  ['Error rate','Unsuccessful samples ÷ measured samples × 100']
 ],.62,4.17,[3.1,9.02],.67,18);
}
for(const run of perf.runs){
 const s=base('Task 6 · Measured results','JMeter: '+run.users+' concurrent users','evidence/jmeter/dashboard-'+run.users+'/statistics.json; users-'+run.users+'.jtl',
 'This is the actual JMeter-generated HTML dashboard captured in Chrome. Read the Statistics table: sample count, failures, average elapsed response time and transactions per second. Its values match the raw JTL summary. This report covers the home-page endpoint, not a browser page with all static assets or authenticated database operations.');
 image(s,'evidence/jmeter/dashboard-'+run.users+'.png',.5,1.56,9.49,5.13);
 text(s,String(run.samples),10.2,1.89,2.42,.8,52,{fontFace:'Liberation Serif'});
 text(s,'measured requests',10.22,2.75,2.38,.58,20);
 text(s,run.average_ms+' ms\naverage',10.22,3.63,2.35,1.0,24);
 text(s,run.throughput_per_second+' /s\nthroughput',10.22,4.89,2.35,1.0,24);
 tag(s,'0% ERRORS',10.2,6.22,2.19);
}
{
 const s=base('Task 6 · Performance comparison','More throughput; little change in mean latency','evidence/jmeter/comparison.json; statistics.json for both JMeter runs',
 'Use separate axes and scales so the audience can compare each metric clearly. A larger throughput value is better, while lower latency is better. Both charts begin at zero. The numeric labels come from the recorded samples and are also listed in the supporting table. Error rate is zero for both configurations.');
 const opts={x:.55,y:2.06,w:5.93,h:3.68,catAxisLabelFontFace:'Lato',catAxisLabelFontSize:16,
  valAxisLabelFontFace:'Lato',valAxisLabelFontSize:13,showLegend:false,showValue:true,showTitle:false,
  chartColors:[C.ink,C.olive],showBorder:false,showCatName:false,showShadow:false,showCatName:false,
  valAxisMinVal:0,showCatName:false,dataLabelColor:C.ink,dataLabelFormatCode:'0.000',showCatName:false};
 text(s,'Average response time (ms)',.65,1.68,5.83,.35,21,{bold:true});
 s.addChart('bar',[{name:'Average ms',labels:['5 users','20 users'],values:perf.runs.map(r=>r.average_ms)}],{...opts,barDir:'col',valAxisMaxVal:4,valAxisMajorUnit:1});
 text(s,'Throughput (requests / second)',6.85,1.68,5.86,.35,21,{bold:true});
 s.addChart('bar',[{name:'Requests/s',labels:['5 users','20 users'],values:perf.runs.map(r=>r.throughput_per_second)}],{...opts,x:6.78,barDir:'col',valAxisMaxVal:160,valAxisMajorUnit:40});
 const ratio=perf.runs[1].throughput_per_second/perf.runs[0].throughput_per_second;
 text(s,'0% errors in both runs',.67,6.13,5.7,.48,23,{fontFace:'Liberation Serif'});
 text(s,ratio.toFixed(2)+'× throughput at 4× users',6.88,6.13,5.8,.48,23,{fontFace:'Liberation Serif'});
}
{
 const s=base('Task 6 · Interpretation and limits','A useful local comparison, with a bounded scope','evidence/environment/environment.json; evidence/jmeter/comparison.json',
 'The mean difference is 0.127 milliseconds, about 4.23 percent. Throughput rises about 3.81 times with four times the users. Fixed pacing and ramp-up shape the observed throughput. The short run does not identify a capacity limit or prove why the small latency change occurred. The endpoint renders HTML and does not exercise the database or login hashing under load.');
 const a=perf.runs[0],b=perf.runs[1];
 points(s,[
  'Mean latency: '+a.average_ms+' → '+b.average_ms+' ms; change '+(b.average_ms-a.average_ms).toFixed(3)+' ms ('+((b.average_ms/a.average_ms-1)*100).toFixed(2)+'%).',
  'Throughput: '+a.throughput_per_second+' → '+b.throughput_per_second+' requests/s; no failed samples.',
  'Same host runs both client and server: '+env.hardware.processor+'; '+env.hardware.logical_cpus+' logical CPUs; about 16 GB RAM.',
  'Short home-page workload. Longer runs, repetitions and authenticated CRUD load are separate future work.'
 ],.65,1.86,12.0,1.17,22);
}
// Collaboration, reports and reproduction.
{
 const s=base('Task 7 · Git and GitHub',githubPublished?'A public repository and a real feature-branch PR':'Local history exists; hosted collaboration is pending','docs/submission.json; evidence/github/publication.json; git log --all',
 'The app and setup README are on main. The testing/assignment-3 branch contains the complete test work, reports and slides, submitted through the linked pull request. '+group.collaboration_status+'. Verified contributors: '+group.verified_member_contributions.join(', ')+'. The PR remains open for real review; another member’s contribution or approval is not assumed.');
 code(s,'main\n  b2f7403  Flask application baseline\n\ntesting/assignment-3\n  509643a  Actual software test evidence\n  d0288f7  Detailed testing presentation',.55,1.8,7.25,2.6,'Selected commits preserved in project history',17);
 if(githubPublished){
  text(s,'Public repository',8.2,1.9,4.58,.36,19,{bold:true});
  text(s,group.repository_url.replace('github.com/','github.com/\n'),8.2,2.38,4.58,.78,16,{hyperlink:{url:group.repository_url}});
  text(s,'Pull request #1 · '+group.pull_request_state,8.2,3.35,4.58,.36,19,{bold:true});
  text(s,group.pull_request_urls[0].replace('github.com/','github.com/\n'),8.2,3.81,4.58,.78,16,{hyperlink:{url:group.pull_request_urls[0]}});
 }else points(s,['Publish the repository.','Open and review a feature-branch PR.','Verify each member’s own contribution.'],8.2,1.98,4.58,1.12,20);
 command(s,'git push -u origin main\ngit push -u origin testing/assignment-3',.6,5.01,12.1,.96);
 note(s,githubPublished?githubRemaining:'README and contribution workflow are prepared. No repository or PR URL is claimed in this deck.',.62,6.32);
}
{
 const s=base('Submission evidence','The report and artifacts are part of the same project','reports/SE3002-Assignment-3-Testing-Report.pdf; README.md; evidence/manifest.sha256',
 'The original twenty-three-page PDF is supplied alongside this presentation. The deck includes its methods, diagrams, test outcomes and actual software captures; the appendix gives all thirty-two functional cases. The supporting report retains fuller tables and request details.');
 photo(s,'report-cover.png',.52,1.59,3.36,5.0,'Original testing report (23 pages).');
 table(s,['Artifact','Location'],[
  ['Full testing PDF','reports/SE3002-Assignment-3-Testing-Report.pdf'],
  ['Selenium scripts + six captures','tests/selenium/; evidence/selenium/'],
  ['Native Postman collection export','tests/postman/TaskLedger.desktop-export.postman_collection.json'],
  ['Desktop / Newman results','evidence/postman/'],
  ['JMeter plan / JTL / dashboards','tests/jmeter/; evidence/jmeter/'],
  ['Complete request records','evidence/blackbox/results.json; execution.csv']
 ],4.2,1.86,[2.8,5.75],.64,14.5);
}
{
 const s=base('Reproduce the work','Commands to set up, run and rebuild the report','README.md; scripts/setup.sh; scripts/run_all.sh',
 'Run from the taskledger project root. setup creates a virtual environment and installs pinned Python and JavaScript dependencies plus JMeter. run_all starts its own local server, runs the suites, captures dashboards and rebuilds the PDF. For a live demonstration, start app.py separately; stop it before run_all to avoid a port conflict. Desktop Postman is a separate UI action and is not repeated by run_all.');
 code(s,'# First-time setup\nbash scripts/setup.sh\n\n# Complete automated execution\nHEADED=1 bash scripts/run_all.sh\n\n# Rebuild documents from saved results\n.venv/bin/python scripts/build_report.py\nnode scripts/build_presentation.cjs',.55,1.8,7.5,4.83,'From the project directory',17.3);
 points(s,['A running local server is needed for individual tool commands.','run_all starts and stops its own server.','Postman desktop run is recorded separately.'],8.5,2.05,4.22,1.45,20);
}
{
 const s=base('Task 8 · Final assessment','The tested behaviours matched the specification','docs/final-summary.md; all recorded evidence folders',
 'Summarize by evidence, not by a blanket guarantee. Functional rules, selected paths, browser journeys and API assertions passed. Both short local load configurations had zero failures and roughly three-millisecond means. The remaining collaboration requirement is explicit. Future work is additional scope rather than a hidden claim that all possible behaviour was tested.');
 text(s,'32 / 32',.68,1.84,4.2,.9,52,{fontFace:'Liberation Serif'});
 text(s,'functional cases passed',.72,2.81,4.25,.43,21);
 text(s,'6 / 6',.68,3.65,4.2,.9,52,{fontFace:'Liberation Serif'});
 text(s,'browser cases passed',.72,4.62,4.25,.43,21);
 points(s,['4 white-box paths passed.','37 Postman assertions passed in each runner.','JMeter: zero errors at 5 and 20 users.',githubRemaining],5.4,1.97,7.23,1.1,22);
 paragraph(s,'Quality conclusion: the exercised features work as specified; broader production-readiness claims need broader testing.',.74,6.03,11.9,.65,22,{fontFace:'Liberation Serif'});
}
// Appendix: all 32 test cases with expected and actual results.
const expectedShort=[
 '201; correct user fields; subsequent login 200','400; email syntax error','400; password length error',
 '201 registration; 200 login','201 registration; 200 login','400; password length error',
 '409; normalized duplicate email rejected','200 login/profile; same identity','401 login and profile',
 '400; no task inserted','201; exact title; todo; count 1','201; exact title; todo; count 1',
 '201; exact title; todo; count 1','201; exact title; todo; count 1','400; no task inserted',
 '400; whitespace title rejected','400; priority enum error','200; only matching title','200; empty list; count 0',
 '200; status in_progress','200 transitions; final done','409; saved status remains todo',
 'All four moves 200; final todo','401; owner’s task remains','403; owner’s task remains',
 '409; incomplete task remains','204; deleted task absent','Successful create/search/start/finish/delete; count 0',
 'Logout 200; protected GET/POST 401; task retained','401 login/list; no session',
 '400; title-type error; no saved task','400; controlled malformed-JSON error; no task'
];
const shortTechnique={'Equivalence Partitioning':'Equivalence','Boundary Value Analysis':'Boundary values','Decision Table Testing':'Decision table','State Transition Testing':'State transition','Scenario-Based Testing':'Scenario','Error Guessing':'Error guessing'};
for(let start=0;start<bb.cases.length;start+=6){
 const cases=bb.cases.slice(start,start+6);
 const s=base('Appendix · Full test register',cases[0].id+'–'+cases[cases.length-1].id+': inputs, expected and actual results',
 'tests/blackbox/cases.json; evidence/blackbox/{results.json,execution.csv}',
 cases.map(c=>c.id+' — '+c.name+'\nPreconditions: '+c.preconditions+'\nInput: '+c.input+'\nSteps: '+c.steps+'\nExpected: '+c.expected+'\nActual: '+c.actual).join('\n\n'));
 const rows=cases.map(c=>{
   const n=Number(c.id.slice(2));
   let r=c.requests;if(n>=10&&n!==30)r=r.slice(2);else if([8,9,30].includes(n))r=r.slice(1);
   return [c.id,shortTechnique[c.technique],c.input,expectedShort[n-1],r.map(v=>v.status).join(' / '),c.status];
 });
 table(s,['Case','Technique','Input / test data','Expected outcome','Actual HTTP sequence','Result'],rows,.5,1.72,[.8,1.55,3.05,3.6,2.4,.92],.75,13.5);
 if(cases.length<6){
   const response=bb.cases.find(c=>c.id==='TC32').requests.slice(-2).map(r=>r.method+' '+r.path+' → '+r.status+'\n'+JSON.stringify(r.response)).join('\n\n');
   code(s,response,.57,4.44,12.15,2.18,'TC32 · Actual malformed-request error and unchanged task list',15.8);
 }
}
for(const pair of [['TC08','TC09'],['TC10','TC18'],['TC28','TC29']]){
 const a=se.cases.find(c=>c.id===pair[0]),b=se.cases.find(c=>c.id===pair[1]);
 const s=base('Appendix · Original Selenium captures',pair.join(' and ')+': recorded browser screenshots',
 'evidence/selenium/'+a.screenshot+'; '+b.screenshot,
 'These are the original screenshots taken by the six-case JavaScript Selenium run, not the later presentation demonstration. '+a.id+': '+a.name+' — '+a.status+'. '+b.id+': '+b.name+' — '+b.status+'. The accompanying JSON and run.log record the assertions and outcomes.');
 image(s,'evidence/selenium/'+a.screenshot,.5,1.7,6.03,4.69,a.id+' · '+a.name);
 image(s,'evidence/selenium/'+b.screenshot,6.8,1.7,6.01,4.69,b.id+' · '+b.name);
}
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(root,'presentation/slide-index.json'),JSON.stringify({
  generated_at_utc:new Date().toISOString(),slides:index.length,application:'TaskLedger',
  testing_report:'reports/SE3002-Assignment-3-Testing-Report.pdf',
  note:'Original test-run evidence is read directly; extra UI captures are separate demonstrations.',
  content:index
},null,2)+'\n');
pptx.writeFile({fileName:path.join(out,'SE3002-Assignment-3-Presentation.pptx')}).then(()=>{
 console.log('Created '+index.length+' editable slides with speaker notes.');
 console.log(path.join(out,'SE3002-Assignment-3-Presentation.pptx'));
}).catch(error=>{console.error(error);process.exitCode=1;});
