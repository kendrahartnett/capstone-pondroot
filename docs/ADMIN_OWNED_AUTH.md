# Pondroot-owned administrator login — local build checkpoint

This branch adds a self-hosted Better Auth identity path for Pondroot administrators. Better Auth is an application dependency, not a hosted authentication account. Pondroot owns the login screen, session gate, administrator membership, and database permissions. The existing Clerk route remains the default until the replacement is reviewed and activated. No production keys, schema, identity records, or settings are changed by this branch.

## Local setup

Run `npm run setup:admin-auth` to generate a private local secret in ignored `.env.local` and create an isolated SQLite authentication schema under ignored `local-data/`. The script sets `PONDROOT_ADMIN_AUTH_PROVIDER=owned` locally. It never creates an administrator automatically. To bootstrap an identity in local development, set `ADMIN_BOOTSTRAP_EMAIL` and `ADMIN_BOOTSTRAP_PASSWORD` (12 or more characters) in ignored `.env.local` and run the setup command again. The password is not printed. Remove the bootstrap variables after creating the identity.

The script prints the new opaque `owned:<id>` subject. A database owner must grant that exact subject in the isolated RN5 development `pondroot_network.admin_member` table. Email equality is never a membership grant. The existing restricted network application role still calls `pondroot_network.is_admin(subject)`; it does not receive direct table access.

At `/admin/login`, the owner-controlled form accepts password sign-in, then requires authenticator enrollment or an existing authenticator/backup code. Enrollment shows the manual key and one-time backup codes in the current page only. Every private page and mutation checks a current session with `twoFactorEnabled=true` and explicit network membership. The public sign-up route is disabled. A session with only a password, a candidate account, or a missing/revoked membership cannot open private records.

## Production work still required

1. Provision a dedicated `pondroot_admin_auth` schema on the intended production database with a restricted runtime role, a separate migration owner, and a unique server-only `ADMIN_AUTH_SECRET`. Do not reuse candidate, AI, network intake, or owner connections.
2. Migrate the verified founder identity by an operator-controlled process. The new `owned:<id>` subject must be granted explicitly; never grant by matching an email or copy a Clerk session. Keep Clerk access until the new path is independently verified, then revoke the old membership and sessions.
3. Test sign-in, authenticator enrollment, backup-code recovery, sign-out, lost-device recovery, session revocation, rate limits, non-member and revoked-member denials, all private APIs, database role denial, mobile/keyboard/screen-reader use, and production monitoring. A lost-device reset must verify identity outside the normal login flow; email alone must not bypass MFA.
4. Review and activate `PONDROOT_ADMIN_AUTH_PROVIDER=owned`, `ADMIN_AUTH_URL`, `ADMIN_AUTH_SECRET`, `ADMIN_AUTH_DATABASE_URL`, and `PONDROOT_ADMIN_PRODUCTION_ENABLED` only after these checks pass. Keep public intake gates separate.

The existing `admin_member.clerk_subject` column accepts the namespaced owned subject during transition. A later reviewed migration can rename that column; do not modify the production membership schema just to make a local preview work.
