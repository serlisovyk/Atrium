# Map: web app, folders

`apps/web`. The index is `README.md`.

| Folder / file                     | Holds                                                            |
| --------------------------------- | ---------------------------------------------------------------- |
| `src/main.tsx`                    | the entry: mounts the app, imports `app/styles.css`              |
| `src/app/`                        | `App`, `providers/`, `router.ts`, `routes/`, `route-tree.gen.ts` |
| `src/app/layout/`                 | `BaseLayout` and the layouts, sidebars, header, toast host       |
| `src/pages/`                      | the pages the routes render, `types/` their props                |
| `src/features/<name>/`            | a feature: an index, role folders, `testing/` (spec stubs)       |
| `src/shared/forms/`               | `Form`: a schema and a field array                               |
| `src/shared/filters/`             | `ListFilters`, `useSearchText`, filter utils                     |
| `src/shared/upload/`              | `useUploadFileMutation`, `uploadFile`, `PictureSettings`         |
| `src/shared/api/`                 | `API`, `BaseService`, the `401` refresh, query client            |
| `src/shared/components/`          | `PersonAvatar` and others several features use                   |
| `src/shared/markdown/`            | `Markdown`: the one renderer, mentions and pictures included     |
| `src/shared/picture-insert/`      | paste and drop of a picture into a markdown field                |
| `src/shared/mentions/`            | contexts of mentions: names shown, people listed for `@`         |
| `src/shared/drafts/`              | text drafts in `localStorage`                                    |
| `src/shared/recent-tasks/`        | the last opened tasks in `localStorage`                          |
| `src/shared/command-usage/`       | how often each palette command ran, in `localStorage`            |
| `src/shared/first-steps/`         | the «hide first steps» flag per workspace, in `localStorage`     |
| `src/shared/toast/`               | `useToastStore` and its hooks                                    |
| `src/shared/session/`             | `useAuthStore` (the token), `useAccessToken`                     |
| `src/shared/realtime/`            | the socket, `RealtimeConnection`, room and event hooks           |
| `src/shared/config/`              | `ROUTES`, `API_ROUTES`, `API_QUERY_KEYS`                         |
| `src/shared/hooks/`               | hooks used by several features                                   |
| `src/shared/constants/`, `utils/` | `APP_NAME`, `MODULES`; `storage`, `getPersonName`                |
| `src/shared/types/`               | shared types                                                     |
| `src/shared/i18n/`                | i18next in `uk` and `en`, `locales/{uk,en}/<group>.ts`           |
| `src/shared/testing/`             | generic test helpers: rendering, a `fetch` stub                  |
| `public/`, `index.html`           | favicons, manifest, `robots.txt`; the meta tags                  |
| `vite.config.ts`                  | plugins, module side effects, dev proxy; `vitest.config.ts`      |
| `e2e/`                            | Playwright: the config, the scenarios, the seed, the axe check   |

Scripts: `apps/web/package.json`; `dev` listens on port 5173 and proxies `/api` to `API_URL`.
