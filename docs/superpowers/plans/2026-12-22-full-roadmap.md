# Pixel Pitch: plan to build everything

## Status and changes (2026-12-22, latest first)

- **Phases removed.** No four tries and no yellow line. An attack runs until a goal, a loss of the ball, or it goes out. Corners and throw-ins keep the attack alive.
- **Built:** credits animation (Created by Devin and Sean), saved players, up to 8 saved teams each, team picker, home screen, scoreboard, full matches, watching the defense, offsides, corners, throw-ins, penalties, practice drills, 10-match seasons, Champions League, Europa League, MLS Cup, World Cup, own tournaments.
- **Built since:** new name (Midnight FC), 3D opening (bicycle kick, knee slide, shattering "Created by Sean and Devin"), stadium menus and logo, bicycle kicks (B), real December 2026 squads, names on the pitch, coins, scouting, training, choosing the eleven.
- **Also built:** pace from measured top speeds, skin tones and look editor, player cards with nationality flags for every team, held and rapid side-steps, a style chooser at /styles.html, a pack-ripping preview at /packs.html.
- **Pack club built:** separate mode with its own coins. 14 weak starter cards, Bronze/Silver/Gold packs of three with shown odds, duplicates sold automatically, rare wonderkids, hidden gems, ten divisions of five matches.
- **Signature moves (M):** eight, matched by hand to what about 170 real players are known for.
- **Portraits:** hair and beards set by hand for well-known players; plain defaults for the rest, all editable.
- **Stadiums:** all 208 teams open with the 8-second journey (Earth from space, the city and its landmark, then the ground). Twelve are hand-made in `stadiums.ts`; the rest are one line each in `grounds.ts` (real name, city, coordinates, capacity), built from shared roof styles, town looks and about 80 landmarks in `marks.ts`. Milan and Inter share San Siro; Lazio, Roma and Italy share the Olimpico; Canada uses Toronto's ground.
- **Posts:** solid wherever the ball visibly touches them, livelier rebounds, some go in off the inside, and the frame rattles.
- **Parries by your own keeper:** your defense wins 75% of them.
- **Goal celebrations:** dealt from a shuffled deck kept on the device, so none comes round again until the rest have been seen. Three in five are showpieces with props (`showpieces.ts`: rocket, throne, DJ, surfing, magic, fishing, dunk, lightning, bobsled, rock band, statue, bullet time, UFO, freeze, fireworks, motorbike); the others are smaller moves or whole-team ones. A trademark such as Haaland's shows about once in 15 goals. Plain knee slides and jumping are out.
- **Fouls and handballs:** by defenders, on either side. A free kick outside the box (with a wall, and shots that bend round it) or a penalty inside it. No cards yet.
- **Formation and substitutions:** six formations, each with a trade-off. Players tire during a match; five substitutions, which last for that match only.
- **Transfers:** season clubs can buy any club player for coins, players or both (`market.ts`, `transfers.ts`). Players you give up join the other club. Not for countries or the pack club.
- **Two players:** on one device, taking turns to attack. Online play by code is still to come and needs a server.
- **Instant replay (3D):** `tape.ts` records each attack; after a goal by either side it plays again from the side, in a slow close-up of the strike, then from behind the net. "Watch replay" shows any other attack again. Can be switched off in settings.
- **Real faces on squad cards:** freely licensed photos from Wikimedia Commons, loaded from there, with a credit on each player's card. Drawn portraits remain for scouted youngsters, players with no free photo, and anyone whose look you change. Rebuild with `tools/photos.mjs` then `tools/photo-crops.mjs`. Real likenesses, like real names, need replacing before any public release.
- **Decided against (2026-12-23):** voxel matches for now; loans. (Transfers and swaps were added later the same day.) Other clubs sometimes bid for a player, paying more for more skill, superstars included.
- **Coins:** 5 for a win, plus extra for strong opponents, beating better teams, higher difficulty, knockout wins (4), finals (15) and league titles (40). 3 for a draw, 1 for a loss. Earned by playing only; nothing is sold for real money.
- **Real player names** are now in, at the owner's request, for private play. They and the club names need replacing before any public or paid release.
- **Still to do from Retro Bowl:** transfers and draft, contracts and salary cap, morale, condition and injuries, coaches, facilities, fan support, press dilemmas, hall of fame, weather, free kicks, sound.
- **Order now:** rest of the front office, then two-player. Earlier note: roster and front office next, then two-player with a code, then everything else.
- **Two-player** will always be a button on the home screen and always optional.
- **Season:** 10 league matches. Champions League and Europa League use 4 opening matches, then one-match knockouts. Countries play 10 qualifiers.
- **Goal:** match every feature in `docs/parity.md`, using Retro Bowl as the guide.
- **Our choice, not confirmed fact:** the Europa League field (next-strongest clubs), and the Conference League is left out.

Replaces the build order in the design doc. Everything else in that doc still applies unless changed below.

## What you asked for

- A home screen in Retro Bowl's format and style.
- Pick your team at the start: a club from a real league, or a country. FC 27 is the reference for which teams exist.
- Play a season like Retro Bowl, then the tournament that goes with it: Champions League and similar for clubs, World Cup for countries.
- Make your own tournament.
- Watch your team defend. A proper scoreboard.
- Two players on different devices, joined by a code.
- Later: roster, front office, credits, morale and the rest of Retro Bowl.

## Already working

Pitch, pull-back aiming, short passes, magnet, dodging, keeper, posts and rebounds, settings, login, how to play.
Rules written and tested but not on screen yet: full matches with halves, extra time and penalties; computer attacks; tournaments of 4 to 32 teams, knockout or groups.

## The start of the game

Login -> How to play -> **Pick your team** (first time only) -> Home

Pick your team: `Clubs | Countries` -> league -> team, showing attack, defense and keeper stars.

## Home screen

```
+--------------------------------------------------------------------+
| 12 credits      * * *   PIXEL PITCH   * * *              Season 1  |
+--------------------------------------------------------------------+
|   WEEK 6            WEEK 7            WEEK 8            WEEK 9      |
|  at Everton       vs Fulham         at Chelsea        vs Leeds     |
| ----O----------------(@)---------------O-----------------O-------- |
|   W 2-1             NEXT                                           |
+-------------------------------+------------------------------------+
|  PREMIER LEAGUE      P    PTS |   [kit]  ARSENAL                   |
|  1 Liverpool         6     15 |   MORALE    ATTACK     DEFENSE     |
|  2 Arsenal           6     13 |    72%      ****        ***        |
|  3 Aston Villa       6     12 |                                    |
+-------------------------------+------------------------------------+
| [Settings] [Front office] [Roster] [Tournaments] [2 player] [PLAY] |
+--------------------------------------------------------------------+
```

Same arrangement as Retro Bowl (schedule strip, table left, ratings right, buttons along the bottom), drawn with our own art, colors and font. Credits, morale, front office and roster appear in stage 4; until then those spots are left out rather than shown as dead buttons.

## Teams

**First set, taken from the FC 27 lists:** Premier League (20), LaLiga (20), Serie A (20), Bundesliga (18), Ligue 1 (18), MLS (30). Later: Liga MX, Saudi Pro League, Eredivisie, Liga Portugal, Super Lig, Argentina and the rest of FC 27's roughly 30 men's leagues.

**Countries:** the 48 teams from the 2026 World Cup. FC 27 itself has only 51 national teams and leaves out some that qualified, so the real World Cup list is the better source.

**What we use and don't use:** real team names as plain text and simple color kits. No badges, no copied kit designs, no real player names or faces, no FC 27 ratings (our own strength tiers instead). This is fine for playing with friends. Team and competition names are still trademarks, so before any public release they would need swapping. All names live in one data file to make that a single change.

## Seasons and tournaments

| You play as | Season | Then |
|---|---|---|
| European club | Each league opponent once (17 or 19 matches) | Champions League, Europa League or Conference League, depending on where you finish |
| MLS club | A 17-match schedule | MLS Cup playoffs |
| Other leagues (later) | Each opponent once | Their continental cup |
| Country | 8 qualifying matches | World Cup |

Real qualification is for the *next* season. Ours follows Retro Bowl: finish high enough and you go straight in.

**Champions League:** 36 teams, 8 league-phase matches, two opponents from each of four pots, one home and one away. Top 8 go to the round of 16, 9th to 24th to a play-off round, the rest are out. Knockout ties are one match, not two, to keep the pace up.
**World Cup:** 48 teams, 12 groups of 4. Top two plus the eight best third-placed teams reach the round of 32, then knockouts to the final. Ties in a group are broken by head-to-head, then goal difference, then goals.
**Season length setting:** Full as above, or Short (10 league matches, 4 Champions League matches).
**Your own tournament:** name, 4 to 32 teams, knockout or groups, seeded or random draw, half length, extra time, and which teams are in it. Mix clubs and countries freely.

## Build stages

### Stage 1: Home, full matches, scoreboard
- Home screen and team picker, starting with the Premier League and 48 countries.
- Scoreboard: both teams with colors, score, half and clock, phase, who has the ball, penalty count.
- When they attack, you watch it live. The pitch flips so they attack the other way. Skip and 2x speed buttons.
- Your own tournament, using the engine that is already tested.
- Saved on your device between matches. Closing mid-match restarts that match.
- **Done when:** you can pick a team, create a tournament, and play it to the final on a laptop and a phone.

### Stage 2: Seasons, Champions League, World Cup
- The other five leagues, plus clubs from elsewhere that are in this season's Champions League.
- Season schedule and tables; Champions League and World Cup exactly as above; trophy cabinet.
- Check first: World Cup groups E to L, and the Europa and Conference League formats. I could not confirm those from the sources I read.
- **Done when:** a season runs from first match to trophy for a club and for a country, tested by simulating hundreds of seasons.

### Stage 3: Two players with a code
- One player taps **2 player** and gets a 6-letter code or a link. The other enters it on their own device. Both pick a team and play.
- As agreed: you attack while they watch live, then swap. The computer defends.
- The host sets half length, magnet, aiming speed and keeper level for both. Each player keeps their own sensitivity.
- If someone disconnects, the match waits 60 seconds.
- Later in this stage: a shared tournament with several friends.
- **Done when:** a phone on mobile data and a laptop on wifi finish a match with the same score on both.

### Stage 4: Roster and front office
- Star players with ratings, age, contracts, morale, condition and injuries, under a salary cap.
- Credits earned from wins and fan support (3, 2 or 1). Spend them on stadium, training, rehab, coaches and players.
- Draft, trades, free agents, press dilemmas, hall of fame, records.
- Countries pick a squad instead of drafting and trading.
- **Done when:** ten seasons in a row stay fun and balanced.

### Stage 5: Everything else
- Remaining leagues and cups, weather, free kicks, difficulty levels, sound, final art, team editor, install to home screen, full accessibility pass.

## Is two-player complicated?

For you and your friends, no: type a code and play. Behind it, yes, it is the one part that cannot run only in the browser. It needs a small online server that both devices connect to.

- **You need:** a hosting account under your own name, not work. Railway's entry plan is listed at $5 a month and includes $5 of usage; anything beyond that costs extra. I will confirm the price and ask you before creating or paying for anything.
- **You don't need:** passwords, an app store, or accounts for your friends.
- **Already done to prepare:** the game replays identically from the same inputs, so devices send only a few taps and drags, and the server checks the score.
- **Security:** codes expire and guesses are limited, messages are checked, the server decides results, no secrets in the code.

## Checks at every stage

Rules tests, browser tests at laptop and phone sizes, balance simulations, and a hands-on try by you before the next stage starts. Stage 3 adds two-browser matches with added delay and dropped connections.

## Sources

- FC 27 teams: https://fifauteam.com/fc-27-leagues-clubs-national-teams/ and https://futfc.gg/fc-teams/ (fan sites, not EA; they disagree on a few clubs)
- Champions League: https://www.si.com/soccer/2026-27-champions-league-draw-confirmed-league-phase-pots and uefa.com
- World Cup: https://en.wikipedia.org/wiki/2026_FIFA_World_Cup
- Retro Bowl: https://poki.com/en/g/retro-bowl and the home screen seen on 2026-12-22
- Hosting: https://docs.railway.com/pricing/plans
