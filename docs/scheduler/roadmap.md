# Neural Scheduler: roadmap

| Phase | Contents | Status |
| --- | --- | --- |
| 1 | Package and core. Month, week, day and agenda views, toolbar, panels, time zones, selection, templates, keyboard, RTL, high contrast and phone | Done |
| 2 | Move and resize events with the mouse, touch and the keyboard. Steps, limits, overlaps and rules. `neural add scheduler` and release workflow | Done |
| 3 | Resources in rows and columns, timeline views, groups, filter and virtual scroll | Done |
| 4 | Events that repeat, blocked time, appointment slots and conflicts | Done |
| 5 | Year view, context menu, title in its place, details over the mouse, several events at once, categories, import and export, print, and other calendars | Done |
| 6 | New look with three styles of events, panel at the side with a small month, new events in their place, and a second time zone | Done |
| 7 | Move several events at once, undo, search, letters for the views, links from the number of a day, and swipes | Done |
| 8 | Days without events in the agenda, other days out of a rule (`RDATE`), options to print, hidden events that move, 13 templates, and tests in Firefox and WebKit | Done |

These ideas are not in the plan yet:

- A month of another calendar as a page. Today only the texts change.
- A day of `RDATE` at another hour. Today the import says it in `problems`.
- Move an event from the list of a day in the year view.

The package has no form to edit events, because each app has its own fields. The
demo of the site has a complete one.

Publish the scheduler on npm before the MCP and CLI versions that know it. If
not, they would suggest a package that nobody can install.
