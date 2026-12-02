# RN3 complete résumé review — November 30, 2026

**Historical review checkpoint.** The redesign was subsequently merged and public RN3 activated; the final builder recovery reached production in PR #27 (`7d335c0`). The owner's live acceptance is recorded in [PHASES.md](PHASES.md). The frozen evaluation remains owner-deferred and the independent access/user sessions remain pending. The original branch/status statement below describes November 30 only.

Status: implemented for owner review on `codex/rn3-whole-resume-review`, based on merged `origin/main` c88bfd0. Uncommitted and unpushed. Public AI remains disabled. No paid calls or production changes.

## Delivered behavior

Type or speak a story, choose the exact examples to send, and receive one complete résumé draft. The three result actions are Looks right — Continue, Edit my résumé, and Try different wording. There are no mandatory per-skill or per-bullet approvals. Source examples are available in expandable details.

The version-2 API supports a summary, skills, grouped experience bullets, and supported education/training wording. Every wording cites source IDs; the app attaches current revisions. Existing manual content and contact fields are preserved locally. Generated text does not populate employer/title/date metadata. Empty fields remain empty; existing introduction text is preserved instead of silently replaced.

One approval confirms the displayed complete version. Editing, undo and import reset that approval. Current unapproved content is visible for review but cannot be printed/downloaded through the app. Stale source-dependent wording is excluded. Local file version 1 remains compatible; its internal item review states are updated together rather than through individual controls.

Contextual writing help offers professional, shorter, improved-description and clearer wording. The consent panel shows the selected text and supporting examples. A proposed rewrite stays separate until Use this version; only that item changes. Undo restores content and source evidence. Contact fields have no AI controls.

Professional paraphrasing and modest transferable qualities are encouraged. Source references, schema validation and supplemental known-overstatement checks are safeguards, not proof of semantic truth. Unknown references or malformed/unsupported responses fail as a whole rather than silently dropping parts. The prompt distinguishes paraphrasing, transferable strengths and unsupported concrete factual claims.

## Actual checks

- `npm run typecheck`: passed.
- `npm run lint`: passed; initial hook-like function name and test variable lint errors corrected.
- `npm run build`: passed after final application changes.
- With `PLAYWRIGHT_BASE_URL=http://localhost:3119`, `npx playwright test tests/whole-resume.spec.ts tests/suggestions.spec.ts tests/ai-route.spec.ts tests/ai-draft-route.spec.ts tests/ai-policy.spec.ts tests/files.spec.ts tests/resume.spec.ts tests/language.spec.ts --workers=2`: 69 passed across desktop, emulated mobile and 320px.
- After removing a duplicate continuation action, `npx playwright test tests/whole-resume.spec.ts tests/suggestions.spec.ts tests/ai-draft-route.spec.ts --workers=2`: 39 passed. These overlap the 69; do not add them as unique coverage.
- Axe checks of consent and whole-review surfaces, keyboard consent, focused result heading and reflow passed. English/Spanish generation, manual work preservation, stale response/navigation protection, failed regeneration, contextual rewrite/undo and imported-review requirements passed.
- Initial new-test run: 21 passed / 12 failed due to ambiguous alert/label locators; corrected to scoped alerts and textbox accessible names, then reran successfully.
- Real route code tested with substituted database and provider dependencies: structured success, unknown-source rejection, obvious unsupported credential rejection and contact rejection before provider calls passed. No real database/provider invocation.
- Local synthetic preview at port 3124 completed generation → whole review → enabled file controls on desktop and mobile, with no browser errors or horizontal overflow. Screenshots were visually inspected. The helper's initial development-handshake failure was corrected and reverified.
- `git diff --check`: passed. Environment files and private planning remain unstaged.

## Owner walkthrough without paid calls

Run the normal app on port 3119 with AI disabled. In another terminal run `node scripts/preview-resume-review.cjs`. Open `http://localhost:3124/resume/experience`.

Use this exact synthetic example: `I cleaned hotel rooms and changed linens. I earned my GED.`

Choose Add to my story → Build my résumé with AI → select the example → Continue with these words. Review the complete paper, try Edit my résumé, or use Looks right — Continue. After editing AI content, one new overall review is required before print/download. Spanish sample: `Limpié habitaciones de hotel y cambié las sábanas. Obtuve mi GED.`

This is a fixed synthetic replay, labeled on the result; it does not assess or generate arbitrary user stories. Try different wording exercises the regeneration interaction but returns the same fixture. Voice, contextual AI requests, impact submissions and other external services are deliberately unavailable through this helper. Contextual rewrite behavior was verified separately with browser mocks. The helper binds only to localhost, strips credentials, blocks admin and all other API traffic, and is not a production route or activation mechanism.

## Limits and release work

No fresh live-model outputs, physical microphone session, independent screen-reader or intended-user study were performed in this change. Automated accessibility checks do not replace those sessions. RN3 is not declared public-release complete.

Keep the original raw-model factual safety gate and previous failed evidence. Before paid execution, prepare/freeze a schema-v2 evaluator covering whole drafts and contextual rewrites, fresh holdouts, acceptable professional equivalents, unsupported concrete claims, sparse/nontraditional experience, English/Spanish, usefulness, effort, latency and cost. Review every raw output against predefined facts. Filtering an unsafe response remains a model failure. Retain the original 10-case smoke and 90-output frozen gate, human review and operational activation requirements.

The old three-suggestion evaluator now fails immediately rather than silently executing against an incompatible prompt/schema. Re-enabling evaluation needs a compatible reviewed runner and explicit spending approval. Existing model budget, input and 1,200 output-token limits are unchanged. Truncated responses fail safely; a larger token budget requires a separate maximum-cost review. Provider acceptance of the new structured schema and real-model quality/latency remain unverified until authorized evaluation. No automatic retries or hidden paid validation were added.
