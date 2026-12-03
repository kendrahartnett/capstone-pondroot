# Contact intake release

December 3, 2026 update: the product owner designated the `capstone-pondroot` Neon production branch for AI and network operations while retaining the separate candidate accounts project. The network schema and notification migration have been applied there, and an hourly restricted network cleanup trigger has been configured. Vercel's production intake and notification connections and a successful scheduled invocation still require verification; this database preparation does not activate public intake.

Pondroot is a trusted bridge between overlooked talent and real employment opportunities. Contact and support tools help a person prepare and reach the Pondroot team; they do not promise an employer, introduction, opening, or employment outcome. No visitor message or reply address is sent to Resend. The notification contains only the category, opaque inquiry reference, receipt time, reply-requested flag and protected Admin Portal link.

## Architecture

1. The public route validates a bounded same-origin JSON request.
2. The restricted intake role calls `submit_general_contact_with_notification`, which stores the private inquiry and outbox row in one database transaction.
3. The request attempts immediate delivery through the restricted notification role. A failure leaves the outbox row pending while the visitor receives a neutral stored-message receipt.
4. Vercel Hobby invokes the protected retry route once daily at 14:17 UTC. Vercel sends `CRON_SECRET` in the Authorization header; the route claims one row with a lease and uses a reference-based Resend idempotency key. Immediate delivery remains the normal path. A failed delivery can wait up to 24 hours for the free fallback retry.
5. A separate Neon scheduled Function runs `pondroot_network.cleanup()` hourly so intake fails closed when retention cleanup is unhealthy, including after database suspension.

## Production configuration

Set these as protected Production values without copying them into Git or chat:

- `NETWORK_INTAKE_DATABASE_URL`: central production project's `pondroot_network_intake_login`, inheriting only `pondroot_network_intake`.
- `NETWORK_NOTIFICATION_DATABASE_URL`: central production project's `pondroot_network_notification_login`, inheriting only `pondroot_network_notification`.
- `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, and `CONTACT_TO_EMAIL`.
- `CRON_SECRET`: a random production secret used by Vercel Cron.
- `PONDROOT_CONTACT_INQUIRY_ENABLED=true` and `PONDROOT_INTAKE_PRODUCTION_ENABLED=true` only after every check below passes.

The contact notification and inquiry rate-limit migrations have been applied to the central production project. The branch-local `networkcleanup` Neon Function has a dedicated `NETWORK_CLEANUP_DATABASE_URL` secret for its restricted cleanup login and an enabled hourly UTC trigger at minute 7. The first scheduled invocation succeeded at 21:07 UTC on December 3 and advanced `cleanup_health.last_success`; keep monitoring subsequent runs before and after enabling intake. This is a Neon trigger, separate from the daily Vercel Hobby notification retry.

Vercel Cron uses GET requests and sends `CRON_SECRET` as a Bearer token. The retry route accepts GET and POST, rejects missing or incorrect authorization, and returns no inquiry content. See [Vercel Cron Jobs](https://vercel.com/docs/cron-jobs) and [Managing Cron Jobs](https://vercel.com/docs/cron-jobs/manage-cron-jobs).

The committed schedule is deliberately daily so it deploys on Vercel Hobby. Do not increase its frequency without confirming the hosting plan supports that schedule. If the operations requirement changes to faster guaranteed retries, use a reviewed external scheduler or an appropriate paid hosting plan rather than silently relying on an unsupported cron expression.

Employer partnership inquiries use a separate outbox created by `db/network-partner-notifications.sql`. The API stores the inquiry and outbox record together, then attempts immediate delivery through Resend. It returns acceptance after storage even if the email fails; the same daily Vercel Cron route retries a pending partner notice. Repeating identical information within ten minutes returns the existing inquiry ID instead of creating another inquiry. The employer's contact and message details are included in the notification to the designated Pondroot inbox, with their work email as reply-to; the page discloses this. This differs from the general contact email, which remains metadata-only. The private database remains the source of truth. Daily retry means a failed immediate email can take until the next scheduled run, so monitor the outbox before real outreach.

## Release checks

- Confirm the production intake role can execute only the wrapper and cannot call the original non-outbox function or read inquiry tables.
- Confirm the production notification role can execute only claim/finish functions and cannot read inquiry messages or reply addresses.
- Submit a synthetic production diagnostic before real use. Verify one private inquiry, one `sent` outbox row and one metadata-only email.
- Force a Resend failure and confirm the row returns to `pending`, retry timing advances and the visitor message is stored once.
- Confirm cleanup runs after compute suspension, expired records are removed, backup/recovery limits remain within policy and failed cleanup closes intake.
- Verify mobile, keyboard, screen-reader status and bilingual wording. Keep attachments unavailable and errors free of submitted content.
- Verify the protected Admin Portal can read and act on the message before accepting real inquiries. Candidate accounts never grant administrator access.

Production activation and deployment remain owner-controlled. If the Admin Portal still lacks production MFA and recovery readiness, leave contact intake off even when the contact code and Resend configuration pass.
