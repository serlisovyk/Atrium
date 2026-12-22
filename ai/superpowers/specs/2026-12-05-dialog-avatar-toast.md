# Dialog, avatar and toast

Spec for MY-418: three components of `@atrium/ui` that the workspace screens need (create, delete
and transfer ownership in a dialog, the member list with avatars, the result of an action in a
toast). The set is named in "UI base" of `2026-12-04-account-and-workspaces-design.md`. Every string
is a prop: the components hold no text and no i18n.

## Dialog

A modal on the native `<dialog>`, controlled by its parent.

- Props: `title`, `closeLabel`, `isOpen`, `onClose`, `children`.
- `isOpen` becoming `true` opens it with `showModal()`; becoming `false` closes it. While it is
  closed the body is not rendered, so a form inside starts empty the next time.
- The title is an `h2` and the accessible name of the dialog (`aria-labelledby`).
- A close button with the accessible name `closeLabel` sits in the header, before the body: it takes
  the first focus when the dialog opens.
- Escape and the close button close it; `onClose` is called once for each close, whatever the cause,
  and the parent sets `isOpen` to `false` in it.
- The page behind is inert and the focus returns to the element that opened the dialog: both are the
  browser's own behavior of `showModal()`.
- A click on the backdrop does not close it.

## Avatar

A round badge with the initials of a person.

- Props: `id`, `name`.
- The initials: the first letter of the first word and of the last word of `name`, upper case, split
  on any whitespace, extra spaces ignored. One word gives one letter; Cyrillic works the same; an
  empty name gives no initials.
- The colour is one of six pairs of background and text, chosen by a hash of `id`: the same `id`
  always gives the same pair. The pairs are tokens `--color-avatar-1..6` and
  `--color-avatar-1..6-text`, with values for both themes; every pair keeps 4.5:1 for the initials.
- The accessible name is `name` (`role="img"`); the initials themselves are not read.

## Toast

A short message that announces itself and goes away.

- Props: `message`, `closeLabel`, `onClose`, `duration` (milliseconds, 5000 by default).
- It is a `role="status"` region, so a screen reader announces it without taking the focus.
- It calls `onClose` once after `duration` and when the close button, named `closeLabel`, is
  pressed; the parent removes it. A change of `duration` restarts the timer.
- Only the component: the queue, the provider and `useToast` come with the first screen that needs
  them.

## Not in scope

Closing on the backdrop, sizes and images of the avatar, toast variants and stacking, using the
components in `apps/web`.
