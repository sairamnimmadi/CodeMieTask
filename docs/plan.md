# Implementation plan: edit task titles and filter tasks by status

Epic: EPMCDMETST-84933. Stories: EPMCDMETST-84934 and EPMCDMETST-84935.

Status: approved by the reviewer (Continue pressed, no change requests). Design defaults: server-side filtering and an Edit button.

Caveats:
- `npm test` has not been run, so the current baseline is unknown.
- The markup of `public/index.html` could not be read (only its text: "To-Do", "Add", "No tasks yet."), so the HTML-related steps are provisional.

## 1. Scope

**In scope**
- Story 1 (EPMCDMETST-84934): `PATCH /api/todos/:id` accepts `title`, `completed`, or both. The UI gets Edit, Save and Cancel.
- Story 2 (EPMCDMETST-84935): `GET /api/todos?completed=true|false` filters the list. The UI gets All, Active and Completed controls.

**Out of scope:** due dates, priority, pagination, "clear completed", a migration mechanism, Playwright and Gherkin tests (the later QA phase), and a build script.

## 2. Ordered tasks

Do Story 1 completely before Story 2. Both change `src/app.js`, `tests/api.test.js` and the README API table.

| Order | Jira key | Task | Files |
|---|---|---|---|
| 1 | EPMCDMETST-84936 | **T1.2 Data.** Replace `setCompleted` with `update(id, { title, completed })`. Use one parameterised statement: `UPDATE todos SET title = COALESCE(?, title), completed = COALESCE(?, completed) WHERE id = ? RETURNING *`. It returns `undefined` for an unknown id. Its only caller is `src/app.js`. | `src/db.js` |
| 2 | EPMCDMETST-84937 | **T1.1 Backend.** Validate the PATCH body before the lookup. A present `title` must be a string that is 1-200 characters after trim, or the API returns 400 "title must be 1-200 characters". A present `completed` must be a boolean, or the API returns 400 "completed must be true or false". A body with neither returns 400 "title or completed is required". An unknown id returns 404. | `src/app.js` |
| 3 | EPMCDMETST-84939 | **T1.4 Tests.** See section 5. | `tests/api.test.js` |
| 4 | EPMCDMETST-84945 | **T1.3 Frontend.** Add an Edit button, using `aria-label="Edit <title>"` like Delete. Edit mode swaps the title for a text input, with Save and Cancel. Enter saves and Escape cancels. Save calls `run(() => api('/<id>', 'PATCH', { title }))`, so server errors show in the existing error box. Cancel restores the item without a network call. Render all text with `textContent`. Add small styles so the input fills the row. | `public/app.js`, `public/styles.css` |
| 5 | EPMCDMETST-84942 | **T1.5 Docs.** Change the README PATCH row to `{"title": "..."}` and/or `{"completed": true}`. | `README.md` |
| 6 | EPMCDMETST-84940 | **T2.2 Data.** Change `list(completed)` so an `undefined` argument keeps today's query. A boolean adds `WHERE completed = ?`, still ordered by `id DESC`. | `src/db.js` |
| 7 | EPMCDMETST-84941 | **T2.1 Backend.** Read `req.query.completed`. If it is absent, call `list()`. If it is exactly `"true"` or `"false"`, filter. Anything else returns 400, including `maybe`, an empty value, and a repeated parameter (which parses as an array). Use a new message such as "completed must be true or false". | `src/app.js` |
| 8 | EPMCDMETST-84938 | **T2.4 Tests.** See section 5. | `tests/api.test.js` |
| 9 | EPMCDMETST-84943 | **T2.3 Frontend.** Keep the current filter in a variable. Make `run()` refetch with `?completed=...` for Active or Completed, and no query for All. Add the three controls with `aria-pressed` on the active one. Make the empty message depend on the filter. | `public/app.js`, `public/index.html`, `public/styles.css` |
| 10 | EPMCDMETST-84944 | **T2.5 Docs.** Change the README GET row to mention `?completed=true\|false`. | `README.md` |

**Gaps in the Jira tasks:**
- T2.3 as written lists only `public/app.js`, but the controls need `public/index.html` or DOM built in JS. Jira has not been changed.
- T2.3 must start by reading `index.html`. The existing test requires `<h1>To-Do</h1>` to stay.

## 3. Branches

`CLAUDE.md` requires `feature/<JIRA-KEY>-short-name`, with the Jira key in commit messages.
- Story 1: `feature/EPMCDMETST-84934-edit-title`.
- Story 2: `feature/EPMCDMETST-84935-filter-status`. Create it from `main` after Story 1 is merged, so it doesn't conflict in `src/app.js`.
- Nothing goes to `main` directly.

## 4. Database changes and migration of existing data

**No database change. No migration is needed.**
- `db/schema.sql` stays as it is. No column, index or constraint changes.
- Editing a title is an `UPDATE` on the existing `title` column, and filtering is a `WHERE` on the existing `completed` column.
- Existing rows in `data/todos.db` need no conversion. They already satisfy the `CHECK` constraints.
- The `CHECK (length(title) BETWEEN 1 AND 200)` constraint counts characters. The JS check counts UTF-16 units, which is equal or stricter. A title the API accepts can't trip the constraint and cause a 500.

**Check against real data:**
1. Copy an existing `data/todos.db`, or create one with the current `main`.
2. Start the new code with `DB_PATH` pointing at the copy.
3. Confirm the old rows list, filter and edit correctly.

## 5. Test approach

CLAUDE.md requires a test for every behaviour change. The existing suite uses `node --test` with an in-memory repository and one shared database for the whole file.

**Isolation:**
- The first test asserts the list equals exactly `[todo.id]`, so it assumes an empty database.
- Append new tests after it, and have each one delete the todos it creates.
- Filter tests should check the ids they created. For example, every item returned for `completed=false` has `completed === false` and includes the expected id.

**Story 1 cases (`tests/api.test.js`):**
- Rename succeeds, the title is trimmed, and `completed` is unchanged.
- `{title, completed}` together update both.
- A 200-character title is accepted.
- An empty title, a whitespace-only title, a 201-character title and a non-string title each return 400.
- `{}` returns 400.
- `{completed: 'yes'}` still returns 400 (existing case).
- An unknown id returns 404.
- A title like `<b>x</b>` is returned verbatim.
- Renaming to the same title returns 200.

**Story 2 cases:**
- `completed=true`, `completed=false` and no query each return the right set.
- `completed=maybe`, `completed=` and `completed=true&completed=false` each return 400.
- A toggled task moves between the two filtered lists.

**Not covered by automated tests:** there are no browser tests today, so these UI acceptance criteria need a manual check. Playwright coverage belongs to the later QA phase.
- Edit, Save and Cancel.
- Filter controls and empty states.
- HTML shown as literal text.
- Keyboard use (Enter and Escape).

**Gate:** run `npm test` before and after each story, and report the real output.

## 6. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| `public/index.html` markup is unseen | The T2.3 estimate and the controls' markup may change | Read the file first in T2.3. Build the controls in JS if the markup is awkward. |
| PATCH contract changes | Existing clients that send `{completed}` | The change is backward compatible. Keep the `completed: 'yes'` test. |
| Repeated or empty query parameter | Express yields an array or `""`, which could be silently treated as "all" | Treat anything other than the exact strings as 400, and test it. |
| A new task under the "Completed" filter | The task is created but doesn't show, which can look like a bug | Default: leave as is. Alternative: switch the view to All after Add. |
| Filter resets on page reload | A minor UX point | Accepted. The filter is held in memory only. |
| Edit lost on refresh | `render()` rebuilds the list, so an open edit would be discarded by another action | Edits start and end within one item. Refreshes only follow completed actions. Check this manually. |
| Last write wins | Two tabs editing the same title | Accepted for a single-user local app. |
| Same files in both stories | Merge conflicts | Strict order, with Story 2 branched after Story 1 merges. |

## 7. Rollback

- **Code:** revert the merge commit of the affected story on `main`. Story 2 doesn't depend on Story 1's tests, but both touch `src/app.js`, so revert in reverse order.
- **Data:** nothing to roll back. There is no schema change, and edited titles remain valid for the old code. Before deploying, copy `data/todos.db` with the server stopped as a cheap safeguard.
- **Verification after rollback:** `npm test` passes, `GET /api/todos` returns the full list, and `PATCH {completed}` still works.
