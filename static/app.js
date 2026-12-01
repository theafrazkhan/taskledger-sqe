const $ = (id) => document.getElementById(id);
let mode = 'login';
let currentUser = null;
const labels = {todo: 'To do', in_progress: 'In progress', done: 'Done'};
const moves = {todo: ['in_progress'], in_progress: ['todo', 'done'], done: ['in_progress']};

async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, {...options, headers: {'Content-Type': 'application/json'}});
  const data = response.status === 204 ? {} : await response.json();
  if (!response.ok) {
    if (response.status === 401 && path !== '/login') showAuth();
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}
function message(id, text, error = false) {
  $(id).textContent = text;
  $(id).classList.toggle('error', error);
}
function showAuth() {
  currentUser = null;
  $('auth-view').hidden = false; $('workspace').hidden = true; $('logout').hidden = true;
}
async function showWorkspace(user) {
  currentUser = user;
  $('auth-view').hidden = true; $('workspace').hidden = false; $('logout').hidden = false;
  $('greeting').textContent = `${user.name.toUpperCase()}’S PERSONAL WORKSPACE`;
  await loadTasks();
}
for (const next of ['login', 'register']) {
  $(`${next}-tab`).addEventListener('click', () => {
    mode = next;
    for (const tab of ['login', 'register']) {
      $(`${tab}-tab`).classList.toggle('active', tab === mode);
      $(`${tab}-tab`).setAttribute('aria-pressed', String(tab === mode));
    }
    $('name-field').hidden = mode !== 'register'; $('password-help').hidden = mode !== 'register';
    $('auth-heading').textContent = mode === 'login' ? 'Welcome back.' : 'Make a little space.';
    $('auth-description').textContent = mode === 'login' ? 'Your next step is waiting for you.' : 'Create an account to start your ledger.';
    $('auth-submit').textContent = mode === 'login' ? 'Sign in' : 'Create account';
    $('password').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    message('auth-message', '');
  });
}
$('auth-form').addEventListener('submit', async (event) => {
  event.preventDefault(); $('auth-submit').disabled = true;
  try {
    const data = {email: $('email').value, password: $('password').value};
    if (mode === 'register') {
      await api('/register', {method: 'POST', body: JSON.stringify({...data, name: $('name').value})});
      $('login-tab').click(); message('auth-message', 'Account created. Sign in to continue.');
    } else {
      const result = await api('/login', {method: 'POST', body: JSON.stringify(data)});
      $('password').value = ''; message('workspace-message', ''); await showWorkspace(result.user);
    }
  } catch (error) { message('auth-message', error.message, true); }
  finally { $('auth-submit').disabled = false; }
});
$('logout').addEventListener('click', async () => {
  try { await api('/logout', {method: 'POST'}); showAuth(); message('auth-message', 'Signed out.'); }
  catch (error) { message('workspace-message', error.message, true); }
});
function node(tag, text, className) {
  const element = document.createElement(tag); element.textContent = text;
  if (className) element.className = className;
  return element;
}
async function taskAction(id, method, status) {
  try {
    await api(`/tasks/${id}`, {method, ...(status ? {body: JSON.stringify({status})} : {})});
    await loadTasks(); message('workspace-message', method === 'DELETE' ? 'Task deleted.' : `Task moved to ${labels[status]}.`);
  } catch (error) { message('workspace-message', error.message, true); }
}
async function loadTasks() {
  const params = new URLSearchParams({q: $('search').value, status: $('status-filter').value});
  const result = await api(`/tasks?${params}`);
  const all = params.get('q') || params.get('status') ? await api('/tasks') : result;
  $('total-count').textContent = all.count;
  $('active-count').textContent = all.tasks.filter((t) => t.status === 'in_progress').length;
  $('done-count').textContent = all.tasks.filter((t) => t.status === 'done').length;
  $('result-count').textContent = `${result.count} ${result.count === 1 ? 'task' : 'tasks'}`;
  $('task-list').replaceChildren();
  if (!result.count) {
    const empty = node('div', '', 'empty');
    empty.append(node('h3', all.count ? 'No matching tasks.' : 'A clear page. A fresh start.'), node('p', all.count ? 'Try another title or status.' : 'Add your first task to the ledger.'));
    $('task-list').append(empty);
  }
  for (const task of result.tasks) {
    const row = node('article', '', 'task-row'); row.dataset.taskId = task.id;
    const detail = node('div', ''); const title = node('h3', task.title, 'task-title');
    const meta = node('div', '', 'task-meta');
    meta.append(node('span', labels[task.status], 'status-label'), node('span', `${task.priority} priority`, `badge ${task.priority}`));
    detail.append(title, meta);
    const actions = node('div', '', 'task-actions');
    for (const status of moves[task.status]) {
      const button = node('button', status === 'in_progress' ? (task.status === 'done' ? 'Reopen' : 'Start task') : status === 'done' ? 'Mark done' : 'Move to To do', 'secondary');
      button.dataset.action = status;
      button.addEventListener('click', () => taskAction(task.id, 'PATCH', status)); actions.append(button);
    }
    const remove = node('button', 'Delete', 'delete'); remove.dataset.action = 'delete';
    remove.setAttribute('aria-label', `Delete ${task.title}`);
    remove.addEventListener('click', () => taskAction(task.id, 'DELETE')); actions.append(remove);
    row.append(detail, actions); $('task-list').append(row);
  }
}
$('task-form').addEventListener('submit', async (event) => {
  event.preventDefault(); $('add-task').disabled = true;
  try {
    await api('/tasks', {method: 'POST', body: JSON.stringify({title: $('title').value, priority: $('priority').value})});
    $('title').value = ''; $('search').value = ''; $('status-filter').value = '';
    await loadTasks(); message('workspace-message', 'Task added.');
  } catch (error) { message('workspace-message', error.message, true); }
  finally { $('add-task').disabled = false; }
});
$('search-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  try { await loadTasks(); message('workspace-message', ''); }
  catch (error) { message('workspace-message', error.message, true); }
});
$('status-filter').addEventListener('change', () => $('search-form').requestSubmit());
(async () => { try { const result = await api('/me'); await showWorkspace(result.user); } catch { showAuth(); } })();
