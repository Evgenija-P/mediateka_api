# Feature spec: API documentation

## Goal

The service has no frontend and is meant for real users (`PRD.md`), so they need to learn the API without reading the code. The feature gives them an OpenAPI description of the API and a Swagger UI page where they can read it and send requests.

From the `ROADMAP.md` task: the description lives in `docs/openapi.yaml`, and a change to an endpoint updates the description together with the code.

## Behavior: done when

### Access

- Done when anyone can open the documentation page at `/docs` without logging in, in every environment, production included.
- Done when anyone can download the description file from `/docs/openapi.yaml` without logging in, in every environment, and import it into an API client.

### Content

- Done when the description is in English and covers every operation: register, log in, log out, read the current user, add, view, edit, delete and list items.
- Done when each operation shows its input fields and their limits, its successful response, every error it can return out of 400, 401, 404 and 409, and examples.
- Done when the description states each rule under "Business rules" in `PRD.md` that a client can observe, and the list order, status filter and pages of the item list.
- Done when the description says that an unknown query parameter is ignored.
- Done when the description says once, for all operations, that any of them can answer 500.
- Done when the description covers the API operations only; `/docs` and `/docs/openapi.yaml` are not listed in it.

### Sending requests from the page

- Done when a reader can send a real request for every operation from the page.
- Done when a reader who logs in on the page can then use every operation on their own list.
- Done when the page names the demo user and its password, and the login example in the description is that user, so that a reader can log in as the demo user without editing the example.
- Done when a short English text at the top of the page warns that the requests are real and that deletion is permanent.

### Keeping the description current

- Done when an automated check fails if an endpoint exists in the code and is missing from the description.
- Done when the same check fails if the description has an endpoint that the code does not have.
- Done when the check passes although `/docs` and `/docs/openapi.yaml` are not in the description.

## Edge cases

| Case                                                                         | Expected behavior                                                             |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| A visitor who is not logged in opens `/docs`                                 | The page and the description are readable.                                    |
| A visitor who is not logged in sends a request that needs a session          | The API answers 401, and the description shows this error.                    |
| A reader asks for another user's item from the page                          | The item looks like a missing one (404).                                      |
| A reader sends a change or a deletion from the page on the production server | It changes real data. Deletion is permanent.                                  |
| A reader logs in as the demo user on a database that has no demo user        | The login answers 401, like any unknown email.                                |
| A reader logs out on the page without a session                              | Logout succeeds.                                                              |
| An endpoint is added or removed without updating the description             | The automated check fails.                                                    |
| Only the fields, limits or responses of an endpoint change                   | The automated check passes. The author of the change updates the description. |

## Out of scope

- Changes to the behavior of existing endpoints. A mistake found while describing them is reported to the owner and left unfixed. One exception: the owner decided during this work that registration rejects a password longer than 72 bytes, because bcrypt reads no more. Login is unchanged.
- Sorting the list by rating and filtering it by type (separate `ROADMAP.md` tasks).
- Custom look of the page: logo, colors.
- Translations of the documentation.
- API versions.
- An automated check of fields, limits and responses.
- Adding the documentation to the features in `PRD.md`.

## Open questions

None. The owner has decided all the questions raised so far.
