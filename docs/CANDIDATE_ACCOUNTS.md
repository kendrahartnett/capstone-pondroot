# Candidate accounts and My Space

## My Space journey enhancement — local review, December 4

Branch: `codex/my-space-journey`. The owner reviewed the local implementation and approved commit/push. Production activation and the application migration remain pending. The existing managed Better Auth identity bridge, candidate database connection, résumé format and explicit online-save boundary are retained.

### Implemented for review
- Personalized bento dashboard and an original SVG plant/root visualization. Five milestones use recorded saved résumé, confirmed skill, document review, preparation activity and resource progress only. Percentages measure preparation, never employer assessments.
- Save to My Space dialogs in editor, whole-résumé review and files. Guests see optional account links and editable-file fallback. Authenticated users name the résumé, explicitly save, update the opened cloud version, or choose a new copy. No auth/navigation step uploads work. Autosave restoration is also offered on My Space, still for at most 24 hours.
- File cards with last update, edit, PDF route, rename, duplicate and confirmed deletion. Reopened AI content still requires whole-résumé review. The PDF action routes through the existing review/email-download flow rather than bypassing it.
- Expandable confirmed Power/Work Skills with explanation, edit, remove and explicit use in the current résumé. Skill edits compare the original saved values, rejecting concurrent changes.
- A manual application tracker with six statuses, date applied, follow-up date, optional HTTP(S) listing link, notes, optional saved résumé and filters. Follow-ups are shown in the dashboard only; no email reminders or employer contacts are sent. No status is automatic.
- Real published opportunities only in My Space. A reviewed opening can be saved as Interested in the tracker, then manually updated. Server revalidates live publication and rejects fixtures. Saved records may outlast the opening and are not a promise it remains available. Matching/notifications/profile sharing/introductions remain future work.
- The former public meeting demo is now limited to explicit local/preview environments under the owner's latest instruction.

### Returning-user clarity (same local branch)
- One recommended next action appears above the growth card: save current edits, view a recorded follow-up due today/earlier, continue the most recently updated résumé, or start strengths discovery/résumé creation when no résumé is saved.
- The most recently updated file is shown first. Other résumés, the milestone list, skill explanations, document status editing, preparation checkboxes and application filters expand only when requested. No saved records are hidden from those controls or discarded.
- A recorded next follow-up appears near the top and at the beginning of Applications. Its date is the user's own entry; no notifications are sent.
- Save status separates unsaved edits, active saving, confirmed save and unconfirmed/error states. The saved content revision is in React memory only and resets with the résumé session; no automatic upload or new browser-persistence field was introduced. The synthetic preview explicitly labels its in-memory changes.
- Short, dismissible milestone messages appear after confirmed actions. The plant respects reduced motion, and no celebration is counted as employment or a hiring assessment.

### Storage and release dependency
The approved candidate project remains `pondroot-candidate-accounts` (`summer-brook-63550482`, branch `main`, database `pondroot`). Read-only verification found the existing résumé table and the runtime role's existing résumé permissions; the application table does **not** yet exist.

`db/candidate-applications.sql` is an additive migration for two tables: `candidate_application` and its per-account mutation counter. It has **not** been applied. First verify an isolated test branch and obtain approval for migration verification; production application separately requires explicit owner approval. Apply with the direct schema-owner connection, never the runtime URL or another Pondroot database. Do not change candidate identity records or migrate users.
- Both tables reference the stable application owner with ON DELETE CASCADE. An associated résumé deletion sets that optional link to NULL.
- Existing runtime role gets only SELECT/INSERT/UPDATE/DELETE on the new account-owned tables. PUBLIC receives none; no browser DB credentials are introduced.
- Each application query scopes to the verified session owner. Linked résumé must belong to that owner. Updates/deletes compare revisions. Account lock enforces 100 records and mutation limits of 30/minute and 500/UTC day.
- HTTP(S) links are validated without embedded credentials. Notes are bounded to 1,500 characters; users are instructed to omit private history and identification information.
- New APIs fail unavailable if the migration is absent. Résumé, skill and progress services remain independent.
- No new environment variable is needed. Preserve `CANDIDATE_DATABASE_URL`, `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET`. Real opportunities still need the existing publication flags and restricted `NETWORK_PUBLIC_DATABASE_URL`.
- Rollback: deploy the prior code without dropping new tables or deleting user records.

### Preview and verification
`/my-space/preview` is development-only; production returns 404. Its synthetic account is labeled and mutations stay in component memory. It is a design preview, not evidence of authenticated Neon persistence. Refresh resets that preview. Opening a synthetic résumé in the editor requires a user action; no demo information is silently uploaded.

TypeScript, lint and a production build passed during this implementation. The owner selected TypeScript/lint/build verification only. No browser automation, screenshots, mocked runtime suite, migration application, live save round trip, provider emails or paid AI evaluation was run. Required follow-up acceptance: real sign-in and save/reopen; cross-account denial for read/update/delete and résumé association; stale revision conflicts; concurrent storage caps; mutation rate limits; cascade deletion; keyboard/mobile/Spanish review; and isolated migration/grant verification. These remain pending, not passed.

## Managed Auth transition — historical checkpoint, December 4

The current local branch routes the main account UI through Neon's managed Better Auth SDK and native verification codes. Production deployment is pending owner review. New settings required at eventual activation are `NEON_AUTH_BASE_URL` (the candidate branch's managed Auth URL) and `NEON_AUTH_COOKIE_SECRET` (a server-only random secret of at least 32 characters). Preserve `CANDIDATE_DATABASE_URL` and its restricted role; do not replace it with the owner connection or an AI/network database. Do not publish the cookie secret or local environment files.

Saved résumés, skills and progress remain in `pondroot_candidate` with their original foreign keys. `account.providerId='neon-managed'` stores the link between the managed subject (`accountId`) and the stable application owner (`userId`). Existing users activate their managed sign-in with the same email, verify the Neon code, then prove their original Pondroot password once before this link is created. The server verifies the credential hash; it does not copy it into Neon. A verified email match alone never authorizes access to existing saved work. New users get a minimal application owner record and a managed account link without uploading guest résumés. The link operation uses a transaction/advisory lock, same-origin check, bounded JSON body and database-backed password-attempt limit. It neither changes résumé ownership nor deletes old credentials.

Account email changes are unavailable during this transition. Old reset tokens remain usable through their legacy callback; new password recovery uses Neon email codes. Native account deletion is wired to remove linked application records only after the managed deletion succeeds; live deletion/recovery and actual owner-password linking remain acceptance checks. No live résumé write/delete or identity migration was performed for local verification. Neon shared SMTP was tested with the owner's inbox; production requires the reviewed SMTP configuration described in Neon's production checklist. The older dated operational notes below remain historical context.

December 2, 2026. This is Pondroot's optional candidate identity and saving service. It uses Better Auth and a dedicated Neon project (`pondroot-candidate-accounts`, `summer-brook-63550482`), separate from Clerk administrator identity, RN5 partner records, AI budget data and impact contacts. Guest discovery, AI résumé help, local draft files, PDF and print remain available without an account.

## Candidate experience

Candidates may create an account with a name, email and a password of at least 12 characters. Production requires email verification before private pages or saved-work APIs open. Password reset, verified email change, password change, sign-out and account deletion use Better Auth. The account holds no employer matching permission or partner access.

My Space has six focused areas: saved résumés, confirmed Power and Work Skills, self-reported document readiness, self-reported learning progress, job resources and an honest Rooted Network future state. A five-step progress indicator counts only recorded résumé, skill, document, learning and resource actions. Account & Privacy is a separate section. Only an explicit **Save online** action uploads a guest résumé or confirmed skills. The current guest draft stays in browser memory; a separate verification tab cannot recover a closed guest tab. Candidates should keep the original tab open or download an editable draft before switching devices.

Saved résumés can be reopened in the editor or review/PDF flow and deleted. Saves carry a revision; a stale tab receives a conflict instead of overwriting a newer version. Saved skills retain category and the candidate-confirmed explanation. Only confirmed skills are submitted to storage. Document status does not include scans, identification numbers or document answers. Learning and resource checkboxes are self-reported, not certificates. Rooted Network has no live matching or introductions.

## Server and storage controls

Every saved-work operation requires a current Better Auth candidate session and, in Production, a verified email. Mutations require same-origin requests. SQL always scopes reads, updates and deletes by the session's `user.id`; a guessed résumé ID cannot cross accounts. Drafts are validated against the versioned local format and limited to 1 MiB. Each account has at most 20 résumés and 100 saved skills. Private responses use `Cache-Control: no-store`.

The dedicated runtime role `pondroot_candidate_runtime` has usage and table DML in `pondroot_candidate`; it cannot create objects in `public`. Better Auth's rate limits use its database table in Production, so counters persist across Vercel instances. Current auth configuration sets 20 requests per 60 seconds, with Better Auth's stricter endpoint rules where applicable. Candidate data is not sent to the AI service by account actions. Resend receives only the address and a verification, recovery or change-email link. The live résumé AI route retains its separate exact-consent and budget protections.

Account deletion removes the active Better Auth user and cascades to saved résumé, skill and progress rows. The Neon project reports a six-hour history retention window; infrastructure backup/restore retention should be confirmed with the provider before promising immediate deletion from every backup. Download anything needed before deletion. Browser-local drafts and files are separate from account deletion.

## Production configuration and rollback

Vercel Production requires `CANDIDATE_AUTH_ENABLED=true`, `BETTER_AUTH_URL=https://capstone-pondroot.vercel.app`, a unique 32+ character `BETTER_AUTH_SECRET`, and `CANDIDATE_DATABASE_URL` for the dedicated restricted runtime role. Email uses `CANDIDATE_RESEND_API_KEY` / `CANDIDATE_FROM_EMAIL` when set, otherwise the already configured `RESEND_API_KEY` / `CONTACT_FROM_EMAIL`. The sender must belong to a verified Resend domain. None of these values belong in the client bundle or Git. The operator-only owner URL is stored locally in an ignored file during provisioning, never in Vercel.

`scripts/provision-candidate-db.mjs --apply` applies Better Auth's generated schema, `db/candidate-data.sql`, table grants and a runtime-role check to the dedicated project. It requires the ignored `.env.candidate-provision.local`, checks that admin and runtime URLs refer to the same `pondroot` database, and does not print credentials. Migrations are an operator action, never a web request. Do not run it against the AI, impact or RN5 databases.

To stop new candidate sign-in and saved-work access, set `CANDIDATE_AUTH_ENABLED=false` in Vercel Production and redeploy. Existing candidate data remains in Neon for a later recovery or deletion decision. Do not disable guest résumé access, AI/voice or Clerk admin to roll back candidate accounts.

## Production verification and limits

The focused synthetic local browser checks passed 6/6 on desktop and phone. They covered account creation, explicit guest résumé save, honest progress, reopening after sign-out/sign-in, account deletion, stale-version rejection, guest/cross-origin denial and denial of another account's read/update/delete attempts. TypeScript, lint, build and the full GitHub CI browser suite passed before the [PR #29](https://github.com/kendrahartnett/capstone-pondroot/pull/29) merge. The Vercel Production deployment sourced merge `c4b5ff5` and is READY on the canonical domain.

The live account page and candidate session endpoint returned 200; anonymous saved-work access returned 401; public AI and voice availability remained true. One synthetic registration to Resend's `delivered@resend.dev` test address returned 200, inserted one unverified candidate in the dedicated database, and wrote rate-limit rows. On December 2, 2026, the product owner separately confirmed successful email verification with their own Production account. Password recovery and an authenticated saved-work round trip are still unverified in Production. Human screen-reader and intended-user sessions remain distinct and unclaimed.
