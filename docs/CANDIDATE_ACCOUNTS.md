# Candidate accounts and My Space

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

The live account page and candidate session endpoint returned 200; anonymous saved-work access returned 401; public AI and voice availability remained true. One synthetic registration to Resend's `delivered@resend.dev` test address returned 200, inserted one unverified candidate in the dedicated database, and wrote rate-limit rows. This confirms the Production registration request completed without an exposed API error. It does **not** confirm delivery to a real inbox, link verification, password recovery or an authenticated saved-work round trip. The owner should run those checks with an email address they control, then delete the test account if desired. Human screen-reader and intended-user sessions remain distinct and unclaimed.
