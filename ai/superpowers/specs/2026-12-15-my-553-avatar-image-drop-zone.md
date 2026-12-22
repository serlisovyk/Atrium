# Avatar image and file drop zone

Spec for MY-553: two additions to `@atrium/ui`. Storing the file, cropping and the screens that use
them are web tasks (MY-556, MY-558); the component showcase (`/dev/ui`) gets the examples.

## Avatar: an image

- `Avatar` takes an optional `src`. Without it nothing changes: the initials on the tone of the id.
- With `src` the initials stay on screen while the image loads and show again if it fails, so the
  circle is never empty. When the image has loaded it covers the avatar and the initials go away. A
  new `src` starts again from the loading state.
- The image is decorative (`alt=""`): the avatar keeps its role `img` and the name of the person as
  its label.
- The image fills the avatar and is cropped to it (`object-fit: cover`).
- `shape` is `circle` (default) or `square`. The square one has rounded corners and is for the icons
  of a workspace and a project; it has the same size as the circle.

## File drop zone

`FileDropZone` picks one file by a click, the keyboard or a drop, and checks it before it leaves the
component.

- The zone is one real `button`: its name is the `label` text, its description (`aria-describedby`)
  is the `description` text (the limits, for example «PNG or JPEG, up to 2 MB») and the error when
  there is one. Enter and Space open the browser's file picker, like a click. A hidden file input
  with the `accept` value does the picking.
- `accept` is the list of an input's `accept` attribute: extensions (`.png`), exact types
  (`image/png`) and wildcards (`image/*`), separated by commas, case-insensitive. An empty `accept`
  takes any type. `maxSize` is a limit in bytes.
- A file of a wrong type or over `maxSize`, chosen or dropped, is not passed on: the zone shows the
  matching text from `labels` (`wrongType`, `tooLarge`) as an alert under it. The type is checked
  first. The next file that passes clears the message. A drop of several files takes the first.
- A file that passes goes out through `onFile(file)`, once.
- Dragging a file over the zone marks it (a stronger border and the selected surface) until it
  leaves or the file is dropped. A drop outside the zone does nothing here.
- `progress` is a number from 0 to 100 while an upload runs: the zone shows a native `<progress>`
  named by `labels.progress`, and ignores clicks and drops until `progress` is undefined again. No
  `progress` renders none.
- `error` is a text from outside (an upload that failed); it shows like a rejection and the own
  rejection wins.
- `disabled` disables the button and the drop.
- All texts come in as props: the package has no i18n. The state works in both themes, in forced
  colors and at 390 px.

## Not in this change

Uploading, several files, a preview of the file, an image crop, a link from the app to any of it.
