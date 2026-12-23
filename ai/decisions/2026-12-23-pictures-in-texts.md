# A picture of a text is a file of its own, swept by searching the texts

Date: 2026-12-23 · Status: accepted

## Context

A markdown text stores a picture as `![name](atrium-file:<id>)`: a link to the storage expires and
shows its address (`s3-file-storage`). No task owns such a file, so nothing says when it is no
longer needed, and a guest must see the pictures of what they read and no others.

## Decision

- The purpose `text_image`, uploaded through the one flow of every file by whoever may comment.
- A nightly sweep removes a picture older than seven days whose id is in no task description (trash
  included), comment, project description or task template description. There is no table of usages.
- A guest gets a link to a picture they uploaded, or whose id is in a text of a project they are a
  guest of, tasks in the trash left out; other members get every file of the workspace, as before.
- Both questions are asked by the leaf `tracker/text-images`: one statement over the four tables for
  any number of ids.

## Why no table of usages

It would have to follow every write of four texts, with their copies from templates, restores and
cascades, and a missed path loses a picture for good. The texts are the truth; reading them costs a
scan a night per batch of ids, and for a guest the texts of their own projects.

## Consequences

- The race: the sweep locks the rows of the files and searches the texts again before it releases
  them, but a text save takes no lock. One that commits between that search and the release, with
  the id of a picture that was in no text for a week, ends with a broken picture.
- A picture cut out of a text and pasted back after a sweep is gone; so is the one of a draft not
  saved for seven days.
- A guest who learns the id of a picture of another project of the workspace and writes it into a
  text they can write gets its link. An id is random and reaches only those who saw the text.
- A new kind of markdown text joins the statement, or the sweep removes its pictures.
- The sweep reads the four tables without an index, once per batch of 333 pictures and once more for
  a batch it releases from. If that becomes slow: a table of usages or a trigram index.
