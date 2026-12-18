# The Daily Collection

A daily museum-object puzzle experience powered by The Metropolitan Museum of Art Open Access API. The existing visual direction and Living Archive Labs logo placement are retained.

## Run locally

```bash
npm install
npm run dev
```

## Generate a month

The app loads one reviewed file, `public/puzzles/YYYY-MM-DD.json`. It does not call the Met API. Generate puzzles in a trusted build environment, inspect the review output, then publish only approved dates. Pass a single date when you only need that day.

```bash
npm run generate:month -- 2027-01
npm run generate:month -- 2027-01-04
```

This writes one JSON file per date and an index under `review/2027-01/`. Review each date's content and the `reviewQueue` before publishing. Dates with missing parts, validation errors, or cultural-review flags must not be published.

Create an approval manifest after review, for example:

```json
{ "dates": ["2027-01-01", "2027-01-02"] }
```

Then publish approved dates:

```bash
npm run generate:month -- 2027-01 --publish --approved=review/2027-01/approved.json
```

Published files are written to `public/puzzles/YYYY-MM-DD.json`. Deploy those files with the frontend. The browser loads only these reviewed files or a locally cached copy; it does not generate puzzles from live API responses.

## Editorial workflow

- Hard exclusions are configured in `src/data.js` (`BLOCKED_IDS`, `BLOCKED_TERMS`).
- Potentially sensitive or culturally contextual material is flagged through `REVIEW_TERMS`; these flags require human review and are not a substitute for consultation with source communities or museum policy.
- Add known unsuitable object IDs to `BLOCKED_IDS`.
- Do not publish a day with any `reviewQueue` entries or validation errors.
- The monthly generator validates required puzzle parts, public-domain status, image availability, duplicate object IDs, and chronology spacing.

## Notes

Progress and the 120 most recent played dates are stored locally in the visitor's browser. There is no account system or cross-device synchronization. Share cards are generated client-side as PNGs where supported; text sharing remains the fallback.

## Branding asset

The existing footer continues to reference `/living-archive-labs-logo.png`. Place your original, unchanged Living Archive Labs logo at `public/living-archive-labs-logo.png` before deployment. The logo image itself was not included among the code files available for this implementation, so it has not been recreated or altered.

## Scope

This implementation remains on The Met as its object-data provider. Multi-museum provider adapters and account-based cross-device synchronization are not included; those require additional provider-specific licensing/metadata decisions and a backend identity layer.
