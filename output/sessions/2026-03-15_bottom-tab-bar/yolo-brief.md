# YOLO Implementation Brief: Bottom Tab Bar Navigation

**Branch:** feature/bottom-tab-bar (created from develop)
**Session spec:** output/sessions/2026-03-15_bottom-tab-bar/yolo-brief.md
**Mode:** Autonomous execution — implement all phases, verify after each, STOP on error
**Orchestrator model:** sonnet

---

## Context

Svolta's primary distribution will be as an iOS app. To share a single codebase, the authenticated web experience needs iOS-native UX patterns. This task adds a bottom tab bar (Editor, Settings) for mobile/tablet screens while preserving the current desktop header experience. The tab bar is hidden on `lg:` and above.

The plan was reviewed and approved. Implement it exactly as specified below.

## Model Tiers

| Tier   | Alias    | Cost (in/out per MTok) | Use for                                                                                             |
| ------ | -------- | ---------------------- | --------------------------------------------------------------------------------------------------- |
| Opus   | `opus`   | $15/$75                | Phases with >5 interdependent files, architectural rewrites, judgment calls not covered by the spec |
| Sonnet | `sonnet` | $3/$15                 | Standard implementation — file edits, feature wiring, most phases                                   |
| Haiku  | `haiku`  | $0.80/$4               | Mechanical tasks: find-replace, import additions, grep checks, content validation                   |

Default orchestrator: **sonnet**. Default sub-agent: **sonnet** unless the task is clearly mechanical (→ haiku) or requires deep cross-file reasoning (→ opus).

---

## Pre-flight

```bash
git checkout develop && git pull origin develop
git checkout -b feature/bottom-tab-bar   # create feature branch from develop — NEVER write directly to develop
npm run type-check                        # must be clean before starting
```

---

## Phase 1: Add CSS foundation

**Goal:** Add CSS variables and glassmorphism style for the tab bar
**Model:** haiku — mechanical CSS additions

**Files:**

- `app/globals.css` — Add after the Safe Area Insets section (after line 622)

**Changes:**

Add a new CSS section after the Safe Area Insets block:

```css
/* ===================================
   App Tab Bar
   =================================== */

:root {
  --tab-bar-height: 64px;
}

.app-tab-bar {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-top: 1px solid var(--border);
}

:is(.dark) .app-tab-bar {
  background: rgba(0, 0, 0, 0.85);
}
```

**Commit:**

```bash
git add app/globals.css && git commit -m "$(cat <<'EOF'
style: add CSS variables and glassmorphism style for app tab bar

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

**Verification gate:**

```bash
# Verification gate — STOP if this fails
npm run type-check
```

---

## Phase 2: Create AppTabBar component

**Goal:** Build the bottom tab bar component with two tabs (Editor, Settings), active state detection, safe area support, and responsive hiding on desktop
**Model:** sonnet — standard component creation

**Files:**

- New: `components/layout/AppTabBar.tsx`

**Implementation details:**

Create a `'use client'` component that:

1. Uses `usePathname()` from `next/navigation` to detect active tab
2. Renders fixed at the bottom of the viewport with `fixed bottom-0 left-0 right-0 z-40`
3. Hidden on desktop: `lg:hidden`
4. Uses the `.app-tab-bar` class for glassmorphism + `.safe-bottom` class for iOS home indicator
5. Contains two tabs: Editor (`/editor`) and Settings (`/settings`)
6. Each tab is a `Link` with an SVG icon (24px, stroke-based) and small label below
7. Active tab: `text-[var(--brand-pink)]`, inactive: `text-[var(--text-secondary)]`
8. Tab icons:
   - Editor: grid icon (4 squares) — represents the photo comparison view
   - Settings: gear icon — matches the existing settings gear in the header
9. Tab bar inner content uses `flex items-center justify-around` with `h-16` (matches `--tab-bar-height`)

**Commit:**

```bash
git add components/layout/AppTabBar.tsx && git commit -m "$(cat <<'EOF'
feat: create AppTabBar component with Editor and Settings tabs

Bottom tab bar for iOS-like navigation on mobile/tablet.
Hidden on lg: breakpoint to preserve desktop experience.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

**Verification gate:**

```bash
# Verification gate — STOP if this fails
npm run type-check
```

---

## Phase 3: Wire AppTabBar into the app layout

**Goal:** Render AppTabBar in the shared (app) layout so it appears on all authenticated routes
**Model:** haiku — simple import and JSX addition

**Files:**

- `app/(app)/layout.tsx`

**Changes:**

1. Add `import { AppTabBar } from '@/components/layout/AppTabBar';` at top
2. Render `<AppTabBar />` after `<main>` and before the closing `</MediaPipeProvider>`

The layout should become:

```tsx
<MediaPipeProvider>
  <head>
    <meta name="robots" content="noindex, nofollow" />
  </head>
  <main id="main-content">{children}</main>
  <AppTabBar />
</MediaPipeProvider>
```

**Commit:**

```bash
git add app/\(app\)/layout.tsx && git commit -m "$(cat <<'EOF'
feat: wire AppTabBar into authenticated app layout

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

**Verification gate:**

```bash
# Verification gate — STOP if this fails
npm run type-check
```

---

## Phase 4: Refactor EditorContent header for responsive behavior

**Goal:** On mobile, hide settings gear and theme toggle from the editor header (they move to tab bar / settings page). On desktop, keep them visible. Adjust bottom padding for tab bar.
**Model:** sonnet — requires careful conditional class changes across multiple elements

**Files:**

- `app/(app)/editor/_components/EditorContent.tsx`

**Changes:**

1. **Logo link (lines 60-63):** On mobile, remove the link to `/` — the logo should just be branding, not navigation. On desktop, keep the link.
   - Wrap the `Link` in a desktop-only container: `<Link href="/" className="hidden lg:flex items-center">...</Link>`
   - Add a mobile-only logo without a link: `<div className="flex items-center lg:hidden"><SvoltaLogo size={32} mode="dark" /></div>`

2. **Theme toggle (lines 97-123):** Add `hidden lg:block` to the button so it only shows on desktop.

3. **Settings link (lines 125-140):** Add `hidden lg:block` to the Link so it only shows on desktop. On mobile, the tab bar provides this navigation.

4. **Bottom padding (line 157):** Change `pb-24` to include tab bar awareness on mobile. Use: `pb-[calc(var(--tab-bar-height)+1.5rem)] lg:pb-24` — this adds tab bar height + spacing on mobile, keeps the existing `pb-24` on desktop.

5. **Alignment controls section (lines 204-220):** Add `mb-[var(--tab-bar-height)] lg:mb-0` to the outer `border-t` div so the controls don't hide behind the tab bar on mobile.

**Do NOT change:** "New" button, Export button, usage counter — these stay as-is on all screen sizes.

**Commit:**

```bash
git add app/\(app\)/editor/_components/EditorContent.tsx && git commit -m "$(cat <<'EOF'
refactor: make editor header responsive for bottom tab bar

Hide settings gear and theme toggle on mobile (now in tab bar / settings).
Adjust bottom padding to account for tab bar height on mobile.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

**Verification gate:**

```bash
# Verification gate — STOP if this fails
npm run type-check
```

---

## Phase 5: Clean up Settings page

**Goal:** Remove "Back to Editor" link from settings — the tab bar now handles navigation on mobile. On desktop, users can still navigate via the editor header.
**Model:** haiku — mechanical removal of a link block

**Files:**

- `app/(app)/settings/page.tsx`

**Changes:**

Remove the "Back to Editor" link block (lines 454-474 — the `<div className="mb-4">` containing the `<Link href="/editor">` with the back arrow SVG).

Also add bottom padding to the settings page container to account for the tab bar on mobile: add `pb-[var(--tab-bar-height)] lg:pb-0` to the outermost div (line 451).

**Commit:**

```bash
git add app/\(app\)/settings/page.tsx && git commit -m "$(cat <<'EOF'
refactor: remove back-to-editor link, add tab bar padding on settings page

Navigation now handled by bottom tab bar on mobile.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

**Verification gate — final build check:**

```bash
# Verification gate — STOP if this fails
npm run type-check
npm run lint
npm run build
```

---

## Cost Estimate

| Phase                           | Model  | Est. input tokens | Est. output tokens | Est. cost  |
| ------------------------------- | ------ | ----------------- | ------------------ | ---------- |
| Phase 1: CSS foundation         | haiku  | ~8k               | ~500               | $0.01      |
| Phase 2: AppTabBar component    | sonnet | ~12k              | ~2k                | $0.07      |
| Phase 3: Wire into layout       | haiku  | ~8k               | ~500               | $0.01      |
| Phase 4: Refactor EditorContent | sonnet | ~15k              | ~2k                | $0.08      |
| Phase 5: Clean up Settings      | haiku  | ~10k              | ~1k                | $0.01      |
| **Total**                       |        | **~53k**          | **~6k**            | **~$0.18** |

Rates: Opus $15/$75, Sonnet $3/$15, Haiku $0.80/$4 per MTok.
Estimation: ~5 tokens per line of code. Input = files read + brief (~3k) + system prompt (~3k). Output = code written + verification output (~500/gate).

---

## Final Report

After all phases complete, output:

1. Phases completed — list each with commit SHA
2. Build status — confirm `npm run lint && npm run type-check && npm run build` passes
3. Any exceptions or intentional deviations from the plan
4. Token usage and cost estimate:

   | Model     | Est. input tokens     | Est. output tokens | Est. cost |
   | --------- | --------------------- | ------------------ | --------- |
   | sonnet    | [total across phases] |                    | $X.XX     |
   | haiku     | [if used]             |                    | $X.XX     |
   | opus      | [if used]             |                    | $X.XX     |
   | **Total** |                       |                    | **$X.XX** |

   Estimate tokens from: files read (lines x 5) and written (lines x 5).
   Compare to the pre-flight Cost Estimate above.
   For exact figures: check console.anthropic.com.

---

## Update Session File

After completing all phases, append to `output/sessions/2026-03-15_bottom-tab-bar/yolo-brief.md`:

```markdown
## Completed

**Date:** [today]
**Status:** All phases executed successfully

[1-paragraph summary: what was implemented, any surprises]

### Commits

[list each commit SHA and message]
```

Confirm this was done in the final report.

---

## Completed

**Date:** 2026-03-15
**Status:** All phases executed successfully

Implemented a fixed bottom tab bar (`AppTabBar`) for mobile/tablet screens on all authenticated routes. The component uses glassmorphism styling with `backdrop-filter: blur(20px)`, detects the active tab via `usePathname`, and is hidden on `lg:` and above to preserve the desktop header experience. The editor header's settings gear and theme toggle were hidden on mobile (moved to the tab bar and settings page respectively), bottom padding was adjusted to account for the tab bar height, the alignment controls panel was given tab-bar-aware bottom margin, and the "Back to Editor" link was removed from the settings page since the tab bar handles that navigation. One deviation from the spec: the unused `Link` import was removed from `settings/page.tsx` to satisfy the ESLint pre-commit hook.

### Commits

- `493706f` style: add CSS variables and glassmorphism style for app tab bar
- `5399630` feat: create AppTabBar component with Editor and Settings tabs
- `ea4337d` feat: wire AppTabBar into authenticated app layout
- `f4a5f83` refactor: make editor header responsive for bottom tab bar
- `7bed7d3` refactor: remove back-to-editor link, add tab bar padding on settings page

---

## Rules

- STOP on any failed verification gate — do not continue to next phase
- Read every file before editing it
- Never push — leave all changes on the feature branch
- Parallel reads and independent file edits should be done concurrently using Task agents
- Minimal changes only — implement what the plan says, nothing more
- Use `model: haiku` for Task agents doing mechanical work (grep, import additions, find-replace); `model: sonnet` for standard edits; `model: opus` only for deep multi-file reasoning
- The Co-Authored-By line in commits must reflect the orchestrator model used (e.g., `Claude Sonnet 4.6` not `Opus 4.6`)
- All work stays on `feature/bottom-tab-bar` — NEVER commit directly to develop
