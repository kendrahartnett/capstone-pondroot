# RN7.5 release review

December 7, 2026. Local implementation review on `codex/rn7-release-hardening`, based on merged main `f334c2f`. The owner reviewed the local result and authorized code commit/push and CI verification. Production activation, migration and outreach remain unauthorized.

## Release decision

Private preparation has implemented controls and local evidence. **Real employer introductions are not ready to activate.** No verified partner/opening has been supplied; live token issuance and a reviewed sending transport do not exist. The queue remains held and real delivery is hard-disabled. Publishing this code must not be described as successful employer delivery or completion of the connection pilot.

| Requirement | Evidence now | Still required |
| --- | --- | --- |
| Candidate ownership and exact-copy approval | Isolated PostgreSQL plus mocked API checks | Authenticated production save/reopen/delete after migration approval |
| Recipient isolation and expiry | Synthetic token plus verified-identity handler checks | Real approved contact identity acceptance; live token issuer design |
| Revocation and owner-wide pause | Persistent local walkthrough; SQL checks preserve other accounts | Multi-session PostgreSQL ordering and real device acceptance |
| Employer/contact changes and suspension | Eligibility fingerprint and monotonic revision checks | Multi-session network-change races on an isolated PostgreSQL server |
| Narrow runtime grants | Isolated role-denial checks, including INSERT-based token forgery | Effective Neon login memberships and inherited grants |
| Idempotent held queue | Duplicate/terminal-state SQL checks | Any future transport needs idempotency, safe ambiguous-provider handling and cancellation tests before use |
| Bounded resource use | Pool scheduling check; independent privacy quota; lock/statement/idle timeouts | Production load and database connectivity checks |
| Deletion and retention | Synthetic expiry cleanup, account deletion and counter deletion checks | Owner approval of retention, restricted schedule, backup expiry and operational ownership |
| Accessibility and comprehension | Semantic native dialogs and bilingual copy; owner local walkthrough | Real keyboard/screen-reader and five intended-user sessions; not claimed complete |

The extended frozen AI evaluation remains owner-deferred, not passed. It is not restarted by RN7.5. No paid AI calls are needed for this release work.

## Fixes in this review

1. Complete rate queries before acquiring a transaction client. Previously, simultaneous requests could occupy all candidate connections and then each request another connection for rate limiting.
2. Use a separate bounded privacy allowance (100/minute, 1,000/day) for stop/delete operations. Normal preparation/approval limits remain 10/minute and 100/day. A normal quota failure must not prevent a candidate from stopping access.
3. Add owner-wide Stop all introductions. Under the existing account lock, pause the profile, revoke/cancel active records, cancel their queue entries and preserve other accounts. New reviews require a deliberate profile change; old permissions never return.
4. Restrict INSERT columns. A broad INSERT grant previously allowed token/approval columns even though UPDATE grants denied token minting. The new migration removes that path and prevents terminal queue revival at the database level.
5. Bound statement, lock and idle transaction time. Recheck the held network connection immediately before committing a network-dependent candidate decision. Connection/eligibility failures deny progression; they never trigger a send.

## Owner walkthrough

Open `/my-space/introductions/preview` locally. These are fixed sample records in a separate ignored SQLite file, not candidate production data.

1. Choose fields, inspect the named recipient and exact copy, then approve.
2. Refresh: the record remains. Open the sample employer view and try a different contact.
3. Choose **Stop all introductions** and confirm. Existing records show revoked and future reads fail.
4. Refresh: the pause remains. Choose **Allow new reviews**. Previous records and access must stay stopped; only a fresh review may be approved.

The local recipient selector simulates identity. It is not evidence of a real employer authentication session. Production preview routes/APIs remain unavailable.

## Production preparation — separate approval required

Preserve existing AI, voice, candidate-auth, saved résumé, application, contact and partnership connections. Do not migrate candidate data or use the development project for production.

1. Confirm the exact candidate target: `pondroot-candidate-accounts` (`summer-brook-63550482`), branch `main`, database `pondroot`. Inventory applied migrations and role memberships read-only first.
2. Confirm the exact network target: `capstone-pondroot` (`square-heart-35436182`), production branch. Inventory existing schemas/migrations and restricted role memberships. Use schema-owner credentials only for approved migrations, never in the application.
3. After approval and isolated validation, apply missing migrations in order, without re-running unrelated historical migrations:
   - Candidate: `candidate-employment-profile.sql` → `candidate-introductions.sql` → `candidate-introduction-hardening.sql`.
   - Network: `network-publication.sql` → `network-publication-review.sql` → `network-introduction-target.sql`.
4. Verify actual runtime permissions, including denial through inherited roles: no token INSERT/UPDATE, no immutable snapshot edits, no candidate cross-owner API access, no direct public/intake access to representative tables or private target functions. Candidate runtime stays in the candidate project. Provision a separate network login inheriting only `pondroot_network_introductions`.
5. Keep these server variables false until their individual checks and explicit activation approval:
   - `PONDROOT_EMPLOYMENT_PROFILE_ENABLED`
   - `PONDROOT_INTRODUCTIONS_ENABLED`
   - `PONDROOT_EMPLOYER_ACCESS_ENABLED`
   - `PONDROOT_NETWORK_PUBLICATION_ENABLED` / `PONDROOT_OPPORTUNITIES_ENABLED` until genuine reviewed inventory is ready.
6. `NETWORK_INTRODUCTION_DATABASE_URL` must use that restricted network login. `CANDIDATE_DATABASE_URL` stays pointed at the existing restricted candidate connection. Do not expose values in logs, screenshots or project documentation.
7. Approve proposed retention periods, schedule `pondroot_candidate.cleanup_introductions()` through a dedicated maintenance role, verify its last-run evidence and document the actual backup-retention window. Proposed periods in the RN7.4 draft are not policy approval.
8. Deploy/redeploy approved code/configuration, then perform minimal synthetic authenticated acceptance. Report exact failures; do not turn an unavailable provider into a success state.

Enabling preparation does not enable sending. There is no real-delivery environment switch or live access-token issuer in this version. A genuine connection pilot still requires the missing transport/issuer, a verified employer/contact/opening and separately approved live checks.

## Rollback and incident response

Disable `PONDROOT_INTRODUCTIONS_ENABLED` and `PONDROOT_EMPLOYER_ACCESS_ENABLED`, then redeploy or restore the last known-good deployment. This denies new introduction operations/access while preserving existing preparation tools. Do not delete candidate accounts, résumés, profiles or additive tables as a rollback step. A candidate may use Stop all to revoke their own records while preparation is enabled. If preparation has been disabled, use a separately authorized owner-scoped operational revocation with audit evidence rather than reopening access globally.

Monitor generic API failures, rejected/expired access, held/blocked queue counts and cleanup execution without logging tokens, emails, snapshots or source stories. No accepted message, provider delivery or hiring result can be claimed by this held queue. Previously received external copies cannot be promised erased.

## Commands and evidence limits

Focused commands: `node scripts/check-introduction-storage.mjs`, `node scripts/check-introduction-preview.mjs`, `node scripts/check-introduction-pool.mjs`, and `node scripts/check-introduction-routes.mjs`. Use `npm run typecheck`, `npm run lint`, `npm run format:check`, and `npm run build` for engineering checks.

Embedded PostgreSQL tests use separate synthetic candidate/network databases. The pool test uses controlled mocked scheduling. Neither is a multi-session PostgreSQL race proof or a production test. Browser automation, automated screenshots and full local regressions were not run. CI will run its configured suite only after a separately approved push.
