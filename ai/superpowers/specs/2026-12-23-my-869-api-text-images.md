# MY-869: pictures in texts

## Upload

`POST /workspaces/:slug/files` and `.../:id/confirm` take the purpose `text_image`: PNG, JPEG or
WebP up to 5 MiB, every role including a guest. The confirmed file is WebP without metadata, the
longer side at most 4096 px, never enlarged, with no preview. It is not an attachment or an icon:
giving it to one is `422` `FILE_PURPOSE_MISMATCH`.

## Links

`POST /workspaces/:slug/files/links` takes every role (no more `403`). The body and the answer do
not change. A link of a `text_image` is inline.

| Caller               | Gets a link for                                                |
| -------------------- | -------------------------------------------------------------- |
| owner, admin, member | a `ready` file of the workspace, as before                     |
| guest                | a `ready` `text_image` of the workspace that they uploaded, or |
|                      | whose id is in a text of a project they are a guest of         |

A text of a project: its description, the descriptions of its tasks outside the trash and their
comments, the descriptions of its templates. Every other id is absent from the answer, as an unknown
one. A guest of no project gets only their own uploads.

## The nightly sweep

A `ready` `text_image` older than 7 days whose id is in no task description (the trash included),
comment, project description (archived included) or template description is released and removed
with its object. A pending upload ends after a day, as every other.
