# Production database architecture

Approved by the product owner on December 3, 2026. Never substitute the development project for a production connection or move candidate data as part of network activation.

| Neon project | Production purpose | Application variables |
| --- | --- | --- |
| `capstone-pondroot` (`square-heart-35436182`, default branch `production`) | `pondroot_ai` budgets, reservations and client windows; `pondroot_network` private inquiries, reviewed organizations, cleanup and rate windows | `AI_DATABASE_URL` uses its restricted AI role. `NETWORK_DATABASE_URL`, `NETWORK_INTAKE_DATABASE_URL`, and `NETWORK_NOTIFICATION_DATABASE_URL` each require a distinct restricted network login in this project. |
| `pondroot-candidate-accounts` | Better Auth candidate accounts, sessions, confirmed skills, progress and saved résumés | Keep the existing Production `CANDIDATE_DATABASE_URL` unchanged. Its current data is not migrated. |
| `pondroot-rn5-dev` | Isolated RN5 development and synthetic tests only | Never use its URLs for Production. |

The central production project's `neon_auth` schema is separate from Pondroot's Better Auth candidate store. Its presence does not mean candidate accounts have moved. No résumé or candidate record belongs in `pondroot_network` or `pondroot_ai`.

## Network deployment checkpoint

On December 3, the network migrations were applied to the central project's `production` branch in this order: `network-admin.sql`, `network-foundation.sql`, `network-inquiries.sql`, `network-retention.sql`, `network-details.sql`, `network-reviews.sql`, `network-retention-status.sql`, `network-grants.sql`, `network-contact-notifications.sql`, and `network-inquiry-rate-limit.sql`. The group roles were created before migrations that grant to them. Four distinct login roles inherit only their corresponding app, intake, notification or cleanup group. The network schema initially had no production inquiry or employer rows. The new rate-window table is not directly readable or writable by runtime roles; the intake and cleanup functions are granted only to their intended roles. One synthetic rate-window entry was created during a restricted-role check and expires under the two-day policy. A restricted cleanup call initialized `cleanup_health` with no production records deleted.

The `networkcleanup` Neon Function is deployed on the central production branch with `NETWORK_CLEANUP_DATABASE_URL` set to the restricted cleanup login. An enabled hourly UTC trigger runs at minute 7. Hourly operation is required because the existing intake functions fail closed when the most recent cleanup is over two hours old; a daily trigger would leave forms unavailable. Its first scheduled invocation succeeded at 21:07 UTC on December 3, and `cleanup_health.last_success` advanced; continue monitoring future runs before and after opening public intake.

## Vercel Production mapping and release gate

- Leave `CANDIDATE_DATABASE_URL` unchanged. Verify its host and role in Vercel without copying its secret into Git or chat.
- Keep `AI_DATABASE_URL` on the restricted AI runtime role in `capstone-pondroot`. `AI_CLIENT_HASH_SECRET` is a server-only Production secret; its value must remain private.
- Set `NETWORK_DATABASE_URL` to the restricted `pondroot_network_app_login` connection only if production admin access is being activated. The current preview-scoped value must not be promoted if it points to `pondroot-rn5-dev`.
- Set `NETWORK_INTAKE_DATABASE_URL` to the restricted `pondroot_network_intake_login` connection in `capstone-pondroot`.
- Set `NETWORK_NOTIFICATION_DATABASE_URL` to the restricted `pondroot_network_notification_login` connection in that same project. Keep the existing Resend sender/recipient variables and configure `CRON_SECRET` before relying on notification retry.
- Keep inquiry feature switches closed until the scheduled cleanup, connection targets, role denials, same-origin requests, notification delivery and private Admin Portal have been checked. `PONDROOT_INTAKE_PRODUCTION_ENABLED=true` and the relevant `PONDROOT_*_INQUIRY_ENABLED=true` open only the intended categories. The partner and support pages also have an explicit production UI gate and remain closed until a separate reviewed activation change.

December 3 partner inquiry update: `db/network-partner-notifications.sql` was applied on the central production branch after the rate-limit migration. It adds a separate partner notification outbox and a transactional intake wrapper. The restricted intake login can execute the wrapper but cannot call the old intake function or read inquiry/outbox tables. The restricted notification login can claim and finish a notice but cannot read those tables directly. A rollback-only synthetic submission and duplicate check passed; no employer inquiry was retained. The Partner With Pondroot page now opens in Production only when the partner and shared intake switches, restricted intake/notification URLs, Resend sender/recipient, client hash secret and cron secret are configured at build time. Set `PONDROOT_PARTNER_INQUIRY_ENABLED=true` and `PONDROOT_INTAKE_PRODUCTION_ENABLED=true` only after verifying all variables are scoped to Production and redeploying. Contact and support categories remain separately gated.
- Optional Turnstile integration is deferred. Do not set only one of its two variables.

Credentials are generated and stored in Neon, not in this repository. When manually setting a Vercel variable, select the central project's production branch and the named restricted role in Neon's connection dialog, copy the pooled `neondb` URL directly into a protected Production variable, then redeploy. Verify the connection role and host after redeployment without logging the URL.

The draft PR and its CI checks must pass before its code changes are merged or deployed. Schema preparation alone does not activate public inquiries or prove production end-to-end behavior.


## RN7.4 prepared configuration — inactive
`db/candidate-introductions.sql` targets the existing candidate project only, after the employment-profile migration. `db/network-introduction-target.sql` targets the existing AI/network project only, after publication review. Neither was applied to production. `NETWORK_INTRODUCTION_DATABASE_URL` must be a separate restricted network login inheriting only pondroot_network_introductions (private target function; no public table grants). It must never use intake, public inventory or schema-owner credentials. The existing CANDIDATE_DATABASE_URL stays unchanged. Keep PONDROOT_INTRODUCTIONS_ENABLED and PONDROOT_EMPLOYER_ACCESS_ENABLED false pending owner activation approval and live role/identity/retention checks. No configuration value can enable actual dispatch in this implementation. Local SQLite stores fixed synthetic preview records only, under ignored local-data; it is not candidate production storage.


RN7.5 local hardening adds `candidate-introduction-hardening.sql` after candidate-introductions.sql in the same candidate project. It narrows runtime INSERT columns and protects stopped queue states. It has been verified only in isolated PostgreSQL; no production migration or role change occurred. The release gates and rollback sequence are in RN7_RELEASE.md.
