# Svolta Backlog

## Status Legend

- `[ ]` Todo
- `[~]` In Progress
- `[x]` Done

---

## Phase 6: Landing & Polish (Current)

### High Priority

- [ ] Hero section with animated before/after demo
- [ ] Features section showcasing core capabilities
- [ ] Pricing section with Free/Pro comparison
- [ ] PWA configuration and manifest
- [ ] Production deployment to Vercel

### Medium Priority

- [ ] Page transition animations (Framer Motion)
- [ ] SEO meta tags and Open Graph images
- [ ] Performance audit and optimization
- [ ] Accessibility audit (WCAG 2.1 AA)

### Low Priority

- [ ] Blog/content section
- [ ] Testimonials/social proof
- [ ] Analytics integration

---

## Bugs

_No open bugs_

---

## Infrastructure

### Email & Domain

- [x] Set up Resend for transactional email (magic link, notifications)
  - Add and verify `email.svolta.app` domain in Resend
  - Configure DNS records (SPF, DKIM, DMARC) on subdomain
  - Connect Resend SMTP to Supabase (port 465, `noreply@email.svolta.app`)
  - Apply branded confirm signup email template (`output/2026-03-14_confirm-signup-email-template.html`)
- [x] Set up Google Workspace for `svolta.app`
  - Configure MX records for Google Workspace
  - Primary email: `ciao@svolta.app`
  - DNS isolated to subdomain — no conflict with Resend
- [x] Set up custom auth domain (`auth.svolta.app`) to replace Supabase URL in OAuth consent screen

---

## Technical Debt

- [ ] Review and clean up unused dependencies
- [ ] Consolidate duplicate type definitions
- [ ] Add missing test coverage for hooks

---

## Ideas / Icebox

_Items parked for future consideration_
