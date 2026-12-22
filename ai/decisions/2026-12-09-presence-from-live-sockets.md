# Presence is read from the live sockets of the room

Date: 2026-12-09 · Status: accepted

## Context

The project page shows who else has it open. The list could be stored (a Redis set with a heartbeat
per tab) or computed from the sockets that are connected right now.

## Decision

- The list is read from the room `project:<id>` with `fetchSockets()` (the adapter reaches every API
  instance): nothing is stored and nothing beats. A person with several tabs is one entry.
- On a join and a leave (`project:leave`) the whole list goes to the room at once as
  `project:presence`; the joiner gets it too, which is how a new tab learns the list. A socket
  disconnect is announced about two seconds later, one announcement per project: a reconnect (every
  15 minutes at token expiry, a reload) is back by then and nobody sees the person leave. The web
  keeps the list in component state, not in the query cache, and keeps the last one while its own
  socket is down.
- Taking access away broadcasts the list without the revoked people, by id, instead of trusting a
  read made while another instance is still processing the leave.
- A left page and lost access disappear at once; a closed tab about two seconds after its socket
  closed; a tab that lost the network by the Socket.IO ping timeout, up to about 45 seconds. That is
  accepted.

## Consequences

- No state to expire or to repair after a crash of an instance: a dead socket leaves with its
  connection.
- Every change costs one cross-instance read of the room, fine for a few viewers.
- Join and leave of one socket run in order, so a quick leave cannot overtake the access check of
  its join; a tab leaves only while connected (a closed socket would buffer the emit). A join answer
  does not wait for the list.
- Lists of two close changes can arrive out of order across instances; the next change corrects it.
- Rejected: a Redis set with a heartbeat (stale state, a timer per tab); a list in the join answer
  only.
