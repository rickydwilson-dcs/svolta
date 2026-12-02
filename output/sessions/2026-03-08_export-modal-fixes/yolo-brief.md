# YOLO Implementation Brief: Export Modal Preview + Export Download Fixes

**Branch:** feature/export-modal-fixes (created from develop)
**Session spec:** output/sessions/2026-03-08_export-modal-fixes/yolo-brief.md
**Mode:** Autonomous execution — implement all phases, verify after each, STOP on error
**Orchestrator model:** sonnet

---

## Context

The export modal has two bugs: (1) the preview canvas stays permanently hidden because `isRendering`/`isReady` state gets stuck `true` when container sizing races with image loading, and (2) the export download silently fails because `checkAndIncrement()` treats all `{ success: false }` results as "limit reached" — showing misleading upgrade prompts for API errors, auth failures, and network issues.

The plan was reviewed and approved. Implement it exactly as specified below.

## Model Tiers

| Tier   | Alias    | Cost (in/out per MTok) | Use for                                                                                             |
| ------ | -------- | ---------------------- | --------------------------------------------------------------------------------------------------- |
| Opus   | `opus`   | $15 / $75              | Phases with >5 interdependent files, architectural rewrites, judgment calls not covered by the spec |
| Sonnet | `sonnet` | $3 / $15               | Standard implementation — file edits, feature wiring, most phases                                   |
| Haiku  | `haiku`  | $0.80 / $4             | Mechanical tasks: find-replace, import additions, grep checks, content validation                   |

Default orchestrator: **sonnet**. Default sub-agent: **sonnet** unless the task is clearly mechanical (-> haiku) or requires deep cross-file reasoning (-> opus).

## Pre-flight

```bash
git checkout develop && git pull origin develop
git checkout -b feature/export-modal-fixes   # create feature branch from develop — NEVER write directly to develop
npx tsc --noEmit                              # must be clean before starting
```

---

## Phase 1: Fix AlignedPreview stuck hidden canvas

**Goal:** Replace the broken `isRendering` display toggle with `imagesLoading` that only tracks the image load lifecycle. Canvas is always visible.
**Model:** sonnet — standard component refactor in 1 file

**File:** `components/features/editor/AlignedPreview.tsx` (~285 lines)

Read the file first. Then make these changes:

1. Replace `const [isRendering, setIsRendering] = React.useState(false);` with `const [imagesLoading, setImagesLoading] = React.useState(true);`

2. In Effect 1 (image loading ~line 89-104):
   - Replace `setIsRendering(true)` with `setImagesLoading(true)`
   - Add `setImagesLoading(false)` at the end of the `.then()` callback (after `setImagesLoaded((n) => n + 1)`)
   - Replace `setIsRendering(false)` in `.catch()` with `setImagesLoading(false)`

3. In Effect 2 (canvas drawing): Remove `setIsRendering(false)` from inside the RAF callback (it's no longer needed)

4. In the JSX return:
   - Change canvas `style={{ display: isRendering ? 'none' : 'block' }}` to just remove the style prop entirely (or set `style={{ display: 'block' }}`)
   - Change the spinner condition from `{isRendering && (` to `{imagesLoading && (`

```bash
# Verification gate — STOP if this fails
npx tsc --noEmit
```

```bash
git add components/features/editor/AlignedPreview.tsx
git commit -m "fix(editor): replace stuck isRendering toggle with imagesLoading in AlignedPreview

The isRendering state got stuck true when the draw effect's guard conditions
failed (container not yet sized during dialog animation), keeping the canvas
permanently hidden via display: none. Now imagesLoading tracks only the
Promise.all lifecycle, and the canvas is always display: block.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

## Phase 2: Fix GifPreview stuck hidden canvas

**Goal:** Same fix as Phase 1, applied to GifPreview's `isReady` state.
**Model:** sonnet — same pattern, 1 file

**File:** `components/features/editor/GifPreview.tsx` (~367 lines)

Read the file first. Then make these changes:

1. Replace `const [isReady, setIsReady] = React.useState(false);` with `const [imagesLoading, setImagesLoading] = React.useState(true);`

2. In Effect 1 (image loading ~line 105-112):
   - Replace `setIsReady(false)` with `setImagesLoading(true)`
   - Add `setImagesLoading(false)` at the end of the `.then()` callback (after `setImagesVersion((n) => n + 1)`)
   - In the `.catch()`, add `setImagesLoading(false)` (there may not be one currently — check and add if needed)

3. In Effect 2 (pre-render canvases): Keep `setIsReady(true)` — wait, we renamed it. Actually, GifPreview uses `isReady` for TWO purposes: (a) hiding canvas while loading, and (b) gating the animation loop. We need to split these:
   - Keep a separate `const [canvasReady, setCanvasReady] = React.useState(false);` for gating the animation loop (Effect 3)
   - Replace `setIsReady(true)` in Effect 2 with `setCanvasReady(true)`
   - Replace `if (!isReady) return;` in Effect 3 (animation loop) with `if (!canvasReady) return;`

4. In the JSX return:
   - Change canvas `style={{ display: isReady ? 'block' : 'none' }}` to remove the style prop entirely
   - Change spinner condition from `{!isReady && (` to `{imagesLoading && (`

```bash
# Verification gate — STOP if this fails
npx tsc --noEmit
```

```bash
git add components/features/editor/GifPreview.tsx
git commit -m "fix(editor): replace stuck isReady toggle with imagesLoading in GifPreview

Same fix as AlignedPreview: split isReady into imagesLoading (tracks image
fetch lifecycle) and canvasReady (gates animation loop). Canvas is always
visible, spinner shows only during image loading.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

## Phase 3: Add failure reason to usage increment + surface real errors

**Goal:** Make `checkAndIncrement` return a reason for failure so the export flow can show appropriate error messages instead of always showing "limit reached" UI.
**Model:** sonnet — cross-file type change across 3 interdependent files

**Files:**

- `stores/user-store.ts` (~338 lines)
- `hooks/useUsageLimit.ts` (~109 lines)
- `hooks/useExportDownload.ts` (~167 lines)

Read ALL three files first before making any edits.

### Step 3a: Update user-store.ts

1. Add a type near the top of the file (after imports):

```typescript
export type IncrementFailReason = "limit" | "auth" | "server" | "network";

export type IncrementResult = {
  success: boolean;
  remaining: number;
  reason?: IncrementFailReason;
};
```

2. Update `incrementUsage` return type in the interface from `Promise<{ success: boolean; remaining: number }>` to `Promise<IncrementResult>`

3. Update `incrementAnonUsage` return type from `{ success: boolean; remaining: number }` to `IncrementResult`

4. In `incrementAnonUsage` implementation: add `reason: 'limit'` to the `success: false` return

5. In `incrementUsage` implementation:
   - `if (!user)` return: add `reason: 'auth'`
   - `if (!canExport())` return: add `reason: 'limit'`
   - `response.status === 403 && data.limit_reached` return: add `reason: 'limit'`
   - Other `!response.ok` return: add `reason: 'server'`
   - `catch` block return: add `reason: 'network'`

### Step 3b: Update useUsageLimit.ts

1. Import `IncrementResult` from the user store
2. Change `checkAndIncrement` return type from `Promise<boolean>` to `Promise<IncrementResult>`
3. Update the implementation:
   - Anonymous: `return incrementAnonUsage();` (already returns IncrementResult now)
   - Logged-in: `return await incrementUsage();` (already returns IncrementResult now)
4. Update the `UsageLimit` interface: `checkAndIncrement: () => Promise<IncrementResult>;`

### Step 3c: Update useExportDownload.ts

1. Import `canvasLogger` (should already be imported — verify)
2. Replace the `checkAndIncrement` handling in `handleDownload`:

Before:

```typescript
const allowed = await checkAndIncrement();
if (!allowed) {
  onLimitReachedRef.current(isAnonymous);
  return;
}
```

After:

```typescript
const result = await checkAndIncrement();
if (!result.success) {
  if (result.reason === "limit") {
    onLimitReachedRef.current(isAnonymous);
  } else if (result.reason === "auth") {
    canvasLogger.error("Export blocked: session expired");
    setExportError("Session expired. Please sign in again.");
  } else {
    canvasLogger.error("Export blocked:", result.reason);
    setExportError("Export failed. Please try again.");
  }
  return;
}
```

```bash
# Verification gate — STOP if this fails
npx tsc --noEmit
```

```bash
git add stores/user-store.ts hooks/useUsageLimit.ts hooks/useExportDownload.ts
git commit -m "fix(export): surface real error messages for non-limit export failures

checkAndIncrement now returns { success, remaining, reason } instead of
just a boolean. The export flow shows 'Session expired' for auth errors
and 'Export failed' for server/network errors, instead of misleading
upgrade prompts.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

## Phase 4: Improve load-image error context

**Goal:** Add URL type info to image load errors for debugging.
**Model:** haiku — single-line mechanical edit

**File:** `lib/canvas/load-image.ts` (~18 lines)

Read the file. Change line 14:

Before:

```typescript
img.onerror = () => reject(new Error("Failed to load image"));
```

After:

```typescript
img.onerror = () =>
  reject(
    new Error(
      `Failed to load image (${src.startsWith("blob:") ? "blob URL — may have been revoked" : src.startsWith("data:") ? "data URL" : "URL"})`,
    ),
  );
```

```bash
# Verification gate — STOP if this fails
npx tsc --noEmit
```

```bash
git add lib/canvas/load-image.ts
git commit -m "fix(canvas): add URL type context to image load errors

Helps diagnose whether failures are from revoked blob URLs, invalid data
URLs, or other sources.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

## Phase 5: Final verification

**Goal:** Ensure full build passes and no regressions.
**Model:** haiku — mechanical verification

```bash
# Verification gate — STOP if this fails
npx tsc --noEmit
npm run lint 2>&1 || true   # lint may not be configured as `next lint`
npm run build 2>&1 | tail -20
```

No commit needed — this is verification only.

---

## Cost Estimate

| Phase                                     | Model  | Est. input tokens | Est. output tokens | Est. cost  |
| ----------------------------------------- | ------ | ----------------- | ------------------ | ---------- |
| Phase 1: AlignedPreview fix               | sonnet | ~5k               | ~1.5k              | $0.04      |
| Phase 2: GifPreview fix                   | sonnet | ~5k               | ~2k                | $0.05      |
| Phase 3: Increment reason + error surface | sonnet | ~10k              | ~3k                | $0.08      |
| Phase 4: load-image error context         | haiku  | ~3k               | ~0.5k              | $0.004     |
| Phase 5: Final verification               | haiku  | ~4k               | ~0.5k              | $0.005     |
| **Total**                                 |        | **~27k**          | **~7.5k**          | **~$0.18** |

Rates: Opus $15/$75, Sonnet $3/$15, Haiku $0.80/$4 per MTok.
Estimation: ~5 tokens per line of code. Input = files read + brief (~3k) + system prompt (~3k). Output = code written + verification output (~500/gate).

---

## Final Report

After all phases complete, output:

1. Phases completed — list each with commit SHA
2. Build status — confirm `npx tsc --noEmit` passes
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

After completing all phases, append to `output/sessions/2026-03-08_export-modal-fixes/yolo-brief.md`:

```markdown
## Completed

**Date:** [today]
**Status:** All phases executed successfully

[1-paragraph summary: what was implemented, any surprises]

### Commits

[list each commit SHA and message]
```

Confirm this was done in the final report.

## Completed

**Date:** 2026-03-08
**Status:** All phases executed successfully

All four bug-fix phases implemented cleanly on `feature/export-modal-fixes`. AlignedPreview and GifPreview now keep the canvas always visible (`display: block`) with a separate `imagesLoading` spinner that only tracks the Promise.all image-load lifecycle — no more stuck hidden canvas from sizing races. GifPreview's animation loop is gated by a separate `canvasReady` flag. The usage increment flow now returns a typed `IncrementResult` with a `reason` field (`'limit' | 'auth' | 'server' | 'network'`), and `useExportDownload` surfaces appropriate messages instead of always showing the upgrade prompt. `loadImage` errors now include URL-type context for easier debugging. TSC and build passed clean throughout.

### Commits

- `76bb5a7` fix(editor): replace stuck isRendering toggle with imagesLoading in AlignedPreview
- `d5f54e0` fix(editor): replace stuck isReady toggle with imagesLoading in GifPreview
- `58cfc07` fix(export): surface real error messages for non-limit export failures
- `dc53e5b` fix(canvas): add URL type context to image load errors

---

## Rules

- STOP on any failed verification gate — do not continue to next phase
- Read every file before editing it
- Never push — leave all changes on the feature branch
- Parallel reads and independent file edits should be done concurrently using Task agents
- Minimal changes only — implement what the plan says, nothing more
- Use `model: haiku` for Task agents doing mechanical work (grep, import additions, find-replace); `model: sonnet` for standard edits; `model: opus` only for deep multi-file reasoning
- The Co-Authored-By line in commits must reflect the orchestrator model used (e.g., `Claude Sonnet 4.6` not `Opus 4.6`)
- All work stays on `feature/export-modal-fixes` — NEVER commit directly to develop
