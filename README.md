# Stacked Bag

Golf, but you play it with cards. A timed daily challenge everyone shares, and a Tour that plays like a deck-building roguelike.

No build step. Open `index.html` from any web server.

| File | What's in it |
| --- | --- |
| `js/rules.js` | Every rule: cards, caddies, weather, worlds, scoring, the Tour map. Change numbers here. |
| `js/scene.js` | The 3D course, weather effects and camera |
| `js/figure.js` | The golfer and the caddies |
| `js/app.js` | Screens and buttons |
| `js/house.js` | Plays the house pro's round in the background |
| `js/art.js` | Card art and icons |
| `js/sound.js` | Sounds |
| `js/online.js` | Accounts, saved progress and leaderboards |
| `supabase/schema.sql` | The database: profiles, saves, scores, Tours, and who can see what |
| `supabase/functions/score/` | Replays every finished round before it counts, and deletes accounts |
| `vendor/` | three.js 0.185.1 and supabase-js 2.120.1 (both MIT) |
| `fonts/` | Lilita One and Rubik (Open Font License) |

## How a shot works

Cards run in the order they were tapped. `plan()` in `rules.js` walks through them, calls each card's `do(x)`, then the caddies' `end` and `land` hooks, then checks the `TRICKS`. How much multi the shot earned decides its tier, from Safe to One in a million. A hole scores (points + flair) × multi.

The course is flat and two dimensional: `y` is yards up the hole, `s` is yards to the side, with left as minus. A shot flies along the line from the ball to the flag, then shifts sideways by the aim, the bend of the cards and the swing. `zoneAt(H, y, s)` says what is there.

The swing is two taps, one for distance and one for direction, each scored 0 (perfect) to 3 (shank). Bad ones can set off something from `MISHAPS`. `swingOf()` decides how fast the needle is and how big the sweet spots are. Weather can change both with `swing` in `WEATHER`.

## Adding things

- **A card:** add a line to `CARDS` with a `do(x)`, and a drawing in `art.js`. `x` can `add`, `mul`, `multi`, `xmulti`, `flair` and see every card already played.
- **A caddie:** add a line to `CREW`, what it does in `HOOKS`, and a look in `LOOK` in `figure.js`. The menu faces are a picture, `img/faces.webp`, in the order listed in `js/faces.js`, so that needs the new face too.
- **A mishap:** add a line to `MISHAPS`. `in` limits it to some worlds.
- **A trick shot:** add a line to `TRICKS` with a test.
- **A daily theme:** add a line to `THEMES` with two caddies and some cards.
- Before you push, run `node tools/ready.mjs`. It copies the rules to the score server, makes browsers pick up the new files and runs the tests.
- If `rules.js` changed, also redeploy the `score` function. If the two don't match, scores get refused.
- If old rounds would play out differently, add 1 to `VERSION` in `rules.js`. That starts the all time and Tour boards fresh, and it changes that day's daily for anyone who hasn't finished, so do it late at night.

## Portals (itch.io, CrazyGames, Poki)
- `node tools/pack.mjs` makes `dist/stacked-bag.zip`, ready to upload. It leaves out accounts and online scores, so the game never contacts another site.
- `js/portal.js` is the only file to touch for an ad SDK. Set `sdk.rewarded` and the Tour offers "Hit that shot again" and "Double it", once per course each. With no SDK there are no ad buttons.
- A run that used a bonus stays off the leaderboard. The daily never offers one.

## Accounts

Sign-ups, saves and scores live in a Supabase project called `stacked-bag`. The key in `js/online.js` is the public one and is safe in a public repo. The secret one never leaves Supabase.

Accounts only turn on at the address in `SITE.url` (and on `localhost`). Anywhere else the game saves to the device.
