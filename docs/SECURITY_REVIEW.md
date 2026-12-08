# Focused security review — December 8, 2026

Scope: candidate session ownership, saved-work API, public contact/support intake, AI and voice boundaries, internal notification authentication, and shared browser headers. Code review and mocked local checks only; no paid AI calls or production data changes.

## Fixed

- Contact, support and candidate saved-work POST handlers previously read the entire body before enforcing size limits. They now use the existing streaming bounded reader and reject overflow before buffering the complete request. Existing character limits remain. Public intake has a 16 KiB byte ceiling to accommodate valid multilingual text within the existing 4096-character limit; saved work has a 1,050,000-byte ceiling.
- Added shared X-Content-Type-Options: nosniff, X-Frame-Options: SAMEORIGIN, and Referrer-Policy: strict-origin-when-cross-origin. More restrictive route-specific referrer policies remain in their existing handlers.

## Observed controls

Candidate sessions require verified email and a mapped account ID. Saved-work queries scope access to that ID. Mutations check Origin. Public inquiries retain honeypot, optional Turnstile and database rate limiting. AI/voice use server-only credentials and budget reservations. Internal notification processing requires the configured bearer secret.

## Verification and limits

TypeScript and lint passed. Two bounded-reader checks, two application ownership/input checks and one mocked contact-abuse check passed. The contact test first encountered a local filesystem restriction; rerunning with the required filesystem access passed. Production dependency audit returned zero known vulnerabilities at review time.

This is a focused review, not an independent penetration test. Live database grants, provider dashboards, production headers after deployment, email delivery and live AI/voice behavior were not reverified. No production configuration was changed. Changes remain local for owner review.
Production build also passed.
