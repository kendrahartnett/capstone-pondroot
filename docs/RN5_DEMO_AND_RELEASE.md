# RN5 demo and production release

**Current boundary (December 1):** This RN5 demo/release guide remains about the private partnership foundation. Public RN3 AI and voice are now active after owner-approved production release; older “RN3 off” statements below are historical. RN5 production admin access and public inquiry intake have not been activated. See [PHASES.md](PHASES.md).

RN5 has two distinct checkpoints. A **Vercel Preview demo** can use Clerk Development and the isolated `pondroot-rn5-dev` Neon project with synthetic records. A **production release** requires Clerk Pro, a separate Clerk Production instance, reviewed production database migrations, and every RN5 acceptance gate. A preview pass does not count as production verification. RN3 public AI stays disabled in both.

## Demo checkpoint

1. Deploy a reviewed `codex/` branch as a Vercel **Preview**, not to the Production environment. Vercel must provide `VERCEL_ENV=preview`; do not set that variable by hand.
2. Set the following **Preview-only** variables through Vercel's protected environment settings: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` from the same Clerk Development instance, `NETWORK_DATABASE_URL` for the restricted application role in the isolated `pondroot-rn5-dev` project, and `PONDROOT_ADMIN_PREVIEW_ENABLED=true`. Never put keys or URLs in Git or chat. Do not use a Neon owner connection. Do not copy the development connection into Vercel Production.
3. Keep `PONDROOT_ADMIN_PRODUCTION_ENABLED=false`, `PONDROOT_INTAKE_PRODUCTION_ENABLED=false`, and all three public inquiry switches false. The public forms are visible but submission remains unavailable for this demo. Use only synthetic records in the private workspace.
4. Confirm the Clerk Development instance is invite-only. Invite only the founder, require authenticator MFA, and keep backup codes private. Verify the founder's Clerk subject has an explicit active `admin_member` record in the isolated Neon project. No email-based auto-grant.
5. Open the unique Preview URL in a clean browser. Check `/admin/login`, MFA, dashboard counts, each inquiry queue, organizations, verification, opportunity review, retention, and audit history. Check signed-out direct page and API denial. Verify the public partnership page shows seven fields and honestly states that submission is not approval. Check mobile and keyboard use.
6. If a Preview deployment is publicly reachable, keep private admin access dependent on both Clerk MFA and database membership. Do not enter real candidate or partner data in the development database. Do not treat preview as a live intake or employment network.

Clerk documents development keys on a host-provided preview domain as a supported demo path, while stating Development instances are not suitable for production workloads: [Clerk environment guidance](https://clerk.com/docs/guides/development/managing-environments).

## Production release gates

- **Identity:** Owner activates Clerk Pro and a distinct Production instance. Configure invite-only administration, authenticator enrollment, backup codes, and **Require multi-factor authentication**. Verify an unenrolled or pending-MFA user cannot read or mutate private data. Rehearse identity-verified recovery, session revocation, and re-enrollment. Production Clerk users and subject IDs are distinct from Development; grant only the verified founder subject.
- **Database:** Review and apply the versioned RN5 SQL only to the identified Pondroot production Neon target, in a transaction where possible. Create separate restricted app, intake, and cleanup roles. Confirm no direct table reads or writes, no cross-schema access, and only the approved functions per role. Do not copy development records. Establish a final retention schedule for opportunity, evidence, audit, and backups before entering real partner records.
- **Cleanup:** Use an unattended production scheduler that runs despite compute suspension, or document and verify a reliable wake-up path. Confirm expiry, deletion, `cleanup_health`, and alerting. The existing development `pg_cron` observation is insufficient: it stopped advancing while compute was suspended, and intake correctly failed closed when health exceeded two hours.
- **Abuse and privacy:** Verify production request throttling, body limits, origin checks, no sensitive logs, category separation, retention clocks, and deletion. Keep public intake off until these checks pass.
- **Access and UX:** Verify production Clerk keys and restricted DB connections without printing values; signed-out, pending-MFA, non-member, revoked-member, and founder paths; desktop/mobile/keyboard/screen-reader tasks; zero-record views; 90-day employer, annual relationship, and 30-day opportunity reviews; append-only audit and suspension/withdrawal.
- **Activation:** Only after recorded evidence and owner review, set `PONDROOT_ADMIN_PRODUCTION_ENABLED=true` with production Clerk `pk_live_`/`sk_live_` keys and the restricted production `NETWORK_DATABASE_URL`. Public inquiry intake has a separate `PONDROOT_INTAKE_PRODUCTION_ENABLED` switch and category switches; activate only after the cleanup and abuse gates pass. Never set these switches merely to make a deployment build or a demo work.

No production migration, real partner record, or public AI activation is implied by the demo checkpoint.
