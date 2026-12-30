# To-Do App: AI-Assisted SDLC Capstone

A small To-Do web app used as the baseline for an AI-assistant-driven SDLC with human-in-the-loop review.

## Requirements
Node.js 24 or later. SQLite is built into Node, so there is no database to install.

## Run
```bash
npm install
npm start      # http://localhost:3000
npm test       # API tests
```
Set `PORT` or `DB_PATH` to override the defaults (`3000`, `data/todos.db`).

## API
| Method | Path | Body | Success |
|---|---|---|---|
| GET | `/api/todos` | | 200, list |
| POST | `/api/todos` | `{"title": "..."}` | 201 |
| PATCH | `/api/todos/:id` | `{"title": "..."}` and/or `{"completed": true}` | 200 |
| DELETE | `/api/todos/:id` | | 204 |

`PATCH` accepts `title` (a string of 1-200 characters after trimming), `completed` (true or false), or both. At least one is required. If any field is invalid the whole request is rejected and nothing is changed.

Errors are returned as `{"error": "..."}`:

| Status | Error | When |
|---|---|---|
| 400 | `invalid id` | `:id` on PATCH or DELETE is not a positive integer, for example `abc`, `0`, `-1` or `1.5` |
| 400 | `title must be 1-200 characters` | `title` is missing on POST, or is not a string, is empty after trimming, or is over 200 characters |
| 400 | `title or completed is required` | PATCH body has neither field |
| 400 | `completed must be true or false` | PATCH `completed` is not a boolean |
| 404 | `todo not found` | the id is valid but no todo has it |

The web page can show All, Active or Completed tasks. The filter is applied in the browser and is not saved between page loads.

## Layout
```
src/             Express server and SQLite repository
public/          Front end (HTML, CSS, JavaScript)
db/schema.sql    Database script
tests/           API tests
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
