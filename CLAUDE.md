# Project rules

- Stack: Node.js 24+, Express, built-in `node:sqlite`, plain HTML/CSS/JS front end.
- Commands: `npm start`, `npm test`.
- Route handlers live in `src/app.js`, SQL in `src/db.js`, schema in `db/schema.sql`.
- Use parameterised SQL. Render user text with `textContent`, never `innerHTML`.
- Every behaviour change needs a test.
- Work on a feature branch named `feature/<JIRA-KEY>-short-name`; put the Jira key in commit messages.
- Never pass a human approval gate without an explicit "approved" from the user. Log each decision in `docs/approvals.md`.
