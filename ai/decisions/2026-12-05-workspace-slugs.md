# Workspace slugs: transliterated, unique, suffixed

Date: 2026-12-05 · Status: accepted

## Context

A workspace is addressed by a slug in the URL, unique across the server. Names are mostly Ukrainian
(`Мій простір`), and a person should not have to type a slug to create one.

## Decision

- The slug is built from the name with an own table of the official Ukrainian transliteration (Cabinet
  of Ministers, 2010) plus `ы э ъ ё`; no dependency. The format is lowercase latin letters, digits and
  hyphens, no hyphen at the edges, 3 to 48 characters.
- A built slug that is empty or shorter than 3 characters is `workspace`.
- A taken built slug gets `-2`, `-3`, ...; the unique constraint decides, one insert per attempt, so
  two requests never get the same slug. A slug the client sent is never changed: taken is `409` with
  the field code `SLUG_TAKEN`.

## Consequences

- Creating a workspace never fails because of a name, only because of a slug the client chose.
- Slugs are global: a name taken by another user gets a suffix; an attempt limit turns a hopeless case
  into `409`.
- Rejected: a transliteration library (a dependency for one table); a random suffix (unreadable URLs);
  `409` for a built slug too (a person who typed only a name could not fix it).
