# Product requirements: mediateka-api

## Product

A REST API that keeps a personal list of books, movies, series and games. Each user has their own list. There is no frontend: clients use HTTP.

It is meant for real users (confirmed by the owner). `README.md` calls it a learning project with fictional data; for product decisions, treat it as having real users, so keep stored data and the public API compatible.

## Main features

- Register, log in, log out, read the current user.
- Add, view, edit and delete items. An item has a title, a type, a status, a rating and a completion date.
- List items: newest first by default, filtered by status and by type, split into pages. The list can be ordered by rating, from the highest or from the lowest.

## Business rules

**Confirmed** rules were approved by the owner. **From code** rules describe current behavior that the owner has not been asked to confirm.

### Items

- From code: the type is `book`, `movie`, `series` or `game`.
- From code: the status is `planned`, `in_progress` or `completed`. The default is `planned`. Any status can change to any other.
- From code: the title is trimmed and has 1 to 100 characters.
- Confirmed: one user may have several items with the same title and type.
- Confirmed: deletion is permanent.

### Completion and rating

- From code: only a completed item can have a rating. The rating is optional and is an integer from 1 to 5.
- Confirmed: only the server sets the completion date, at the moment the item becomes completed.
- Confirmed: when an item leaves `completed`, its rating and completion date are erased.
- From code: while an item stays completed, its completion date does not change. Its rating can be replaced but not removed.

### Accounts and sessions

- Confirmed: registration is open to anyone. The owner accepts that there is no limit on attempts and that registration reveals whether an email is taken.
- From code: the email is unique and stored in lowercase. The password has at least 8 characters.
- Confirmed: a new password has at most 72 bytes, because bcrypt reads no more. Login does not check the maximum, so an older account with a longer password can still sign in.
- From code: registration also logs the user in.
- From code: a failed login gives the same answer for an unknown email and a wrong password.
- Confirmed: a session lasts 7 days and activity does not extend it. A new login does not end earlier sessions.
- From code: logout ends only the current session and succeeds even without one.

### Access

- From code: a user sees and changes only their own items. Another user's item looks like a missing one.

### API behavior

- From code: a request body with an unknown field is rejected. An edit needs at least one field.
- From code: a list page has 20 items by default and 100 at most.
- Confirmed: with `sort=rating`, the list is ordered by rating, from the highest by default or with `order=desc`, from the lowest with `order=asc`. Items without a rating come last in both directions, and items with the same rating come newest first. An unknown `sort` or `order` value is answered with 400. An `order` without `sort` is ignored.
- Confirmed: with `type`, the list has only items of that type. One value is accepted. An unknown, empty or repeated `type`, or a value in another letter case, is answered with 400. `type` works together with the status filter, the rating order and the pages, and the totals count only the matching items.

## Open questions

The owner answered "not known yet":

- What comes next: more statuses (`dropped`, `on hold`), progress in series and games, search and filters, a frontend?

Not asked yet:

- Should a user be able to remove the rating of a completed item?
- How should a second reading or viewing be recorded?
- Should the type of an item be editable after creation? It is now.
- Are author, year, notes, tags or cover images expected?
- Is there a password policy beyond the length limits?
- Are password reset, account deletion or "log out everywhere" needed?
- Should an unknown query parameter be rejected? It is ignored now.
- Where will the service run, and what are the needs for backups?
