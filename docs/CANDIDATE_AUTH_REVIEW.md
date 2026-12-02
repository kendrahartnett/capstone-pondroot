# Candidate account local review

Historical December 1 preview record. The subsequent production candidate account checkpoint is documented in [CANDIDATE_ACCOUNTS.md](CANDIDATE_ACCOUNTS.md); the preview-only limitations below describe the earlier state.

December 1, 2026. This change adds optional Pondroot-branded account creation and sign-in for job seekers. It is separate from the Clerk administrator workspace. Candidate sessions do not grant administrator access, read RN5 records, save résumé content, or share profiles.

## Local walkthrough

1. Run `npm install`, then `npm run setup:candidate-auth`. This generates a secret in the ignored `.env.local` and creates the ignored `local-data/candidate-auth.sqlite` database. It does not print the secret.
2. Run `npm run dev` and open `http://localhost:3000/account`.
3. Create a synthetic account with a name, email and password of at least 12 characters. Sign out, then sign back in. Guest résumé use remains available without signing in.

The setup script is for a local preview. Better Auth handles password hashing, database sessions and request rate limits. Candidate account storage is isolated from the RN5 administrator database and impact/AI stores. The production build keeps candidate endpoints disabled even if local preview variables are copied into that environment.

## Activation limits

Do not open this flow to real users yet. Local SQLite is not shared across deployed instances. Email ownership verification, password recovery, account deletion, abuse monitoring, a production database and retention policy need implementation and review before public activation. No résumé cloud save is part of this change.

The existing Clerk administrator MFA, active-session check, Pondroot membership query, database grants, preview/production switches and admin routes are unchanged. Clerk Pro is still an admin production gate; candidate accounts do not remove that gate.
