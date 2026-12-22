# Web: the header from 48 rem

**Behavior change (the header at 48 rem and above).** Below 48 rem and a header that fits are
unchanged.

## Room

No element of the header overlaps another or leaves the screen. When the content does not fit, the
header gives up room in this order, as much as needed and no more:

1. the labels of «Довідка», «Мова», «Тема», «Доступність» (the icons stay);
2. the word "Atrium" (the mark stays);
3. the names of the workspace and of the account are cut shorter with an ellipsis;
4. the paddings and gaps get smaller, the connection sign keeps only its icon and the timer only its
   time;
5. the buttons of the right side take a second row and the header grows.

- It follows what is in the header: a timer, a lost connection, the names, the text size and the
  window width. It goes back as soon as there is room.
- Labels still show only from 75 rem of header width.
- The focus stays where it was.

## Tooltips

While one of the four labels of step 1 is hidden at 48 rem and above, hovering or focusing the
button shows its name in a tooltip; `Escape` closes it, and it does not come back when the focus
returns from a closed menu. Accessible names are unchanged. The sign-in pages have no such tooltips.
