---
name: web-feature
description: Add a new feature or screen to the web app, from an empty folder to a screen checked in the browser. Use when a task asks for a new web feature, screen or page of `apps/web`.
---

# Add a web feature

Rules: `ai/rules/architecture/web-and-boundaries.md`, `ai/rules/react/`, `ai/rules/css.md`,
`ai/rules/i18n.md`, `ai/rules/testing/`. The sample to copy: `features/saved` with
`pages/saved-page`; a step it lacks names a sample of its own. The API side, the shared schema
included, is `ai/skills/api-endpoint.md` and comes first. Skip a step the feature does not need.

1. **The folder.** `features/<name>/` with only the role folders it fills and an `index.ts` that
   exports what a page or another feature imports (`ai/rules/architecture/workspace-and-folders.md`,
   "Folders and indexes"; `ai/rules/style/`).
2. **The test first** for every step below, seen failing and committed with its code
   (`ai/rules/testing/`). The stubs and fixtures of the feature live in its `testing/`
   (`stubSavedApi`, `SAVED_TASK_ITEM`).
3. **Paths.** The API paths in `API_ROUTES`, the page path in `ROUTES` of `@shared/config`
   (`ai/rules/react/forms-and-ui-state.md`, "UI state").
4. **The service.** `<name>-service/<name>.service.ts`: a class over `BaseService` whose methods
   pass the response schema of `@atrium/shared` (`emptyResponseSchema` of `shared/api` for a `204`),
   exported as one instance (`savedService`); its spec covers what
   `ai/rules/testing/what-to-test.md` lists for a web service.
5. **Keys and queries.** A key per query in `API_QUERY_KEYS` (with its case in the spec beside it),
   then every hook in `queries/<name>.queries.ts`, returning ready values with `isPending`
   (`ai/rules/react/server-state.md`, decision `hooks-return-ispending`). A query the router also
   loads shares its `queryOptions` with the loader (`loadWorkspace` of `features/workspaces`).
6. **Mutations.** What a mutation refreshes is its `meta` (decision `query-client-defaults`). A
   toggle or an edit in place is optimistic, its cache patch a pure helper in `utils/` with its own
   spec; it patches, restores and refreshes every query that shows the value, another feature's too
   (`useSaveTaskMutation` and `patchTaskSaved` over `projectTasks`). A hook that adds a toast,
   navigates or joins another feature lives in `hooks/` (`useSetTaskSaved`).
7. **Real-time.** When the API emits an event about the data, a `use<Name>Realtime` hook with its
   subscriptions in `constants/` invalidates the keys the event touches (`useNotificationsRealtime`
   of `features/notifications`; with project rooms, `useMyTasksRealtime` of `features/my-tasks`;
   decision `events-invalidate-the-cache`).
8. **Page and route.** A page in `pages/<name>-page/` holds the `h1` and the feature's components,
   its width a `data-content-width` read by `ContentColumn` of `app/layout`; a route file in the
   layout's folder of `app/routes/` sets `head` over `getPageHead` with a `titles.*` key in both
   languages, and the layout's nav gets a link (`ACCOUNT_LINKS` of `app/layout`). The title is a row
   of `page-titles.spec.tsx` (`ai/rules/react/components.md`, "Accessibility in components"). The
   route tree regenerates on `dev` or `build`.
9. **The screen.** A component of the feature renders pending, error, empty and filled on the
   components of `@atrium/ui` (`SavedScreen`, `SavedItemSkeleton`; `server-state.md`), and its spec
   renders each state. Every string goes through `t`, `uk` first, in the locale file of its feature
   (`ai/rules/i18n.md`); styles in its own module on tokens (`ai/rules/css.md`). A missing building
   block goes into `@atrium/ui` with its showcase section (`components.md`).
10. **A form** is a field array in `constants/` and one `<Form>` (`forms-and-ui-state.md`;
    `LABEL_FORM_FIELDS` and `CreateLabelForm` of `features/labels`).
11. **An action with a key** is an entry in `SHORTCUTS` of `features/shortcuts` and in
    `COMMAND_DEFINITIONS` of `features/commands`, both calling one hook (`newTask` and
    `useOpenCreateTask` of `features/tasks`; `components.md`).
12. **Help.** A new module gets a section: an id in `HELP_SECTION_ID` of `shared/constants`, an
    entry of `HELP_SECTIONS` in `features/help` with its `help.sections` and `help.cards` keys, and
    `content/{uk,en}/<id>.md` (`ai/rules/i18n.md`; sample: `board`).
13. **Docs.** A row of the feature in the file of its group in `ai/map/web/features/`; a new module
    also gets a line in the features of the root `README.md` (`ai/rules/docs.md`). In the `docs:`
    commit, after the code.
14. **Check.** The commands under "Verification" in `AGENTS.md`, then the screen in the dev server:
    desktop and 390 px, keyboard and mouse, both schemes, the pending, error and empty states
    (`ai/workflow.md`, step 8). Then `ai/skills/self-review.md`.
