# Smooth transitions

Spec for MY-481: controls change state smoothly and a theme change cross-fades. The choices are in the
plan (`2026-12-07-smooth-transitions.md`).

## States

Hover, press, open and the invalid border of these change their colours over a short time, not at
once: `Button` (every variant), the items of `Menu`, the links of the sidebar, `TextField`,
`PasswordField`, `SelectField`, text links, the avatar button of the header (a `Button` too).

- The focus ring still appears at once: it is a cue for the keyboard and is never delayed.
- Under the system setting «reduce motion» the change is instant.

## Theme change

Choosing «Light», «Dark» or «System» in the header menu or on the account page, and the theme that
arrives with the account on login, change the theme the same way:

- where the browser supports view transitions and «reduce motion» is off, the old look fades into the
  new one over a short time; the page stays usable and keeps its scroll position;
- otherwise (no support, or «reduce motion» on) the theme switches at once;
- choosing the theme that is already applied does nothing visible;
- the theme stored from an earlier visit is applied at once on load, with no fade;
- a change of the operating system's own scheme while «System» is chosen is repainted by the browser
  from the tokens alone: no script runs, and no fade is added (the author's decision).
