# Who is in the project now

Spec for MY-514: the project page shows the avatars of the other people who have the project open.
The gateway is `2026-12-08-socket-gateway.md`, the web client `2026-12-09-web-realtime.md`. The
author's answers of 2026-12-09 are built in.

## Server

- The presence of a project is the set of people with a live socket in its room `project:<id>`, read
  from the adapter (`fetchSockets()`), so it counts the sockets of every API instance. Nothing is
  stored and there is no heartbeat.
- Several sockets of one person are one entry. An entry is `{ id, name }`; the list is ordered by
  name, then id.
- The whole list is sent to the room as `project:presence` with `{ projectId, users }`:
  - after a socket joined the room (`project:join` answered `{ ok: true }`); the joiner gets it too,
    which is how a new tab learns the current list;
  - after a socket left it (`project:leave`, request `{ projectId }`, no answer);
  - about two seconds after a socket disconnected, once per project room it was in (closed tab,
    network loss at the Socket.IO ping timeout, session ended, token expired): a person who
    reconnects meanwhile (a token refresh every 15 minutes, a reload) is back in the room by then,
    so the list is unchanged and nobody sees them leave;
  - after access was taken away from a user (`revokeProjectAccess`, `revokeWorkspaceAccess`): for
    each affected project room, without that user.
- The list never goes outside its room. A user without access to the project is refused at the join,
  so it is not in the room and gets nothing. A leave of a room the socket is not in does nothing and
  sends nothing.
- Guests are in the project room of their project, so they see the others and are seen.
- A tab that left the page or lost access disappears at once; a closed tab about two seconds after
  its socket closed; a tab that lost the network by the ping timeout (up to about 45 s). Nothing is
  added to make that faster.
- The answer to `project:join` does not wait for the list.

## Web

- The header of the project page shows a stack of avatars (initials) of the others: the viewer is
  never in it, and when nobody else is there the stack is not rendered.
- At most 4 avatars; more people give a «+N» chip. Hovering an avatar shows the name in a tooltip
  below it (it covers no neighbour); the «+N» tooltip lists the remaining names. The avatars are not
  focusable: the keyboard and a screen reader get the names from the `aria-label` of the stack,
  which lists everyone («Now in the project: ...»). The avatars stand side by side, each with a ring
  of the surface colour, so initials are never covered.
- Another tab of the same person is not shown (it is the viewer).
- Leaving the project page (another page, another project) sends `project:leave`. A reconnect joins
  again and the join brings a fresh list. While the tab has no connection it keeps the last list;
  the next one replaces it, so nothing blinks.
- Light and dark themes, a 390 px wide screen: the actions of the header wrap, so a stack that does
  not fit next to the buttons goes on its own line; the «New task» button never wraps its text.

## Not in this change

Photos (MY-554), presence on the workspace page or on a task, cursors or «is editing», a list in the
sidebar, a faster disappearance after a network loss, leaving the workspace room.
