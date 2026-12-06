# CLAUDE.md

`AGENTS.md` is the single source of truth for working in this repo: same rules for every AI agent.
Nothing agent-specific is duplicated here.

@AGENTS.md

Orientation: a pnpm monorepo in strict TypeScript with a Vite + React SPA in `apps/web`, a NestJS
REST API in `apps/api` and the shared zod schemas in `packages/shared`; agent docs in `ai/`: start
with `ai/map.md` (index) and `ai/map/` (a map per area), which also say what is still planned.
Verify with the commands under "Verification" in `AGENTS.md`.

`ai/skills/` hold plain Markdown playbooks, not Claude Code skills: open them with the file tools when
the task matches.
