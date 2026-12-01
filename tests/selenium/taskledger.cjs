/* Real Chrome/WebDriver tests. Requires a running Flask server and npm install.
 * Defaults to headless Chrome. Use HEADED=1 for a visible browser.
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'evidence/selenium');
fs.mkdirSync(out, {recursive: true});
const base = process.env.BASE_URL || 'http://127.0.0.1:5000';
const host = new URL(base).hostname;
if (!['127.0.0.1', 'localhost', '[::1]'].includes(host)) {
  throw new Error('This assignment runner accepts local targets only.');
}
const report = {started_at_utc: new Date().toISOString(), target: base,
  runner: 'JavaScript Selenium WebDriver / Chrome', status: 'STARTING', cases: []};
const save = () => fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(report, null, 2) + '\n');
let driver, By, until;
const waitFor = (condition) => driver.wait(condition, 10000);
async function element(id) {
  const item = await waitFor(until.elementLocated(By.id(id)));
  await waitFor(until.elementIsVisible(item));
  return item;
}
async function fill(id, value) { const el = await element(id); await el.clear(); await el.sendKeys(value); }
async function textIs(id, expected) {
  await waitFor(async () => (await driver.findElement(By.id(id)).getText()) === expected);
}
async function api(url, method, json) {
  const response = await fetch(`${base}/api${url}`, {
    method, headers: {'Content-Type': 'application/json'}, body: JSON.stringify(json)
  });
  const data = await response.json();
  assert.equal(response.status, 201, `Fixture ${url}: ${JSON.stringify(data)}`);
  return data;
}
async function fixture(index) {
  const email = `selenium-${Date.now()}-${index}@example.com`;
  const password = 'BrowserPass123!';
  await api('/register', 'POST', {name: 'Browser Student', email, password});
  await driver.manage().deleteAllCookies();
  await driver.get(base);
  await element('auth-submit');
  return {email, password};
}
async function login(account) {
  await fill('email', account.email); await fill('password', account.password);
  await (await element('auth-submit')).click();
  await element('workspace');
  await textIs('result-count', '0 tasks');
}
async function row(title) {
  return waitFor(async () => {
    for (const item of await driver.findElements(By.css('.task-row'))) {
      try { if ((await item.findElement(By.css('.task-title')).getText()) === title) return item; }
      catch { /* A re-render replaced a row; retry with a fresh lookup. */ }
    }
    return false;
  });
}
async function add(title) {
  await fill('title', title); await (await element('add-task')).click();
  await row(title); await waitFor(until.elementIsEnabled(await element('add-task')));
}
async function move(title, action, label) {
  await (await row(title)).findElement(By.css(`[data-action="${action}"]`)).click();
  await waitFor(async () => {
    try { return (await (await row(title)).findElement(By.css('.status-label')).getText()) === label; }
    catch { return false; }
  });
}
const cases = [
  ['TC08', 'Correct credentials open the workspace', async (account) => {
    await login(account);
    assert.equal(await (await element('greeting')).getText(), 'BROWSER STUDENT’S PERSONAL WORKSPACE');
    assert.equal(await (await element('logout')).isDisplayed(), true);
  }],
  ['TC09', 'Incorrect password leaves the user signed out', async (account) => {
    await fill('email', account.email); await fill('password', 'WrongPass123!');
    await (await element('auth-submit')).click();
    await textIs('auth-message', 'Email or password is incorrect');
    assert.equal(await driver.findElement(By.id('workspace')).isDisplayed(), false);
  }],
  ['TC10', 'Two-character task title is rejected', async (account) => {
    await login(account); await fill('title', 'xx'); await (await element('add-task')).click();
    await textIs('workspace-message', 'Title must contain 3–80 characters');
    await textIs('result-count', '0 tasks');
    assert.equal((await driver.findElements(By.css('.task-row'))).length, 0);
  }],
  ['TC18', 'Mixed-case search finds the matching task', async (account) => {
    await login(account); await add('Review API collection'); await add('Write report');
    await fill('search', 'rEvIeW'); await driver.findElement(By.css('#search-form button')).click();
    await textIs('result-count', '1 task');
    assert.equal(await driver.findElement(By.css('.task-title')).getText(), 'Review API collection');
  }],
  ['TC28', 'Create, find, start, complete and delete a task', async (account) => {
    await login(account); await driver.findElement(By.css('#priority option[value="high"]')).click();
    const title = 'Prepare SQE submission'; await add(title);
    await fill('search', 'SQE'); await driver.findElement(By.css('#search-form button')).click();
    await textIs('result-count', '1 task');
    await move(title, 'in_progress', 'In progress'); await move(title, 'done', 'Done');
    await (await row(title)).findElement(By.css('[data-action="delete"]')).click();
    await textIs('result-count', '0 tasks');
    assert.equal((await driver.findElements(By.css('.task-row'))).length, 0);
  }],
  ['TC29', 'Sign out hides the workspace; saved tasks survive', async (account) => {
    await login(account); await add('Review test scenarios'); await (await element('logout')).click();
    await textIs('auth-message', 'Signed out.');
    assert.equal(await driver.findElement(By.id('workspace')).isDisplayed(), false);
    await fill('email', account.email); await fill('password', account.password);
    await (await element('auth-submit')).click(); await element('workspace');
    await row('Review test scenarios'); await textIs('result-count', '1 task');
  }]
];
(async () => {
  try {
    const webdriver = require('selenium-webdriver');
    const chrome = require('selenium-webdriver/chrome');
    ({By, until} = webdriver);
    const options = new chrome.Options();
    if (process.env.HEADED !== '1') options.addArguments('--headless=new');
    options.addArguments('--window-size=1440,1000', '--disable-dev-shm-usage');
    if (process.env.CHROME_BINARY) options.setChromeBinaryPath(process.env.CHROME_BINARY);
    const builder = new webdriver.Builder().forBrowser('chrome').setChromeOptions(options);
    if (process.env.CHROMEDRIVER_PATH) builder.setChromeService(new chrome.ServiceBuilder(process.env.CHROMEDRIVER_PATH));
    driver = await builder.build();
    report.browser = (await driver.getCapabilities()).get('browserVersion');
    await driver.manage().setTimeouts({implicit: 0, pageLoad: 20000, script: 10000});
    for (const [id, name, run] of cases) {
      const result = {id, name, started_at_utc: new Date().toISOString()};
      try {
        const account = await fixture(id); await run(account);
        result.status = 'PASS';
      } catch (error) { result.status = 'FAIL'; result.error = error.stack; process.exitCode = 1; }
      try {
        const filename = `${id}-${result.status.toLowerCase()}.png`;
        fs.writeFileSync(path.join(out, filename), await driver.takeScreenshot(), 'base64');
        result.screenshot = filename;
      } catch (error) { result.screenshot_error = error.message; }
      report.cases.push(result); console.log(`${id} ${result.status}: ${name}`); save();
    }
    report.status = report.cases.every((item) => item.status === 'PASS') ? 'PASS' : 'FAIL';
  } catch (error) {
    report.status = 'BLOCKED'; report.reason = error.stack; process.exitCode = 1;
    console.error(`Selenium could not execute: ${error.message}`);
  } finally {
    if (driver) await driver.quit().catch(() => {});
    report.finished_at_utc = new Date().toISOString(); save();
  }
})();
