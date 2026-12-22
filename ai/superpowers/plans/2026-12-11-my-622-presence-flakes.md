# Presence test flakes

**Goal:** MY-622: the presence integration spec and `statuses.integration.spec.ts` stop failing at
random. Tests only: no change to `apps/api/src` and no change of behavior, so no spec.

## Causes and evidence

Three failures were reported. Each has its own cause.

1. **`a leave without a join sends nothing`** (CI on `3648e32a`) and
   **`a person stays while one of their tabs is still in the room`** (local reviews): already fixed
   on `main` by `3c35b5d5`. The integration files shared one Redis, the Socket.IO Redis adapter
   joined the apps of every file into one cluster, and an app closed by the previous file made
   `fetchSockets` of the next file wait for its timeout, so a presence list came seconds late (or,
   after the timeout, not at all: the `saw []` of the second case). Since `3c35b5d5` the files run
   one at a time, and `createScene` waits for the owner's own list. On `main` the spec passed 27 of
   27 runs (15 alone, 12 of them under 40 busy loops on 28 cores) and the whole suite 2 of 2 on
   fresh containers: nothing left to reproduce for these two.
2. **Silence windows that start before the list of a join has arrived** (still there, found while
   reproducing). `join` answers the ack and only then starts the broadcast (`void afterJoin?.()`),
   and `fetchSockets` goes through Redis, so the list reaches the room some time after the ack. Two
   tests join and then wait `settle()` (300 ms) before `receivesNothing`:
   `a closed tab is not announced before the delay has passed` and
   `the list reaches no other room and nobody without access` (the `elsewhere` socket). A slow list
   lands inside the silence window and the test reports a leak that is not there. Reproduced
   deterministically with a temporary, uncommitted delay of up to 700 ms in `broadcastPresence`: 4
   of 6 runs red, always one of these two tests (400 ms fixed: both red). The rest of the spec is
   stable under the same delay, and the other specs listen with `ALL_EVENTS`, which has no presence
   event.
3. **`statuses > keeps the order after many moves between the same neighbours`** (5 s timeout under
   load). It makes 80 sequential authenticated HTTP calls with a database round trip each: 0.5-0.65
   s normally, 4.5 s with 60 busy loops on 28 cores (the limit is the Vitest default, 5 s). It is a
   load-bound test, not a timing contract; the unit project already has `testTimeout: 15_000`.

## Fix

- Presence spec: replace `settle()` by waiting for the list the join itself produces, registered
  before the join (`untilPresent`): the list with the member on `scene.projectSocket` in the first
  test, the list of the other project on `elsewhere` in the second. `settle` goes away. The silence
  windows stay as they were (`SILENCE_MS`, `receivesNothing`), so a server that really sends an
  extra list still fails them.
- `statuses`: a `15_000` timeout on that one test, the same value the unit project uses, as a named
  constant. Not a global change.
- Nothing in `src/`: the ack-before-broadcast order is not a bug (the ack only says the socket is in
  the room; a list is a notification), and awaiting the broadcast before the ack would not make
  delivery to the other sockets of the room synchronous anyway.

## Verification

- Red first: with the temporary delay, both tests fail before the change and pass after it.
- The six checks of `AGENTS.md`; the whole integration suite at least 3 times and the presence spec
  at least 30 times on throwaway containers, all green; the presence spec also under the delay.

## Not done

- `two tabs of one person are one entry` waits for a list that a late join list could satisfy: a
  weak assertion, not a flake. Left as is (no behavior to prove differently without a rewrite of the
  spec).
