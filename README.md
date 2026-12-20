# FreshScan

A web application for preliminary freshness screening of fish, shrimp, squid and shellfish. Users photograph the product and complete a short checklist on smell and texture. The application returns one of four outcomes: not recommended for consumption, use caution, inconclusive, or no preliminary warning signs.

The interface is in Thai.

## Limitations

- FreshScan is a screening tool. It is not a laboratory result and does not certify that food is safe.
- A photograph cannot indicate smell, texture, pathogens, histamine or formalin.
- Image measures (brightness, sharpness, proportion of dark and yellow-brown areas) have not been validated against expert-graded images. They are used only to suggest a recheck and never to confirm freshness.
- Some checklist items for shrimp and squid have not been reviewed by a domain expert.
- Images are processed in the browser and are not uploaded. Fonts are loaded from Google Fonts.

Assessment rules are in `src/lib/assessment.ts`, with tests in `src/lib/assessment.test.ts`.

## Development

```
npm install
npm run dev
npm test
npm run build
```

Stack: TanStack Start, React 19, Tailwind CSS v4. Deployment to Vercel is configured in `vite.config.ts`.

## References

- [US FDA: Selecting and Serving Fresh and Frozen Seafood Safely](https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-fresh-and-frozen-seafood-safely)
- [FAO: Fish and Fishery Products](https://www.fao.org/4/v7180e/V7180E09.htm)
