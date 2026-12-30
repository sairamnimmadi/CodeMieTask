const form = document.getElementById('add-form');
const input = document.getElementById('title');
const list = document.getElementById('list');
const empty = document.getElementById('empty');
const errorBox = document.getElementById('error');
const filters = document.getElementById('filters');

let todos = [];
let filter = 'all';
let editingId = null;

async function api(path, method = 'GET', body) {
  const res = await fetch(`/api/todos${path}`, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.json()).error);
  return res.status === 204 ? null : res.json();
}

async function run(action) {
  errorBox.hidden = true;
  try {
    await action();
    // Any successful action closes the editor. A failed action leaves it open so the user can correct the title.
    editingId = null;
    todos = await api('');
    render();
  } catch (err) {
    errorBox.textContent = err.message;
    errorBox.hidden = false;
  }
}

function visibleTodos() {
  if (filter === 'active') return todos.filter((todo) => !todo.completed);
  if (filter === 'completed') return todos.filter((todo) => todo.completed);
  return todos;
}

function render() {
  const visible = visibleTodos();
  list.replaceChildren(...visible.map(renderItem));
  empty.textContent = filter === 'all' ? 'No tasks yet.' : 'No tasks match this filter.';
  empty.hidden = visible.length > 0;
  for (const button of filters.querySelectorAll('button[data-filter]')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }
  list.querySelector('.edit-input')?.focus();
}

function renderItem(todo) {
  return todo.id === editingId ? renderEditItem(todo) : renderViewItem(todo);
}

function renderViewItem(todo) {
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

  const edit = document.createElement('button');
  edit.type = 'button';
  edit.textContent = 'Edit';
  edit.setAttribute('aria-label', `Edit ${todo.title}`);
  edit.addEventListener('click', () => {
    errorBox.hidden = true;
    editingId = todo.id;
    render();
  });

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.textContent = 'Delete';
  remove.setAttribute('aria-label', `Delete ${todo.title}`);
  remove.addEventListener('click', () => run(() => api(`/${todo.id}`, 'DELETE')));

  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(edit, remove);

  item.append(label, actions);
  return item;
}

// The editor is built outside the <label>, so clicks in it never toggle the checkbox.
function renderEditItem(todo) {
  const item = document.createElement('li');
  item.classList.toggle('done', todo.completed);

  const editor = document.createElement('input');
  editor.type = 'text';
  editor.className = 'edit-input';
  editor.maxLength = 200;
  editor.value = todo.title;
  editor.setAttribute('aria-label', `Edit title of ${todo.title}`);

  const closeEditor = () => {
    errorBox.hidden = true;
    editingId = null;
    render();
  };
  const save = () => {
    const title = editor.value.trim();
    if (title === todo.title) return closeEditor();
    return run(() => api(`/${todo.id}`, 'PATCH', { title }));
  };

  editor.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      save();
    } else if (event.key === 'Escape') {
      closeEditor();
    }
  });

  const saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.textContent = 'Save';
  saveButton.addEventListener('click', save);

  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.textContent = 'Cancel';
  cancelButton.addEventListener('click', closeEditor);

  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(saveButton, cancelButton);

  item.append(editor, actions);
  return item;
}

filters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-filter]');
  if (!button) return;
  filter = button.dataset.filter;
  editingId = null;
  render();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  run(async () => {
    await api('', 'POST', { title: input.value });
    form.reset();
  });
});

run(async () => {});