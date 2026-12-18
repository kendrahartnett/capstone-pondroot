# Pondroot build handoff

Updated December 18, 2026 from `main` at `f566504`. This is a public, sanitized orientation for a developer or AI coding agent continuing the project. Verify Git, deployed configuration, and the newest decisions before making changes; dated review documents record evidence at their own checkpoints.

## Purpose and product rules

Pondroot is a guest-first employment preparation app and a future trusted bridge between overlooked talent and real employment opportunities. It helps people describe experience in everyday language, recognize transferable skills, build a truthful résumé, prepare for applications, and choose whether to connect with verified employers. Justice-impacted adults are a primary audience, but incarceration disclosure is never required. Use plain English and Spanish, accessible mobile layouts, and the Stillwater visual identity.

Users may type or speak, edit everything, and work without an account. AI may improve grammar and professional tone, but must not invent employers, titles, dates, credentials, duties, quantities, or achievements. Suggested skills require user confirmation. AI-written résumé text requires a complete résumé review before export. Candidate information is never shared with an employer by default. Do not represent a demo organization or opportunity as real.

## Where the current app lives

- Repository: `https://github.com/kendrahartnett/capstone-pondroot`; live site: `https://pondroot.com/`.
- Framework: Next.js 16 App Router, React 19, TypeScript, CSS, Zod, `pdf-lib`. Tests: Playwright and axe-core. Node 24 and npm 11 are used in CI.
- Public pages: `app/page.tsx`, `app/resume/`, `app/documents/`, `app/learn/`, `app/opportunities/`, `app/partner-with-pondroot/`, `app/contact/`, `app/support/`, and `app/about/`.
- Candidate account and My Space: `app/account/`, `app/my-space/`, `app/api/candidate/`, `lib/candidate-*`, and `lib/neon-auth-*`.
- Private partner administration: `app/admin/`, `app/api/admin/`, `lib/rn5-release.ts`, and `db/network-*.sql`.
- AI and voice: `app/api/discover-skills/`, `app/api/transcribe/`, `app/resume/`, `db/ai-budget*.sql`, and `docs/AI_OPERATIONS.md`.
- Database migrations are in `db/`. Operational checks and setup helpers are in `scripts/`. Never run a migration merely because its file exists.

## Current behavior and boundaries

The guest résumé journey, DiscoverSkills, voice transcription, editable résumé, browser PDF/print, local draft tools, English/Spanish UI, application/document guidance, and written interview practice are implemented. Public AI and voice have owner acceptance in a production journey. The original extended 90-output raw-model evaluation was deferred, **not passed**; independent screen-reader and five intended-user sessions are also pending. Do not imply those checks passed.

Candidate accounts and explicit online résumé saving are implemented. The account flow has both historical self-hosted Better Auth code and a managed Neon Auth transition; inspect the current route and configuration before changing identity or ownership. Saved résumé ownership uses an application account mapping. A matching email alone must never grant access to existing saved work. Guest work is not silently uploaded. Account deletion and recovery need careful live acceptance.

The Rooted Network has private partner/opportunity infrastructure and public discovery UI. Real employer listings and introductions require verified organizations, current genuine opportunities, separate activation checks, and candidate consent. RN7 preparation and introduction code must not be mistaken for a live referral service. Production admin access and public inquiry intake are separately gated. Admin authentication currently uses Clerk; the owner has expressed a preference for a Pondroot-owned login without Clerk Pro. Treat replacement as unfinished: preserve admin membership, server authorization, mandatory MFA, recovery, and restricted database roles throughout any migration.

## Data and service map

| Area                                        | Storage or service                                                       | Boundary                                                                                |
| ------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| Active guest résumé                         | Browser memory and time-limited browser autosave; deliberate local files | User controls restore and clear; no implicit cloud save                                 |
| AI and voice                                | Claude Sonnet, Deepgram, restricted `pondroot_ai` operational tables     | Server routes only; selected facts, rate/budget limits, no normal contact fields        |
| Candidate identity and chosen saved work    | Separate `pondroot-candidate-accounts` Neon project                      | Verified session, application owner mapping, owner-scoped queries, explicit Save online |
| Partner, opportunity and inquiry operations | `pondroot_network` in the central `capstone-pondroot` Neon project       | Distinct restricted app, intake, notification, cleanup and later introduction roles     |
| Contact notifications                       | Resend and a private outbox with a protected retry route                 | Intake storage is authoritative; sender and recipient settings stay server-side         |
| Impact follow-up                            | Isolated `pondroot_impact` data                                          | Explicit consent and deletion schedule; no résumé content                               |

The `pondroot-rn5-dev` Neon project holds development and synthetic data only. Never substitute its URL in Production. See `docs/PRODUCTION_DATABASES.md`, `docs/DATA_CONTRACT.md`, and `.env.example` for exact contracts and variable names. Keep real `.env` files, tokens, personal examples, emails, and database URLs out of Git, tool output, and AI handoff material.

## Release gates that matter

Feature flags and credentials are environment-specific. A working route does not mean a feature is approved for production. Inspect `docs/ROADMAP.md`, `docs/PHASES.md`, `docs/RN7_RELEASE.md`, and the current Vercel/Neon state before claiming a feature is live. In particular:

1. Admin production access needs individual accounts, explicit Pondroot membership, enforced MFA for every admin, recovery, and server/database permission checks. A candidate session never grants admin access.
2. Public partner or support intake needs restricted production connections, healthy scheduled cleanup, notification delivery/retry, private admin handling, and the relevant release switches.
3. Real opportunity publication requires employer verification, opportunity confirmation and review dates. Candidate introductions need an exact sharing preview, per-introduction approval, recipient isolation, revocation, and operational ownership. Held or synthetic queues are not delivery.
4. Any AI prompt/model/safety change needs the applicable factual evaluation and a numeric paid-call cap before live testing. Preserve failures; server filtering does not turn a faulty raw model output into a model pass.

## How to continue safely

1. Read `AGENTS.md`, `README.md`, `docs/BUILD_BRIEF.md`, `docs/ACCEPTANCE.md`, `docs/PHASES.md`, `docs/SCREEN_FLOW.md`, and the relevant phase/release file. Current owner decisions override older planning text.
2. Check `git status`, current branch, remotes and recent commits. Preserve unrelated edits. Work in the owner's requested phase and review sequence.
3. Read the relevant guides under `node_modules/next/dist/docs/` before changing Next.js code; this installed version has breaking conventions.
4. Use synthetic people and data for local tests. Keep guest access, Spanish, mobile reflow, keyboard/screen-reader use, privacy and factual accuracy intact.
5. Run `npm ci` when needed, then `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, and `npm run build` as appropriate. CI also runs the focused authorization scripts in `.github/workflows/test.yml`. Report actual results and skipped live checks.
6. Inspect the exact staged diff for credentials and personal data. Follow the current owner instruction for review, commit, push, merge and production activation; a merge is not proof of deployment or live acceptance.

For feature details, use `docs/ROADMAP.md` as the index and follow its links to RN3, RN5, RN6, RN7, candidate account, contact, security, and production database records. Historical entries may describe an earlier state; verify against current code and deployed configuration.
