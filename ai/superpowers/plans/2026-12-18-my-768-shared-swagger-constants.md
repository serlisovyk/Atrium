# Shared swagger parameters and descriptions

**Goal:** MY-768. The path parameters and error descriptions that several `*.swagger.ts` files copy
live once in `apps/api/src/shared/constants/swagger.constants.ts` (the rule is already in
`ai/rules/style/files-and-names.md`, "Swagger"); a `*.swagger.ts` keeps only the constants of its
own routes. No behavior changes; the OpenAPI document stays the same except the aligned texts.

## What is copied today

| Constant                        | Files | Texts                                                                                                         |
| ------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------- |
| `SLUG_PARAM`                    | 19    | one                                                                                                           |
| `KEY_PARAM`                     | 16    | one                                                                                                           |
| `NUMBER_PARAM`                  | 7     | one (renamed `TASK_NUMBER_PARAM`)                                                                             |
| `UNAUTHORIZED_DESCRIPTION`      | 18    | one                                                                                                           |
| `PROJECT_NOT_FOUND_DESCRIPTION` | 10    | three: 8 with "...that the caller may see: the same answer for all.", `projects` and `project-guests` drifted |
| `ARCHIVED_DESCRIPTION`          | 8     | 7 "The project is archived: `PROJECT_ARCHIVED`.", `task-linking` says it of two projects (its own)            |
| `ID_PARAM`                      | 7     | five: "The id of the label / sprint / status / task template / account."                                      |
| `FORBIDDEN_DESCRIPTION`         | 8+    | seven different texts, one per route group                                                                    |

## Author's answers (issue, 2026-12-18)

1. **`ID_PARAM`.** Its description names the resource, so one shared copy would say "The id of the
   resource." and lose information in 7 routes. Answer: **not shared**; it stays in each file (five
   texts, not copies). Alternative: a shared generic text.
2. **`FORBIDDEN_DESCRIPTION`.** The issue speaks of two texts, but 403 means a different thing per
   route (guest only; member or guest; a guest and the assignee; the author of an entry; the role
   hierarchy). Answer: share only the text that is the same
   (`The caller is a guest of the workspace.`: `labels`, `sprints` and the
   `CREATOR_FORBIDDEN_DESCRIPTION` of `task-templates`) as `FORBIDDEN_DESCRIPTION`; the others stay
   local under names that say whose rule they describe. Aligning the meanings into one text would
   make the document wrong.
3. **`PROJECT_NOT_FOUND_DESCRIPTION`.** Align the two drifted texts (`projects`, `project-guests`)
   to the majority text. Answer: yes; this is the "aligned texts" difference of the issue.
   `ARCHIVED_DESCRIPTION` of `task-linking` stays local as `LINK_ARCHIVED_DESCRIPTION`.

## Design

- `shared/constants/swagger.constants.ts` exports `SLUG_PARAM`, `KEY_PARAM`, `TASK_NUMBER_PARAM`,
  `UNAUTHORIZED_DESCRIPTION`, `PROJECT_NOT_FOUND_DESCRIPTION`, `ARCHIVED_DESCRIPTION`,
  `FORBIDDEN_DESCRIPTION` (per the answers above), each `as const` like today. Re-exported from
  `shared/constants/index.ts` (a minimal edit: other tasks touch that file too).
- Every `*.swagger.ts` drops its copy and imports from `@shared/constants`; the import sits in the
  group order of `ai/rules/style/imports-and-exports.md`. Constants built from a shared one
  (`LABEL_NOT_FOUND_DESCRIPTION` and the like) stay.
- Local constants that would collide in name or meaning with a shared one are renamed.

## Verification

- Save `/api/v1/docs-json` from `main` before the change (own server, own Postgres and Redis); save
  it after; diff the JSON. Allowed differences: only the aligned texts of answers 2 and 3. Every
  difference is listed in the report.
- The usual checks, the API integration suite, a manual call of a few routes (401, 404, 403 on the
  changed ones).
- No unit test applies: there is no logic, only constants; the OpenAPI diff is the test.

## Steps (each is a commit)

1. `docs:` this plan.
2. `refactor:` `swagger.constants.ts` and every `*.swagger.ts` use it.
3. `docs:` `ai/skills/api-endpoint.md` (swagger step: the common constants from
   `@shared/constants`), one line in `ai/skills/self-review.md` (already names "a swagger constant a
   second module uses"; check its wording), the map line for `shared/constants` if it lists files.
