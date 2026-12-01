/* Additional live UI photographs for the presentation; original test evidence is unchanged. */
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {Builder, By, until} = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'presentation/assets');
const captures = [];
let driver;
async function visible(id) {
  const element = await driver.wait(until.elementLocated(By.id(id)), 10000);
  await driver.wait(until.elementIsVisible(element), 10000);
  return element;
}
async function fill(id, text) { const element = await visible(id); await element.clear(); await element.sendKeys(text); }
async function text(id, expected) { await driver.wait(async () => (await driver.findElement(By.id(id)).getText()) === expected, 10000); }
async function row(title) {
  return driver.wait(async () => {
    for (const item of await driver.findElements(By.css('.task-row'))) {
      try { if ((await item.findElement(By.css('.task-title')).getText()) === title) return item; } catch {}
    }
    return false;
  }, 10000);
}
async function photo(filename, description) {
  await driver.executeScript('window.scrollTo(0,0)');
  await fs.writeFile(path.join(output, filename), await driver.takeScreenshot(), 'base64');
  captures.push({filename, description, captured_at_utc: new Date().toISOString()});
  console.log(`Captured: ${filename}`);
}
async function add(title, priority) {
  await fill('title', title);
  await driver.findElement(By.css(`#priority option[value="${priority}"]`)).click();
  await (await visible('add-task')).click(); await row(title);
  await driver.wait(until.elementIsEnabled(await visible('add-task')), 10000);
}
async function move(title, action, expected) {
  await (await row(title)).findElement(By.css(`[data-action="${action}"]`)).click();
  await driver.wait(async () => {
    try { return (await (await row(title)).findElement(By.css('.status-label')).getText()) === expected; } catch { return false; }
  }, 10000);
}
(async () => {
  try {
    await fs.mkdir(output, {recursive:true});
    const options = new chrome.Options().addArguments('--headless=new', '--window-size=1600,1150', '--disable-dev-shm-usage');
    driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
    await driver.get('http://127.0.0.1:5000');
    await visible('auth-submit'); await photo('ui-login.png', 'Live sign-in page before data entry.');
    await (await visible('register-tab')).click();
    const email = `presentation-${Date.now()}@example.com`;
    await fill('name', 'Afraz Khan'); await fill('email', email); await fill('password', '1234567');
    await photo('ui-register.png', 'Registration form with a fictional demonstration account; password field is masked.');
    await (await visible('auth-submit')).click(); await text('auth-message', 'Password must contain 8–64 characters');
    await photo('ui-register-negative.png', 'Actual rejection of the seven-character password boundary input.');
    await fill('password', 'SlidePass123!'); await (await visible('auth-submit')).click();
    await text('auth-message', 'Account created. Sign in to continue.');
    await (await visible('auth-submit')).click(); await visible('workspace'); await text('result-count', '0 tasks');
    await photo('ui-empty.png', 'Newly authenticated account with no tasks.');
    await add('Prepare SQE submission', 'high');
    await add('Review API collection', 'medium');
    await add('Organize project files', 'low'); await text('result-count', '3 tasks');
    await photo('ui-board.png', 'Three tasks created through the live form with different priority values.');
    await fill('title', 'xx'); await (await visible('add-task')).click(); await text('workspace-message', 'Title must contain 3–80 characters');
    await photo('ui-title-negative.png', 'Actual API validation message shown by the UI for a two-character title.');
    await fill('title', '');
    await (await row('Prepare SQE submission')).findElement(By.css('[data-action="delete"]')).click();
    await text('workspace-message', 'Complete the task before deleting it');
    await photo('ui-delete-blocked.png', 'An unfinished task is retained after its owner attempts deletion.');
    await move('Prepare SQE submission', 'in_progress', 'In progress');
    await photo('ui-in-progress.png', 'The submission task is in progress; the task counter reflects the update.');
    await move('Prepare SQE submission', 'done', 'Done'); await text('done-count', '1');
    await photo('ui-done.png', 'The same task is completed; it can now be deleted or reopened.');
    await fill('search', 'rEvIeW'); await driver.findElement(By.css('#search-form button')).click(); await text('result-count', '1 task');
    assert.equal(await driver.findElement(By.css('.task-title')).getText(), 'Review API collection');
    await photo('ui-search.png', 'Mixed-case search returns the matching Review API collection task.');
    await fill('search', ''); await driver.findElement(By.css('#status-filter option[value="done"]')).click();
    await text('result-count', '1 task');
    await driver.wait(async () => (await driver.findElement(By.css('.task-title')).getText()) === 'Prepare SQE submission', 10000);
    await photo('ui-filter.png', 'Done filter isolates the completed task while total counters include all three tasks.');
    await (await row('Prepare SQE submission')).findElement(By.css('[data-action="delete"]')).click();
    await text('result-count', '0 tasks'); await text('workspace-message', 'Task deleted.');
    await photo('ui-deleted.png', 'Completed task is deleted; the Done-filtered list is empty and the total drops to two.');
    await fs.writeFile(path.join(output, 'ui-captures.json'), JSON.stringify({
      purpose:'Additional presentation demonstrations on a separate SQLite database; not a replacement for the original recorded test runs.',
      target:'http://127.0.0.1:5000', browser:(await driver.getCapabilities()).get('browserVersion'), captures
    }, null, 2)+'\n');
  } finally { if (driver) await driver.quit(); }
})().catch(error => { console.error(error); process.exitCode=1; });
