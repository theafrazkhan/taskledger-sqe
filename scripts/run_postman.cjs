/* Newman is Postman's collection runner; this does not claim a desktop GUI run. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'evidence/postman');
fs.mkdirSync(out, {recursive: true});
const statusPath = path.join(out, 'status.json');
function status(data) { fs.writeFileSync(statusPath, JSON.stringify({...data, recorded_at_utc: new Date().toISOString()}, null, 2) + '\n'); }
let newman;
try { newman = require('newman'); }
catch (error) { status({status: 'BLOCKED', runner: 'Postman collection via Newman', reason: error.message}); console.error(error.message); process.exit(1); }
newman.run({
  collection: path.join(root, 'tests/postman/TaskLedger.postman_collection.json'),
  environment: path.join(root, 'tests/postman/local.postman_environment.json'),
  reporters: ['cli', 'json'], timeoutRequest: 10000,
  reporter: {json: {export: path.join(out, 'newman-results.json')}}
}, (error, summary) => {
  const failures = summary?.run?.failures || [];
  status({status: error || failures.length ? 'FAIL' : 'PASS', runner: 'Postman collection via Newman',
    error: error?.message, statistics: summary?.run?.stats, failures});
  process.exitCode = error || failures.length ? 1 : 0;
});
