<p align="center"><img src="public/brand/pondroot-wordmark.png" alt="Pondroot" width="320"></p>

# Pondroot

**A trusted bridge between overlooked talent and real employment opportunities.** [Open the live application](https://capstone-pondroot.vercel.app/).

## What it does

- Helps you describe work, learning, and everyday experience in your own words, by typing or speaking.
- Suggests Power Skills and Work Skills, explains each suggestion, and lets you choose what to keep.
- Offers professional résumé wording linked to your examples, which you review and can edit, print, or download as a PDF.
- Lets you keep an editable draft in your browser or download a copy. An optional account lets you choose what to save online.
- Explains job applications, work documents, and interview preparation in English and Spanish.
- Shows an honest empty state in Rooted Network until real openings have been reviewed. Pondroot does not promise a job or interview.

**Who it's for:** People returning to work, especially justice-impacted adults, and anyone with limited work history or unfamiliarity with résumé and online hiring tools. No account is needed to begin.

## Try it

[Open Pondroot](https://capstone-pondroot.vercel.app/) and start with your strengths or write your résumé directly.

## Run it locally

Use Node.js 24.18.0 and npm 11.16.0. Run `npm ci`, `npx playwright install chromium`, then `npm run dev`. Core guest résumé and file tools need no service credentials. Optional integrations use private variables described in [.env.example](.env.example); never commit a real `.env` file.

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

[![Pondroot homepage](docs/images/home.png)](https://capstone-pondroot.vercel.app/)

The image was captured from the local development homepage with `node scripts/capture-home.mjs` at desktop width.

**TODO:** Add a short demo GIF after owner review of its content and privacy.

## Why Pondroot exists

People returning to work may have useful experience that a conventional résumé misses. Gaps in paid work, unfamiliar application tools, and uncertainty about how to describe practical responsibilities can hide what a person can do. Pondroot helps people turn that experience into recognized skills, prepare for applications, and take informed next steps toward employment. A résumé is one part of that journey, not the endpoint.

The intended connection is between a person seeking work and a real employer willing to consider their skills. Job seekers choose what they share. Employers should see a clearer, permission-based account of confirmed skills. Pondroot will not present employers, partnerships, or openings as available before they are verified.

## Demo slides

![Rebuilding your life after incarceration: from paper applications to online hiring, including finding real openings, uploading documents, and navigating automated screening.](docs/images/demo/job-search-pathway.png)

![Meet Shanelle: she needs work after coming home and wants help describing her kitchen experience on a résumé. A 2018 Prison Policy Initiative report found that more than one in four formerly incarcerated people were unemployed.](docs/images/demo/meet-shanelle.png)

## Features and technology

| Experience available today | How it works |
| --- | --- |
| Strengths discovery | People type or speak naturally. DiscoverSkills suggests Power Skills and Work Skills with explanations; the person confirms what fits. |
| Résumé creation | A guided editor combines the person's words with optional Claude Sonnet writing help. Suggestions link to supplied facts and are checked for source links and obvious overstatements; the person must review and edit what to keep. These checks do not guarantee factual accuracy. |
| Practical files | A live preview, print view, browser-generated PDF, and editable draft download support real applications. Guest work is kept in this browser for up to 24 hours unless cleared, with a choice to restore it on return. |
| Preparation | English and Spanish guidance covers online applications, résumé wording, work documents, and written interview practice. |
| Optional account | Better Auth supports candidate accounts and explicit online saving in a personal dashboard. Guest exploration remains open. |
| Opportunity discovery | Rooted Network has a public, honest empty state while verified opportunities are being prepared. |

Pondroot is built with **Next.js 16, React 19, TypeScript, CSS, Zod, and pdf-lib**. **Claude Sonnet** supports résumé wording, **Deepgram** supports voice transcription, and **Neon Postgres** supports restricted server-side operations and explicit candidate saving. Candidate accounts use **Better Auth**; the separate administrator foundation uses **Clerk** and remains gated. Tests use **Playwright** and **axe-core**. AI and voice run through server routes with privacy checks, rate limits, and budget controls; neither a normal résumé file nor contact fields are sent in a standard AI writing request. AI wording is linked to selected facts, screened for some obvious overstatements, and presented for the person's review; those checks are not proof of truth.

Production data is separated by purpose: the `capstone-pondroot` Neon project holds AI budget records and the Rooted Network schema; the `pondroot-candidate-accounts` project holds candidate accounts and explicitly saved work. The `pondroot-rn5-dev` project is for development only. See [production database architecture](docs/PRODUCTION_DATABASES.md) for connection roles and activation status.

## Release direction

The first release is intended to help people **prepare and connect**: discover strengths, confirm facts, build a truthful résumé, learn about hiring, and choose whether to save their work. A small Rooted Network pilot with verified partners, profile-sharing consent, and user-approved introductions is the next connection milestone. Those partner and introduction capabilities are **not live**, and résumé completion is not treated as an employment outcome.

Pondroot was founded, authored, and created by its product owner as a capstone project for the **Next Chapter AI Augmented Builders Apprenticeship**.

For detailed phase status, privacy and security architecture, known limits, and project documents, see the [roadmap and project details](docs/ROADMAP.md).

My Space dashboard enhancements and manual application tracking are live through PR #46. The owner confirmed that saved résumés load and tracked applications persist after refreshing. [Employment profile and consent preparation](docs/RN7.md) is in local review; employer sharing and introductions are not active.
