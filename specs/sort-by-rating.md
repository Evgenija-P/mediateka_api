# Feature spec: sort the list by rating

## Goal

A user with a long list wants to see the best-rated items first, or the worst-rated ones first. Today the list has one fixed order: newest first (`PRD.md`, "Main features"). The feature lets the user ask for the list ordered by rating.

From the `ROADMAP.md` task: "sort the list by rating".

## Behavior: done when

### Ordering

- Done when the list request accepts `sort=rating` and returns the list ordered by rating.
- Done when `order=desc` gives the highest rating first and `order=asc` gives the lowest rating first. Without `order`, `sort=rating` gives the highest rating first.
- Done when a list request without `sort` stays newest first, as before. An `order` sent without `sort` is ignored.
- Done when items without a rating come last, in both directions. These are planned and in-progress items, and completed items that have no rating.
- Done when items with the same rating come newest first, in both directions.

### Together with the other list features

- Done when ordering by rating works together with the status filter: only items of that status appear, in the requested order.
- Done when ordering by rating works together with pages: every item appears on exactly one page, and the totals of items and pages are the same as without ordering.
- Done when a user sees only their own items in the ordered list.

### Wrong requests

- Done when a `sort` value other than `rating` is answered with 400 and an explanation, like an unknown status.
- Done when an `order` value other than `desc` and `asc` is answered with 400 and an explanation.

### Documents

- Done when `PRD.md` lists ordering by rating in "Main features", states the ordering rules under "Business rules", and no longer says that no new features are planned.
- Done when the API description in `docs/openapi.yaml` shows `sort` and `order` with their values, the default direction, the place of items without a rating, the order of equal ratings, and the 400 answer.

## Edge cases

| Case                                                   | Expected behavior                                         |
| ------------------------------------------------------ | --------------------------------------------------------- |
| `sort` is not sent                                     | Newest first, as before.                                  |
| The list has no items                                  | An empty list, as without ordering.                       |
| No item in the list has a rating                       | The order is newest first, because all items are equal.   |
| Two items have the same rating                         | The newer one comes first, in both directions.            |
| An item gets a new rating                              | The next request shows it in its new place.               |
| An item leaves `completed`                             | Its rating is erased, so it moves to the end of the list. |
| The status filter is `planned` or `in_progress`        | These items have no rating, so they come newest first.    |
| The `sort` or `order` value is unknown                 | 400 with an explanation.                                  |
| The page is past the last one                          | The same answer as without ordering: an empty page.       |
| A client sends `sort=rating`, which was ignored before | It now gets the list ordered by rating, highest first.    |
| `order` is sent without `sort`                         | Ignored. The list is newest first.                        |
| `sort=rating` is sent without `order`                  | The highest rating first.                                 |

## Out of scope

- Ordering by other fields: title, creation date, completion date.
- Ordering by several fields at once.
- Filtering the list by type (a separate `ROADMAP.md` task).
- Changing the default order of the list.
- Changes to the data and to the rating rules.

## Open questions

None. The owner has decided all the questions raised so far.
