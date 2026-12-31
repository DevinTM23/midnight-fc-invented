# Retro soccer game with online friend matches (working title: "Pixel Pitch")

## Context

Retro Bowl only does football, and its multiplayer is pass-the-device. You want the same game for soccer, playable online with your friends, with a cup whose format you can change. Nothing exists locally, so this is a new project.

**You decided**
- Same exact format as current Retro Bowl, but soccer.
- Friend matches are live: one attacks while the other watches, then swap. The computer defends.
- The editable part of the cup is the **tournament format**.

**My calls (change any of them)**
- Browser game for phone and laptop. Friends join by link, with no app store and no passwords.
- Original name, art, teams and players. No Retro Bowl assets, code, or real club/player names.
- New standalone repo at `~/code/pixel-pitch`, on personal accounts, separate from work projects.

**Not in scope:** controlling defenders, free-flowing FIFA-style play, matchmaking with strangers, chat, in-app purchases, native apps.

**It has failed if** it feels like a menu game with a weak pitch, or if joining a friend takes more than opening a link and typing a name.

## How Retro Bowl maps to soccer

| Retro Bowl | Here |
|---|---|
| You play offense only | You play attacks only; solo opponents' attacks are simulated as text |
| Drag back to aim, release to throw | Same gesture to pass, cross or shoot; time slows while aiming |
| Swipe to juke/dive with the runner | Swipe to dodge or sprint with the dribbler |
| 4 downs to gain 10 yards | 4 phases to reach the next pitch marker. A tackle uses a phase and restarts from that spot; reaching the marker resets to 4 |
| Interception / turnover on downs | Interception, save, or running out of phases |
| Touchdown / field goal | Goal in open play / free kick or long shot with a timing meter |
| Extra point | Dropped (no soccer equivalent) |
| Quarters, overtime | Two short halves; cup ties go to extra time, then penalties |
| QB, RB, WR, TE, OL, DL, LB, DB, K | Playmaker, winger, striker, full-back, midfielder, centre-back, keeper, set-piece taker |

**Management layer to match:** limited star roster with ratings, XP, age, contracts and salary cap; morale and condition; injuries; draft, trades and free agents; attack and defense coaches; stadium, training and rehab facilities; coaching credits (earned only); fan support; press and player dilemmas; weather; difficulty levels; 32-team league, 17-match season, playoffs and final; team editor (name, kit, badge); exhibition mode; season history and records.

My web search did not confirm every item above for the *online* version. Milestone 0 checks each one by playing the official browser version, and that checklist becomes the definition of "same capabilities".

## The cup

A cup is a saved set of rules, used both in solo careers and with friends.
- **Default:** Retro Bowl-style single-elimination playoffs.
- **Editable:** 4, 8, 16 or 32 teams; straight knockout or groups then knockout; one or two legs; half length; extra time and/or penalties; random or seeded draw; which friends are in it. Computer teams fill empty spots.
- Rules lock when the cup starts. In a solo career, changes apply from the next season.
- Friend cups last across days: friends play each tie when both are online. The host can have an overdue tie simulated.
- Friends bring their career team or pick a stock team. "Even ratings" is on by default so a long career isn't an automatic win.

## Friend match flow

1. Host taps **Play a friend** and gets a link and a short room code.
2. Friend opens it, types a name, picks a team; both tap Ready.
3. Coin toss. The attacker plays, the friend watches live with quick emoji reactions, then they swap.
4. If someone drops, the match pauses for 60 seconds. After that the other player can keep waiting or let the computer finish the absent side.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **A. Web app + one small game server (picked)** | One thing to deploy; the server decides results; handles live matches and multi-day cups |
| B. Web app + Supabase Realtime, no game server | Less to run, but players' browsers decide the score, so results can disagree or be faked |
| C. Game engine (Godot/Unity) exported to web | Better editor tools, but heavier downloads, weaker on phone browsers, and awkward for the many menu screens |

## Technical design

TypeScript throughout, npm workspaces:

- `packages/sim`: pure game rules with no browser or network code. Key files: `match.ts` (clock, phases, turnovers), `play.ts` (ball, runners, computer defense), `possession.ts` (text-simulated attacks), `career.ts`, `cup.ts` (brackets, groups, tiebreakers), `rng.ts` (seeded).
- `packages/protocol`: message types and zod validation shared by client and server.
- `apps/client`: Vite; Canvas 2D for the pitch, React for menus; low-resolution pixel art scaled by whole numbers; installable as a home-screen web app.
- `apps/server`: Node, Fastify and `ws`; serves the client and runs rooms; Postgres for players, saves and cups.

**Live sync:** the simulation runs at a fixed 60 ticks per second from a seed plus the attacker's inputs (`tick`, `action`, `vector`). The attacker's device runs it instantly, so there is no control lag. The server replays the same inputs and its result is the one that counts. The watcher replays them about 200 ms behind. For identical results on every device, `sim` avoids `Math.random` and built-in trig functions, and each play ends with a checksum; on a mismatch, clients load the server's state.

**Saves:** cached on the device and backed up to the server, versioned with migrations. The schema version ships with the first save.

## Security

- **Identity:** random token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie, hashed in the database, 90-day rolling expiry. A one-time recovery code moves a career to a new device.
- **Rooms:** unguessable link tokens; short codes expire and guesses are rate limited.
- **Input:** every message is schema-checked, size-capped and rate limited. The server checks whose turn it is and that ticks arrive at a plausible pace. The WebSocket `Origin` must be on an allowlist.
- **Data:** parameterized queries only; names length-limited and rendered as text; generic errors to clients.
- **Secrets:** `DATABASE_URL` only in the environment; `.env*`, `*.pem`, `*.key`, `*.p12` ignored from the first commit; `.env.example` uses placeholders. The dev server binds to localhost.
- **Accepted risk:** solo careers run on the player's device, so a determined friend could edit their own team. Even ratings limits the effect.

## Build order

Each milestone ends with something you can play.

0. **Parity checklist:** play the official browser version and record each feature and its feel in `docs/parity.md`.
1. **The pitch:** one attack with aiming, dribbling, computer defense, shooting and goals, using placeholder art. **You play it and we tune it before continuing**, because everything depends on this feeling good.
2. **Full solo match:** halves, phases, simulated opponent attacks, set pieces, weather, difficulty, extra time, penalties.
3. **Live friend match:** links, rooms, watching, swapping, reconnecting. Comes before management because it is the main new feature and the riskiest.
4. **Career:** roster, season, playoffs, draft, trades, coaches, facilities, credits, morale, dilemmas, saves.
5. **Cup editor:** solo cups, then multi-day friend cups.
6. **Finish:** final pixel art, sound, team editor, records, accessibility (keyboard controls, reduced motion, color-blind-safe kits).
7. **Deploy:** one Railway service plus Postgres on a personal account. I will ask before creating anything online or anything that costs money.

After approval, the first steps are to save this design in the repo and write the detailed task plan for milestones 0 and 1.

## Verification

- **Rules (Vitest, tests written first):** phases, clock, turnovers, salary cap, and every cup size and format, including tiebreakers and uneven group results.
- **Same result everywhere:** replay recorded inputs in Node, Chromium, WebKit and Firefox and compare checksums.
- **Balance:** simulate thousands of matches and seasons; check that scorelines look like soccer and stronger teams win more often, but not always.
- **Multiplayer (Playwright, two browsers):** join by link, play a full match, swap turns, drop and rejoin mid-attack, and confirm both screens show the same score. Repeat with 300 ms of added delay.
- **Abuse checks:** out-of-turn, oversized, malformed and too-fast messages are rejected without crashing the room.
- **Real devices:** an iPhone and a laptop play each other, first locally and then on the deployed link.
- **Parity:** every line in `docs/parity.md` is done or explicitly dropped with your agreement.
