# RN7 — candidate-to-employer connections

## Current checkpoint: RN7.5 security hardening — local review

The owner merged RN7.4; main was fast-forwarded to `f334c2f` and clean before creating `codex/rn7-release-hardening`. The owner reviewed the local result and approved commit/push and CI verification. RN7.5 is not a completed production release gate.

Fixed confirmed gaps: rate limiting now completes before checking out a transaction connection, avoiding nested pool demand under concurrent load. Candidate and recipient transactions have statement/lock timeouts. Privacy mutations use their own bounded allowance (100/minute, 1,000/day), distinct from normal preparation/approval checks (10/minute, 100/day), so exhausting normal quota does not block cancellation, revocation or deletion.

Added Stop all introductions: one owner-serialized transaction pauses the saved sharing preference, stops every prepared/approved introduction, and cancels that owner's outbox entries. It does not affect other accounts. Re-enabling profile interest never restores old permissions. The synthetic local preview demonstrates persisted Stop all and Allow new reviews without reviving old records or access.

`db/candidate-introduction-hardening.sql` is additive and follows candidate-introductions.sql in the existing candidate database. It narrows INSERT grants so runtime cannot supply an access token, approval state, or retention timestamps; a queue trigger rejects terminal-state revival, retargeting or decreasing check counts; account deletion removes normal and privacy counter keys. No migration was applied to production.

Observed focused evidence: 21 isolated PostgreSQL/service groups passed, including a live synthetic token invalidated by owner-wide pause, cross-account preservation, restricted INSERT and terminal queue denial. Temporary SQLite checks passed for pause persistence and resume-without-restoring-old-consent. A separate mocked three-request pool scheduling check passed with all clients released on failure and bounded waits. Existing mocked route security checks passed. These do not prove PostgreSQL multi-session locking or Neon production configuration. See [RN7 release review](RN7_RELEASE.md) for remaining gates and the exact rollout/rollback sequence. Real delivery and live token issuance remain absent and disabled. No paid AI, emails, production changes, browser automation, screenshots or full local regression runs.

## Previous checkpoint: RN7.4 private storage and held queue — local review


PR #49 merged as `a8438d9`; main was clean before branch `codex/rn7-introduction-review`. The owner reviewed the first introduction walkthrough, then authorized persistent saving, a delivery queue and secure recipient access while keeping real delivery off. No commit/push or deployment before the next local review.

### Implemented

- Candidate-owned preparation, exact-copy approval, list, cancellation, revocation and deletion API at `/api/candidate/introductions`, gated by `PONDROOT_INTRODUCTIONS_ENABLED=false`.
- Server constructs a private proposal from the current saved employment profile and only explicitly selected allowed fields (name, summary, selected skill names, experience). The client cannot submit a recipient, arbitrary snapshot or owner. Profile/résumé ownership and revisions are checked; changed recipients, openings, evidence or profile require a fresh review.
- Explicit approval references the prepared record and adds one held outbox row in the same candidate transaction. Owner/request keys and the existing account lock prevent duplicate approvals and serialize cancellation. Runtime grants cannot alter approved content or mint recipient tokens. Failed attempts consume bounded per-owner rate allowance (10/minute and 100/day).
- My Introductions at `/my-space/introductions` shows the exact saved copy, named recipient, current state and cancel/revoke/delete controls. My Space and real opportunity entry points are exposed only with the server switch.
- A monotonic organization eligibility revision prevents changed-then-restored contacts or openings from reviving old consent. A restricted network function locks the opening, organization, representative, publication and evidence rows while it returns an eligibility fingerprint. Candidate transaction commits before those network locks are released. Network eligibility is checked again on approval, queue checks and each recipient read; a failing/unavailable network blocks progression. No cross-database foreign key or privileged shared database connection.
- Persistent held outbox with idempotent checks; blocked/cancelled entries are not revived by retries. `realIntroductionDeliveryEnabled` is hard-coded false. No email provider call, scheduled sending worker, token issuer, delivery-enabled environment switch, or sent/delivered state exists in this checkpoint. Queue processing is a non-delivering eligibility check, not proof of a live dispatch system.
- Recipient access handler `/api/employer/introduction` requires a hashed random token plus the verified managed Better Auth email of the specific approved contact. Tokens are supplied in POST bodies, never URLs. Access is time-limited, owner/profile/recipient/eligibility-bound, private/no-store and denied after revoke/cancel/profile change/expiry. Response contains only the selected immutable copy and public target details, not source stories, account records or unrelated résumés. Token issuance is intentionally absent while real delivery is off. `/employer/introduction` provides the gated access form.
- Finished bilingual page styling and compact **Sample opportunity** labels replace repeated DEMO wording; fictional cards remain local/preview inventory, not verified employers or live jobs. Production inventory and publication settings are unchanged.

### Local walkthrough and persistence

`/my-space/introductions/preview` now uses a development-only SQLite store under ignored `local-data/introduction-preview/synthetic.sqlite`; only fixed synthetic people/opportunities may enter it. It is distinct from authenticated PostgreSQL storage and does not read candidate accounts. The route/API are unavailable in production. Approval persists across reload, queue checks stay held, sample recipient access expires after ten minutes, different-contact checks fail and revoke/cancel invalidates future access. The access demonstration explicitly simulates identity; it is not a real employer sign-in test. No raw token is persisted, logged or placed in a link.

Walkthrough: select fields, review the exact copy and recipient, approve, refresh, open My Introductions, check queue, view as sample employer, try a different contact, revoke permission, then retry approved-contact access. The page retains the historical copy after revoke; this is the candidate’s private record. Already received copies cannot be promised erased. No local browser automation or human accessibility pass is claimed.

### Storage and activation boundaries

Candidate migration `db/candidate-introductions.sql` follows `candidate-employment-profile.sql` in `pondroot-candidate-accounts` / main / pondroot. It adds immutable introduction records, held outbox, bounded mutation/recipient counters, account-deletion cascades and a restricted cleanup function. Runtime cannot mint tokens or edit snapshots. The network migration `db/network-introduction-target.sql` follows `network-publication-review.sql` in capstone-pondroot / production. Its separate NOLOGIN group `pondroot_network_introductions` can only execute the private target function; do not use public/intake credentials.

New configuration remains disabled: `PONDROOT_INTRODUCTIONS_ENABLED=false`, `PONDROOT_EMPLOYER_ACCESS_ENABLED=false`; `NETWORK_INTRODUCTION_DATABASE_URL` must eventually use a separately provisioned restricted login inheriting only that network group. Employment profile storage/activation must also be ready. No production migration or role change was performed.

Proposed, NOT owner-approved production retention: unapproved proposal review ten minutes, approval/snapshot at most seven days, recipient token ten minutes in the sample, rate counters two days. Cleanup must be separately granted/scheduled after owner approval, and Neon backup expiry documented. Account deletion already cascades private snapshots/outbox and clears its rate key. Production activation additionally needs verified partners/contacts/openings, Neon grant verification, real authenticated save/reopen/delete acceptance, recipient identity acceptance, and concurrent two-database race testing. Real dispatch and live token issuance remain deliberately unimplemented and require a separately reviewed transport design/approval; no claim of production readiness for sending.

### Observed engineering checks

- TypeScript, lint, formatting and production build passed during this implementation.
- Shared consent model checks passed: exact chosen fields, immutable-by-copy snapshot, ownership, changed targets/revisions, privacy pause, expiry, cancellation/revocation and deduplication.
- 16 isolated embedded PostgreSQL/service groups passed with separate synthetic candidate/network databases: migration reapplication, narrow role grants, exact private persistence, owner isolation, duplicate replay rejection, atomic approval/outbox, payload/token grant denial, held queue, recipient binding, revoke/access denial, changed recipient, suspended employer, failure-aware rate limiting and deletion cascades. Initial SQL ambiguity was fixed before passing rerun. This is not Neon live/concurrency verification.
- Isolated temporary SQLite checks passed for reopen persistence, exact copy, idempotency, held queue, wrong recipient rejection, token revocation and production exclusion. A reversed new-record condition found by the first check was fixed and rerun successfully.
- Focused mocked API checks passed for feature gates, exact origin, verified identity, strict/bounded input, explicit approval, server-owned identity and private response headers.
- Local preview and local storage GET endpoints returned HTTP 200. No real emails, paid AI, production writes, screenshots, browser automation or full local regression suite ran.

## Previous checkpoint: RN7.3 local review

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

Owner presentation follow-up: removed the redundant preparation/job-board sentence from the opportunity page; Partner with Pondroot remains in the process heading. Minimal Sample opportunity labels remain on fictional cards.


Publication checkpoint: the owner approved this local result and explicitly authorized commit and push. Approval covers code publication only; real delivery remains disabled and production migrations/configuration are unchanged.
