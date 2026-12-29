# Implementation plan: To-Do list management improvements (EPMCDMETST-84882)

Status: approved. Branch: `feature/EPMCDMETST-84882-todo-list-improvements`.

This plan comes from reading the files in `todo-app-repo`. It is a plan only and contains no code changes.

**Still unconfirmed** (neither blocks this plan):
- Whether `sairamnimmadi/CodeMieTask` is the same repo as `todo-app-repo`.
- The Confluence space `~Sairam_Nimmadhi@epam.com`.

## 1. Scope

| Story | Key | Outcome |
|---|---|---|
| Edit a todo's title | [EPMCDMETST-84883](https://jiraeu.epam.com/browse/EPMCDMETST-84883) | `PATCH /api/todos/:id` accepts `title`, `completed` or both. The UI has inline edit, save and cancel. |
| Clear completed todos | [EPMCDMETST-84885](https://jiraeu.epam.com/browse/EPMCDMETST-84885) | A bulk-delete endpoint removes only completed todos. The UI has a "Clear completed" control. |
| Clear error messages in the UI | [EPMCDMETST-84884](https://jiraeu.epam.com/browse/EPMCDMETST-84884) | `api()` turns network failures and non-JSON error bodies into readable messages. |

**Out of scope:** due date, priority, filtering, pagination, authentication, schema changes, and graceful shutdown. Also out of scope: the `scripts/build.js` build script and the `docs/` folder beyond this plan. The deployment phase covers those.

**Branch and commits:** The branch is `feature/EPMCDMETST-84882-todo-list-improvements`. Each commit message carries its sub-task key, as `CLAUDE.md` requires. The developer skill says to implement one story at a time, so there is one branch with one group of commits per story.

## 2. Ordered tasks

The three stories all edit `public/app.js`, so they run one after another. This avoids merge conflicts.

**Step A: Story 3, error handling first.** The new UI actions in Stories 1 and 2 go through `api()` and `run()`, so those are hardened first.

| Order | Key | Task | Files |
|---|---|---|---|
| A1 | [EPMCDMETST-84895](https://jiraeu.epam.com/browse/EPMCDMETST-84895) | T3.1: Make `api()` handle network failures and non-JSON responses. | `public/app.js` |
| A2 | [EPMCDMETST-84891](https://jiraeu.epam.com/browse/EPMCDMETST-84891) | T3.3: Keep error text assigned through `textContent` only. | `public/app.js` |

**Step B: Story 1, edit title.**

| Order | Key | Task | Files |
|---|---|---|---|
| B1 | [EPMCDMETST-84886](https://jiraeu.epam.com/browse/EPMCDMETST-84886) | T1.2: Add a parameterised `update(id, { title, completed })` to the repository. | `src/db.js` |
| B2 | [EPMCDMETST-84888](https://jiraeu.epam.com/browse/EPMCDMETST-84888) | T1.1: Extend the `PATCH` handler to validate `title` and accept either field or both. | `src/app.js` |
| B3 | [EPMCDMETST-84897](https://jiraeu.epam.com/browse/EPMCDMETST-84897) | T1.4: Add API tests for acceptance criteria 1-4. | `tests/api.test.js` |
| B4 | [EPMCDMETST-84887](https://jiraeu.epam.com/browse/EPMCDMETST-84887) | T1.3: Add edit, save and cancel controls. | `public/app.js`, `public/styles.css` |
| B5 | [EPMCDMETST-84896](https://jiraeu.epam.com/browse/EPMCDMETST-84896) | T1.5: Update the README API table. | `README.md` |

**Step C: Story 2, clear completed.**

| Order | Key | Task | Files |
|---|---|---|---|
| C1 | [EPMCDMETST-84889](https://jiraeu.epam.com/browse/EPMCDMETST-84889) | T2.2: Add `removeCompleted()` to the repository. | `src/db.js` |
| C2 | [EPMCDMETST-84890](https://jiraeu.epam.com/browse/EPMCDMETST-84890) | T2.1: Add the bulk-delete route. | `src/app.js` |
| C3 | [EPMCDMETST-84892](https://jiraeu.epam.com/browse/EPMCDMETST-84892) | T2.3: Add the "Clear completed" control and wire it through `run()`. | `public/app.js`, `public/index.html`, `public/styles.css` |
| C4 | [EPMCDMETST-84893](https://jiraeu.epam.com/browse/EPMCDMETST-84893) | T2.4: Add API tests and update the README. | `tests/api.test.js`, `README.md` |

**Step D: browser tests, last.**

| Order | Key | Task | Files |
|---|---|---|---|
| D1 | [EPMCDMETST-84894](https://jiraeu.epam.com/browse/EPMCDMETST-84894) | T3.2: Add browser-level tests for UI error handling. The qa-tester phase can reuse the same setup to cover the edit and clear-completed UI. | `package.json`, `package-lock.json`, `tests/e2e/...` |

## 3. Technical approach and files affected

**`src/db.js`**
- Add `update(id, { title, completed })`, with `null` for any field not sent:
  `UPDATE todos SET title = COALESCE(?, title), completed = COALESCE(?, completed) WHERE id = ? RETURNING *`
- A single statement keeps a combined title and completed change atomic. `setCompleted` stays as a thin wrapper unless the design phase says otherwise.
- Add `removeCompleted()`: `DELETE FROM todos WHERE completed = 1`, returning the number of rows deleted.

**`src/app.js`**
- `PATCH`:
  - If `title` is present, apply the same rule as `POST`: trim it, then require 1-200 characters. A failure returns 400 `title must be 1-200 characters`.
  - If `completed` is present, it must be a boolean. A failure returns 400 `completed must be true or false`, as today.
  - If neither is present, it returns 400. Today an empty body returns the `completed must be true or false` message. The new message would be something like `title or completed is required`. This is a small wording change, and the existing test only checks the status code.
  - An unknown id returns 404 `todo not found`.
- Bulk delete: proposed as `DELETE /api/todos?completed=true`, returning 204. A bare `DELETE /api/todos` with no `completed=true` returns 400, so a mistaken call can't wipe the list. It doesn't clash with `DELETE /api/todos/:id`. This shape and the 204 status are still design decisions for the next phase.

**`public/app.js`**
- `api()`:
  - Wrap `fetch` in a try/catch that throws `Could not reach the server`.
  - On a non-OK response, try `res.json()`. If that fails, or `error` isn't a string, fall back to a generic `Request failed (<status>)`.
  - Handle a non-JSON body on a successful response the same way.
- `run()` already hides the error box before each action. So acceptance criterion 4 of Story 3 mostly holds today, and the tests will lock it in.
- Edit mode in `renderItem`:
  - An Edit button swaps the label for a text input with Save and Cancel.
  - Enter saves and Escape cancels.
  - The input uses `maxLength = 200`.
  - Save calls `run(() => api('/<id>', 'PATCH', { title }))`.
  - Any re-render discards edit mode. That's acceptable.
- "Clear completed" is shown only when at least one todo is completed. Its handler calls `run(() => api('?completed=true', 'DELETE'))`. `render()` toggles it.

**`public/index.html`**
- This file needs one new button, for example `#clear-completed`.
- The search tool returned this file with its tags stripped, so its markup hasn't been seen. The developer must read the raw file before editing.
- The existing test requires `<h1>To-Do</h1>` to stay.

**`public/styles.css`:** styles for the edit input, the Save and Cancel buttons, and the clear-completed button.

**`README.md`:** the PATCH row and the new DELETE row in the API table. The Run section's `npm test` comment may also change if browser tests are added.

## 4. Database changes and migration of existing data

- **Schema changes: none.** `db/schema.sql` stays as it is.
  - Editing a title is an `UPDATE` on the existing `title` column. The existing `CHECK (length(title) BETWEEN 1 AND 200)` still applies.
  - SQLite's `length()` counts characters. JavaScript's `length` counts UTF-16 units, and the API rule is at least as strict, so no accepted title can break the constraint.
  - Bulk delete is a `DELETE` on the existing `completed` column.
- **Migration: none needed.** Existing `data/todos.db` files work unchanged. This also meets the developer skill's rule that database changes must work on an existing database.
- **Verification step:** Before merging, copy a populated `data/todos.db` to a temporary path. Start the new code with `DB_PATH` pointing at the copy. Confirm that the list is unchanged and that edit and clear-completed work. Don't point tests at the real database.
- **Data-loss caveat:** Bulk delete and title edits change data permanently. Rolling back the code won't bring back deleted rows or old titles. See the rollback section.

## 5. Test approach

CLAUDE.md says every behaviour change needs a test. The existing tests use `node:test` against `:memory:`. The `npm test` glob `tests/*.test.js` won't pick up `tests/e2e/`, which is intended.

**API tests in `tests/api.test.js`** (B3 and C4):
- **Edit title:**
  - A new title is saved trimmed, and `completed` is unchanged.
  - A 200-character title is accepted.
  - A blank title returns 400 and a 201-character title returns 400. A follow-up `GET` shows the stored title is unchanged.
  - An unknown id returns 404.
  - Sending `title` and `completed` together updates both.
  - A body with neither field returns 400.
  - A completed-only `PATCH` still works, and the existing tests still pass.
  - A title containing `<script>` comes back as plain data, since the API does no escaping.
- **Bulk delete:**
  - With 2 completed and 1 open todo, only the open one remains.
  - With none completed, the response is 204 and the list is unchanged.
  - A bare `DELETE /api/todos` returns 400 and deletes nothing.
  - `DELETE /:id` still works.
- **Isolation:** The current file shares one `:memory:` repository across tests. Bulk-delete tests must clear or account for existing rows, so they don't break other tests.

**Browser tests** (D1, mapping Story 3 criteria 1-4 and the UI parts of Stories 1 and 2):
- This adds Playwright, and `playwright-bdd` if the qa-tester skill's Gherkin approach is used. It adds dev dependencies, a `package-lock.json` change, a browser download, and a separate script such as `test:e2e`.
- The tests run against a server started with a temporary `DB_PATH`.
- Simulate an unreachable server with `route.abort()`. Simulate a non-JSON error with `route.fulfill({ status: 502, contentType: 'text/html', body: '...' })`. Simulate a JSON error with `route.fulfill` and `{ "error": "..." }`.
- Check that the error box shows the expected text and is hidden after the next successful action.
- Cover edit, save and cancel, and the clear-completed visibility and result.

**Reporting:** Save the real output from `npm test` and the browser suite under `docs/test-reports/` when the testing phase runs.

## 6. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| `public/index.html` markup was not readable during planning. | The "Clear completed" button placement is a guess. | The developer reads the raw file first. Keep `<h1>To-Do</h1>` and the existing element ids. |
| Bulk delete is irreversible and a user may click it by accident. | Permanent data loss. | Open question: add a `confirm()` prompt. It isn't in the acceptance criteria, so it isn't planned. It would also change the browser tests. |
| Bulk-delete route shape and 204 status are assumptions. | Rework if design chooses differently. | Settle them in the design phase. The plan doesn't depend on the exact shape. |
| All three stories edit `public/app.js`. | Merge conflicts. | Do them in order, one story per commit group. |
| Browser tests need a new dependency and a browser download. | Larger install, slower CI, lock-file churn. | Keep them in a separate script. `npm test` stays fast and API-only. |
| PATCH error message for an empty body changes. | A client reading the old message would break. | The only client is `public/app.js`, which doesn't send an empty PATCH. Keep the status code at 400. |
| Edit mode is lost on any re-render. | A user may lose a half-typed edit when another action re-renders. | Accepted for this scope. Note it in the design. |

## 7. Rollback

- **Code:** Revert or close the pull request. There's no schema change, so the previous version runs against the same database file unchanged.
- **Data:** Before first deploying the new version, stop the app and copy `data/todos.db` to a dated backup. To restore, stop the app and copy the backup back. Work done after the backup, including new todos, is lost.
- **Partial rollback:** The three stories are independent commit groups. A single story can be reverted if it fails review or testing. The reverts need care in `public/app.js`, because the later groups build on the `api()` change in Step A.

## 8. Open questions

1. Bulk-delete confirmation: no `confirm()` prompt is planned. Bulk delete is irreversible, so decide whether one is wanted.
2. Repo: confirm that `sairamnimmadi/CodeMieTask` and `todo-app-repo` are the same.
3. Confluence space `~Sairam_Nimmadhi@epam.com` is unverified.
