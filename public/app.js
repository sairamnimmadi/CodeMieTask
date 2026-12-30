const form = document.getElementById('add-form');
const input = document.getElementById('title');
const list = document.getElementById('list');
const empty = document.getElementById('empty');
const errorBox = document.getElementById('error');
const counter = document.getElementById('count');
const clearButton = document.getElementById('clear-completed');
const filterButtons = document.querySelectorAll('#filters button[data-filter]');

let todos = [];
let filter = 'all';

async function api(path, method = 'GET', body) {
  const res = await fetch(`/api/todos${path}`, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.error || 'request failed');
    err.status = res.status;
    throw err;
  }
  return res.status === 204 ? null : res.json();
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

async function refresh() {
  todos = await api('');
  render();
}

async function run(action) {
  errorBox.hidden = true;
  try {
    await action();
    await refresh();
  } catch (err) {
    showError(err.message);
  }
}

function render() {
  const visible = TodoLogic.filterTodos(todos, filter);
  list.replaceChildren(...visible.map(renderItem));
  empty.textContent = TodoLogic.emptyMessage(filter);
  empty.hidden = visible.length > 0;
  // The count and the Clear completed button always use the full list, not the filtered one.
  counter.textContent = TodoLogic.itemsLeftLabel(TodoLogic.countActive(todos));
  clearButton.disabled = TodoLogic.countCompleted(todos) === 0;
  filterButtons.forEach((button) =>
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
}

function renderItem(todo) {
  const item = document.createElement('li');
  item.classList.toggle('done', todo.completed);

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = todo.completed;
  checkbox.addEventListener('change', () =>
    run(() => api(`/${todo.id}`, 'PATCH', { completed: checkbox.checked })));

  const label = document.createElement('label');
  const text = document.createElement('span');
  text.textContent = todo.title;
  label.append(checkbox, text);

  const remove = document.createElement('button');
  remove.textContent = 'Delete';
  remove.setAttribute('aria-label', `Delete ${todo.title}`);
  remove.addEventListener('click', () => run(() => api(`/${todo.id}`, 'DELETE')));

  item.append(label, remove);
  return item;
}

async function clearCompleted() {
  const count = TodoLogic.countCompleted(todos);
  if (count === 0) return;
  const noun = count === 1 ? 'task' : 'tasks';
  if (!window.confirm(`Delete ${count} completed ${noun}?`)) return;

  errorBox.hidden = true;
  try {
    const result = await TodoLogic.clearCompleted(todos, (id) => api(`/${id}`, 'DELETE'));
    // Always reload so the screen matches stored data, even after a partial failure.
    await refresh();
    if (result.failed > 0) {
      showError(`${result.failed} of ${result.total} could not be deleted.`);
    }
  } catch (err) {
    showError(err.message);
  }
}

filterButtons.forEach((button) =>
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    render();
  }));

clearButton.addEventListener('click', clearCompleted);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  run(async () => {
    await api('', 'POST', { title: input.value });
    form.reset();
  });
});

run(async () => {});