const form = document.getElementById('add-form');
const input = document.getElementById('title');
const list = document.getElementById('list');
const empty = document.getElementById('empty');
const errorBox = document.getElementById('error');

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
    render(await api(''));
  } catch (err) {
    errorBox.textContent = err.message;
    errorBox.hidden = false;
  }
}

function render(todos) {
  list.replaceChildren(...todos.map(renderItem));
  empty.hidden = todos.length > 0;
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

form.addEventListener('submit', (event) => {
  event.preventDefault();
  run(async () => {
    await api('', 'POST', { title: input.value });
    form.reset();
  });
});

run(async () => {});
