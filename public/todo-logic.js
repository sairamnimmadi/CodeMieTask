// Pure helpers for the To-Do page. No DOM access, so they can be unit tested in Node.
// In the browser this file defines globalThis.TodoLogic; in Node it is a CommonJS module.
(function () {
  const FILTERS = ['all', 'active', 'completed'];

  function normaliseFilter(filter) {
    return FILTERS.includes(filter) ? filter : 'all';
  }

  // Returns a new array and keeps the order of the input list.
  function filterTodos(todos, filter) {
    switch (normaliseFilter(filter)) {
      case 'active':
        return todos.filter((todo) => !todo.completed);
      case 'completed':
        return todos.filter((todo) => todo.completed);
      default:
        return todos.slice();
    }
  }

  function countActive(todos) {
    return todos.filter((todo) => !todo.completed).length;
  }

  function countCompleted(todos) {
    return todos.filter((todo) => todo.completed).length;
  }

  function itemsLeftLabel(count) {
    return `${count} ${count === 1 ? 'item' : 'items'} left`;
  }

  function emptyMessage(filter) {
    switch (normaliseFilter(filter)) {
      case 'active':
        return 'No active tasks.';
      case 'completed':
        return 'No completed tasks.';
      default:
        return 'No tasks yet.';
    }
  }

  // Deletes every completed todo with the injected `remove(id)` function.
  // A rejection with status 404 means the todo is already gone, so it is not a failure.
  // Never rejects: it returns { total, failed } so the caller can reload and report.
  async function clearCompleted(todos, remove) {
    const completed = todos.filter((todo) => todo.completed);
    const results = await Promise.allSettled(
      completed.map(async (todo) => remove(todo.id)),
    );
    const failed = results.filter(
      (result) => result.status === 'rejected' && !(result.reason && result.reason.status === 404),
    ).length;
    return { total: completed.length, failed };
  }

  const TodoLogic = {
    filterTodos,
    countActive,
    countCompleted,
    itemsLeftLabel,
    emptyMessage,
    clearCompleted,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TodoLogic;
  } else {
    globalThis.TodoLogic = TodoLogic;
  }
})();
