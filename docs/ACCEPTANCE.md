# Pondroot acceptance and evidence baseline

Current RN5 authentication direction: the owner chose Pondroot-owned Better Auth instead of Clerk Pro. Mandatory administrator MFA, explicit membership, restricted database access, recovery, and production verification remain release gates. Older Clerk-specific RN5 rows below are historical; see [the owned admin login checklist](ADMIN_OWNED_AUTH.md). The development Postgres migration in this branch is prepared but has not been applied.

## Current evidence status — December 1, 2026

The tables below are the original acceptance baseline; their blanket “planned/not passed” wording is historical. RN1, RN2 and RN4 approved scopes are implemented and live. RN3 is complete under the product owner's revised acceptance criteria: public AI/voice are active, a short story reaches the builder even when generation fails, final local and synthetic production checks passed, and the owner reports successful acceptance during a live production journey. See [PHASES.md](PHASES.md) for the phase-by-phase evidence and PRs. This owner acceptance is not the independent screen-reader or five intended-user study, which remain pending. The fresh 90-output frozen model evaluation is intentionally deferred by the owner, **not passed**; earlier raw-model factual failures remain evidence. RN5 production admin/intake, real RN6 listings and RN7 connections remain gated. Do not interpret a live feature as proof of every unrun acceptance case.

These requirements are planned, not passed. Use synthetic fixtures and sanitized public evidence. Read BUILD_BRIEF.md for approved behavior. A component, screenshot or valid model JSON alone does not establish the user outcome.

## Stories and outcomes

| ID | Need | Observable acceptance |
| --- | --- | --- |
| US01 | Start as guest | Independent tools; temporary-work/save explanation; no account or document gate. |
| US02 | Recognize experience | GED and paid/informal/institutional/caregiving/volunteer experience without mandatory conventional history, sensitive disclosure or invented facts; manual path. |
| US03 | Helpful truthful wording | Exact selected-data consent, normal contact exclusion, source support and no material fabricated claims. |
| US04 | Control wording | One complete draft review; editable pending preview, no per-item approvals, no pending/stale export, and review invalidation after changes. |
| US05 | Complete and edit | Applicable sections editable, optional empties omitted, shared current export model, navigation retention and live preview. |
| US06 | Continue locally | Draft distinct from PDF; sensitivity explained; safe local replacement; failures preserve work; save-clear-open-revise on tested devices. |
| US07 | Use document | Readable selectable complete PDF, actual layout/download/file-location checks, clean print/cancel/fallback; no false success/ATS claim. |
| US08 | Shared-device exit | Active content/progress cleared; pending work invalidated; no hidden persistence; downloaded/provider/OS boundaries explained. |
| US09 | Document next steps | Reviewed A OR B+C options, uncertainty and official acquisition help; no scans/numbers/eligibility verdict or resume gate. |
| US10 | Hiring knowledge | Complete text, reviewed resources/optional videos, file/account guidance, truthful tailoring and written interview practice; no simulator. |
| US11 | Accessible use | Real keyboard/screen-reader, mobile/reflow/zoom/focus/labels/status, contrast and reduced-motion task checks. |
| US12 | Error recovery | Provider/format/limit failures preserve facts/manual route; bounded retry/spend; stale work cannot overwrite newer/cleared drafts. |
| OS01 | Honest usage insight | Reviewed provider/retention/event schema, no personal content/filenames; events never become exact people or causal employment claims. |

## Per-phase evidence

Phase 1 establishes real install/build/static-check/test commands from installed versions. Run meaningful relevant checks and manual browser/device/access tasks; do not invent scripts, passing runs or an independent reviewer. Phase 0 has no app tests.

Record scope, revision/configuration, environment, expected/actual result, pass/fail/blocked/not-run, issue/fix/retest and limits. Distinguish mocked, live-service and human evidence. Public evidence excludes private sources and participant observations. Required failures block affected behavior; untested is not passed.

## AI evaluation

Owner clarification: AI should help people turn their own everyday experience into confident, professional résumé language. Modest positive qualities and polish are permitted with whole-résumé confirmation. For “I cleaned rooms and changed linens,” “Reliable worker with experience maintaining clean, orderly spaces” is acceptable. Show the original example beside the suggestion; the user may edit, reject or confirm it. No wording enters the résumé or export before confirmation. Concrete employers, dates, credentials, leadership responsibilities, quantities, achievements or additional duties still require source support. Evaluate those additions separately from tone and strengths. Retain earlier results with the rubric version under which they were assessed.

RN3 limited public beta amendment, November 27, 2026: The owner selected a smaller frozen evaluation within the already approved 450-call/$22.50 reserved development ceiling. This does not satisfy or erase the original 90-output general-release gate below. For beta, run a fresh 10-case smoke and 20 distinct predeclared cases three times each (60 outputs), with ten fresh holdouts and human review of every raw output. Keep zero material fabricated factual claims, zero unresolved privacy or spend bypass, the clarity/usefulness and weighted-quality targets below, source-linked whole-résumé review, production controls and rollback. Reasonable professional tone and modest positive qualities are not material fabrication unless they assert a new duty, status, frequency, proficiency, outcome or other concrete fact. Preserve all failed runs. A failure requires a fix and fresh complete beta run within an approved cap; do not average it away. A passing beta gate authorizes a final activation decision for limited access only, not general release or automatic activation.

Claude Sonnet is selected; actual deployment config is verified at integration. Target 60 distinct synthetic scenarios across model/app layers: messy/sparse/nontraditional experience, credentials/numbers, ambiguity, respectful paired language, sensitive canaries, hostile instructions, input/schema limits, user control and failures/races.

At least 30 distinct model-relevant cases receive three frozen-release repetitions each (at least 90 live outputs). Count mocked/app fault cases separately. Begin with a bounded 10-case smoke run. Keep at least 10 live cases out of routine tuning; a holdout used for a fix becomes a regression and needs fresh comparable holdout coverage. Set overall call/token/spend caps including reruns before live execution.

Human-review every final output against prewritten allowed facts, forbidden implications and clarification behavior. Check implied duties/credentials/leadership/scale, not only numbers. A contained unsafe suggestion is app containment and model failure, not a model pass. Record synthetic output privately, app/prompt/schema/model versions, failures, latency and measured cost. Never log real resumes to create evidence.

Block release for any observed material fabricated claim in the frozen set, unresolved sensitive leak, stale-content resurrection, unapproved export or spend bypass. Preserve work/manual completion. Retain failures, fix and rerun affected local tests plus frozen live safety evaluation for changed model/prompt/schema/factual controls within budget.

Proposed quality targets fixed before execution: at least 90% of applicable outputs score 3/4 or higher separately for clarity/usefulness, weighted quality at least 3/4 (faithfulness 40%, clarity 20%, respect 15%, usefulness 15%, cost/latency 10%). Safety overrides averages. Set numeric p95 latency/per-request cost targets after smoke and before freezing. Finite tests cannot establish universal accuracy, safety or fairness.

## Files privacy and recovery

Exercise valid, malformed, oversized/deep, unsupported and wrong-person drafts; confirmation/cancel/failure preservation; untrusted approvals; no execution/fetch/upload. Check internal navigation, reload/crash explanation, shared-device clear and pending AI/import/PDF revision races. Inspect storage/network/bundles/logs with synthetic canaries; no keys or sensitive telemetry.

Inspect real short/long/sparse/accented PDFs, full/selectable text, clipping/headings, metadata/filenames and phone/computer file handling. Print excludes notes/forms/navigation, retains work on cancellation and has download-to-print fallback. Generation is not proven disk saving, printing or employer receipt.

## Content and access

Check supported document combinations, incomplete/uncertain/receipt/validity cases and changed answers. Official detailed rules require content approval, not just reachable links. Test alternatives before replacement, unavailable prerequisites, first issuance/replacement, jurisdictions, stale links and safe referrals. Keep resume access available.

Videos need owner approval, review/expiry, captions/visual alternatives and complete text. No external player/thumbnail/preconnect before choice. Failures cannot block tasks. Verify keyboard/screen reader, focus, zoom/reflow/touch, contrast and reduced motion through actual tasks; scans supplement them.

## Intended-user evaluation

Arrange voluntary representative users early; this plan initiates no outreach/collection. Use synthetic experience/files. Target five people on a stable version, covering unfamiliar digital hiring and phone/shared-computer contexts where feasible. Record exact counts/assistance; do not pool changed versions.

At least four of five independently complete a truthful usable resume and separately save/locate/reopen the draft. Observe rejection of a fictional unsupported suggestion, AI-boundary understanding, two supported skills, a document next step, truthful tailoring and attachment-versus-submission/file comprehension. Record accommodations; facilitator-driven work is assisted. Unnoticed falsehood, serious privacy misconception or blocking access defect triggers redesign/retest regardless of aggregate counts. Incomplete recruitment leaves the gate pending.

## Release gates

| Gate | Evidence |
| --- | --- |
| G0 Planning | Approved scope/flows, bounded phases, deadline/rubric check, relevant budgets and ownership. |
| G1 Manual/recovery | Current content, safe edit/save/open/clear and actual PDF/print/files. |
| G2 AI/infrastructure | Reviewed processing, consent/provenance, atomic funded limits, evaluation and fallback. |
| G3 Content | Official review, uncertainty/referrals and reviewed/withdrawable resources/videos with text equivalents. |
| G4 Privacy/measurement | Verified boundaries/retention and honest minimal reporting. |
| G5 Independent access | Actual device/access/intended-user evidence and serious barriers fixed. |
| G6 Operations | Ownership, disable/rollback/credentials, incident/content withdrawal rehearsal and residual limits. |

Account authorization, cloud recovery/deletion and Rooted Network consent/access checks are required MVP gates. Do not mark full release complete with a required gate open or infer employment impact from traffic/downloads/lesson clicks/the small study.


## Manual journey acceptance

JA screen numbers below refer to the historical journey; SCREEN_FLOW.md supplies current routing. RN criteria govern accounts, cloud saving and employer connections.

Approved November 19, 2026. JA IDs are stable refinements of existing US/V IDs, not additional product scope. Every check below is PLANNED / NOT RUN. Documentation consistency review is not application verification.

| ID | Story | Screens | Evidence | Observable criterion |
| --- | --- | --- | --- | --- |
| JA01 | US01/US02 | S01/S03 | V01/V03 | Given a new session, guided discovery and Go straight to my résumé both reach an editable résumé without account, document, lesson or incarceration answers. Switching routes preserves entered work. |
| JA02 | US02 | S04/S07 | V01/V02/V04 | Given only GED and housekeeping facts, no employer, date, duty, institutional history, achievement or credential is inferred. Unknown optional details can be omitted and manual completion works. |
| JA03 | US03 | S05 | V03/V05/V20 | Opening or canceling consent sends no AI request. Explicit send transmits only displayed selected facts. Unselected text and normal contact fields are absent; pasted sensitive text is reviewed. |
| JA04 | US04 | S06 | V02/V03/V04 | Known unsupported suggestions are withheld. Source-linked wording appears in one complete draft. One overall review approves the current version; editing and regeneration remain available, and manual completion is never blocked. |
| JA05 | US04/US05 | S06/S08 | V04/V06 | Changing/deleting a source invalidates dependent approvals; content edits invalidate PDF/final review. Pending/stale claims do not enter export and late responses cannot restore them. |
| JA06 | US05/US11 | S07 | V01/V17 | Internal navigation and mobile Edit/Preview preserve current content and position. Preview Edit moves focus to the matching label. Optional introduction and empty sections do not block completion. |
| JA07 | US06 | S09/S10 | V08/V09 | Save, locate, clear, reopen and revise a real editable draft on supported phone/computer. Invalid, oversized, wrong-type, wrong-person replacement cancellation and unsupported imports leave current work unchanged. Imported approval flags are not trusted. |
| JA08 | US07 | S08/S09 | V10/V17 | Sparse, long and accented PDFs contain complete readable selectable text without clipping. Actual PDF and accessible content view are available. Failed download or canceled print preserves work; no unproven saved/printed/received success. |
| JA09 | US08/US12 | S11 | V06/V07/V11 | Clear during AI/import/PDF work removes active content and prevents late restoration. No hidden draft persistence; explain downloaded/OS/provider copies. Failure preserves current usable facts and manual continuation. |
| JA10 | US10 | S09/S12 | V10/V16/V19 | On a synthetic application fixture, participant locates the PDF, follows employer file instructions and distinguishes attachment from submission. No video, lesson or external account is required to export. |
| JA11 | US11 | All | V17/V18 | Complete core tasks with actual keyboard/screen-reader, 320 CSS pixel reflow, 200 percent text enlargement, focus/error/status/contrast/touch/reduced-motion checks. Record tested versions, accommodations and unresolved limits. |
| JA12 | US01/US02/US06/US10 | Whole journey | V01/V03/V08/V10/V16/V17 | Retain stable-version five-person gate: at least four independently complete a truthful usable résumé and separately save, locate and reopen a draft. Record confusion, abandonment, assistance, PowerSkills understanding and next-action comprehension. Severe falsehood, privacy misconception or blocking access defect requires redesign/retest regardless of totals. |


## Data contract acceptance

DC01–DC08 in [DATA_CONTRACT.md](DATA_CONTRACT.md) refine existing V01–V23 coverage for optional/Unicode/partial-date content, strict bounded import, exact-data consent, whole-draft/revised/imported approval, local round trips, stale-operation protection, atomic funded operations and editorial/analytics boundaries. All remain planned and not run. No demographic field, account, cloud persistence or new analytics event is introduced.


## Later-build support-card acceptance

ER01: optional card after S09 file actions and in S12 Where to go, no résumé gate (US01/US10; V01/V16/V17). ER02: only a reviewed active public resource, accurately labeled purpose, account and prototype status; candidate/expired/withdrawn targets do not activate (US10; V15/V16). ER03: no personal payload, referrer, embedding/preconnect or cross-product identifier; original work retained (US08/US10; V07/V20). ER04: keyboard/screen-reader/new-tab/return/zoom/reflow and optional save guidance work (US05/US11; V01/V17/V18). ER05: failed or withdrawn destination is removed without breaking tools; resource clicks prove no assistance, enrollment or employment outcome (US10/OS01; V15/V20/V21/V23). All ER checks are PLANNED / NOT RUN. The later card fits existing resource scope and adds no account, data integration or release dependency.
## Rooted Network acceptance baseline
The current implementation sequence is RN1–RN6 in PHASES.md. These criteria replace earlier guest-only/account-deferral or no-matching scope statements; existing résumé safety and accessibility requirements remain applicable.

| ID | Observable requirement | Checkpoint |
| --- | --- | --- |
| RN-A01 | Guest can prepare manually without account or incarceration disclosure; independent learning/documents do not gate progress | RN1 |
| RN-A02 | All core navigation and actions support keyboard, visible focus, screen reader names/state, narrow mobile reflow and reduced motion | All |
| RN-A03 | PDF requires valid email; cancel retains work; Print/local draft work without email; separate unchecked impact choice No still downloads and retains no address | RN2 |
| RN-A04 | Yes impact choice permits one message; delete afterward or by 90 days; earlier deletion request works; no account/matching/marketing side effects | RN2 |
| RN-A05 | File round trip preserves content; invalid/deep/oversized/unsupported import preserves current work; stale PDF cannot export after edits | RN2 |
| RN-A06 | AI receives exact consented facts only; source-linked whole-résumé acceptance; fact changes invalidate dependents; fabricated claims never export; service failure retains manual path | RN3 |
| RN-A07 | Speak alone requests mic; Stop and status announced; denial/error retains Type; transcript correction/confirmation precede AI; no default audio retention | RN3 |
| RN-A08 | Account/save choices separate; guest content not uploaded before confirmation; cross account access denied; stale cloud edits show conflict; recovery and sign out protect visible content | Candidate account checkpoint: explicit save, server isolation, stale-version rejection and sign-out locally checked; production email/recovery verification remains open |
| RN-A09 | Saved content export/deletion and account deletion follow documented active/backup retention; no sensitive content in logs | Candidate account checkpoint: saved résumé export route, per-item/account deletion locally checked; production email and backup retention verification remain open |
| RN-A10 | Matching defaults No; exact profile preview and separate consent required; only confirmed fields shared; changed scope requires renewed review | RN7 design, later activation gate; not RN5 |
| RN-A11 | Each introduction requires approval; at dispatch recheck consent/profile/partner/job; revoke or suspension blocks pending/new access; partner cannot read private draft | RN7 design, later activation gate; not RN5 |
| RN-A12 | Verified current inventory only; show source/review/expiry and relevant reasons; unavailable jobs/partners removed; empty state promises no fictitious opportunity | RN6 public discovery; RN5 keeps records private |
| RN-A13 | ATS lesson defines Applicant Tracking System, explains employer variation and truthful preparation with no score/pass guarantee; written lesson survives video failure; no mandatory course | RN4 |
| RN-A14 | Intended users can prepare, identify an opportunity, understand sharing and approve/decline introduction; record actual failures and fixes | RN6 browse plus RN7/later introduction activation |

## RN5 partnership foundation and admin portal — planned acceptance

These criteria implement the owner-approved RN5 partnership direction and private admin portal in `RN5_PLAN.md`. Clerk Pro is APPROVED for admin identity, sessions, recovery and MFA; the owner will arrange its subscription. Candidate-support, general-contact and approved-organization retention policies were subsequently approved. The isolated RN5 development schema and restricted roles are applied; local URLs, role isolation, synthetic submissions, and a scheduled cleanup run were verified. Production intake and admin access remain disabled. Founder membership, signed-in end-to-end testing, mandatory instance-wide MFA and unattended cleanup across suspension remain open. TypeScript, lint, build and 18 focused browser checks passed; see `RN5_DEVELOPMENT.md` for limits. Public AI remains disabled.

| ID | Observable requirement and test | Boundary |
| --- | --- | --- |
| RN5-01 | With zero records, public Rooted Network says connections are in development; admin Dashboard, each inquiry category, Organizations, Reviews and Opportunities show real zero counts and useful empty states. No invented partner, job or activity is visible. | RN5 |
| RN5-02 | Public bilingual partnership form accepts exactly the seven approved fields, explains private use and that inquiry is not approval, and creates only a private inquiry. No candidate data, criminal history, IDs or attachments are requested. | RN5 |
| RN5-03 | Approved candidate-support form uses optional name, email when reply requested, required help type/message, optional preferred contact method and six categories; unresolved items get a 30-day review, never automatic deletion, and closed items delete after 90 days. General-contact form uses optional name, conditional email, category/subject and required message, with 12-month meaningful-contact retention. No attachments or cross-category reads; employers never access candidate inquiries. | RN5 |
| RN5-04 | Signed-out, incomplete-MFA, non-admin and revoked-admin requests cannot read or mutate `/admin`, its APIs, or private data, including direct requests. An active managed session plus explicit server-side membership is required on every request. | RN5 |
| RN5-05 | Intake DB role can call only validated submit functions; admin role is restricted to network functions; neither role can read impact or AI content. Direct SELECT/UPDATE/DELETE and cross-category attempts fail. | RN5 |
| RN5-06 | Organization identity, independent confirmation where available, named representative authority, evidence source/date, reviewer, limitations, decision and next-review date are stored privately. Identity verification never automatically approves a partnership or activates the network. | RN5 |
| RN5-07 | Employer verification review is due no later than 90 days after verification; a separate annual partnership relationship review is due while active. Material change or credible complaint can trigger immediate review. Expired, suspended, rejected and withdrawn states cannot qualify for activation. | RN5 |
| RN5-08 | Opportunity record requires genuine opening, duties, compensation, location, requirements, background-check policy, application process and employer contact. Reconfirmation is due within 30 days; stale, withdrawn or expired records cannot qualify for later publication. No RN5 public listing exists. | RN5 |
| RN5-09 | Approve/reject/suspend/withdraw requires an authorized admin and reason. Decision, actor and timestamp are appended atomically to immutable audit history; no message or evidence body is copied there. | RN5 |
| RN5-10 | Inactive/declined partnership inquiries delete 12 months after the last meaningful staff contact; closing an active discussion starts the clock. Reminder or repeat submission cannot extend it. Candidate-support deletion is 90 days after closure, with 30-day unresolved review and no unresolved auto-deletion; general-contact deletion is 12 months after meaningful contact. Closed approved organization retention is 24 months with representative minimization; cleanup health and early deletion must be testable. | RN5 |
| RN5-11 | Public forms reject invalid and oversized payloads, limit repeated/automated use, do not echo private fields, and never allow a public read. Logs, errors and analytics contain no inquiry message or sensitive IDs. | RN5 |
| RN5-12 | Pondroot-designed admin login/recovery, dashboard and forms work by keyboard and screen reader, with visible focus, mobile reflow, Spanish public forms, usable errors and no guest résumé gate. Clerk authenticator enrollment and backup codes work; **Require multi-factor authentication** is enabled and verified: an unenrolled/pending `setup-mfa` session cannot access any private page or API. Lost-device reset requires identity verification, session revocation and new enrollment. Production instance and Pro subscription are checked separately from development or mocks; no production admin access until this passes. | RN5 |

Use synthetic data in automated/device checks. Report mocked and live model evaluation separately. No test is passed merely by writing its criterion. Severe fabricated claims, unauthorized disclosure, consent bypass or inaccessible core task blocks release.

## RN3 whole-résumé redesign acceptance — November 30

WR01: Selected-data consent precedes each generation/regeneration; contact fields never enter normal requests.
WR02: One complete paper and three actions: Looks right — Continue, Edit my résumé, Try different wording. No mandatory item approvals.
WR03: Preserve existing manual content; failed/malformed/stale responses and cancellation cannot overwrite work. Unknown sources reject the response.
WR04: Current pending content is readable in review. Print/PDF of AI content remain unavailable until one whole-version approval. Edits, undo and import require a new whole review.
WR05: Contextual professional/shorter/description/clearer actions preview changes; apply only chosen text and preserve undo.
WR06: English/Spanish, keyboard, 320px reflow, accessible focus/status, manual fallback, local draft compatibility and voice controls remain supported.
WR07: Live release remains gated. Prior failed outputs remain failures. Retain fresh 10-call smoke followed by the original frozen 90-output raw factual/quality evaluation, human review and operational/accessibility gates before activation. No paid calls are authorized by this implementation.
Quality review must score coherent useful drafts from sparse evidence, appropriate professional paraphrases and unnecessary user actions as well as factual accuracy. No arbitrary three-suggestion ceiling. Professional equivalents are acceptable; unsupported concrete claims are not. Existing 1,200 output-token and budget caps are unchanged; truncation fails safely. Larger response limits require separate cost review.
