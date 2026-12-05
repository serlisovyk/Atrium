# Errors are translated by code, in the web app

Date: 2026-12-05 · Status: accepted

## Context

The interface is Ukrainian and English. Every API error already carries a stable `code` and an
English `message` (`ai/rules/api.md`). Something has to turn an error into text in the user's
language, and the forms validate fields with the same zod schemas on both sides.

## Decision

- The API never translates. Every error carries a stable `code`; the web app translates through
  i18next by `code`.
- `message` stays English, for developers and logs; the web app never shows it.
- The web app validates form fields with the same zod schemas from `@atrium/shared` and its own
  translations of their issues.
- Field `details` will carry a per-field code instead of English text when the first screen needs
  it (MY-411, the login and registration screens). The contract does not change now.

## Consequences

- Translations live in one place, `apps/web`; a new language touches no API code.
- A new error code needs a translation key in both locales, in the same change.
- Rejected: translating on the API by `Accept-Language` (`nestjs-i18n`). Translations would live in
  two places, and the messages of zod would have to be translated on the server.
