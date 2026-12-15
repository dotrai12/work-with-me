# Work With Me

A single-page web app where someone answers 62 short questions across 11 game-style levels and gets a one-page "how to work with me" guide. They can download it as a PDF or PNG, copy it as Markdown or plain text, or share it as a link. No account and no backend: answers stay in the browser, and a share link carries the visible answers inside the URL fragment.

Built with Vite, React, TypeScript and Tailwind. It deploys as a static site to Vercel, Netlify or any static host.

**Live app:** https://dotrai12.github.io/work-with-me/. Every push to `main` runs the tests, builds the site and publishes it to GitHub Pages (`.github/workflows/deploy-pages.yml`). One-time setup: repository **Settings → Pages → Source: GitHub Actions**.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # scoring unit tests
npm run build        # type-check and build to dist/
npm run check-links  # check every reference link resolves (needs internet)
```

## Where things live

| What | File |
| --- | --- |
| All questions, options, icons and weights | `src/config/questions.ts` |
| The 18 dimensions, band labels, tips and level-complete lines | `src/config/dimensions.ts` |
| Levels (fun names, icons, "why we ask", research text) | `src/config/levels.ts` |
| Reference list | `src/config/references.ts` |
| Trait scoring, bands, top tips, one-line work style | `src/lib/scoring.ts` |
| Tags (chips such as "Reply time") | `src/lib/tags.ts` |
| Work days and working hours from "About you" (options, block checks, profile wording) | `src/lib/schedule.ts` |
| XP and badges (kept separate from scoring) | `src/lib/xp.ts` |
| Profile model used by the page and the text exports | `src/lib/profile.ts` |
| Local storage, share-link encoding | `src/lib/state.ts` |
| PDF fit, PNG, clipboard | `src/lib/exporting.ts` |
| Markdown and plain-text export | `src/lib/exportText.ts` |
| Theme colours, print stylesheet, compact one-page layout | `src/index.css` |

To change wording or weights, edit the config files; components read them generically.

## Work days and working hours

"About you" asks which days someone works (Mon–Fri picked to start, or "My days change week to week" with a note), then how their workday looks: one block (start, then finish), split shifts (up to three blocks, the same every working day or set per group of days such as Mon–Thu and Sat), or hours that vary (in their own words). Split shifts and varying hours are followed by "When is it OK to message you outside these hours?". Blocks may run past midnight; overlapping blocks and blocks that finish when they start are refused. None of this is scored. The profile header shows "Works Mon, Tue, Thu, Fri, Sat" (with a tag such as "4-day week" under five days), the hours with the time-zone abbreviation, e.g. "9 AM – 1 PM, 6 PM – 9 PM (IST)", and "Outside my hours".

## How scoring works

- Each scored answer gives an item score from −2 (pole A) to +2 (pole B). Sliders score −2, −1, 0, +1, +2 left to right. Pick-one and this-or-that options carry their weights in `questions.ts`; reverse-keyed items are already flipped.
- Dimension score = 50 + 25 × average item score, rounded. Skipped and text-only answers are left out.
- Bands: 0–34 pole A, 35–65 middle, 66–100 pole B. AGENCY's three bands are Clear Direction, Talk It Through and Run With It.
- Top 5 tips: the dimensions furthest from 50 outside the middle band. Ties prefer a section not already used. If fewer than five qualify, the list is filled from the focus-time, urgent-contact and reply-time tags. Hidden cards never feed tips.
- If a dimension has no scored answers but the person wrote their own words on a question that feeds it, the card shows those words in place of the bar.
- XP (10 per answer, +5 for "Write my own", +25 and a badge per level, plus an "All levels cleared" badge) never depends on which option is picked and never appears on the profile.

## Privacy and sharing

- Answers are saved in `localStorage` on the device only.
- A share link is `#p=` plus the answers compressed with lz-string. Only cards the person left visible are included. The stress and support card is hidden by default.
- "Edit a copy" on a shared link loads those answers into the questionnaire.

## One-page output

Printing and the PNG export switch to a compact three-column layout. Before printing, the page is measured at the printable width shared by A4 and US Letter (10 mm margins) and scaled with CSS `zoom` so it always fits one page. A typical full profile prints at about 88% scale. In headless Chrome, a profile with every "Write my own" box filled to 280 characters and a very long name still printed on one page, though at a much smaller scale.

## Not built yet

- Team view (v2): paste several share links and compare a team on each dimension.
- Optional "polish my summary" LLM button (must stay off by default and never change free text).
