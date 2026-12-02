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

**IMPORTANT:** All agents MUST save their outputs, plans, and analysis to the `output/` folder.

### Location

```
output/
```

### Usage Rules

1. **Always save to output/** - Plans, audits, analysis, debug logs, and session notes go here
2. **Use date prefixes** - Format: `YYYY-MM-DD_description.md`
3. **Descriptive names** - Include the task in the filename
4. **Git-ignored** - All files are local-only (except README.md)

### Examples

```bash
# Architecture planning
output/2026-01-04_state-management-plan.md

# Security audit
output/2026-01-04_auth-audit.md

# Code review
output/2026-01-04_editor-store-review.md

# Implementation plan
output/2026-01-04_landing-page-implementation-plan.md

# Debug logs
output/2026-01-04_alignment-debug.log
```

### When to Save

- **Planning agents:** Save implementation plans before execution
- **Quality agents:** Save audit reports, code reviews, test results
- **Architecture agents:** Save ADRs, diagrams, system designs
- **Debug sessions:** Save logs, error traces, investigation notes

See [output/README.md](output/README.md) for complete documentation.

---

## Available Slash Commands

Use these commands throughout development:

| Command               | Description                                              |
| --------------------- | -------------------------------------------------------- |
| `/commit.changes`     | Commit following git workflow (develop → staging → main) |
| `/create.pr`          | Create PR with auto-generated description                |
| `/review.code`        | Analyze code for quality, security, performance          |
| `/generate.tests`     | Generate comprehensive test cases                        |
| `/audit.security`     | OWASP Top 10 scan + secrets detection                    |
| `/audit.dependencies` | Check for outdated/vulnerable dependencies               |
| `/update.docs`        | Auto-update README and CHANGELOG                         |

---

## Git Workflow

This project follows a strict branching strategy:

```
develop → staging → main
```

- **develop:** Active development
- **staging:** Pre-production testing
- **main:** Production releases

Use `/commit.changes` to commit with proper workflow.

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
