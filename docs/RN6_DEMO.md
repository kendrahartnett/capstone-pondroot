# RN6 fictional opportunity demo

The Room Attendant example is **fictional**. It is a code fixture for reviewing Pondroot's browse and detail experience. It is not a job, employer partnership, application, or verification record. No fixture data is inserted into Neon.

## Where it appears

- Vercel Preview (`VERCEL_ENV=preview`): the demo listing appears automatically. It is labeled on browse and detail pages. The application URL is absent and the detail page says no application is possible.
- Local development: open `/opportunities?demo=1`. The detail link retains the demo parameter.
- Vercel Production and a local production build: the demo query is ignored. The honest zero-opportunity state remains unless the separate real-listing publication gate is completed and enabled.

The demo dates are simulated and are not shown as real review or expiry dates. English and Spanish demo copy is supplied directly; it is not translated from private employer records. No candidate information is collected or shared by the demo.

## Review and tests

1. Visit browse, read the fictional label, then open the detail. Confirm there is no application link or employer contact.
2. Switch to Spanish on browse and detail. Check the same fictional warning and no application action.
3. In local development, `/opportunities?demo=withdrawn` and `/opportunities?demo=expired` simulate a withdrawn or past-expiry fixture. The browse page is empty and its detail URL returns 404.
4. Check a production-mode build with `/opportunities?demo=1`: it must remain empty, and the demo detail must return 404.

The fixture validates demo UI behavior. It does **not** validate real RN5 publication, employer verification, database role permissions, or operational withdrawal. Those remain RN6 completion work before real opportunity publication.
