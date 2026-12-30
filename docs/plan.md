# Plan: To-Do list focus and tidy-up

Branch: `feature/todo-focus-tidy-up`. The name has no Jira key because no epic exists yet. Jira creation was blocked: `Sairam_Nimmadhi@epam.com` is not an assignable user in EPMCDMETST. Rename the branch once an epic key exists.

## Scope
- **Story A:** filter todos by All, Active or Completed.
- **Story B:** clear all completed todos, with a confirmation step.
- **Story C:** show an "items left" count.
- **Cross-cutting:** README feature description.

Out of scope: edit title, pagination, migration framework, multi-select bulk actions, "mark all complete", new API endpoints, schema changes.

## Decisions
| # | Decision | Default |
|---|---|---|
| D1 | Where front-end logic lives | New `public/todo-logic.js`, a plain script that is also a Node module, so `npm test` covers it |
| D2 | A 404 while clearing completed | Counted as "already gone", not a failure |
| D3 | How Clear completed deletes | One `DELETE /api/todos/:id` per completed todo; no API change |
| D4 | Filter persistence | Page memory only; reload resets to All |
| D5 | Clear completed under a filter | Deletes all completed todos, including hidden ones; the confirmation names the count |
| D6 | Count and button state | Both use the full list, whatever the filter |

## Acceptance criteria
### Story A: filter by status
- Active shows only incomplete todos; Completed shows only completed; All shows everything.
- The selected filter stays applied after an action such as completing a todo.
- An empty result shows a filter-specific empty message.

### Story B: clear completed
- Choosing Clear completed and confirming deletes all completed todos and keeps the open ones.
- Cancelling the confirmation deletes nothing.
- The control is disabled when no todo is completed.
- On a partial failure the list is reloaded from the server and an error reports "N of M could not be deleted".

### Story C: items left
- The page shows "N items left", or "1 item left" for one.
- The count updates after an action and ignores the filter.

## Data and migration
No schema or data change. `db/schema.sql`, `src/db.js` and `src/app.js` are unchanged, so an existing `data/todos.db` works as it is.

## Tests
- `tests/ui-logic.test.js`: filter, counts, labels, empty messages and `clearCompleted` (all succeed, partial failure, 404, no completed todos).
- `tests/api.test.js`: `/todo-logic.js` is served, the page has the new controls, list order, the clear-completed flow through the existing delete, and non-numeric ids.
- Not yet written: Playwright and Gherkin end-to-end tests (phase 7).

## Risks and rollback
- Clear completed deletes data permanently. Back up `data/todos.db` before deploying it.
- N separate deletes are not atomic. The page always reloads afterwards and reports failures.
- Revert the merge commit of this branch to roll back. No database change needs undoing.
