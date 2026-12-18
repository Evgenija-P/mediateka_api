# mediateka-api

REST API for a personal media list: Express 5, Prisma 7 on SQLite, Zod 4. Code is grouped by feature (`src/auth/`, `src/media/`): router, controller, service, schema. Services call Prisma directly.

## Docs

- `PRD.md`: read it before you change behavior, the public API or the data model, and when you need to know whether a behavior is intended.
- `ROADMAP.md`: read it when you pick the next task or plan new work.
- `specs/`: one spec per feature; read a feature's spec before you plan, change or review that feature.
- `docs/openapi.yaml`: the API description; when you change an endpoint, update it together with the code.

## Reuse before writing new

- Request input: `validate({ body, query, params })` from `src/middleware/validate.ts`, placed in the router. Read the parsed body from `req.body`, and the parsed query and params from `res.locals.query` and `res.locals.params`.
- Auth: `authenticate` guards a route, `getAuthUser(res)` returns the user. Session cookie: `readSessionToken`, `setSessionCookie`, `clearSessionCookie`. All are in `src/middleware/authenticate.ts`.
- Token hashing: `hashToken` in `src/helpers/hash-token.ts`.
- Status, rating and completion date: every write goes through `applyCompletionRule` in `src/media/completion-rule.ts`.
- Media schemas in `src/media/media.schema.ts`: `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema`, and the field schemas `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`.
- Auth schemas in `src/auth/auth.schema.ts`: `registerSchema`, `loginSchema`.
- Media responses: select with `mediaSelect` in `src/media/media.service.ts`, which keeps `userId` out of the response.
- Errors: throw `createError(status, message)` or a `ZodError`. `errorHandler` turns both into the response.
- Environment and database: `env` from `src/config/env.ts`, `prisma` from `src/db/prisma.ts`.

## Checks

Run all three after a code change:

```sh
npm run typecheck
npm run lint
npm run format:check
```

## Pitfalls

- Node runs the `.ts` files directly, with no build step. Write relative imports with the `.ts` extension, use `import type` for types, and use only erasable syntax (no `enum`, `namespace` or parameter properties).
- The Prisma client is generated into `generated/prisma/` and is not in git. After a schema change, regenerate it.
- Every media query filters by `userId`. Another user's item answers 404, the same as a missing one.
- The database has no CHECK constraints. The rating range, the title length and the completion rule exist only in application code.
- `prisma/seed.ts` writes rows directly, without the schemas or `applyCompletionRule`. A change to a rule must be repeated there.
- `listMediaQuerySchema` is not strict, unlike the body schemas: an unknown query parameter is ignored.
- `update` in `src/media/media.service.ts` reads, computes and writes without a transaction, so concurrent PATCH requests can overwrite each other.
- `npm run db:reset` deletes all data in `dev.db`. Ask the user before you run it.
- The Vitest setup (`vitest.global-setup.ts`) deletes `test.db` and applies the migrations to it, and the router tests delete all users. The test run was not verified when this file was written.
