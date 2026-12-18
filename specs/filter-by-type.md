# Feature spec: filter the list by type

## Goal

A user with a long list wants to see only the books, only the movies, only the series or only the games. Today the list can be filtered by status only (`PRD.md`, "Main features"). The feature lets the user ask for the list of one type.

From the `ROADMAP.md` task: "filter the list by type".

## Behavior: done when

### Filtering

- Done when the list request accepts `type` with one of the item types: `book`, `movie`, `series` or `game`, and returns only the items of that type.
- Done when a list request without `type` returns the same list as before.
- Done when `type` accepts one value only.

### Together with the other list features

- Done when `type` works together with the status filter: only items that match both appear.
- Done when `type` works together with ordering by rating: only items of that type appear, in the requested order, with the same rules for items without a rating and for equal ratings.
- Done when `type` works together with pages: every matching item appears on exactly one page, and the totals of items and pages count only the matching items.
- Done when a user sees only their own items in the filtered list.

### Wrong requests

- Done when an unknown `type` value is answered with 400 and an explanation, like an unknown status.
- Done when an empty `type` (`type=`) is answered with 400 and an explanation.
- Done when a `type` value in another letter case, such as `Book`, is answered with 400 and an explanation.

### Documents

- Done when `PRD.md` lists filtering by type in "Main features" and states the filtering rules under "Business rules".
- Done when the API description in `docs/openapi.yaml` shows `type` with its values, its combination with the other list parameters, and the 400 answer.

## Edge cases

| Case                                              | Expected behavior                                                   |
| ------------------------------------------------- | ------------------------------------------------------------------- |
| `type` is not sent                                | The list is not filtered by type, as before.                        |
| The user has no items of that type                | An empty list with zero totals.                                     |
| `type` and `status` are both sent                 | Only items that match both appear.                                  |
| `type` and `sort=rating` are both sent            | Filtered items in the requested rating order.                       |
| The page is past the last one                     | An empty page, as without the filter.                               |
| The type of an item is edited                     | The next request shows the item under its new type.                 |
| An item is deleted                                | The next request no longer shows it.                                |
| The `type` value is unknown, empty or in the wrong case | 400 with an explanation.                                      |
| Another user has items of that type               | They never appear in the list.                                      |

## Out of scope

- Several types in one request.
- Search by title and other filters: year, rating, completion date.
- Changing the default order of the list.
- Changes to the data and to the rating rules.
- A separate endpoint with the list of types or counts per type.
- Rejecting unknown query parameters in general (an open question in `PRD.md`).

## Open questions

- What happens when `type` is sent more than once, for example `type=book&type=movie`? The owner decided that one value is accepted, but did not say whether a repeated parameter is answered with 400 or only one of the values is used.
