# YOLO Implementation Brief: Auth-Aware Marketing Home Page

**Branch:** feature/auth-aware-home-page (created from develop)
**Session spec:** output/sessions/2026-03-15_auth-aware-home-page/yolo-brief.md
**Mode:** Autonomous execution — implement all phases, verify after each, STOP on error
**Orchestrator model:** sonnet

---

## Context

The marketing home page currently shows identical content to all visitors — full sales funnel with pricing, features, and "Start Free" CTAs. This is wasteful for logged-in users (especially Pro subscribers) who don't need to be sold. The plan tailors page content based on 4 auth/subscription states so each visitor sees relevant content and a clear next action.

The plan was reviewed and approved. Implement it exactly as specified below.

## Model Tiers

| Tier   | Alias    | Cost (in/out per MTok) | Use for                                                                                             |
| ------ | -------- | ---------------------- | --------------------------------------------------------------------------------------------------- |
| Opus   | `opus`   | $15 / $75              | Phases with >5 interdependent files, architectural rewrites, judgment calls not covered by the spec |
| Sonnet | `sonnet` | $3 / $15               | Standard implementation — file edits, feature wiring, most phases                                   |
| Haiku  | `haiku`  | $0.25 / $1.25          | Mechanical tasks: find-replace, import additions, grep checks, content validation                   |

Default orchestrator: **sonnet**. Default sub-agent: **sonnet** unless the task is clearly mechanical (→ haiku) or requires deep cross-file reasoning (→ opus).

## Pre-flight

```bash
git checkout develop && git pull origin develop
git checkout -b feature/auth-aware-home-page   # create feature branch from develop — NEVER write directly to develop
npm run type-check                              # must be clean before starting
```

---

## Phase 1: Create the Auth State Helper and Client Wrapper

**Goal:** Extract page content into a client component that can read auth state, while keeping the server component for metadata/SEO.
**Model:** sonnet — standard component refactoring across 2 files

### Files

- `app/(marketing)/page.tsx` — Keep as server component with metadata + JSON-LD. Import and render a new client component.
- `components/home/MarketingPageContent.tsx` — NEW client component. Move all JSX from page.tsx here. Add auth state detection.

### Implementation

1. Read `app/(marketing)/page.tsx` (341 lines)
2. Read `stores/user-store.ts` and `hooks/useUsageLimit.ts` for the hook interfaces

3. Create `components/home/MarketingPageContent.tsx`:

```tsx
"use client";

import Link from "next/link";
import { useUserStore } from "@/stores/user-store";
import { useUsageLimit } from "@/hooks/useUsageLimit";
import { InstallAppBanner } from "@/components/home/InstallAppBanner";
import { UsageIndicator } from "@/components/home/UsageIndicator";
import { UpgradeNudge } from "@/components/home/UpgradeNudge";

type AuthState = "anonymous" | "free" | "free-exhausted" | "pro";

function useAuthState(): AuthState {
  const user = useUserStore((s) => s.user);
  const { isPro, canExport } = useUsageLimit();

  if (!user) return "anonymous";
  if (isPro) return "pro";
  if (!canExport) return "free-exhausted";
  return "free";
}
```

4. Move all the section JSX from page.tsx into `MarketingPageContent`, wrapped in conditional logic based on `useAuthState()`:
   - **Hero section**: Always shown, but CTAs change:
     - `anonymous`: "Start Free" + "How It Works" (current)
     - `free`: "Open Editor" + "How It Works"
     - `free-exhausted`: "Upgrade to Pro" (primary) + "Open Editor" (ghost/secondary)
     - `pro`: "Welcome back" headline + single "Open Editor" button. Remove social proof and subheadline.

   - **Features section** (`id="how-it-works"`): Show for `anonymous` and `free`. Hide for `free-exhausted` and `pro`.

   - **How It Works section**: Show for `anonymous` only. Hide for all logged-in states.

   - **Usage indicator**: Show for `free` and `free-exhausted` only. Place between features and pricing/upgrade sections.

   - **Pricing section**: Show for `anonymous` only. Replace with `UpgradeNudge` for `free` and `free-exhausted`. Hide for `pro`.

   - **InstallAppBanner**: Show for all states (it already self-hides in PWA standalone).

   - **Final CTA section**: Show for `anonymous` and `free`. Replace text for `free-exhausted` ("Unlock unlimited exports"). Hide for `pro`.

5. Update `app/(marketing)/page.tsx` to:

```tsx
import type { Metadata } from "next";
import { MarketingPageContent } from "@/components/home/MarketingPageContent";

export const metadata: Metadata = {
  /* keep existing metadata */
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={
          {
            /* keep existing JSON-LD */
          }
        }
      />
      <MarketingPageContent />
    </>
  );
}
```

### Verification gate — STOP if this fails

```bash
npm run type-check
```

### Commit

```bash
git add app/\(marketing\)/page.tsx components/home/MarketingPageContent.tsx
git commit -m "$(cat <<'EOF'
refactor: extract MarketingPageContent client component with auth state detection

Move all marketing page JSX into a client component that reads auth state
via useUserStore and useUsageLimit. Server component retains metadata and
JSON-LD for SEO. Add useAuthState() helper that returns one of 4 states:
anonymous, free, free-exhausted, or pro.

Conditional rendering:
- anonymous: full marketing funnel (unchanged)
- free: "Open Editor" CTA, features visible, upgrade nudge replaces pricing
- free-exhausted: upgrade-focused CTAs, no how-it-works
- pro: minimal "Welcome back" + "Open Editor" only

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

---

## Phase 2: Create UsageIndicator Component

**Goal:** Build a compact usage bar component for free users showing export count and progress.
**Model:** sonnet — new component with existing hook integration

### Files

- `components/home/UsageIndicator.tsx` — NEW

### Implementation

1. Read `components/home/AppHomeOverlay.tsx` for the existing usage card pattern (lines 57-68) — reuse the same visual style.
2. Read `hooks/useUsageLimit.ts` for the interface.

3. Create `components/home/UsageIndicator.tsx`:

```tsx
"use client";

import Link from "next/link";
import { useUsageLimit } from "@/hooks/useUsageLimit";

export function UsageIndicator() {
  const { used, limit, remaining, canExport, isLoading } = useUsageLimit();

  if (isLoading) return null;

  const percentage = Math.min((used / limit) * 100, 100);
  const isExhausted = !canExport;

  return (
    <section className="py-8 px-4 sm:px-6 bg-surface">
      <div className="max-w-xl mx-auto">
        <div className="card-base p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-text-secondary">
              This month
            </p>
            {isExhausted && (
              <Link
                href="/upgrade"
                className="text-sm font-medium text-brand-pink hover:text-brand-purple transition-colors"
              >
                Upgrade
              </Link>
            )}
          </div>
          <p className="text-lg font-semibold mb-3">
            {used} of {limit} exports used
            {remaining > 0 && (
              <span className="text-sm font-normal text-text-secondary ml-2">
                ({remaining} remaining)
              </span>
            )}
          </p>
          <div className="bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className={cn(
                "h-2 rounded-full transition-all",
                isExhausted
                  ? "bg-gradient-to-r from-red-400 to-red-500"
                  : "bg-gradient-to-r from-brand-pink to-brand-purple",
              )}
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
```

Note: Import `cn` from `@/lib/utils` for the conditional class. Match the existing pattern used in `AppHomeOverlay.tsx`.

### Verification gate — STOP if this fails

```bash
npm run type-check
```

### Commit

```bash
git add components/home/UsageIndicator.tsx
git commit -m "$(cat <<'EOF'
feat: add UsageIndicator component for free user export tracking

Shows "X of 5 exports used" with progress bar. Turns red when exhausted.
Links to /upgrade when exports are depleted. Reuses visual pattern from
AppHomeOverlay usage card.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

---

## Phase 3: Create UpgradeNudge Component

**Goal:** Build an upgrade prompt that replaces the pricing section for logged-in free users.
**Model:** sonnet — new component, references existing plan data

### Files

- `components/home/UpgradeNudge.tsx` — NEW

### Implementation

1. Read `lib/stripe/plans.ts` for Pro plan features list (line 54-60).
2. Read `components/ui/UpgradePrompt.tsx` for existing upgrade UI patterns.

3. Create `components/home/UpgradeNudge.tsx`:

```tsx
"use client";

import Link from "next/link";
import { PLANS } from "@/lib/stripe/plans";

interface UpgradeNudgeProps {
  urgent?: boolean; // true when exports are exhausted
}

export function UpgradeNudge({ urgent = false }: UpgradeNudgeProps) {
  const proFeatures = PLANS.pro.features;

  return (
    <section className="py-12 sm:py-16 px-4 sm:px-6 bg-surface">
      <div className="max-w-xl mx-auto text-center">
        {urgent ? (
          <>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text mb-3">
              You've hit your limit
            </h2>
            <p className="text-text-secondary mb-8">
              Unlock unlimited exports and remove watermarks for £7.99/month.
            </p>
          </>
        ) : (
          <>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text mb-3">
              Get more from svolta
            </h2>
            <p className="text-text-secondary mb-8">
              Upgrade to Pro for the full experience.
            </p>
          </>
        )}

        <div className="card-base p-6 text-left mb-6 bg-gradient-to-br from-brand-pink/5 to-brand-purple/5">
          <ul className="space-y-3">
            {proFeatures.map((feature) => (
              <li key={feature} className="flex items-center gap-3">
                <svg
                  className="w-5 h-5 text-brand-pink flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span className="text-sm text-text">{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <Link
          href="/upgrade"
          className="btn-pill btn-primary w-full sm:w-auto px-8"
        >
          Upgrade to Pro — £7.99/mo
        </Link>
        <p className="mt-3 text-sm text-text-tertiary">
          or{" "}
          <Link href="/upgrade" className="text-brand-pink hover:underline">
            £79/year (save 18%)
          </Link>
        </p>
      </div>
    </section>
  );
}
```

### Verification gate — STOP if this fails

```bash
npm run type-check
```

### Commit

```bash
git add components/home/UpgradeNudge.tsx
git commit -m "$(cat <<'EOF'
feat: add UpgradeNudge component to replace pricing for free users

Shows Pro features list with single upgrade CTA. Has urgent variant for
when exports are exhausted ("You've hit your limit"). Reads features
directly from PLANS.pro config.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

---

## Phase 4: Wire Conditional Rendering in MarketingPageContent

**Goal:** Connect all components with auth-state-based conditional rendering.
**Model:** sonnet — wiring components together, moderate complexity

### Files

- `components/home/MarketingPageContent.tsx` — Update with conditional section rendering

### Implementation

1. Read the current `components/home/MarketingPageContent.tsx` (created in Phase 1)
2. Read `components/home/UsageIndicator.tsx` and `components/home/UpgradeNudge.tsx` (created in Phases 2-3)

3. Update `MarketingPageContent.tsx` to wire the conditional logic:

```tsx
export function MarketingPageContent() {
  const authState = useAuthState();

  return (
    <>
      {/* Hero — always shown, CTAs vary */}
      <HeroSection authState={authState} />

      {/* Features — anonymous + free only */}
      {(authState === "anonymous" || authState === "free") && (
        <FeaturesSection />
      )}

      {/* How It Works — anonymous only */}
      {authState === "anonymous" && <HowItWorksSection />}

      {/* Usage Indicator — free users only */}
      {(authState === "free" || authState === "free-exhausted") && (
        <UsageIndicator />
      )}

      {/* Pricing — anonymous only */}
      {authState === "anonymous" && <PricingSection />}

      {/* Upgrade Nudge — free users only (replaces pricing) */}
      {authState === "free" && <UpgradeNudge />}
      {authState === "free-exhausted" && <UpgradeNudge urgent />}

      {/* Install App Banner — all states (self-hides in PWA) */}
      <InstallAppBanner />

      {/* Final CTA — anonymous + free only */}
      {authState === "anonymous" && <FinalCTASection />}
      {authState === "free" && <FinalCTASection variant="free" />}
      {authState === "free-exhausted" && (
        <FinalCTASection variant="exhausted" />
      )}
    </>
  );
}
```

4. Extract each section into a local component within the same file (or keep inline — use judgment). The key behavioral changes:

   **HeroSection changes by state:**
   - `anonymous`: Current content unchanged ("Start Free" + "How It Works")
   - `free`: Replace "Start Free" with "Open Editor". Keep "How It Works" anchor.
   - `free-exhausted`: Primary CTA → "Upgrade to Pro" (`/upgrade`, `btn-primary`). Secondary → "Open Editor" (`/editor`, `btn-ghost`).
   - `pro`: Replace headline with "Welcome back". Single large "Open Editor" button. Remove subheadline, social proof, and status badge.

   **FinalCTASection changes:**
   - `anonymous`: Current content ("Ready to show your clients' progress?" → "Start Creating — It's Free")
   - `free`: Same headline, button says "Open Editor"
   - `free-exhausted`: Headline → "Unlock unlimited exports", button → "Upgrade to Pro" linking to `/upgrade`

5. Important: For Pro users, the page should render ONLY:
   - Hero with "Welcome back" + "Open Editor"
   - InstallAppBanner (desktop web only, auto-hidden in PWA)

### Verification gate — STOP if this fails

```bash
npm run type-check
npm run lint
npm run build
```

### Commit

```bash
git add components/home/MarketingPageContent.tsx
git commit -m "$(cat <<'EOF'
feat: wire auth-aware conditional rendering on marketing home page

Marketing page now shows different content based on 4 auth states:
- Anonymous: full marketing funnel (unchanged)
- Free (exports remaining): "Open Editor" CTA, usage indicator, upgrade nudge
- Free (exhausted): upgrade-focused hero, urgent upgrade nudge
- Pro: minimal "Welcome back" with single "Open Editor" button

Sections conditionally rendered: Hero CTAs, Features, How It Works,
Usage Indicator, Pricing vs UpgradeNudge, Final CTA.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

---

## Phase 5: Update MarketingHeader for Consistency

**Goal:** Ensure the header CTAs are consistent with the new page behavior.
**Model:** haiku — minor text/link changes in one file

### Files

- `components/layout/MarketingHeader.tsx` — Minor CTA updates

### Implementation

1. Read `components/layout/MarketingHeader.tsx` (73 lines)

2. Current behavior is mostly correct. Updates needed:
   - When `user` exists AND `isPro()`: Show "Editor" link (→ `/editor`) and "Settings" link. No upgrade button (already handled by `!isPro()` check on line 56).
   - When `user` exists AND NOT `isPro()`: Show "Editor" link and "Settings" link. This is already correct.
   - When no `user`: Show "Sign In" and "Try Free". Already correct.

3. The header already handles auth state well. The only change: when `isPro()` is true, add an "Editor" button since the `!isPro()` condition currently hides the button entirely for Pro users.

   Update the nav section (lines 44-68):

   ```tsx
   {
     isPro() ? (
       <Link
         href="/editor"
         className={cn(
           "h-10 px-5 text-sm font-medium rounded-full transition-all inline-flex items-center justify-center",
           isScrolled
             ? "bg-transparent border-2 border-white text-white hover:bg-white/10"
             : "btn-pill btn-primary",
         )}
       >
         Editor
       </Link>
     ) : (
       <Link href="/editor" className={cn(/* existing classes */)}>
         {user ? "Editor" : "Try Free"}
       </Link>
     );
   }
   ```

   Simplification: Since Pro users should also see an "Editor" button, remove the `!isPro()` condition and always show the button. The text changes based on auth:
   - Anonymous → "Try Free"
   - Free → "Editor"
   - Pro → "Editor"

### Verification gate — STOP if this fails

```bash
npm run type-check
```

### Commit

```bash
git add components/layout/MarketingHeader.tsx
git commit -m "$(cat <<'EOF'
fix: show Editor button for Pro users in MarketingHeader

Previously the CTA button was hidden when isPro() was true.
Now Pro users see "Editor" button linking to /editor.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

---

## Phase 6: Final Verification

**Goal:** Full build verification and manual testing checklist.
**Model:** haiku — mechanical verification only

### Verification gate — STOP if this fails

```bash
npm run type-check
npm run lint
npm run build
```

### Manual Testing Checklist

After build passes, the implementor should note these test scenarios (not automated):

1. **Anonymous visitor**: Visit `/` logged out → full marketing page with "Start Free" CTA, pricing section, all sections visible
2. **Free user (exports remaining)**: Sign in as free user → "Open Editor" CTA, usage indicator showing X/5, upgrade nudge (not pricing), features visible
3. **Free user (exhausted)**: Use all 5 exports → "Upgrade to Pro" primary CTA, urgent upgrade nudge, no how-it-works section
4. **Pro user**: Sign in as Pro → "Welcome back" + "Open Editor" only, no pricing/features/how-it-works
5. **PWA standalone**: All states → InstallAppBanner hidden
6. **Desktop web**: All states → InstallAppBanner visible
7. **Header consistency**: Pro users see "Editor" + "Settings" in header across all pages

### Commit (no code changes — skip if nothing to commit)

No commit needed for this phase.

---

## Cost Estimate

| Phase                           | Model  | Est. input tokens | Est. output tokens | Est. cost  |
| ------------------------------- | ------ | ----------------- | ------------------ | ---------- |
| Phase 1: Extract client wrapper | sonnet | ~15k              | ~4k                | $0.11      |
| Phase 2: UsageIndicator         | sonnet | ~8k               | ~2k                | $0.05      |
| Phase 3: UpgradeNudge           | sonnet | ~8k               | ~2k                | $0.05      |
| Phase 4: Wire conditionals      | sonnet | ~12k              | ~3k                | $0.08      |
| Phase 5: Header update          | haiku  | ~5k               | ~1k                | $0.01      |
| Phase 6: Final verification     | haiku  | ~4k               | ~0.5k              | $0.01      |
| **Total**                       |        | **~52k**          | **~12.5k**         | **~$0.31** |

Rates: Opus $15/$75, Sonnet $3/$15, Haiku $0.25/$1.25 per MTok.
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
   | **Total** |                       |                    | **$X.XX** |

   Estimate tokens from: files read (lines x 5) and written (lines x 5).
   Compare to the pre-flight Cost Estimate above.
   For exact figures: check console.anthropic.com.

## Update Session File

After completing all phases, append to `output/sessions/2026-03-15_auth-aware-home-page/yolo-brief.md`:

```markdown
## Completed

**Date:** [today]
**Status:** All phases executed successfully

[1-paragraph summary: what was implemented, any surprises]

### Commits

[list each commit SHA and message]
```

Confirm this was done in the final report.

## Rules

- STOP on any failed verification gate — do not continue to next phase
- Read every file before editing it
- Never push — leave all changes on the feature branch
- Parallel reads and independent file edits should be done concurrently using Task agents
- Minimal changes only — implement what the plan says, nothing more
- Use `model: haiku` for Task agents doing mechanical work (grep, import additions, find-replace); `model: sonnet` for standard edits; `model: opus` only for deep multi-file reasoning
- The Co-Authored-By line in commits must reflect the orchestrator model used (e.g., `Claude Sonnet 4.6` not `Opus 4.6`)
- All work stays on `feature/auth-aware-home-page` — NEVER commit directly to develop

## Completed

**Date:** 2026-03-15
**Status:** All phases executed successfully

The marketing home page was refactored to be auth-aware across 4 user states. All JSX from the server-only `page.tsx` was moved into a new `MarketingPageContent` client component that reads auth state via `useUserStore` and `useUsageLimit`. Two new components were created: `UsageIndicator` (progress bar for free users) and `UpgradeNudge` (replaces pricing section for logged-in free users). The `MarketingHeader` was fixed to always show the Editor/Try Free button regardless of Pro status. One minor deviation from the plan: the unused `isPro` import in `MarketingHeader` was cleaned up to resolve a lint warning. Phase 4 wiring was implemented in the same commit as Phase 1 since all sections were built together in `MarketingPageContent`.

### Commits

- `4d1bc21` refactor: extract MarketingPageContent client component with auth state detection (Phases 1 + 4)
- `3fe6a6b` feat: add UsageIndicator component for free user export tracking (Phase 2)
- `cf3c46b` feat: add UpgradeNudge component to replace pricing for free users (Phase 3)
- `13b00a4` fix: show Editor button for Pro users in MarketingHeader (Phase 5)
