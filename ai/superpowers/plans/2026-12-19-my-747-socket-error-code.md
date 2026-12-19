# Required code in `toSocketError`

**Goal:** MY-747. `toSocketError` in `apps/api/src/modules/realtime/realtime.utils.ts` loses the default
`SOCKET_ERROR_CODE.UNAUTHORIZED`; both calls in `realtime.gateway.ts` already pass their code.

## Changes

1. `toSocketError(code: SocketErrorCode)`: the parameter is required. The `SOCKET_ERROR_CODE` import stays only
   if `realtime.utils.ts` still uses it.
2. Unit spec `apps/api/tests/unit/realtime.utils.spec.ts`: `toSocketError` puts the passed code in `data.code`
   and in the message, for both codes in use (`UNAUTHORIZED`, `INTERNAL`).

## Order and tests

One `refactor:` commit with the spec and the code. The spec is a guard: behavior of the passed code does not change,
so it also passes before; "no argument does not compile" is shown by `pnpm typecheck`.

## Verification

The checks of `AGENTS.md`; the integration suite on throwaway containers; a socket connected to the own server with
no token and with a bad token, `data.code` shown in the error.
