# Stacked Bag

Golf, but you play it with cards. A timed daily challenge everyone shares, and a Tour that plays like a deck-building roguelike.

No build step. Open `index.html` from any web server.

| File | What's in it |
| --- | --- |
| `js/rules.js` | Every rule: cards, caddies, weather, worlds, scoring, the Tour map. Change numbers here. |
| `js/scene.js` | The 3D course, weather effects and camera |
| `js/figure.js` | The golfer and the caddies |
| `js/app.js` | Screens and buttons |
| `js/art.js` | Card art and icons |
| `js/sound.js` | Sounds |
| `js/online.js` | Accounts, saved progress and leaderboards |
| `supabase/schema.sql` | The database: profiles, saves, scores, Tours, and who can see what |
| `supabase/functions/score/` | Replays every finished round before it counts, and deletes accounts |
| `vendor/` | three.js 0.185.1 and supabase-js 2.120.1 (both MIT) |
| `fonts/` | Lilita One and Rubik (Open Font License) |

## Adding things

- **A caddie:** add a line to `CREW` in `rules.js`, its effect in `plan()` or `worth()`, and a look in `LOOK` in `figure.js`.
- **A card:** add a line to `CARDS` in `rules.js` and a drawing in `art.js`.
- Changing the rules changes that day's daily for anyone who hasn't played yet, so push rule changes late at night.
- After editing `js/rules.js`, copy it to `supabase/functions/score/rules.js`, run `node tools/test.mjs`, and redeploy the `score` function. If the two don't match, scores get refused.
- If a change makes old Tours play out differently, add 1 to `VERSION` in `rules.js`.

## Accounts

Sign-ups, saves and scores live in a Supabase project called `stacked-bag`. The key in `js/online.js` is the public one and is safe in a public repo. The secret one never leaves Supabase.

Accounts only turn on at the address in `SITE.url` (and on `localhost`). Anywhere else the game saves to the device.
