# To-Do App: AI-Assisted SDLC Capstone

A small To-Do web app used as the baseline for an AI-assistant-driven SDLC with human-in-the-loop review.

## Requirements
Node.js 24 or later. SQLite is built into Node, so there is no database to install.

## Run
```bash
npm install
npm start      # http://localhost:3000
npm test       # API and front-end logic tests
```
Set `PORT` or `DB_PATH` to override the defaults (`3000`, `data/todos.db`).

## Features
- Add, complete and delete tasks.
- Filter the list by All, Active or Completed. The filter is kept in the page only and resets to All on reload.
- "N items left" shows how many tasks are not completed. It ignores the filter.
- "Clear completed" deletes every completed task after a confirmation, including ones the current filter hides. It is disabled when no task is completed. If some deletes fail, the list is reloaded and the page reports how many could not be deleted.

## API
| Method | Path | Body | Success |
|---|---|---|---|
| GET | `/api/todos` | | 200, list |
| POST | `/api/todos` | `{"title": "..."}` | 201 |
| PATCH | `/api/todos/:id` | `{"completed": true}` | 200 |
| DELETE | `/api/todos/:id` | | 204 |

## Layout
```
src/             Express server and SQLite repository
public/          Front end (HTML, CSS, JavaScript; todo-logic.js holds the testable logic)
db/schema.sql    Database script
tests/           API tests and front-end logic tests
codemie/         CodeMie workflow definition, including its assistants
docs/            Documents and approval log produced by the pipeline
```

## Pipeline
A CodeMie workflow runs every phase with its own assistants. GitHub Actions runs the tests and build, and you deploy the artefact locally. Claude Code is not part of the pipeline. Each phase stops for human approval.

The workflow is defined in `codemie/workflow.yaml`, including its assistants. It is not yet created on the CodeMie platform.

| # | Phase | Runs in | Persona | Output |
|---|---|---|---|---|
| 1-2 | Analysis and stories | CodeMie | `ba` | Jira epic, stories, tasks |
| 3 | Plan | CodeMie | `planner` | Plan, pull request |
| 4 | Design | CodeMie | `architect` | Confluence pages |
| 5 | Development | CodeMie | `developer` | Code on a feature branch |
| 6 | Code review | CodeMie | `reviewer` | Review comments on the pull request |
| 7 | Testing | CodeMie, GitHub Actions | `tester` | Gherkin, Playwright tests, CI result |
| 8 | Deployment | CodeMie, your machine | `devops` | Build script, artefact, local deployment |
| 9 | Documentation | CodeMie | `documenter` | Updated Confluence and README |