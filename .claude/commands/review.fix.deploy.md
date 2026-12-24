# Review → Fix → Deploy

Pipeline that reviews the codebase and fixes findings, then hands over to `/deploy.changes`.

## Arguments

Parse `$ARGUMENTS` to determine fix scope (passed to `/fix.findings`):

- **No arguments** → default: fix `high` severity (CRITICAL + HIGH findings)
- **Severity level** → `critical`, `high`, `medium` (passed directly to `/fix.findings`)
- **`trivial`** → quick wins only (all trivial-effort findings)
- **`all`** → fix everything up to MEDIUM severity

## Pre-flight

```bash
git branch --show-current
```

Must be on `develop`. If not, STOP.

```bash
git status --porcelain
```

If dirty, STOP: "You have uncommitted changes. Commit or stash before running the pipeline."

## Phase 1: Review

Run `/review.code` (full review: the four universal reviewers plus any specialists that trigger).

Wait for it to complete. Read the aggregated report to confirm findings were generated.

If no findings are found (all zeros), skip Phase 2 and go directly to Phase 3.

## Phase 2: Fix

Run `/fix.findings` with the scope determined from `$ARGUMENTS`:

| Input      | Passed to `/fix.findings` |
| ---------- | ------------------------- |
| (none)     | `high --auto`             |
| `critical` | `critical --auto`         |
| `high`     | `high --auto`             |
| `medium`   | `medium --auto`           |
| `trivial`  | `trivial --auto`          |
| `all`      | `medium --auto`           |

**Always pass `--auto`** — the user already opted into full autonomy by running `/review.fix.deploy`. The `--auto` flag skips the confirmation gate and dirty-tree warning in `/fix.findings`.

After `/fix.findings` completes, check if any fixes were applied:

```bash
git status --porcelain
```

If no changes were made (all findings were stale, skipped, or failed), inform the user and STOP. Nothing to deploy.

## Phase 3: Deploy

`/deploy.changes` is a global skill that only the user can start. Give the Phase 4 report, then ask the user to type `/deploy.changes`. It verifies docs, commits the fixes from Phase 2 and promotes them as `.claude/deploy.md` declares.

## Phase 4: Report

Present a final summary:

```
Pipeline Complete

Review:    [N] findings across [M] reviewers
Fixed:     [N] findings ([list IDs])
Skipped:   [N] ([reasons])
Failed:    [N] ([IDs + brief errors])
Next:      type /deploy.changes to commit and ship

Session:   output/sessions/YYYY-MM-DD_code-review/
```

## Rules

- **One human checkpoint** — the user starts the deploy. Everything before it runs unattended.
- **Never skip the review** — even if you think you know what's wrong, always run `/review.code` first for a fresh assessment.
- **Never deploy failed fixes** — if `/fix.findings` reports failures, leave those out of the deploy.
- **Clean working tree required** — refuse to start if there are uncommitted changes.
- If any phase fails catastrophically, STOP immediately and report what happened. Do not attempt to recover automatically.
