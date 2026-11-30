## Regional pricing
- Keep display prices country-based, independently of the selected language, and revalidate cached countries against IP on each visit; this keeps copy aligned with the existing country-based payment flow.
- Run `bun test tests/regional-pricing.test.ts` for regional price changes; these tests cover the configured market amounts without changing backend behavior.- Create PaymentIntents through the Lovable Cloud `create-payment-intent` function (same Stripe account, has regional price IDs); gift pages, verification and webhook stay in the original project.
