# Implementation plan: edit and focus on tasks (epic EPMCDMETST-84951)

**Status:** Approved. Branch: `feature/EPMCDMETST-84951-edit-and-filter-tasks`.

Jira epic: EPMCDMETST-84951. Stories: EPMCDMETST-84953 (edit title), EPMCDMETST-84954 (filter by status), EPMCDMETST-84952 (400 for invalid ids).

**Not visible when planning:** the markup of `public/index.html`. The search tool returned it as plain text only ("To-Do", "Add", "No tasks yet."). `public/app.js` shows it has elements with ids `add-form`, `title`, `list`, `empty` and `error`. `tests/api.test.js` shows it contains `<h1>To-Do</h1>`. The developer must open the file before T2.1 and T1.3.

## 1. Scope

| In scope | Out of scope |
|---|---|
| **Story 3, EPMCDMETST-84952:** malformed ids on PATCH and DELETE return 400 "invalid id". | Due date, priority, ordering |
| **Story 1, EPMCDMETST-84953:** PATCH accepts `title` and/or `completed`, and the UI has an inline edit control. | Pagination, clear-completed, authentication |
| **Story 2, EPMCDMETST-84954:** All, Active and Completed filter in the UI, applied client-side. | A migration framework (gap G5, deferred) |
| README API documentation for the above. | Saving the selected filter between page loads |

**Branch:** `feature/EPMCDMETST-84951-edit-and-filter-tasks`, following `CLAUDE.md`. Every commit message carries the story or task key.

## 2. Ordered tasks

Story 3 goes first because it adds the id helper, which the PATCH rewrite in Story 1 reuses. The README work for T1.5 and T3.3 is one edit, so the two don't conflict.

| Step | Jira key | Task | Files | Depends on |
|---|---|---|---|---|
| 1 | EPMCDMETST-84957 | T3.1 Add the positive-integer id helper and use it in PATCH and DELETE | `src/app.js` | none |
| 2 | EPMCDMETST-84961 | T3.2 Tests for invalid ids | `tests/api.test.js` | 1 |
| 3 | EPMCDMETST-84966 | T1.2 Add `update(id, {title, completed})` to the repository | `src/db.js` | none |
| 4 | EPMCDMETST-84955 | T1.1 PATCH accepts `title` and/or `completed` | `src/app.js` | 1, 3 |
| 5 | EPMCDMETST-84958 | T1.4 API tests for title edit and the PATCH rules | `tests/api.test.js` | 4 |
| 6 | EPMCDMETST-84959 | T1.3 Inline edit control in the UI | `public/app.js`, `public/styles.css` | 4 |
| 7 | EPMCDMETST-84956 | T2.1 Filter controls in the page | `public/index.html` | read the file first |
| 8 | EPMCDMETST-84963 | T2.2 Client-side filtering in `render()` | `public/app.js` | 7 |
| 9 | EPMCDMETST-84965 | T2.3 Style the selected filter | `public/styles.css` | 7 |
| 10 | EPMCDMETST-84964 and EPMCDMETST-84962 | T1.5 and T3.3 README API table and error responses | `README.md` | 2, 5 |
| 11 | EPMCDMETST-84960 | T2.4 Verify filter and edit behaviour in the browser (QA phase) | `tests/e2e/...`, `docs/test-reports/` | 6, 8 |

Each story needs its commits on the branch. The developer shows each diff and commits after approval, as `.claude/skills/developer/SKILL.md` says.

## 3. Design decisions

### 3.1 Id parsing (T3.1)
- One helper in `src/app.js` accepts only a string matching `^[1-9][0-9]*$` that is also a safe integer. Everything else gives 400 `{"error":"invalid id"}`.
- This rejects `abc`, `0`, `-1`, `1.5`, `1e3`, an empty string and values too large to be safe integers.
- It replaces `Number(req.params.id) || 0`, which turned bad input into id 0 and so into a 404.
- A well-formed id that doesn't exist still returns 404 "todo not found".

### 3.2 PATCH contract (T1.1)
Checks run in this order: id, then body, then database. This keeps today's behaviour, where an invalid body returns 400 even for a missing id.

| Request body | Result |
|---|---|
| `{"completed": true}` | 200, as today |
| `{"title": "  New  "}` | 200, stored as "New" |
| Both fields, both valid | 200, both updated in one SQL statement |
| Neither `title` nor `completed`, including `{}` or an array | 400 "title or completed is required" |
| `title` not a string, empty after trim, or over 200 characters | 400 "title must be 1-200 characters" |
| `completed` not a boolean | 400 "completed must be true or false" |
| Any field invalid | 400, and nothing is changed (the whole request is rejected) |
| Valid body, id not found | 404 "todo not found" |

"Present" means the key exists in the body, so `{"title": null}` is a wrong type and returns 400, not "ignored". The two new error messages are proposals, and the existing two keep their wording.

### 3.3 Repository (T1.2)
- `update(id, { title, completed })` is a single parameterised statement: `UPDATE todos SET title = COALESCE(?, title), completed = COALESCE(?, completed) WHERE id = ? RETURNING *`. Absent fields are bound as `NULL`.
- A single statement means a request carrying both fields can't be half applied.
- `setCompleted` stays as a thin wrapper over `update`, so nothing existing breaks. Deleting it is optional cleanup.
- No SQL is built from user text, as `CLAUDE.md` requires.

### 3.4 Edit control (T1.3)
- Each row gets an **Edit** button. Clicking it replaces the title label with a text input, **Save** and **Cancel**. Enter saves and Escape cancels.
- The input is placed outside the existing `<label>`, because clicks inside a label would toggle the checkbox.
- The title is shown with `textContent` and the input's `value`, never `innerHTML`.
- It saves through the existing `run()` wrapper, so errors appear in `#error`. `run()` only re-renders on success, so on a 400 the edit field stays open and the user can correct it.
- If the title is unchanged, Save closes the editor without calling the API.

### 3.5 Filter (T2.1 to T2.3)
- A group of three buttons (All, Active, Completed) goes in `index.html` with an accessible group label and `aria-pressed` on the selected one. The default is All.
- `public/app.js` keeps the last list from the server and the selected filter in memory. Changing the filter re-renders from that cache with no request. Ticking a task under Active therefore removes it immediately (AC4).
- There is no API change. `GET /api/todos` still returns everything.
- **Empty state:** `#empty` is reused. It keeps "No tasks yet." under All. Under Active or Completed, JS sets "No tasks match this filter." with `textContent`. This is proposed wording and the design phase can change it.
- The filter resets to All on reload. Saving it is out of scope.
- `.claude/skills/qa-tester/SKILL.md` expects Playwright.

## 4. Database changes and migration of existing data

**Database changes: none.** `db/schema.sql` is not modified.

- The title edit writes to the existing `title` column. The `CHECK (length(title) BETWEEN 1 AND 200)` constraint already applies to updates.
- The JS limit is 200 UTF-16 units, and SQLite counts characters. The JS limit is therefore never looser than the database one, so a valid request can't trip the constraint and cause a 500.
- The filter and the id check touch no data.

**Migration: none needed.** `CREATE TABLE IF NOT EXISTS` stays a no-op on an existing `data/todos.db`, and no column is added. Existing rows keep their `id`, `title`, `completed` and `created_at` unchanged. This also satisfies point 3 of `.claude/skills/developer/SKILL.md`, because nothing needs adding to an existing database.

**How we prove it:**
1. **Legacy-file test.** A new `tests/db.test.js` writes a temporary SQLite file with the current schema and a few rows. It then opens that file through `createRepository` and checks that the rows are intact and that `update` works on them. This test is listed under T1.4.
2. **Manual check.** Copy `data/todos.db`, start the app with `DB_PATH` pointing at the copy, then edit, filter and delete there.

The real migration work (gaps G5 and G6, for example due dates) is deferred. Any later epic that adds a column needs it.

## 5. Files affected

| File | Change | Tasks |
|---|---|---|
| `src/app.js` | Add id helper, rewrite PATCH, use helper in DELETE | T3.1, T1.1 |
| `src/db.js` | Add `update`; `setCompleted` delegates to it | T1.2 |
| `public/index.html` | Add filter button group | T2.1 |
| `public/app.js` | Add filter state, filtered `render()`, edit mode | T2.2, T1.3 |
| `public/styles.css` | Style selected filter and edit input | T2.3, T1.3 |
| `tests/api.test.js` | New API tests | T3.2, T1.4 |
| `tests/db.test.js` | New: legacy-file and `update` tests | T1.4 |
| `README.md` | PATCH body, 400 and 404 responses | T1.5, T3.3 |
| `docs/plan.md` | This plan | workflow |
| `docs/approvals.md` | Decision log required by `CLAUDE.md` | developer |
| `tests/e2e/features/*.feature`, `docs/test-reports/` | Gherkin, Playwright and report | T2.4 (QA) |
| `db/schema.sql`, `src/server.js` | Not changed | none |

`package.json` and the lock file aren't touched by development. The QA phase adds Playwright and `playwright-bdd`. E2E files must stay under `tests/e2e/`, because `npm test` runs `node --test tests/*.test.js`, which doesn't match subfolders.

## 6. Test approach

**Layers**
- **API tests:** `node:test` in `tests/api.test.js`. Each test creates its own todos and doesn't depend on fixed ids. The `999` and `1` ids in the existing tests are only used for 404 and 400 checks.
- **Repository tests:** `tests/db.test.js` with in-memory and temporary-file databases.
- **Browser tests:** QA phase, Playwright with Gherkin, run against a temporary `DB_PATH` and never the real database.
- Run `npm test` after every step and report the real output.

**Coverage map**

| Story and AC | Check | Layer |
|---|---|---|
| S3 AC1, AC2 (`abc` on PATCH and DELETE) | 400 "invalid id" | API |
| S3 AC3 (`0`, `-1`, `1.5`) | 400 for each, on both methods | API |
| S3 AC4 (id 999) | still 404 "todo not found" | API |
| S1 AC1 (edit title, completed unchanged) | PATCH response and a follow-up GET | API |
| S1 AC1 (UI shows the new title) | edit through the page | Browser |
| S1 AC2 (blank title) | 400, title unchanged; the UI shows the error | API, Browser |
| S1 AC3 (201 characters) | 400, original kept | API |
| S1 AC4 (trimming) | `"  New  "` stored as `New` | API |
| S1 AC5 (missing id) | 404 | API |
| S1 AC6 (backward compatible) | `{completed: true}` only still works | API |
| S1 AC7 (no fields or wrong type) | 400 for `{}`, `{title: 5}`, `{title: null}`, `{completed: "yes"}` | API |
| Atomic rejection | valid `title` plus invalid `completed` returns 400 and the title is unchanged | API |
| Legacy database | rows survive open and update | Repository |
| S2 AC1 to AC6 | default All, Active, Completed, tick under Active, empty state, add under a filter | Browser |

Filtering has no automated test below the browser level, because it lives only in `public/app.js` and the repo has no frontend harness (gap G8). Its acceptance criteria are checked only in the QA phase. The QA step must record failures as they are and never skip a test. The reviewer should treat a scenario as passed only if the committed report says so.

**Definition of done:** `npm test` passes, and the Playwright report and `summary.md` are in `docs/test-reports/`. Each story's acceptance criteria map to a result, and the README matches the behaviour.

## 7. Risks

| # | Risk | Likelihood and impact | Mitigation |
|---|---|---|---|
| R1 | Malformed ids change from 404 to 400, which breaks any client relying on the old status. | Low. The only caller in the repo is `public/app.js`, which always sends valid ids. | Document it in the README. The tests pin both statuses. |
| R2 | The `index.html` markup is unseen, so filter placement and the `<h1>To-Do</h1>` assertion could be broken by accident. | Medium | Read the file first. Keep the `<h1>` and the existing element ids. The existing "serves the web page" test guards the heading. |
| R3 | The edit input inside the `<label>` toggles the checkbox or loses clicks. | Medium | Put the editor outside the label (3.4) and cover it in the browser test. |
| R4 | A PATCH carrying both fields is half applied. | Low | One SQL statement, plus the atomic-rejection test. |
| R5 | Cross-site scripting through titles. | Low | `textContent` and `input.value` only. The reviewer should check that `innerHTML` isn't used. |
| R6 | A stale list after an error. If a task is deleted elsewhere, an edit gets 404 and `run()` doesn't refresh. | Low. This is how Delete already behaves. | Accepted, and `run()` is not changed. |
| R7 | Adding Playwright later changes `package.json` and the lock file. | Low | It's kept to the QA step, with its own commit. |
| R8 | Story 2 is checked only in the browser. | Medium | T2.4 is a required step, not optional. |

## 8. Rollback

- **Before merge:** nothing reaches `main`. All work is on the feature branch and goes in through the pull request. To abandon, close the PR and delete the branch.
- **After merge:** revert the merge commit and redeploy. The schema is unchanged, so old code reads the data without problems. Titles edited by users stay edited and remain valid rows. Nothing is lost or needs converting.
- **Optional safeguard:** stop the app and copy `data/todos.db` before the first run of the new build. Restore the copy if needed. This is a precaution only, since no data is rewritten in bulk.
- **Partial rollback:** the stories are independent, so any single story can be reverted by reverting its own commits. The exception is Story 1 depending on the id helper from T3.1.
- **Jira:** no cleanup is needed. Issue status is set by the workflow, not by this plan.

## 9. Approval

Approved by the human (Continue) with no changes. A PATCH is rejected as a whole if any field in it is invalid. The developer must read `public/index.html` before T2.1 and T1.3.
