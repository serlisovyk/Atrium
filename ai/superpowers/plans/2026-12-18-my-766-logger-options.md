# Readable request-logger options

**Goal:** MY-766. `getLoggerConfig` reads as a list of names; the request is parsed once;
`common/logger` no longer knows the routes of features. The logs stay the same, so there is no spec.

## Author's answers (issue, 2026-12-18)

1. The request is parsed once: the result is cached on the request object through a `WeakMap` in the
   logger utils.
2. The hidden and lowered paths are constants in their owner modules (invites, password-reset,
   system), collected in one place outside `common`; no registration through a provider.

## Design

- `logger.utils.ts`: `toRequestId`, `serializeRequest`, `serializeResponse`, `toRequestLogLevel`,
  `toRequestMessage`, `toErrorLogObject` are named functions; `logger.config.ts` only lists them.
  `customAttributeKeys` is the constant `LOG_ATTRIBUTE_KEYS`. The levels use the existing
  `LOG_LEVEL` of `shared/constants`, not new strings.
- `LoggedRequestProps` replaces `RequestProps` (one name, in `logger.types.ts`).
- One parse: the url of a request (`url`, `originalUrl`) is parsed once per request object and kept
  in a module `WeakMap`; the message, the level and the serializer read it. The user and the
  workspace are set later by the guards, so they are read fresh at every log line (a cached parse
  made `userId` vanish: seen in the e2e test).
- Paths: `LoggerModule.forRoot(paths)` takes `LogPaths` (`secretSegments`, `quietPaths`);
  `createPathRules` builds the secret pattern and the quiet set once. The owners export
  `INVITE_LINK_SEGMENT`, `PASSWORD_RESET_SEGMENT`, `HEALTH_SEGMENT` (their controllers use them as
  the route), and `src/app.constants.ts` collects them as `REQUEST_LOG_PATHS` for `AppModule`.
  `SECRET_PATH_PATTERN` and `HEALTH_PATH` leave `common/logger`.

## Steps

1. `docs:` this plan.
2. `refactor:` the logger tests first (the unchanged behavior through the new signatures, the single
   parse), then the utils, config, module, the owners' constants and `app.constants.ts`.
3. `docs:` the style rule and the self-review line, the logger map if it names the moved constants,
   the plans index.

## Verification

The checks of `AGENTS.md`, the API integration suite on a throwaway Postgres, and a manual compare
of the request logs before and after with curl (level, message, `requestId`, `userId`, an invite
link, a password-reset link, `/health`).
