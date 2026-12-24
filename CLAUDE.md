# Svolta - Claude Code Configuration

## Project Overview

**Svolta** is a fitness photo alignment SaaS that helps coaches create professional before/after comparisons using AI pose detection.

- **Domain:** www.svolta.app
- **Tagline:** "The Turning Point"
- **Stack:** Next.js 16, Tailwind CSS 4, Supabase, MediaPipe, Fabric.js, Stripe

## Project Management

- **Backlog:** See `BACKLOG.md` in the repo root

---

## Code Review

Run `/review.code` (then `/fix.findings`). Svolta-specific review rules live in `.claude/review-agents.md`.

---

## Output Folder

Plans, audits, review sessions and debug logs go in `output/`, not the repo root.

- **Command sessions:** `output/sessions/YYYY-MM-DD_description/`. `/review.code`, `/fix.findings`, `/plan.with.codex` and `/handoff` read and write here.
- **One-off files:** `output/YYYY-MM-DD_description.md`
- `output/` is tracked in git, so don't save secrets or customer data there.

See [output/README.md](output/README.md) for the session layout.

---

## Available Slash Commands

`/review.fix.deploy` is a project command (`.claude/commands/`). The rest are global skills, which read this repo's settings from `.claude/deploy.md` and `.claude/update-docs.md`:

| Command              | Description                                                       |
| -------------------- | ----------------------------------------------------------------- |
| `/deploy.changes`    | Gates, commit and push through develop → staging → main           |
| `/review.fix.deploy` | `/review.code` → `/fix.findings`, then you run `/deploy.changes`  |
| `/brief.me`          | Turn a rough description into a structured brief                  |
| `/plan.with.codex`   | Dual-model plan review, synthesised into an implementation spec   |
| `/plan.to.yolo`      | Turn an approved plan into a delegated implementation brief       |
| `/update.docs`       | Bring docs, CLAUDE.md, README and CHANGELOG in line with the code |

Other global skills used here: `/review.code`, `/fix.findings`, `/handoff`, `/prime` and `/investigate.this`.

---

## Git Workflow

This project follows a strict branching strategy:

```
develop → staging → main
```

- **develop:** Active development
- **staging:** Pre-production testing
- **main:** Production releases

Use `/deploy.changes` to commit and promote.

---

## Dev Server Management

- Before starting the dev server, check for port conflicts: `lsof -i :3000`
- Kill stale dev servers before restarting — don't assume a port is free
- If switching between branches or features, verify the right build is running on the expected port

---

## TypeScript / Next.js Conventions

- Before committing any multi-file or generated changes, run `npx tsc --noEmit` and `npm run build` — if either fails, fix all errors first
- When generating or editing components, verify all imports resolve to existing exported names before committing
- `next/image` always requires `width`+`height` or `fill` with a positioned parent — never omit these props
- Commit animation/motion dependencies and lockfile updates in the same commit as the components that use them

---

## Tech Stack Reference

### Frontend

- **Framework:** Next.js 16 (App Router)
- **Styling:** Tailwind CSS 4 with Apple-style design tokens
- **UI:** Radix UI primitives
- **Animation:** Framer Motion
- **State:** Zustand
- **Canvas:** Native Canvas API

### Backend

- **Auth/DB:** Supabase (PostgreSQL)
- **Payments:** Stripe (integrated)
- **Pose Detection:** MediaPipe (client-side)

### Testing

- **Unit/Integration:** Vitest
- **E2E:** Playwright

### Deploy

- **Hosting:** Vercel
- **Domain:** www.svolta.app

---

## Key Design Principles

### Apple-Style Design

- Large display typography (72px headlines)
- Generous whitespace (120-200px section padding)
- Subtle animations with Apple easing curves
- Layered shadows, generous border radius

### Privacy First

- Photos processed client-side only
- Never uploaded to servers
- Prominent privacy messaging

### Progressive Enhancement

- Free tier with watermark (5 exports/month)
- Pro tier unlocks all features
- Clear upgrade prompts at conversion points

---

## Phase Overview

| Phase | Focus            | Key Deliverables                                        | Status         |
| ----- | ---------------- | ------------------------------------------------------- | -------------- |
| 1     | Foundation       | Next.js setup, Tailwind config, Supabase, UI primitives | ✅ Complete    |
| 2     | Core Editor      | DropZone, MediaPipe, Canvas, Landmarks, State           | ✅ Complete    |
| 3     | Alignment        | Calculation logic, Controls UI, Real-time preview       | ✅ Complete    |
| 4     | Auth & Payments  | Login/Signup, User store, Stripe, Upgrade page          | ✅ Complete    |
| 5     | Usage & Export   | Usage tracking, Export modal, Watermark, Settings       | ✅ Complete    |
| 6     | Landing & Polish | Hero, Features, Pricing, Animations, PWA, Deploy        | 🔄 In Progress |

## Current Scope

**Source Files:** 127 TypeScript/TSX files
**Custom Hooks:** 10 (useAlignment, useBackgroundRemoval, useCanvasExport, useExportBackgroundRemoval, useExportDownload, useGifExport, useKeyboardShortcuts, usePoseDetection, useUsageLimit, useZoomPanGestures)
**State Stores:** 2 (editor-store, user-store)
**UI Components:** 13 primitives (Button, BottomSheet, Card, ErrorBoundary, Input, MagicLinkForm, Modal, OAuthButtons, SegmentedControl, Slider, SvoltaLogo, Toggle, UpgradePrompt)
**API Routes:** 7 directories (account, backgrounds, debug, exports, logos, stripe, usage)
**Test Files:** 7 test files
**Visual Test Fixtures:** 170 fixtures
**Documentation Files:** 26 markdown files in `docs/`
**New Features:** Animated GIF export (3 styles), Background removal with @imgly/background-removal, Auth-aware marketing home page, PWA standalone support, Mobile-first navigation with AppTabBar
**Documentation:** See `docs/` folder for technical documentation

---

**Last Updated:** 2026-03-18 (Updated scope: 127 source files, 10 hooks, 7 API routes, 7 test files, 26 docs)
