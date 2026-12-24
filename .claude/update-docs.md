# Documentation checks (svolta)

Read by the global `/update.docs` skill. These are the project's own checks, on top of the
skill's general ones.

Follow `docs/standards/documentation.md`.

## Docs and what to check them against

| Doc                                | Verify against                                                                   |
| ---------------------------------- | -------------------------------------------------------------------------------- |
| `docs/api/reference.md`            | Every `app/api/**/route.ts`: method, request and response schemas, auth, example |
| `docs/components/api-reference.md` | Every `components/ui/*.tsx`: purpose, props, variants, usage                     |
| `docs/development/state-hooks.md`  | Every hook in `hooks/` and store in `stores/`                                    |
| `docs/features/billing.md`         | Prices and free-tier limits in `lib/stripe/plans.ts`                             |
| `docs/README.md`                   | Links, and tech stack versions in `package.json`                                 |
| `docs/architecture/*.md`           | Current structure                                                                |

## "Current Scope" sections

`README.md` and `CLAUDE.md` each have one. This is the project's exception to the usual rule against
counts. Recount from the code each time, excluding tests from the hook count, and never copy an old
number:

- Source: `.ts`/`.tsx` under `app components hooks lib stores`
- Hooks: `hooks/use*.ts`; stores: `stores/*.ts`; UI components: `components/ui/*.tsx`
- API routes: top-level folders in `app/api`; tests: `tests/**/*.test.ts(x)`
- Visual fixtures: `tests/visual/fixtures`; docs: `docs/**/*.md`

Update "Last Updated" only in files you changed.

## Rules

- **CHANGELOG:** no "Unreleased" section. Use a version header (`## [0.3.1] - 2026-01-04`) with
  Security, Added, Changed, Fixed, Removed and Technical groups.
- **CLAUDE.md:** aim for 150-200 lines, 300 at most. Don't repeat what `docs/` covers.
- **Markdown:** no skipped heading levels, a language tag on every code block, relative links.
- Report undocumented routes, components and hooks, and broken links.
