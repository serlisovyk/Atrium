# No email, links instead of letters

Date: 2026-12-04 · Status: accepted (not implemented)

## Context

People must join a workspace and recover a lost password. The usual way is email: a verification
letter, a reset letter, an invitation letter. That needs a mail provider, sender-domain setup and
deliverability work, none of which the project can show as its own, and the author does not want it
now or later.

## Decision

- Atrium never sends email: no verification, no reset by email, no notification by email.
- Joining a workspace goes by an invite link made by an owner or an admin; recovering a password goes
  by a reset link made by the server admin (`2026-12-04-server-admin-by-env.md`).
- Both are one mechanism: a random one-time token in a link, stored only as a hash, with an expiry.
  The person who made the link passes it on by a messenger.
- Registration is open and the email is just a unique login, not verified.

## Consequences

- No mail dependency, no templates, no queue for letters; the API stays self-contained.
- An unverified email is not a proof of identity: nothing may trust it beyond being a unique login.
- A lost password needs a human, the server admin; that is accepted for a project of this size.
- Notifications by email are not planned for a later phase either; in-app notifications are the way.
- Rejected: a "create user" form with a temporary password and a forced change (familiar from
  corporate tools, but the admin then knows the password, and an existing account still needs an
  invite to join a workspace).
