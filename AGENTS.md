# FreshScan developer guide

Thai-language seafood screening site. A photo can only raise concerns; it must never certify food as safe. Keep that rule when changing `src/lib/assessment.ts`.

- `src/lib/assessment.ts`: checklists and verdict rules (tested with `npm test`)
- `src/lib/imageFeatures.ts`, `src/lib/imageResize.ts`, `src/lib/quality.ts`: in-browser pixel measures and downscaling
- `src/routes/`: file-based routes (`/`, `/analyze`, `/guide`, `/about`; `/species` and `/dataset` redirect)
- `src/components/site/SiteLayout.tsx`: shared page shell
- `src/styles.css`: design tokens and component styles (light and dark by system setting)
- Commands: `npm run dev`, `npm test`, `npm run build`, `npx eslint src`
