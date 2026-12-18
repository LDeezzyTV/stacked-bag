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

## Party
Friends open a link and play the same holes at the same time. `js/party.js` runs the room over Supabase's live channels and the screens are in `js/app.js`. Nothing is stored. A party round is a normal daily built from the party code.

## The Club Pass
The first course of the Tour is free and the pass opens the rest. It is **off** while `SITE.pass` in `js/online.js` is empty, so the whole Tour is free. To turn it on:
1. Move off GitHub Pages first. Its rules don't allow selling things. Cloudflare Pages works: connect this repo, leave the build command empty and set the output folder to `/`.
2. In Supabase, under Authentication, URL Configuration, set the Site URL to the new address.
3. In Stripe, make a $5 one-time payment link. After payment, send people to `https://YOUR-SITE/?pass=thanks`.
4. In Stripe, add a webhook to `https://bcjxkpurktjrbzepuikb.supabase.co/functions/v1/pass` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded` and `charge.dispute.created`.
5. Save the webhook's signing secret in Supabase, under Edge Functions, Secrets, as `STRIPE_WEBHOOK_SECRET`. Never put it in this repo.
6. Put the payment link in `SITE.pass`, the new address in `SITE.url`, and the new host in `privacy.html`.

The lock is in the browser, so somebody determined could get around it. Refunds and chargebacks take the pass away.

## Portals (itch.io, CrazyGames, Poki)
- `node tools/pack.mjs` makes `dist/stacked-bag.zip`, ready to upload. It leaves out accounts and online scores, so the game never contacts another site.
- `js/portal.js` is the only file to touch for an ad SDK. Set `sdk.rewarded` and the Tour offers "Hit that shot again" and "Double it", once per course each. With no SDK there are no ad buttons.
- A run that used a bonus stays off the leaderboard. The daily never offers one.

## Accounts

Sign-ups, saves and scores live in a Supabase project called `stacked-bag`. The key in `js/online.js` is the public one and is safe in a public repo. The secret one never leaves Supabase.

Accounts work on any address the site is hosted at. The zip for game portals leaves them out.
