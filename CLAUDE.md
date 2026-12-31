# Midnight FC: Parallel League

Browser soccer game in TypeScript with Vite and Three.js. The folder and package names still say "pixel-pitch", the first name.

## Commands
- `npm run dev`: the game at http://127.0.0.1:5199
- `npm run typecheck`, `npm test`, `npm run e2e` (Playwright, uses installed Chrome). Run all three before a pull request.

## Layout
- `packages/sim/src`: the rules, with no browser code. Everything random goes through `rng.ts`, so the same seed gives the same result. Numbers that shape the feel are in `tuning.ts`.
  - `play.ts` one attack; `match.ts` a match; `career.ts`, `cup.ts`, `club.ts` seasons, cups and the pack club; `squad.ts` players and formations; `bench.ts` tiredness and substitutions; `market.ts` bids and transfers.
  - `rosters.ts` holds the invented squads.
- `apps/client/src`: what you see.
  - `main.ts` joins it together; `render.ts` draws the pitch; `screens.ts` lists the menu pages. A new page also needs a section in `index.html` and its `data-screen` rule in `style.css`.
  - 3D: `athlete.ts` players, `celebrate3d.ts` and `showpieces.ts` celebrations, `replay3d.ts` replays, `stadium3d.ts`, `town3d.ts`, `marks.ts` and `grounds.ts` stadiums and cities.
- `docs/superpowers/plans/2026-12-22-full-roadmap.md`: what is built and what is next.

## Decisions to keep unless the owners change them
- Attacks run until the ball is lost; there are no downs. A season is ten matches, then a cup.
- Matches keep the pixel style. Cutscenes, celebrations and replays are 3D.
- The pass ring is at most 3.5 m, or passing gets too easy.
- Celebrations are varied and do not repeat; plain knee slides and jumping are out.
- The Subs button stays in the top left for the whole match.
- Every skip button says what it skips.
- Clubs, players, leagues and stadiums are invented. Never add real ones, player photos or club badges.

## Care
- Saves live in the browser's local storage. Old saves must still load: check with `parseCareer` and `parseClub` when changing what is saved.
- Never commit secrets or `.env` files. Validate anything read from storage or the network.
