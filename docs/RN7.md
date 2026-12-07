# RN7 — candidate-to-employer connections

## Current checkpoint: RN7.3 local review

PR #48 merged as `bec8529`; main was fast-forwarded and clean before branch `codex/rn7-opportunity-alignment` was created. RN7.2 publication remains disabled pending production activation.

RN7.3 adds local confirmed-skill wording overlap, explicit role/location filters, and deliberate Save opening using existing owner-scoped My Applications with status Interested. Saving is not applying. Fictional listings cannot persist to accounts. Server revalidates real inventory and checks existing owner/opportunity rows under the existing account lock to prevent duplicate new saves. Guest browsing remains open and no résumé or story is sent to employers.

Alignment is deliberately limited: normalized whole-phrase overlap against duties/requirements, retaining the person’s confirmed explanation. It does not infer experience, certify qualifications, translate skill names across languages, rank people, assign scores or promise eligibility. Hours and other requirements remain visible unknowns to review. Saved employment-profile reuse is not active while RN7.1 production setup remains pending; current skill input is browser-session confirmed skills. Existing My Applications retrieves saved Interested records; demo saves only explain the boundary. No new migration is required.

Local checks: TypeScript, lint, production build and focused synthetic alignment checks passed. The local demo route returned HTTP 200. Browser acceptance and actual authenticated save/reopen for this new entry point remain pending. No local browser automation, paid AI, production writes or deployment. No commit/push before owner review.

## Previous checkpoint: RN7.2

RN7.1 was merged in PR #47 (`28e4b789`). Its production profile migration and activation remain separate pending steps.

RN7.2 is in progress on `codex/rn7-opportunity-review`, with no commit, push, production migration or activation before owner review. The local opportunity collection includes clearly fictional food service, operations management and industrial maintenance roles. Each has its own example pay, schedule, skills, requirements and training. A short bilingual walkthrough explains employer inquiry, identity/contact review, opening review and candidate choice. No demo application or introduction is sent.

The existing protected administrator opening list now supports a separate candidate-facing publication review and explicit publish/remove decision behind `PONDROOT_NETWORK_PUBLICATION_ENABLED=false`. It retains Clerk/MFA/membership checks, same-origin validation, bounded input and database authorization. The additive `db/network-publication-review.sql` follows `db/network-publication.sql`; it records publication decisions, enforces current partner/contact/opening/evidence checks, and strengthens the public read filter. It changes no candidate or AI storage.

Observed: TypeScript, lint, production build and 11 focused mocked publication checks passed. Existing demo browser assertions were updated for CI, not run locally. Visual and keyboard acceptance is pending owner review. The SQL migration and restricted-role behavior have NOT been executed or verified on an isolated database yet. RN7.2 is not production-ready until that validation, administrator walkthrough, verified real inventory and explicit activation approval are complete. Keep both publication and public-inventory switches unchanged in Production.

Review: `/opportunities?demo=1`; expand “Walk through a fictional partnership” and open each card. Fictional fixtures remain local/preview only. Alignment, saved-opportunity enhancements and individual introductions remain RN7.3/RN7.4.

## Previous checkpoint: RN7.1

The owner started RN7 after confirming that PR #46's production application tracker saves across refresh. Baseline `c876141` is merged; the production application migration was applied to the verified candidate database. Existing saved résumé rows were unchanged and the owner confirmed My Space and saved résumés load. Those checks do not establish employer readiness.

Branch: `codex/rn7-employment-profile`. The owner reviewed the simplified local preview and approved commit/push and CI verification. Production migration, activation, deployment, and real employer sharing are not authorized by that publication approval.

### Implemented locally

- `/my-space/employment-profile`: verified candidate-only profile preparation, with explicit online saving.
- Existing My Space exposes the profile entry only when the private-profile server switch is enabled. The development My Space preview links to a synthetic profile preview independently.
- Summary, relevant experience, education/training/earned certifications, up to eight selected confirmed skills, interests, industries, job types, general location, hours, availability, and a selected saved résumé version.
- Reviewed imports from the existing saved résumé list. Contact fields, raw source facts and transcripts are excluded. Stale or unsupported AI wording is excluded. The existing draft parser resets imported AI approvals. A local proposal can show chosen AI wording with current source references for explicit review; it is not silently accepted or uploaded. The candidate sees proposed sections before adding them, edits them, then explicitly confirms the private save.
- Separate Power Skills and Work Skills with saved explanations. No new AI calls, inferred skills, or automatic profile upload.
- Default-off introduction preferences, individual field choices, candidate-only sharing preview, and immediate persisted pause/withdraw actions. Preferences never authorize an individual introduction.
- Visible save status, unsaved-close warning, native keyboard-accessible dialogs, five short numbered sections (one open at a time), plain-language English/Spanish labels and responsive layout. Visual and assistive-technology acceptance remains for the owner/human sessions.

### API, storage and authorization

`GET /api/candidate/employment-profile` requires an existing verified managed session linked through the existing candidate ownership bridge. Reads select only the caller's record. `POST` requires the same verified identity, exact same origin, JSON content type, a streamed 24 KB body limit, strict Zod validation, and explicit confirmation for profile saves. Mutation limiting is 20 operations per minute per account. Errors do not include private values.

Save checks selected résumé ownership and version, takes the same per-owner transaction advisory lock used by other candidate operations, and compares profile revision. Stale writes return 409. Pause/withdraw actions update the stored sharing state without requiring a stale profile or résumé version; an older concurrent edit cannot silently restore a previous permission. These preferences remain preparation only: every response reports `deliveryEnabled: false`, and no employer read or delivery route exists in RN7.1.

`db/candidate-employment-profile.sql` is additive and targets only `pondroot-candidate-accounts` (`summer-brook-63550482`) / `main` / `pondroot`. It adds:

| Table | Purpose | Runtime permissions |
| --- | --- | --- |
| `pondroot_candidate.employment_profile` | Candidate-confirmed private profile, preferences and revision | SELECT/INSERT/UPDATE/DELETE |
| `pondroot_candidate.employment_profile_limit` | Per-owner mutation bucket | SELECT/INSERT/UPDATE/DELETE |
| `pondroot_candidate.employment_profile_event` | Minimal owner/revision/preference state/time, no profile snapshot or recipient | SELECT/INSERT; no update/delete |

PUBLIC has no table access. All records reference the existing candidate user with account-deletion cascade. No candidate data moves into the AI or network projects. Runtime credentials remain the existing restricted candidate role; schema-owner credentials never enter the application.

The schema-only validation branch `br-frosty-union-bb73yo6h` (`codex-rn7-profile-validation`) expires December 6, 2026 at 03:00 UTC. It contained zero candidate users and résumés before applying the migration. Production was not changed. Migration, role grants, runtime synthetic profile create/read/update, privacy revision increment, and account-deletion cascades passed on that branch with rollback-only fixtures.

### Retention decisions before activation

Proposed for owner review: keep private profile content until the candidate changes it or deletes their account; keep minimal preference events for at most 90 days; discard obsolete rate buckets after two days. Account deletion already cascades all three tables. A scheduled restricted cleanup, backup-expiry documentation and explicit approval of these proposed periods are still required before production activation. No real introduction snapshots or recipient tokens are stored by this checkpoint. The later introduction phase must define its own short snapshot/access lifetime and audit retention before activation.

### Local verification

Run `node scripts/check-employment-profile.mjs` for focused, synthetic server checks. It bundles isolated modules with mocked session/database dependencies; it does not start Playwright, open a browser, call paid AI, send email, or write a live database. Database migration checks are separate from mocked API checks. Human keyboard/screen-reader and visual review are not claimed by these checks.

Observed checks: all 17 focused server checks passed. TypeScript, lint and the production build passed during implementation; the final database-unavailable handling adjustment was rechecked with the focused server checks and TypeScript. Local HTTP requests returned 200 for both the profile preview and existing My Space preview. No browser automation, screenshot capture, paid AI evaluation or live email ran. No visual or screen-reader pass is claimed.

Local synthetic walkthrough: `/my-space/employment-profile/preview`. Review and add a résumé's wording, select strengths, choose preferences, select potential sharing fields, inspect the private preview, save, then try Pause or Withdraw. Changes are in memory only and disappear on refresh. This is distinct from the production application tracker, which the owner has verified persists.

### Production configuration — not active

`PONDROOT_EMPLOYMENT_PROFILE_ENABLED=false` is the new server-only switch. Keep it false in Production. Enabling private profiles will require separate approval after the migration target, permissions, retention decisions, actual authenticated save/reopen and deletion checks pass. This flag cannot enable employer access or external delivery. No new provider or paid AI setup is needed.

## Remaining RN7 phases

| Stage | Reuse and remaining work | Activation boundary |
| --- | --- | --- |
| RN7.2 verified employers and opportunities | Extend existing Clerk/MFA/membership-protected `/admin`, organization evidence/reviews, representative authority, suspension and publication functions. Existing public inventory uses its read-only network role. Map statuses to existing separate identity/partnership/suspension states rather than introducing duplicate approval. | No real partner has been verified. Public records must pass current review and expiry. |
| RN7.3 explainable alignment | Normalize only confirmed skills and explicit preferences; explain evidence and unknowns without scores. Reuse public inventory and owner-scoped My Applications; add saved-opportunity support without implying an application. | No fake listings or arbitrary percentages; zero real inventory remains an honest empty state. |
| RN7.4 individual introductions | Exact recipient/opportunity/content snapshot approval, immutable approved version, cancel/revoke, idempotent outbox, safe retries, recipient-specific expiring access and My Introductions. | General preferences are insufficient consent. No dispatch/employer access until separately approved. |
| RN7.5 security and pilot release | Test cross-account/cross-recipient isolation, revocation/cancellation races, employer suspension, changed jobs/recipients, deletion/retention and honest provider status. | Essential focused security checks and owner walkthrough precede activation. No extended paid evaluation. |

Candidate profile storage and introduction approval belong in the candidate project. Employer verification and genuine opportunity inventory remain in the network project. AI counters remain separate. No cross-database foreign key or shared privileged runtime connection is permitted. The later dispatch design must fail closed around changes in network eligibility; a UI check or non-atomic read alone is not a sufficient dispatch guarantee.

## First genuine employer checklist

1. Verify legal/public identity and genuine operation; record source, observation date, independent confirmation where available, limitations, reviewer and review due date in existing organization records.
2. Independently verify the named recipient's employment and authority. An inquiry is not verification or partnership approval.
3. Record fair-chance hiring information, privacy/handling expectations, complaints contact, and partnership approval. Keep separate identity, partnership, suspension and activation decisions.
4. Confirm one genuine opening, responsibilities, requirements, compensation when provided, location/schedule, application instructions, official source, contact, review/expiry and introduction eligibility. Publish only after authorized review.
5. Approve retention/access lifetimes, deletion and backup handling, delivery ownership and incident/withdrawal procedures.
6. Verify per-recipient authorization, candidate exact-share consent, changed-detail rejection, cancellation/revocation races and isolation using synthetic preview data and a non-delivering transport.
7. Obtain explicit owner production approval, apply reviewed migrations to verified targets, configure narrowly scoped roles/switches, deploy, and perform the separately approved pilot checks.

No employer may browse candidate accounts or access source stories, unrelated résumés, application history, document progress or AI budgets. An accepted email request is not proof of delivery, employer review, an interview or employment. Information already received externally cannot be promised recoverable.


December 7 follow-up: opportunity dialogs use a soft blue header and light body. Manager and skilled-role schedules now use their own fixture values rather than a shared entry-level label. TypeScript and lint passed. Neon rejected schema-only validation of square-heart-35436182 because of legacy web-access role pondroot_network_intake. No role was altered and no migration applied. Database validation, commit, push and CI remain pending.


Safe migration verification completed December 7 using disposable in-memory PGlite PostgreSQL, installed only under ignored local-data. Applied network-admin.sql, network-foundation.sql, then network-publication.sql and network-publication-review.sql with a synthetic restricted application role. Verified empty inventory, private-table denial, unauthorized actor and missing-opening rejection, successful reviewed publication, public-role safe read, public-role private-table denial, suspension hiding/blocking republish, and withdrawal. No production connection or copied records. This verifies PostgreSQL migration behavior, not Neon deployment or production role configuration; those remain pre-activation checks. Owner authorized commit/push and CI verification.

Owner approved RN7.3 publication after local review. Interested is visible on every demo card; demo selection remains in memory only, opens the simple account/application explanation modal and never calls the candidate save API. Real openings use the authenticated owner-scoped Interested save. Guest modal links to account creation/sign-in and shows direct guest application only for safe real HTTPS destinations. Owner requested commit/push and CI verification; no production migration or activation is included.
