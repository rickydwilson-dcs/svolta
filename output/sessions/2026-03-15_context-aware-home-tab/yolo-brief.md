# YOLO Implementation Brief: Context-Aware Home Tab

**Branch:** feature/bottom-tab-bar (continue from existing commits)
**Session spec:** output/sessions/2026-03-15_context-aware-home-tab/yolo-brief.md
**Mode:** Autonomous execution — implement all phases, verify after each, STOP on error
**Orchestrator model:** sonnet

---

## Context

The bottom tab bar with Editor + Settings tabs is already implemented on `feature/bottom-tab-bar`. Now we need to add a **Home tab** (`/`) and make the home page context-aware: desktop web visitors see the full marketing page (+ install banner), standalone PWA users on mobile see an app-appropriate home screen (simplified for free users, minimal for Pro users). The marketing page must stay server-rendered for SEO.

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
git checkout feature/bottom-tab-bar && git pull origin feature/bottom-tab-bar 2>/dev/null; true
npm run type-check   # must be clean before starting
```

---

## Phase 1: Create standalone detection hook

**Goal:** Create a client hook that detects PWA/standalone mode
**Model:** haiku — small utility hook

**Files:**

- New: `lib/hooks/useStandaloneDetect.ts`

**Implementation:**

```tsx
"use client";

import { useState, useEffect } from "react";

export function useIsStandalone(): boolean {
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const mq = window.matchMedia("(display-mode: standalone)");
    const handler = (e: MediaQueryListEvent) => setIsStandalone(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return isStandalone;
}
```

**Commit:**

```bash
git add lib/hooks/useStandaloneDetect.ts && git commit -m "$(cat <<'EOF'
feat: add useIsStandalone hook for PWA detection

Detects display-mode: standalone and navigator.standalone for iOS.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

**Verification gate:**

```bash
npm run type-check
```

---

## Phase 2: Add Home tab to AppTabBar

**Goal:** Add a Home tab at position 0 in the tab bar with a house icon, and fix active state detection for `/`
**Model:** sonnet — component modification

**Files:**

- Modify: `components/layout/AppTabBar.tsx`

**Changes:**

1. Add a `HomeIcon` function component before the existing icons:

```tsx
function HomeIcon() {
  return (
    <svg
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0a1 1 0 01-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 01-1 1m-2 0h2" />
    </svg>
  );
}
```

2. Update the `tabs` array to add Home at position 0:

```ts
const tabs = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/editor", label: "Editor", Icon: EditorIcon },
  { href: "/settings", label: "Settings", Icon: SettingsIcon },
];
```

3. Fix the active state detection. Currently line 38 is:

```ts
const isActive = pathname.startsWith(href);
```

Change to:

```ts
const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
```

This ensures `/` only matches the exact home route, not `/editor` or `/settings`.

**Commit:**

```bash
git add components/layout/AppTabBar.tsx && git commit -m "$(cat <<'EOF'
feat: add Home tab to AppTabBar with house icon

3 tabs: Home (/), Editor (/editor), Settings (/settings).
Home uses exact match for active state detection.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

**Verification gate:**

```bash
npm run type-check
```

---

## Phase 3: Create AppHomeOverlay component

**Goal:** Build the client component that shows the app-appropriate home screen in standalone mode, covering the SSR marketing content
**Model:** sonnet — new component with state-dependent rendering

**Files:**

- New: `components/home/AppHomeOverlay.tsx`

**Implementation details:**

This is a `'use client'` component that:

1. Imports `useIsStandalone` from `@/lib/hooks/useStandaloneDetect`
2. Imports `useUserStore` from `@/stores/user-store` (for `user`, `isPro`)
3. Imports `useUsageLimit` from `@/hooks/useUsageLimit` (for `used`, `limit`, `remaining`, `isPro`, `isAnonymous`)
4. Imports `Link` from `next/link`
5. Imports `SvoltaLogo` from `@/components/ui/SvoltaLogo`

**Rendering logic:**

If `!isStandalone`, return `null` (don't render anything — the SSR marketing page shows through).

If `isStandalone`, render a **fixed full-screen overlay** that covers the marketing content:

```tsx
<div className="fixed inset-0 z-30 bg-canvas flex flex-col safe-top pb-[var(--tab-bar-height)]">
  {/* content */}
</div>
```

Use `z-30` so it sits below the tab bar (`z-40`) but covers the page content.

**For Pro users** (`isPro` is true):

```
┌─────────────────────────┐
│      [Svolta Logo]      │
│                         │
│   Welcome back          │
│                         │
│   ┌───────────────────┐ │
│   │  Create New       │ │
│   │  Comparison  →    │ │
│   └───────────────────┘ │
│                         │
│   Privacy first —       │
│   photos stay on        │
│   your device.          │
│                         │
└─────────────────────────┘
```

- Centered layout with generous padding
- SvoltaLogo at top (size 48, mode="dark", showWordmark, wordmarkStyle="gradient")
- "Welcome back" text in `text-text-secondary`
- Large CTA button: "Create New Comparison" linking to `/editor` using `btn-pill btn-primary` classes with an arrow icon
- Small privacy tagline at bottom in `text-text-tertiary text-sm`

**For Free/Anonymous users** (`isPro` is false):

```
┌─────────────────────────┐
│      [Svolta Logo]      │
│                         │
│   ┌───────────────────┐ │
│   │  Create New       │ │
│   │  Comparison  →    │ │
│   └───────────────────┘ │
│                         │
│   ┌─ Usage ───────────┐ │
│   │ 3 of 5 exports    │ │
│   │ ████████░░ used    │ │
│   └───────────────────┘ │
│                         │
│   ┌─ Upgrade ─────────┐ │
│   │ Unlock unlimited  │ │
│   │ exports & remove  │ │
│   │ watermarks        │ │
│   │ [Upgrade to Pro]  │ │
│   └───────────────────┘ │
└─────────────────────────┘
```

- SvoltaLogo at top (same as Pro)
- CTA button: "Create New Comparison" → `/editor`
- Usage card using `card-base` class:
  - Title: "This month" in `text-sm font-medium text-text-secondary`
  - "{used} of {limit} exports used" in `text-lg font-semibold`
  - Simple progress bar: a div with percentage-width colored `bg-gradient-to-r from-brand-pink to-brand-purple` inside a `bg-gray-200 dark:bg-gray-700 rounded-full h-2` container
  - Width calculation: `Math.min((used / limit) * 100, 100)%`
- Upgrade card using `card-base` class with a subtle gradient border or `bg-gradient-to-br from-brand-pink/5 to-brand-purple/5`:
  - "Unlock unlimited exports" in `font-semibold text-text`
  - "Remove watermarks and export in all formats" in `text-sm text-text-secondary`
  - Link to `/upgrade` styled as `btn-pill btn-primary w-full`
- If `isAnonymous` (not logged in), show a "Sign in" link below the upgrade card: `text-sm text-brand-pink` linking to `/login`

**Scrollable content area:** Wrap the cards in a scrollable container `overflow-y-auto flex-1 px-6 py-8` with `space-y-6` between cards.

**Commit:**

```bash
git add components/home/AppHomeOverlay.tsx && git commit -m "$(cat <<'EOF'
feat: create AppHomeOverlay for standalone PWA home screen

Shows simplified home for free users (CTA, usage, upgrade prompt)
and minimal home for Pro users (CTA only). Covers SSR marketing
content when in standalone mode.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

**Verification gate:**

```bash
npm run type-check
```

---

## Phase 4: Create InstallAppBanner component

**Goal:** Desktop-only banner prompting web visitors to install the app on mobile
**Model:** sonnet — new component

**Files:**

- New: `components/home/InstallAppBanner.tsx`

**Implementation:**

A `'use client'` component that:

1. Uses `useIsStandalone()` — if standalone, returns `null` (already installed)
2. Renders a card hidden on mobile: outer div with `hidden lg:block`
3. Styled as a card with gradient accent, placed inside the marketing page

Design:

```tsx
<section className="hidden lg:block py-12 px-4 sm:px-6 bg-canvas">
  <div className="max-w-3xl mx-auto">
    <div className="card-base p-8 text-center relative overflow-hidden">
      {/* Subtle gradient accent at top */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-orange via-brand-pink to-brand-purple" />

      {/* Phone icon */}
      <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-brand-pink/20 to-brand-purple/20 flex items-center justify-center">
        <svg
          className="w-7 h-7 text-brand-pink"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
          />
        </svg>
      </div>

      <h3 className="text-xl font-semibold text-text mb-2">
        Get svolta on your phone
      </h3>
      <p className="text-text-secondary mb-4 max-w-md mx-auto">
        Visit <span className="font-medium text-text">svolta.app</span> on your
        iPhone and tap Share →{" "}
        <span className="font-medium text-text">Add to Home Screen</span> for
        the full app experience.
      </p>
    </div>
  </div>
</section>
```

This is intentionally simple — no QR code library dependency, just clear instructions. The component can be enhanced later with a QR code.

**Commit:**

```bash
git add components/home/InstallAppBanner.tsx && git commit -m "$(cat <<'EOF'
feat: create InstallAppBanner for desktop web visitors

Shows install instructions for adding the PWA to phone home screen.
Hidden on mobile and when already in standalone mode.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

**Verification gate:**

```bash
npm run type-check
```

---

## Phase 5: Create MarketingLayoutShell and wire everything together

**Goal:** Wrap the marketing layout in a client component that conditionally shows/hides header, footer, tab bar, and home overlay based on standalone mode. Also add InstallAppBanner to the marketing page.
**Model:** sonnet — requires coordination across multiple files

**Files:**

- New: `components/layout/MarketingLayoutShell.tsx`
- Modify: `app/(marketing)/layout.tsx`
- Modify: `app/(marketing)/page.tsx`

### MarketingLayoutShell.tsx

A `'use client'` component:

```tsx
"use client";

import { useIsStandalone } from "@/lib/hooks/useStandaloneDetect";
import { MarketingHeader } from "./MarketingHeader";
import { AppTabBar } from "./AppTabBar";
import { AppHomeOverlay } from "@/components/home/AppHomeOverlay";

interface MarketingLayoutShellProps {
  children: React.ReactNode;
  footer: React.ReactNode;
}

export function MarketingLayoutShell({
  children,
  footer,
}: MarketingLayoutShellProps) {
  const isStandalone = useIsStandalone();

  return (
    <div className="min-h-dvh bg-canvas flex flex-col">
      {/* Marketing header: hidden on mobile in standalone mode */}
      {!isStandalone && <MarketingHeader />}
      {isStandalone && (
        <div className="hidden lg:block">
          <MarketingHeader />
        </div>
      )}

      {/* Main content — pt-20 compensates for fixed header */}
      <main
        id="main-content"
        className={`flex-1 ${isStandalone ? "lg:pt-20" : "pt-20"}`}
      >
        {children}
      </main>

      {/* Footer: hidden on mobile in standalone mode (tab bar replaces it) */}
      {!isStandalone && footer}
      {isStandalone && <div className="hidden lg:block">{footer}</div>}

      {/* App home overlay: covers marketing content on mobile in standalone mode */}
      <AppHomeOverlay />

      {/* Tab bar: only in standalone mode, self-hides on lg: */}
      {isStandalone && <AppTabBar />}
    </div>
  );
}
```

Wait — there's a simpler way to handle the conditional header/footer. Simplify:

```tsx
"use client";

import { useIsStandalone } from "@/lib/hooks/useStandaloneDetect";
import { MarketingHeader } from "./MarketingHeader";
import { AppTabBar } from "./AppTabBar";
import { AppHomeOverlay } from "@/components/home/AppHomeOverlay";

interface MarketingLayoutShellProps {
  children: React.ReactNode;
  footer: React.ReactNode;
}

export function MarketingLayoutShell({
  children,
  footer,
}: MarketingLayoutShellProps) {
  const isStandalone = useIsStandalone();

  return (
    <div className="min-h-dvh bg-canvas flex flex-col">
      {/* Marketing header: always on web, desktop-only in standalone */}
      <div className={isStandalone ? "hidden lg:block" : ""}>
        <MarketingHeader />
      </div>

      <main
        id="main-content"
        className={`flex-1 ${isStandalone ? "lg:pt-20" : "pt-20"}`}
      >
        {children}
      </main>

      {/* Footer: always on web, desktop-only in standalone */}
      <div className={isStandalone ? "hidden lg:block" : ""}>{footer}</div>

      {/* Standalone-only: app home overlay + tab bar */}
      <AppHomeOverlay />
      {isStandalone && <AppTabBar />}
    </div>
  );
}
```

Note: `AppHomeOverlay` handles its own standalone check internally (returns null if not standalone), so it's safe to always render. The `AppTabBar` is conditionally rendered only in standalone mode here because on the marketing layout it should only appear for PWA users. (In the `(app)` layout, it always renders because it's the authenticated app area.)

### Modify `app/(marketing)/layout.tsx`

The current layout is a server component. Convert it to use `MarketingLayoutShell`:

```tsx
import { MarketingLayoutShell } from "@/components/layout/MarketingLayoutShell";
import { SvoltaLogo } from "@/components/ui/SvoltaLogo";
import Link from "next/link";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const footer = (
    <footer className="py-10 px-4 sm:px-6 bg-surface border-t border-border safe-bottom">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <SvoltaLogo
            size={24}
            mode="dark"
            showWordmark
            wordmarkStyle="gradient"
          />
          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center justify-center gap-6 text-sm"
          >
            <Link
              href="/privacy"
              className="text-text-secondary hover:text-text transition-colors"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="text-text-secondary hover:text-text transition-colors"
            >
              Terms
            </Link>
            <a
              href="mailto:hello@svolta.app"
              className="text-text-secondary hover:text-text transition-colors"
            >
              Contact
            </a>
          </nav>
          <p className="text-sm text-text-tertiary">
            © {new Date().getFullYear()} svolta
          </p>
        </div>
      </div>
    </footer>
  );

  return (
    <MarketingLayoutShell footer={footer}>{children}</MarketingLayoutShell>
  );
}
```

This keeps the layout as a server component (footer JSX is passed as a prop — React Server Components can pass JSX as props to Client Components).

### Modify `app/(marketing)/page.tsx`

Add the `InstallAppBanner` component after the pricing section (before the final CTA section). Since `page.tsx` is a server component and `InstallAppBanner` is a client component, just import and render it:

```tsx
import { InstallAppBanner } from "@/components/home/InstallAppBanner";
```

Add `<InstallAppBanner />` between the pricing section closing `</section>` (line 317) and the final CTA section opening `<section>` (line 320).

**Do NOT change any existing marketing JSX** — only add the import and the single component insertion.

**Commit:**

```bash
git add components/layout/MarketingLayoutShell.tsx app/\(marketing\)/layout.tsx app/\(marketing\)/page.tsx && git commit -m "$(cat <<'EOF'
feat: wire MarketingLayoutShell with standalone-aware header/footer

Marketing layout conditionally hides header and footer on mobile in
standalone mode, showing AppTabBar and AppHomeOverlay instead.
InstallAppBanner added to marketing page for desktop visitors.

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

| Phase                          | Model  | Est. input tokens | Est. output tokens | Est. cost  |
| ------------------------------ | ------ | ----------------- | ------------------ | ---------- |
| Phase 1: Standalone hook       | haiku  | ~8k               | ~500               | $0.01      |
| Phase 2: Home tab in AppTabBar | sonnet | ~10k              | ~1.5k              | $0.05      |
| Phase 3: AppHomeOverlay        | sonnet | ~15k              | ~3k                | $0.09      |
| Phase 4: InstallAppBanner      | sonnet | ~10k              | ~1.5k              | $0.05      |
| Phase 5: Shell + wiring        | sonnet | ~18k              | ~3k                | $0.10      |
| **Total**                      |        | **~61k**          | **~9.5k**          | **~$0.30** |

Rates: Opus $15/$75, Sonnet $3/$15, Haiku $0.80/$4 per MTok.
Estimation: ~5 tokens per line of code. Input = files read + brief (~4k) + system prompt (~3k). Output = code written + verification output (~500/gate).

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

After completing all phases, append to `output/sessions/2026-03-15_context-aware-home-tab/yolo-brief.md`:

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

## Rules

- STOP on any failed verification gate — do not continue to next phase
- Read every file before editing it
- Never push — leave all changes on the feature branch
- Parallel reads and independent file edits should be done concurrently using Task agents
- Minimal changes only — implement what the plan says, nothing more
- Use `model: haiku` for Task agents doing mechanical work (grep, import additions, find-replace); `model: sonnet` for standard edits; `model: opus` only for deep multi-file reasoning
- The Co-Authored-By line in commits must reflect the orchestrator model used (e.g., `Claude Sonnet 4.6` not `Opus 4.6`)
- All work stays on `feature/bottom-tab-bar` — NEVER commit directly to develop

## Completed

**Date:** 2026-03-15
**Status:** All phases executed successfully

All 5 phases were implemented on `feature/bottom-tab-bar`. One deviation from the spec: Phase 1 used `useSyncExternalStore` instead of `useState`+`useEffect` because the project's `react-hooks/set-state-in-effect` ESLint rule blocks calling setState directly in an effect body. The `useSyncExternalStore` pattern is the idiomatic React 18 solution for subscribing to browser APIs and also avoids hydration mismatches (server snapshot returns `false`). All other phases followed the spec exactly.

### Commits

- `33c2918` feat: add useIsStandalone hook for PWA detection
- `4877db9` feat: add Home tab to AppTabBar with house icon
- `c2c7bea` feat: create AppHomeOverlay for standalone PWA home screen
- `cbc9325` feat: create InstallAppBanner for desktop web visitors
- `84f605b` feat: wire MarketingLayoutShell with standalone-aware header/footer
