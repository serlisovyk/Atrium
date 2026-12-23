# A picture of another site is not loaded in a text

Date: 2026-12-23 · Status: accepted

## Context

A markdown text may name any address as a picture. A browser would fetch it as soon as the text is
on screen, so the owner of that site would learn the IP address, the browser and the time of
everyone who opens a description or a comment, a guest included. A tracking pixel needs no click.

## Decision

The renderer loads only `atrium-file:<id>`, through a link it asks the API for. A picture of any
other address is shown as a link with its alt text, so the reader decides whether to go there.

## Consequences

- A badge or a picture of another site is pasted as a file, or stays a link.
- No proxy: the API would fetch addresses written by users (SSRF) and pay for the traffic.
- A new renderer of markdown, an export or a mail included, keeps this rule.
