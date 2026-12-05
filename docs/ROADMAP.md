# Pondroot roadmap and project details

This page preserves the detailed status, limits, architecture, and development references formerly in the README.

## Detailed product overview

Pondroot helps people returning to work describe experience that a conventional résumé may overlook, recognize transferable skills, and prepare for applications. It is designed first for justice-impacted adults and is available to anyone with limited work history or unfamiliarity with résumé and online hiring tools. A résumé is preparation for a future, permission-based connection with a verified employer; Pondroot does not promise a job, interview, partner, or opening.

## What is live

- **Guest-first résumé journey:** start without an account or incarceration disclosure. Type a story or use voice-to-text, review the transcript, and carry the story into the builder without reentering it.
- **DiscoverSkills and Claude writing help:** identify Power Skills and Work Skills from the person's own examples, explain why each skill was suggested, ask relevant follow-up questions, and professionally reframe supported experience. The person confirms suggested skills before they transfer to the résumé. The builder can begin with only a few words; unknown facts stay blank. AI can draft supported sections and polish an introduction without inventing employers, duties, dates, credentials, or results.
- **User-controlled résumé:** edit contact, introduction, skills, experience, education, training, and additional sections; inspect source-linked AI wording; review the whole résumé before using it. A failed AI request keeps the story and editor available with a retry path. Manual completion remains available.
- **Files and guidance:** live preview, a single-column résumé, browser PDF export, printing, versioned editable local draft download/import, English and Spanish controls, and employment preparation guidance. Print and editable draft saving do not require email. PDF download currently asks for a valid email and separately offers an unchecked impact follow-up choice.
- **Optional candidate accounts and My Space:** create an email/password account, verify email, and explicitly save résumés and confirmed skills. A personal space shows six practical areas and real progress from saved actions. Candidates can reopen or delete saved work, update account details, recover a password, and delete the account. Guest use remains open.
- **Rooted Network preparation:** public opportunity browsing shows an honest empty state until real verified openings exist. The partnership/contact pages and reviewed hiring/document guidance are public; contact intake and production admin access remain gated.

Production AI-assisted résumé creation and voice are active. The product owner completed live acceptance testing of the AI résumé builder and DiscoverSkills in an owner-run production journey and reported that they work as intended. That owner session is product acceptance, not the deferred frozen model evaluation or the separate screen-reader and five-person study. See [RN3 status](PHASES.md) and [AI operations](AI_OPERATIONS.md).

## Phase status

| Phase | Current state | Production boundary |
| --- | --- | --- |
| RN1 — Stillwater design | Complete | Home, navigation, responsive layout and bilingual interface live |
| RN2 — Résumé files | Complete | Manual editing, local drafts, PDF and print live |
| RN3 — AI and DiscoverSkills | **Complete under revised owner-approved criteria** | Public AI and voice live; extended frozen evaluation intentionally deferred, independent accessibility and five-user sessions pending |
| RN4 — Employment preparation | Complete for approved content | Bilingual application, ATS, document and written-interview guidance live; external resources remain subject to review |
| RN5 — Partnership foundation | Development/preview foundation; production activation incomplete | Protected admin and private records have development evidence; production admin and public inquiry intake remain off |
| RN6 — Opportunity discovery | Public empty-state browse complete; real listings pending | No verified employer opening has been published; fictional demo is preview-only |
| RN7 — Candidate connections | RN7.1 private profile and preference implementation in local review | No production profile activation, matching, employer access or introductions; see [RN7 checkpoint](RN7.md) |

Candidate email/password authentication and **My Space** are deployed in Production through [PR #29](https://github.com/kendrahartnett/capstone-pondroot/pull/29). The product owner confirmed successful email verification in Production on December 2, 2026. Password recovery and an authenticated Production saved-work round trip remain unchecked. See [candidate account operations](CANDIDATE_ACCOUNTS.md). The private Clerk admin path remains separate from candidate identity.

## Privacy, safety and architecture

Guest résumé state is autosaved in this browser for up to 24 hours after changes and offered for explicit restoration on return; the person can also deliberately save a local draft. Browser storage may be cleared or blocked, and clearing work removes the autosave. PDF and print are generated in the browser; neither uploads a résumé. The AI route is server-only and receives selected story facts, excluding normal contact fields, résumé files, and the full draft. Voice transcription uses a separate server route and requires transcript review. Source IDs and response shape are checked; the user remains responsible for accepting truthful wording. Clearing work invalidates late operations.

Next.js 16, React 19, TypeScript, CSS, Zod, `pdf-lib`, Playwright, and axe-core support the app. Claude Sonnet provides résumé wording; Deepgram provides transcription. A restricted Neon role stores only AI/voice reservation metadata, separate from résumé and consented impact-contact storage. Atomic limits are three reservations per minute, 20 per UTC day and $0.05 reserved per request, with a $1 daily ceiling. Sensitive routes require server checks and same-origin requests. Production feature switches provide immediate AI/voice rollback. See [data contract](DATA_CONTRACT.md), [acceptance evidence](ACCEPTANCE.md), and [AI operations](AI_OPERATIONS.md).

## Known limits and next work

The owner-approved fresh 90-output frozen AI evaluation was **deferred, not passed**. Earlier raw model outputs contained unsupported concrete claims; source checks and human review remain important. The independent screen-reader session and five intended-user sessions are prepared but not completed. A live owner journey confirms the reported path, not every possible input or device.

Candidate accounts and cloud save are live; password recovery and an authenticated Production saved-work round trip still need human acceptance. Production admin/inquiry activation, verified employer inventory, matching, profile sharing, and introductions remain future or gated work. Employment and partner availability are never implied by a demo fixture or a prepared database schema.

## Development

Use Node.js 24.18.0 and npm 11.16.0. Run `npm ci`, `npx playwright install chromium`, then `npm run dev`. Core guest résumé and file tools need no service credentials. Optional integrations use private variables described in [.env.example](../.env.example); never commit a real `.env` file.

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Read [AGENTS.md](../AGENTS.md), [build brief](BUILD_BRIEF.md), [screen flow](SCREEN_FLOW.md), [phase record](PHASES.md), and [development guide](DEVELOPMENT.md) before changing a phase. Use synthetic examples in public tests and documentation. Historical phase reviews remain preserved as evidence of what was known at each checkpoint.
