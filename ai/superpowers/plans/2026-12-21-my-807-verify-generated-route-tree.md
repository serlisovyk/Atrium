# Verify: the generated route tree is committed as the generator writes it

**Goal:** MY-807. The TanStack Router plugin writes `apps/web/src/app/route-tree.gen.ts` on every
`pnpm build`; the file is in `.prettierignore` and in the ESLint ignores. An agent committed it
after Prettier, the generator writes it differently, so every build dirtied `main` and no check
failed. `verify` fails when a generated file differs from the committed one after `build`. No
spec: the product does not change.

## Decisions of the plan

1. **Mechanism.** A list `GENERATED_FILES` in `verify.constants.js` (one entry today) and a step
   `generated` built by `buildGeneratedStep(files)` in `verify.utils.js`, run right after `build`,
   before `typecheck`, in the sequential group (`BUILD_STEP`, `TYPECHECK_STEP`). It runs
   `git diff --exit-code HEAD -- <files>`. A list, not one path, so a second generator output joins
   by one line. The step sits in `verify` and `verify:full` alike: both run the same sequential
   steps.
2. **Against `HEAD`, not the index.** `git diff --exit-code` alone compares the worktree with the
   index: a file edited and staged but not committed would pass. Against `HEAD` the build output
   must equal what is committed. An untracked generated file is not covered (the list holds tracked
   files).
3. **The message.** A step may carry a `hint`; `execute` appends it to the output of a failed step.
   The text names the files and says to commit the generator's output as it is, no Prettier.
   `git diff` prints the difference above it. The hint is data of the step, so a spec checks it, and
   no shell quoting (`cmd.exe` on Windows) is involved, unlike an `|| echo` in the command.
4. **Order in the run.** `build` writes the file, `generated` reads it, so the step is sequential
   after `build`; a failed `build` skips it like `typecheck`.
5. **Docs.** One line in `ai/rules/tooling.md` and one item in `ai/skills/self-review.md`. No
   decision record: no alternative worth recording was rejected.

## Steps

1. This plan and its line in `plans/README.md`, one commit.
2. Test first in `scripts/verify/verify.spec.js`, seen red: `buildGeneratedStep` command, hint with
   the file names. Then constants, util, `verify.js`: one `feat:` commit.
3. One `docs:` commit: `ai/rules/tooling.md`, `ai/skills/self-review.md`.
4. Check: `pnpm verify` on the clean branch (green, empty `git status`); once with
   `route-tree.gen.ts` reformatted in a throwaway commit (red with the message); drop it;
   `pnpm verify` green last.
