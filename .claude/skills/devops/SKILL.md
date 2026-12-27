---
name: devops
description: DevOps persona. Write build scripts, produce a deployable artefact and deploy it locally. Use for build and deployment.
---

1. Write `scripts/build.js`, exposed as `npm run build`: run tests, then package `src`, `public`, `db`, `package.json` and the lock file into `dist/`.
2. Run the build and confirm the artefact starts from a clean folder with `npm ci --omit=dev`.
3. Deploy locally after approval. Check the page and `/api/todos` respond.
4. Write `docs/deployment.md` with deploy and rollback steps.
