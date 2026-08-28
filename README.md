# The Insole Lab

## Build & Deploy
1. Run `node generate-pages.js`
2. Run `node generate-sitemap.js`
3. Deploy to Cloudflare Pages: `npx wrangler pages deploy . --project-name theinsolelab --commit-dirty=true`

## Publishing a review
1. Ensure the product has `status: "tested"` in `data/products.json` and measurements are filled.
2. Ensure the review has `status: "published"` and `last_tested: "YYYY-MM-DD"` in `data/reviews.json`.
3. Re-run `node generate-pages.js`. If test data is missing, the build will fail (`assertReviewPublishable`).

## Adding a guide
1. Add an entry to `data/guides.json`. Include real citations with valid URLs and years.
2. Re-run `node generate-pages.js`. The build will fail if citations are missing (`assertGuideCited`).

## Free Companion Tools
- [Plantar Fasciitis Insole Firmness Calculator](https://sadiyaqeen92639572-cloud.github.io/plantar-fasciitis-insole-firmness-calculator/) — enter body weight, arch type, and daily use to get a target arch-support height in mm and a Shore hardness range. Pairs with the measured durometer and arch-height specs in our insole reviews.
