# Style: general

## General

- **Names are whole words**: no one-letter name (ESLint `id-length` in `apps/api/tests`, `_` aside)
  and no `h`, `stored`, `found` or `as` for a harness, a stored row, a found row or an actor:
  `harness`, `storedLink`, `actor`. A response of a verb is `<verb>Response`.
- **No comments in code**: TypeScript, TSX, CSS and the root configs. Names and small functions say
  what the code does; a durable "why" goes to a rule, a map (`ai/map.md`, `ai/map/`) or a decision
  record. It holds for tests and `tests/support` too: no `//`, no `/** */`.
- Early `return` instead of nested `if` / `else`; no nested ternaries. An `else` is written only
  with braces (`} else { … }`), never `} else x()` on one line (ESLint `curly: consistent`).
- **Loops:** `for…of` over a collection; a batch or a poll is a `while` over a named flag
  (`hasMore`; ESLint rejects `while (true)`). No `do…while` and no `for (let i …)`.
- **No `(await a) ?? (await b)`:** the first lookup is a guard (`if (found) return found`), then the
  second. Two lookups of one shape are one private method called twice.
- A fallback or default that is an object literal (`?? { … }`, a default return) is a named
  constant, never an inline literal.
- A function that may return nothing returns early with a bare `return` guard; never
  `return condition ? value : undefined` and never `return undefined`.
- **Methods of a class:** the public ones above the private ones, the order of the lifecycle hooks
  and the entry points first.
- **Shared lines come before the branch:** what every branch uses (a destructuring, class names) is
  computed once above the guard; a branch holds only what differs, never a copy of the lines above.
- **A decision between returns is a guard or a `switch`**, not a ternary of two returned values. A
  `switch` over a code or a union has one `case` per value and a `default`; inside a case, an
  `if (...) return X` guard, then `return Y`.
- **No `await` inside a ternary, no conditional spread with a ternary.** A value that needs an
  `await` behind a condition is a guard or a small private method (`if (!statusId) return …`, then
  the awaited call); a spread of optional fields (`...(page === undefined ? {} : { skip, take })`)
  is built beforehand by a function (`toPagination(page, pageSize)`), the query keeps the name. A
  short ternary of two values in an assignment (`const type = isLeaving ? A : B`) stays.
- **Two scenarios are two methods.** A method that branches on who calls it (leaving a workspace and
  removing a member) is split into one method per scenario with the shared part in a private method.
- **One-line guards:** an `if` whose body is a single `return`, `continue` or `break` is one line
  without braces: `if (storedLanguage) return storedLanguage`; a `throw` too, when it fits. An `if`
  whose body is an assignment or a call gets braces, even when it is one line, and so does every
  `if` whose body would wrap onto the next line (ESLint `curly: multi-line`); a long condition is
  named first.
- **One-line callbacks:** a callback that is one call is an arrow without braces
  (`onSelect={() => setLanguage(language)}`); a callback that only forwards is the function itself
  (`afterEach(cleanup)`). Tests too, whenever the line fits the print width: `test`, `beforeEach`,
  `afterEach`, `afterAll`, `waitFor`, `act`, `expect(() => …)`:
  `afterEach(() => vi.restoreAllMocks())`,
  `await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))`, `afterAll(() => app.close())`
  (no `async` / `await` around a single returned promise). Braces stay when the body is an
  assignment, when `beforeEach` would return a function (Vitest runs it as the teardown:
  `stubWorkspacesApi()` returns the `fetch` mock) and when `act` would get a value back
  (`vi.advanceTimersByTime`), which makes it return a promise.
- **A named arrow whose body wraps gets braces.** A `const` helper or a function property
  (`mutationFn`, `onSuccess`, `beforeLoad`, `useFactory`) whose expression body Prettier moves to
  the next line is written with `{}`: `return` the value, or no `return` when it gives nothing back
  (`const leave = () => { mutate(…) }`). A body that fits on the line stays without braces; an
  inline callback argument follows Prettier.
- **A library options object is built from names.** The options of a library (pino, a queue, a
  throttler) list named functions and constants; an inline lambda there only forwards its arguments
  to a named function and holds no logic.
- **A clean `return`:** a name, a literal, one call or a boolean of names; a field of a returned
  object is a name, a literal or one call too. A `reduce`, a `map`, a comparison, an arithmetic
  expression, an `await` or a ternary is computed into a `const` first:

  ```ts
  const taskIds = tasks.map(({ id }) => id)
  const hasTasks = taskIds.length > 0

  return { taskIds, hasTasks }
  ```

  A predicate (`isNotFoundError`, `isServerAdmin`) returns its final comparison, or a boolean of
  comparisons, directly: `return error.code === NOT_FOUND_ERROR_CODE`; a `const` would only repeat
  the function's name.

- **A `Map` of built values is filled in a loop.** `new Map(list.map(…))` stays for a short pair
  (`[id, url]`, `[row.id, row]`). When the value is an object literal or the pair wraps onto several
  lines, declare the empty `Map`, go over the list with `for…of`, name what is computed and call
  `set`; never a nested `return new Map(list.map(() => [id, { … }]))`.
- **Named conditions:** a long condition becomes named `const`s or early returns, one idea per line.
- Booleans start with `is`, `has`, `can` or `should` (`isPinned`, `hasDeadline`). A variable that
  holds a thing is a noun phrase that names it (`storedToken`, `storedUser`), never a bare adjective
  or participle (`stored`, `found`).
- **A regular expression is a named constant** (`POSTGRES_PROTOCOL_PATTERN`), never an inline
  literal; an assertion in a test may keep one (`toThrow(/PORT/)`).
- No magic numbers or strings: a value used in more than one place, or a limit, is a named constant
  (`ACCESS_TOKEN_TTL`, `PLANNER_STEP_MINUTES`). A number, a selector or an option object gets its
  constant in the unit's `constants/<name>.constants.ts` (`POPOVER_OFFSET`, `MENU_ITEM_SELECTOR`).
- **Blank lines group steps** (read, compute, write). Consecutive declarations are separated by a
  blank line (`const { t, i18n } = useTranslation()`, a blank line, `const currentLanguage = ...`);
  only a run of one kind (refs, `useId`) stays together. A multi-line statement is its own
  paragraph; a guard is its own paragraph, together with a `const` made only for it. A block of one
  or two lines has no blank line inside. A hook call (`const queryClient = useQueryClient()`) is
  followed by a blank line.
- Destructure in callbacks (`({ id, title }) =>`), not a repeated `task.id`.
- Parameter names say what they are (`userId`, `workspaceId`), not a bare `x` or `data`.
- **Functions:** an exported top-level function, a component and a hook are function declarations;
  an arrow function is for a callback, a handler inside a component or a small local helper.
- **A script catches its error inside its function** (`try` / `catch` / `finally` in `run`, which
  sets `process.exitCode`); the file ends with `void run()`, never `.catch(...)`.
- **In YAML config, a short list repeated across entries is written in flow style**
  (`[minor, patch]`), not as a block list; no anchors in files GitHub parses unless its docs support
  them.
