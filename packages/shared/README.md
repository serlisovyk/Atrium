# @atrium/shared

📜 The contract between the API and the web app: zod schemas, the types inferred from them and the
constants both sides use (error codes, roles, event names, limits).

Neither app defines a request or a response of its own. The API validates a body and documents it
(OpenAPI) with a schema from here, the web app parses the answer with the same one, so a change to a
contract is one change in one place. An app never imports from another app; it imports from here.

## 🔌 Use

The package is private to the workspace. An app depends on it through `workspace:*` and imports from
the package root only:

```ts
import { loginRequestSchema, type LoginRequest } from '@atrium/shared'
```

The sources are in `src/<topic>/` (a topic per area: `auth`, `tasks`, `realtime`, `errors`, ...), each
with `constants/`, `schemas/` and `types/`; `src/index.ts` is the only public entry. The topics are
listed in [the map of the packages](../../ai/map/packages.md).

## 🚀 Scripts

Run from the repo root as `pnpm --filter @atrium/shared <script>`:

| Script          | What it does                                         |
| --------------- | ---------------------------------------------------- |
| `build`         | builds `dist/index.js` with Vite                     |
| `typecheck`     | `tsc --noEmit`                                       |
| `test`          | Vitest once (`test:watch` keeps it running)          |
| `test:coverage` | the same tests with a coverage report in `coverage/` |

The apps run and test against the built package, so run `pnpm build` after a fresh clone and after a
change here.
