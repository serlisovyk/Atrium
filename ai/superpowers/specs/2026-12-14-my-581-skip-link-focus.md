# Skip link and focus on a page change

Spec for MY-581: a keyboard user can jump past the sidebar, and a screen reader hears that the page
changed. Today the first Tab walks the whole sidebar on every page, and after a move inside the SPA
the focus stays on the link that was pressed while the screen reader says nothing.

## Skip link

- The first focusable element of `BaseLayout` and of `AuthLayout` is a link «Перейти до змісту»
  (`Skip to content`), before the header and the sidebar. It is invisible until it has the focus;
  then it shows at the top left of the page, above everything else, with the usual focus ring.
- Enter moves the focus to `<main>`; the next Tab lands on the first control inside the content. The
  address does not change (no `#hash` is added to the URL, no navigation happens).
- `<main>` is the target of both layouts (`id="main-content"`, `tabIndex={-1}`): it is not in the
  Tab order.

## Focus on a page change

- After a move to another **path** the focus goes to the `h1` of the new page (the screen reader
  reads the heading); a page with no `h1` puts it on `<main>`.
- The focus is moved without scrolling: the router keeps the scroll (a new page at the top, «back»
  to a scrolled board where it was).
- The focus does **not** move: on the first load of the app; when only the query string or the hash
  changes; when a task dialog opens over the board or closes (a move to or from
  `.../projects/<key>/tasks/<n>`): the dialog owns the focus and gives it back to the control that
  opened it.
- It works with the page transition (the move happens after the new page is rendered) and under
  reduced motion.

## Not in scope

A live region (`role="status"`) announcing the page; a landmark menu with several skip targets;
changing which page renders an `h1`; the audit with NVDA (MY-586).
