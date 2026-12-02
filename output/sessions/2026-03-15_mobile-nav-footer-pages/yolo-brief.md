# YOLO Implementation Brief: Mobile Navigation Overhaul + Footer + New Pages

**Branch:** feature/mobile-nav-footer-pages (created from develop)
**Session spec:** output/sessions/2026-03-15_mobile-nav-footer-pages/yolo-brief.md
**Mode:** Autonomous execution — implement all phases, verify after each, STOP on error
**Orchestrator model:** sonnet

---

## Context

The current mobile MarketingHeader shows logo + nav links on all screen sizes, creating a cluttered mobile experience. The AppTabBar lacks visual definition. The site footer needs upgrading with legal/help links and proper copyright. Four new pages (Help, Privacy Policy, Cookie Policy, Contact) need to be created. This plan simplifies the mobile header to logo-only, upgrades the bottom tab bar with a gradient + squircle button style, moves the footer into the scrollable content area so it appears behind the bottom nav, and creates the new pages.

The plan was reviewed and approved. Implement it exactly as specified below.

---

## Model Tiers

| Tier   | Alias    | Cost (in/out per MTok) | Use for                                                                                             |
| ------ | -------- | ---------------------- | --------------------------------------------------------------------------------------------------- |
| Opus   | `opus`   | $15 / $75              | Phases with >5 interdependent files, architectural rewrites, judgment calls not covered by the spec |
| Sonnet | `sonnet` | $3 / $15               | Standard implementation — file edits, feature wiring, most phases                                   |
| Haiku  | `haiku`  | $0.25 / $1.25          | Mechanical tasks: find-replace, import additions, grep checks, content validation                   |

Default orchestrator: **sonnet**. Default sub-agent: **sonnet** unless the task is clearly mechanical (→ haiku) or requires deep cross-file reasoning (→ opus).

---

## Pre-flight

```bash
git checkout develop && git pull origin develop
git checkout -b feature/mobile-nav-footer-pages   # create feature branch from develop — NEVER write directly to develop
npm run type-check                                  # must be clean before starting
```

---

## Phase 1: Mobile Header Simplification + AppTabBar Visual Upgrade

**Goal:** Hide nav links on mobile in MarketingHeader; upgrade AppTabBar with gradient background and squircle buttons.
**Model:** sonnet — editing 3 files with visual/CSS changes

Read these files in parallel before editing:

- `components/layout/MarketingHeader.tsx`
- `components/layout/AppTabBar.tsx`
- `app/globals.css` (read lines 620–650 for existing tab bar styles)

**Task 1: Update MarketingHeader**
model: haiku
Prompt:
Read `components/layout/MarketingHeader.tsx` in full. Add `hidden lg:flex` to the existing `<nav>` element's className (replacing the current `flex`). The logo `<Link>` stays visible on all screen sizes. Do not change any other behaviour. Write the updated file.

**Task 2: Update AppTabBar + globals.css**
model: sonnet
Prompt:
Read `components/layout/AppTabBar.tsx` and `app/globals.css` in full.

In `app/globals.css`, replace the `.app-tab-bar` block (and the `:is(.dark) .app-tab-bar` override) with:

```css
.app-tab-bar {
  background: linear-gradient(135deg, var(--brand-pink), var(--brand-purple));
  border-top: none;
}
:is(.dark) .app-tab-bar {
  background: linear-gradient(135deg, var(--brand-pink), var(--brand-purple));
}
```

Remove `backdrop-filter` and `-webkit-backdrop-filter` lines from `.app-tab-bar`.

In `components/layout/AppTabBar.tsx`, update each tab `<Link>` element's className to:

```tsx
className={`flex flex-col items-center justify-center gap-1 flex-1 py-2 mx-1 my-2 rounded-xl transition-colors ${
  isActive ? 'bg-white/20 text-white' : 'text-white/70 hover:text-white'
}`}
```

Write both updated files.

Run tasks 1 and 2 in parallel.

```bash
# Verification gate — STOP if this fails
npm run type-check
npm run lint
```

**Commit:**

```bash
git add components/layout/MarketingHeader.tsx components/layout/AppTabBar.tsx app/globals.css
git commit -m "$(cat <<'EOF'
feat: simplify mobile header to logo-only and upgrade AppTabBar with gradient style

- MarketingHeader: hide nav links on mobile (< lg), logo-only on small screens
- AppTabBar: gradient background (brand-pink → brand-purple), squircle buttons
  with equal vertical margins and white text/icons

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

---

## Phase 2: Footer Restructure — Move Into Scroll Area

**Goal:** Move the footer inside `<main>` in MarketingLayoutShell so it scrolls naturally on mobile, appearing from behind the fixed bottom tab bar.
**Model:** sonnet — single file refactor with JSX restructuring

Read `components/layout/MarketingLayoutShell.tsx` in full.

Change the component so the `{footer}` renders **inside** `<main>` rather than after it. The footer visibility logic (hidden in standalone mobile) remains the same. Apply it as follows:

```tsx
<main
  id="main-content"
  className={`flex-1 ${isStandalone ? "lg:pt-20" : "pt-20"}`}
>
  {children}
  {/* Footer scrolls into view from behind the bottom nav */}
  <div className={isStandalone ? "hidden lg:block" : ""}>{footer}</div>
</main>;

{
  /* No footer rendered here — it's now inside main above */
}
```

Remove the existing `<div className={isStandalone ? 'hidden lg:block' : ''}>{footer}</div>` that was outside `<main>`.

Write the updated file.

```bash
# Verification gate — STOP if this fails
npm run type-check
npm run lint
```

**Commit:**

```bash
git add components/layout/MarketingLayoutShell.tsx
git commit -m "$(cat <<'EOF'
refactor: move footer inside main scroll area in MarketingLayoutShell

Footer now scrolls with page content on mobile, appearing from behind
the fixed bottom tab bar rather than being clipped outside the scroll area.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

---

## Phase 3: Footer Content Upgrade

**Goal:** Replace the minimal footer in the marketing layout with a full footer including Help/Privacy/Cookie/Contact links, Svolta logo, and Palma Wilson Ltd copyright gutter. Add a spacer to ensure the footer clears the tab bar.
**Model:** sonnet — rewriting footer JSX in layout file

Read `app/(marketing)/layout.tsx` in full.

Replace the entire `<footer>` element with:

```tsx
<footer className="py-10 px-4 sm:px-6 bg-surface border-t border-border">
  <div className="max-w-7xl mx-auto flex flex-col items-center gap-6">
    <SvoltaLogo size={24} mode="dark" showWordmark wordmarkStyle="gradient" />
    <nav
      aria-label="Footer"
      className="flex flex-wrap items-center justify-center gap-6 text-sm"
    >
      <Link
        href="/help"
        className="text-text-secondary hover:text-text transition-colors"
      >
        Help
      </Link>
      <Link
        href="/privacy"
        className="text-text-secondary hover:text-text transition-colors"
      >
        Privacy Policy
      </Link>
      <Link
        href="/cookie-policy"
        className="text-text-secondary hover:text-text transition-colors"
      >
        Cookie Policy
      </Link>
      <a
        href="mailto:ciao@svolta.app"
        className="text-text-secondary hover:text-text transition-colors"
      >
        Contact
      </a>
    </nav>
    <p className="text-center text-xs text-text-tertiary">
      © 2025 Palma Wilson Ltd. All rights reserved. | Built by{" "}
      <a
        href="https://www.digitalconsultingservices.co.uk"
        target="_blank"
        rel="noopener noreferrer"
        className="hover:text-text transition-colors underline-offset-2 hover:underline"
      >
        Digital Consulting Services
      </a>
    </p>
  </div>
</footer>;
{
  /* Spacer so footer content clears the fixed bottom tab bar on mobile */
}
<div className="h-[calc(var(--tab-bar-height,64px)+env(safe-area-inset-bottom,0px))] lg:hidden" />;
```

Write the updated file.

```bash
# Verification gate — STOP if this fails
npm run type-check
npm run lint
```

**Commit:**

```bash
git add app/(marketing)/layout.tsx
git commit -m "$(cat <<'EOF'
feat: upgrade marketing footer with full nav links and copyright gutter

- Add Help, Privacy Policy, Cookie Policy, Contact links
- Update copyright to Palma Wilson Ltd with Digital Consulting Services credit
- Add spacer below footer so content clears fixed bottom tab bar on mobile

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

---

## Phase 4: New Pages — Help, Privacy, Cookie Policy, Contact

**Goal:** Create four new marketing pages under `app/(marketing)/`. All inherit the marketing layout (shell + footer) automatically.
**Model:** sonnet — creating new TSX files with substantial content

Create all four files in parallel.

---

**Task A: Help page**
model: sonnet
Create `app/(marketing)/help/page.tsx`:

```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Help | Svolta",
  description: "Get help using Svolta — the fitness photo alignment tool.",
};

export default function HelpPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <h1 className="text-4xl font-bold tracking-tight text-text mb-4">Help</h1>
      <p className="text-text-secondary text-lg mb-12">
        Everything you need to get the most out of Svolta.
      </p>

      <div className="space-y-12">
        <section>
          <h2 className="text-xl font-semibold text-text mb-4">
            Getting Started
          </h2>
          <div className="space-y-4 text-text-secondary">
            <div>
              <h3 className="font-medium text-text">
                What photos can I upload?
              </h3>
              <p>
                Svolta supports JPEG, PNG, HEIC, and WebP formats. Photos are
                processed entirely in your browser — nothing is ever uploaded to
                our servers.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-text">
                How do I create a before/after comparison?
              </h3>
              <p>
                Tap "Create New Comparison" on the home screen or go to the
                Editor. Upload your before photo on the left and your after
                photo on the right. Svolta's AI will automatically detect body
                poses and suggest alignment.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-text">
                What devices are supported?
              </h3>
              <p>
                Svolta works in any modern browser on iOS, Android, Mac, and
                Windows. For the best experience, install it as a PWA from your
                browser's share/install menu.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-4">
            Using the Editor
          </h2>
          <div className="space-y-4 text-text-secondary">
            <div>
              <h3 className="font-medium text-text">
                How does AI alignment work?
              </h3>
              <p>
                Svolta uses MediaPipe Pose to detect 33 body landmarks in each
                photo. It then calculates the optimal scale, position, and
                rotation to align the two poses — you can fine-tune the result
                manually using the alignment controls.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-text">
                Can I adjust the alignment manually?
              </h3>
              <p>
                Yes. Use the alignment controls panel to adjust position, scale,
                and rotation for each photo independently. Pinch-to-zoom and
                drag gestures are also supported on touch devices.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-text">
                What if pose detection doesn't work?
              </h3>
              <p>
                Ensure the full body is visible in the frame, with good lighting
                and a contrasting background. For best results, use photos taken
                from the front, back, or side at a consistent distance.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-4">Exporting</h2>
          <div className="space-y-4 text-text-secondary">
            <div>
              <h3 className="font-medium text-text">
                What export formats are available?
              </h3>
              <p>
                You can export as a side-by-side JPEG or PNG image, or as an
                animated GIF (with three animation styles: fade, slide, and
                flash). Animated GIF export is a Pro feature.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-text">
                Why does my export have a watermark?
              </h3>
              <p>
                Free accounts include a small Svolta watermark on exports and
                are limited to 5 exports per month. Upgrade to Pro to remove the
                watermark and unlock unlimited exports.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-text">
                How many exports do I get on the free plan?
              </h3>
              <p>
                Free accounts get 5 exports per calendar month. Your usage
                resets on the 1st of each month. Your remaining exports are
                shown on the home screen.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-4">
            Account &amp; Billing
          </h2>
          <div className="space-y-4 text-text-secondary">
            <div>
              <h3 className="font-medium text-text">
                How do I upgrade to Pro?
              </h3>
              <p>
                Go to Settings and tap "Upgrade to Pro", or look for the upgrade
                prompt when you reach your export limit. Payment is handled
                securely by Stripe.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-text">
                How do I cancel my subscription?
              </h3>
              <p>
                Go to Settings → Subscription and tap "Cancel Subscription".
                You'll keep Pro access until the end of your current billing
                period.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-text">
                How do I delete my account?
              </h3>
              <p>
                Go to Settings → Account and tap "Delete Account". This is
                irreversible and will immediately cancel any active
                subscription.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-4">Privacy</h2>
          <div className="space-y-4 text-text-secondary">
            <div>
              <h3 className="font-medium text-text">
                Are my photos stored anywhere?
              </h3>
              <p>
                No. All photo processing — including pose detection and
                alignment — happens entirely in your browser. Your photos are
                never sent to our servers. Read our{" "}
                <a href="/privacy" className="text-brand-pink hover:underline">
                  Privacy Policy
                </a>{" "}
                for full details.
              </p>
            </div>
          </div>
        </section>

        <section className="border-t border-border pt-8">
          <p className="text-text-secondary">
            Still need help?{" "}
            <a
              href="mailto:ciao@svolta.app"
              className="text-brand-pink hover:underline"
            >
              Email us at ciao@svolta.app
            </a>{" "}
            and we'll get back to you.
          </p>
        </section>
      </div>
    </div>
  );
}
```

---

**Task B: Privacy Policy page**
model: sonnet
Create `app/(marketing)/privacy/page.tsx`:

```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Svolta",
  description: "How Svolta collects, uses, and protects your personal data.",
};

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <h1 className="text-4xl font-bold tracking-tight text-text mb-4">
        Privacy Policy
      </h1>
      <p className="text-text-secondary mb-2">Last updated: 15 March 2025</p>
      <p className="text-text-secondary text-lg mb-12">
        This Privacy Policy explains how Palma Wilson Ltd ("we", "us", "our")
        collects, uses, and protects your personal data when you use Svolta
        (svolta.app).
      </p>

      <div className="prose prose-neutral dark:prose-invert max-w-none space-y-10 text-text-secondary">
        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            1. Who We Are
          </h2>
          <p>
            Svolta is operated by <strong>Palma Wilson Ltd</strong>, a company
            registered in England and Wales.
          </p>
          <p className="mt-2">
            Data Controller contact:{" "}
            <a
              href="mailto:ciao@svolta.app"
              className="text-brand-pink hover:underline"
            >
              ciao@svolta.app
            </a>
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            2. Your Photos Are Private
          </h2>
          <p>
            <strong>
              Svolta processes all photos entirely within your browser.
            </strong>{" "}
            Your photos are never uploaded to our servers, never stored in the
            cloud, and never shared with third parties. AI pose detection runs
            locally using MediaPipe. We have no access to the images you work
            with.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            3. Information We Collect
          </h2>
          <p>
            We collect the following data when you create an account or use
            Svolta:
          </p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>
              <strong>Account data:</strong> Email address and authentication
              tokens (via Supabase Auth). If you sign in with Google or Apple,
              we receive your email and display name from those providers.
            </li>
            <li>
              <strong>Usage data:</strong> Number of exports per month (used to
              enforce free plan limits). We do not record what you export or
              which photos you use.
            </li>
            <li>
              <strong>Technical data:</strong> IP address, browser type, and
              device type — collected automatically by our hosting provider
              (Vercel) for security and performance purposes.
            </li>
            <li>
              <strong>Payment data:</strong> Billing is handled entirely by
              Stripe. We never see or store your card details. Stripe may store
              payment data in accordance with their own privacy policy.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            4. How We Use Your Information
          </h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>To provide and maintain your Svolta account</li>
            <li>To track your monthly export usage and enforce plan limits</li>
            <li>To process subscription payments via Stripe</li>
            <li>To respond to support enquiries</li>
            <li>
              To improve the service (aggregated, anonymised analytics only)
            </li>
            <li>
              To send transactional emails (e.g. magic link sign-in, receipt
              emails)
            </li>
          </ul>
          <p className="mt-3">
            We do not sell your data. We do not use your data for advertising.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">5. Cookies</h2>
          <p>
            We use essential cookies to keep you signed in and maintain your
            session. We may use analytics cookies to understand how Svolta is
            used in aggregate. See our{" "}
            <a
              href="/cookie-policy"
              className="text-brand-pink hover:underline"
            >
              Cookie Policy
            </a>{" "}
            for full details.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            6. Third-Party Services
          </h2>
          <p>
            We use the following third-party services, each with their own
            privacy policies:
          </p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>
              <strong>Supabase</strong> — authentication and database (EU data
              region)
            </li>
            <li>
              <strong>Stripe</strong> — payment processing
            </li>
            <li>
              <strong>Vercel</strong> — hosting and CDN
            </li>
            <li>
              <strong>Resend</strong> — transactional email delivery
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            7. Data Retention
          </h2>
          <p>
            We retain your account data for as long as your account is active.
            If you delete your account, all personal data is permanently deleted
            within 30 days. Export usage records are reset monthly and are not
            retained beyond the current billing period.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            8. Your Rights (GDPR)
          </h2>
          <p>If you are in the UK or EEA, you have the following rights:</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>
              <strong>Right of access</strong> — request a copy of the data we
              hold about you
            </li>
            <li>
              <strong>Right to rectification</strong> — ask us to correct
              inaccurate data
            </li>
            <li>
              <strong>Right to erasure</strong> — request deletion of your
              account and data
            </li>
            <li>
              <strong>Right to data portability</strong> — receive your data in
              a machine-readable format
            </li>
            <li>
              <strong>Right to object</strong> — object to processing based on
              legitimate interests
            </li>
          </ul>
          <p className="mt-3">
            To exercise any of these rights, email{" "}
            <a
              href="mailto:ciao@svolta.app"
              className="text-brand-pink hover:underline"
            >
              ciao@svolta.app
            </a>
            . We will respond within 30 days.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            9. Children's Privacy
          </h2>
          <p>
            Svolta is not intended for children under 13. We do not knowingly
            collect personal data from children. If you believe a child has
            provided us with personal data, please contact us and we will delete
            it promptly.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            10. Changes to This Policy
          </h2>
          <p>
            We may update this policy from time to time. We will notify you of
            significant changes by email or by a prominent notice in the app.
            Continued use of Svolta after changes constitutes acceptance of the
            updated policy.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">11. Contact</h2>
          <p>For any privacy-related questions or requests:</p>
          <p className="mt-2">
            <strong>Palma Wilson Ltd</strong>
            <br />
            Email:{" "}
            <a
              href="mailto:ciao@svolta.app"
              className="text-brand-pink hover:underline"
            >
              ciao@svolta.app
            </a>
          </p>
        </section>
      </div>
    </div>
  );
}
```

---

**Task C: Cookie Policy page**
model: sonnet
Create `app/(marketing)/cookie-policy/page.tsx`:

```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy | Svolta",
  description: "How Svolta uses cookies and similar technologies.",
};

export default function CookiePolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <h1 className="text-4xl font-bold tracking-tight text-text mb-4">
        Cookie Policy
      </h1>
      <p className="text-text-secondary mb-2">Last updated: 15 March 2025</p>
      <p className="text-text-secondary text-lg mb-12">
        This Cookie Policy explains what cookies are, how Svolta (svolta.app)
        uses them, and how you can manage your cookie preferences.
      </p>

      <div className="space-y-10 text-text-secondary">
        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            1. What Are Cookies?
          </h2>
          <p>
            Cookies are small text files stored on your device when you visit a
            website. They are widely used to make websites work correctly,
            remember your preferences, and provide analytics to site owners.
          </p>
          <p className="mt-2">
            Svolta also uses <strong>localStorage</strong> and{" "}
            <strong>sessionStorage</strong> — browser storage mechanisms that
            work similarly to cookies but are stored locally on your device
            only.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            2. Your Photos
          </h2>
          <p>
            <strong>
              Your photos are never stored in cookies or on our servers.
            </strong>{" "}
            All photo processing happens entirely within your browser. Svolta
            uses your browser's memory (RAM) temporarily while you work —
            nothing is persisted to disk, cookies, or cloud storage.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            3. Cookies We Use
          </h2>

          <h3 className="font-semibold text-text mt-4 mb-2">
            Essential Cookies
          </h3>
          <p>
            These are required for Svolta to function. They cannot be disabled.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 pr-4 font-medium text-text">
                    Cookie / Storage key
                  </th>
                  <th className="text-left py-2 pr-4 font-medium text-text">
                    Purpose
                  </th>
                  <th className="text-left py-2 font-medium text-text">
                    Duration
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="py-2 pr-4 font-mono text-xs">sb-*</td>
                  <td className="py-2 pr-4">
                    Supabase authentication session (keeps you signed in)
                  </td>
                  <td className="py-2">Session / 1 week</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 font-mono text-xs">theme</td>
                  <td className="py-2 pr-4">
                    Remembers your light/dark mode preference
                  </td>
                  <td className="py-2">1 year</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h3 className="font-semibold text-text mt-6 mb-2">
            Analytics Cookies
          </h3>
          <p>
            We may use privacy-friendly, aggregated analytics to understand how
            Svolta is used. If we do, no personally identifiable information is
            collected, and data is not shared with advertising networks. We will
            update this policy if analytics tools are added or changed.
          </p>

          <h3 className="font-semibold text-text mt-6 mb-2">
            Advertising Cookies
          </h3>
          <p>
            <strong>We do not use advertising cookies.</strong> Svolta does not
            serve ads and does not participate in ad networks.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            4. Third-Party Cookies
          </h2>
          <p>
            Some third-party services used by Svolta may set their own cookies:
          </p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>
              <strong>Stripe</strong> — may set cookies during the payment flow
              to prevent fraud. These are only active when you visit a checkout
              page.
            </li>
            <li>
              <strong>Vercel</strong> — our hosting provider may set
              performance/security cookies at the network edge.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            5. Managing Cookies
          </h2>
          <p>
            You can control and delete cookies through your browser settings:
          </p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>
              <strong>Chrome:</strong> Settings → Privacy and Security → Cookies
            </li>
            <li>
              <strong>Safari (iOS):</strong> Settings → Safari → Privacy &amp;
              Security
            </li>
            <li>
              <strong>Firefox:</strong> Settings → Privacy &amp; Security →
              Cookies
            </li>
            <li>
              <strong>Edge:</strong> Settings → Cookies and Site Permissions
            </li>
          </ul>
          <p className="mt-3">
            Note: disabling essential cookies will prevent you from staying
            signed in to Svolta. You can still use the editor without an
            account.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">
            6. Changes to This Policy
          </h2>
          <p>
            We may update this Cookie Policy as we add or change technologies.
            The "last updated" date at the top of this page will reflect any
            changes.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-text mb-3">7. Contact</h2>
          <p>
            Questions about cookies? Email{" "}
            <a
              href="mailto:ciao@svolta.app"
              className="text-brand-pink hover:underline"
            >
              ciao@svolta.app
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
```

---

**Task D: Contact page**
model: haiku
Create `app/(marketing)/contact/page.tsx`:

```tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact | Svolta",
  description: "Get in touch with the Svolta team.",
};

export default function ContactPage() {
  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-text mb-4">
        Get in Touch
      </h1>
      <p className="text-text-secondary text-lg mb-10">
        Have a question, feedback, or just want to say hello? We'd love to hear
        from you.
      </p>
      <a
        href="mailto:ciao@svolta.app"
        className="inline-flex items-center justify-center h-12 px-8 text-base font-medium rounded-full btn-pill btn-primary transition-all"
      >
        Email Us at ciao@svolta.app
      </a>
      <p className="text-text-tertiary text-sm mt-8">
        We typically respond within 1–2 business days.
      </p>
    </div>
  );
}
```

---

Run Tasks A, B, C, D in parallel.

```bash
# Verification gate — STOP if this fails
npm run type-check
npm run lint
```

**Commit:**

```bash
git add app/(marketing)/help app/(marketing)/privacy app/(marketing)/cookie-policy app/(marketing)/contact
git commit -m "$(cat <<'EOF'
feat: add Help, Privacy Policy, Cookie Policy, and Contact pages

- /help: structured FAQ covering getting started, editor, exports, billing, privacy
- /privacy: full GDPR-compliant privacy policy (Palma Wilson Ltd data controller)
- /cookie-policy: cookie policy with essential/analytics/advertising breakdown
- /contact: simple mailto:ciao@svolta.app page, no form

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

---

## Phase 5: Final Verification

**Goal:** Confirm the full build passes and all changes work together.
**Model:** haiku — mechanical verification only

```bash
# Verification gate — STOP if any of these fail
npm run type-check
npm run lint
npm run build
```

Confirm:

1. Build completes without errors
2. No TypeScript errors
3. No lint errors

**Commit (only if build surfaced any minor fixes):**

```bash
# Only if fixes were needed:
git add -p
git commit -m "$(cat <<'EOF'
fix: resolve build issues from navigation overhaul

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
EOF
)"
```

---

## Cost Estimate

| Phase                          | Model  | Est. input tokens | Est. output tokens | Est. cost  |
| ------------------------------ | ------ | ----------------- | ------------------ | ---------- |
| Phase 1: Header + TabBar       | sonnet | ~8k               | ~1k                | ~$0.04     |
| Phase 2: Footer in scroll area | sonnet | ~5k               | ~0.5k              | ~$0.02     |
| Phase 3: Footer upgrade        | sonnet | ~5k               | ~1k                | ~$0.03     |
| Phase 4: 4 new pages           | sonnet | ~10k              | ~8k                | ~$0.15     |
| Phase 5: Final verification    | haiku  | ~4k               | ~0.2k              | ~$0.001    |
| **Total**                      |        | **~32k**          | **~10.7k**         | **~$0.24** |

Rates: Opus $15/$75, Sonnet $3/$15, Haiku $0.25/$1.25 per MTok.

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

   Estimate tokens from: files read (lines × 5) and written (lines × 5).
   For exact figures: check console.anthropic.com.

---

## Update Session File

After completing all phases, append to `output/sessions/2026-03-15_mobile-nav-footer-pages/yolo-brief.md`:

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
- Use `model: haiku` for Task agents doing mechanical work (grep, import additions, find-replace, simple new files); `model: sonnet` for standard edits; `model: opus` only for deep multi-file reasoning
- The Co-Authored-By line in commits must reflect the orchestrator model used: `Claude Sonnet 4.6 <noreply@anthropic.com>`
- All work stays on `feature/mobile-nav-footer-pages` — NEVER commit directly to develop

## Completed

**Date:** 2026-03-15
**Status:** All phases executed successfully

All five phases were implemented exactly as specified. Phase 1 hid the MarketingHeader nav on mobile (logo-only) and upgraded the AppTabBar with a pink-to-purple gradient background and squircle-style buttons with white text. Phase 2 moved the footer inside `<main>` in MarketingLayoutShell so it scrolls naturally behind the fixed bottom tab bar. Phase 3 replaced the minimal footer with a full-featured footer including Help/Privacy/Cookie Policy/Contact links and the Palma Wilson Ltd copyright with Digital Consulting Services credit, plus a spacer to clear the tab bar on mobile. Phase 4 created four new marketing pages (/help, /privacy, /cookie-policy, /contact) — unescaped entity lint errors from the spec's string literals were fixed before committing. Phase 5 confirmed a clean production build with all 29 static pages generated successfully.

### Commits

- `9faee7e` feat: simplify mobile header to logo-only and upgrade AppTabBar with gradient style
- `0ba3276` refactor: move footer inside main scroll area in MarketingLayoutShell
- `180da80` feat: upgrade marketing footer with full nav links and copyright gutter
- `13e4cb8` feat: add Help, Privacy Policy, Cookie Policy, and Contact pages
