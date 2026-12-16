# Map: web app, folders

| Folder / file                     | Holds                                                                                                           |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `src/main.tsx`                    | the entry: mounts the app, imports `app/styles.css`                                                             |
| `src/app/`                        | `App`, `providers/`, `router.ts`, `routes/`, `types/`                                                           |
| `src/app/layout/`                 | `components/` (`BaseLayout`, `ContentColumn`, ...), `hooks/`, `sidebar-store/`, `utils/`                        |
| `src/pages/`                      | the pages the routes render, `types/` their props                                                               |
| `src/features/<name>/`            | a feature: an index, role folders, `testing/` (spec stubs)                                                      |
| `src/shared/forms/`               | `Form`: a schema and a field array (`variant` title or chip); `components/`, hook, utils                        |
| `src/shared/filters/`             | `ListFilters`, `useSearchText`, `searchParamTextSchema`, value utils                                            |
| `src/shared/api/`                 | `API`, `BaseService`, `401` refresh, query client, API errors                                                   |
| `src/shared/components/`          | `ButtonLink` (a router link as a `Button`), `HelpTopicLink`, `PrivacyLink`, `Pager`, `Logo`, `ConnectionStatus` |
| `src/shared/markdown/`            | `Markdown` (react-markdown + GFM, no raw HTML), task checkboxes                                                 |
| `src/shared/drafts/`              | text drafts in `localStorage`: `useDraft`, `DraftNote`, clean-up on logout and at app start                     |
| `src/shared/recent-tasks/`        | the last opened tasks in `localStorage`, cleared on logout                                                      |
| `src/shared/command-usage/`       | how often each palette command was run, in `localStorage`, cleared on logout                                    |
| `src/shared/first-steps/`         | the per-workspace «hide the first-steps card» flag in `localStorage`, cleared on logout                         |
| `src/shared/toast/`               | `useToastStore` (a message, a link or an action), its hooks; `ToastHost`                                        |
| `src/shared/session/`             | `useAuthStore` (the token), `useAccessToken`                                                                    |
| `src/shared/realtime/`            | the socket, `RealtimeConnection`, room and event hooks, the offline flag                                        |
| `src/shared/config/`              | `ROUTES`, `API_ROUTES` (API paths), `API_QUERY_KEYS`                                                            |
| `src/shared/constants/`, `utils/` | `APP_NAME`, `MODULES`; `storage` (zod), `safeStorage`, `isMacPlatform`                                          |
| `src/shared/types/`               | shared types: `HelpSectionId`                                                                                   |
| `src/shared/i18n/`                | i18next in `uk` and `en`, the locales, `utils/`                                                                 |
| `src/shared/testing/`             | generic test helpers: rendering, a `fetch` stub                                                                 |
| `public/`, `index.html`           | favicons, manifest, `og-image.png`, `robots.txt`; the meta tags                                                 |
| `vite.config.ts`                  | router plugin, React Compiler, dev proxy; `vitest.config.ts`                                                    |
| `e2e/`                            | Playwright: the config (starts both servers), the scenarios                                                     |
