# LF line endings in the whole repo, on every OS

Date: 2026-12-18 · Status: accepted

## Context

The files were stored with LF, but `core.autocrlf=true` on Windows checked them out with CRLF. A
generator that writes LF (the router plugin and `route-tree.gen.ts`) then left the file modified
after every build and dev start, though its text was the same, and every commit printed
`LF will be replaced by CRLF`.

## Decision

- `.gitattributes` holds `* text=auto eol=lf`: every text file is LF in git and in the working tree,
  whatever `core.autocrlf` a machine has; git detects binary files by itself.
- Prettier writes LF (`"endOfLine": "lf"` in `.prettierrc`).

## Consequences

- A build leaves `git status` clean; no per-file exceptions in `.gitattributes`.
- A checkout made before this change keeps CRLF files until it is checked out again once
  (`git rm --cached -r . && git reset --hard` in a clean tree).
- Rejected: an `eol=lf` line for `route-tree.gen.ts` alone (the next generated file repeats it);
  leaving line endings to each machine's `core.autocrlf`.
