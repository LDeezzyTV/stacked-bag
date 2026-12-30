# Stacked Bag

Golf in the browser. One swing a day at the pin, a three-hole daily everyone shares, and a Tour that plays like a deck-building roguelike.

No build step. Open `index.html` from any web server.

| File | What's in it |
| --- | --- |
| `js/rules.js` | Every rule: cards, caddies, weather, worlds, scoring, the Tour map. Change numbers here. |
| `js/scene.js` | The 3D course, weather effects and camera |
| `js/figure.js` | The golfer and the caddies |
| `js/app.js` | Screens and buttons |
| `js/count.js` | Counts how far new players get |
| `js/pin.js` | Closest to the pin: the hole, the shot, streaks, and every call to the pin and daily boards |
| `js/trio.js` | The daily: its three holes, clubs, lies and scoring. Runs on the server too |
| `js/art.js` | Card art and icons |
| `js/sound.js` | Sounds |
| `js/online.js` | Accounts, saved progress and leaderboards |
| `supabase/schema.sql` | The database: profiles, saves, scores, Tours, and who can see what |
| `supabase/functions/score/` | Replays every finished round before it counts, and deletes accounts |
| `supabase/functions/trio/` | Works out a daily round from its taps and saves it |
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

## Player counts
Sign in as the person who runs the game, open your profile and tap **Player counts**. You see how many new visitors opened the game, hit a shot, finished holes 1, 2 and 3, and came back the next day.

- The database only holds totals per day in `steps`. No ids, and nothing about anyone. The browser itself remembers what it has sent, so each visitor counts once.
- It only runs on the address in `SITE.url`, so test copies and the portal zip don't count. It respects Do Not Track and Global Privacy Control.
- The totals can only be read by accounts listed in `owners`. Anyone can add 1 through `count_step`, so a determined troll could inflate them. Treat odd spikes with suspicion.
- If you add a step, add it to `count_step`, the check on `steps`, and `privacy.html`.

## Party
Switched off for now: set `PARTY` to `true` at the top of `js/app.js` to bring back the home button, the help text and party links.

Friends open a link and play the same holes at the same time. `js/party.js` runs the room over Supabase's live channels and the screens are in `js/app.js`. Nothing is stored. A party round is a normal daily built from the party code.

Every hole has two crowns, one for the fewest strokes and one for the most points. Ties both get one, and the most crowns wins. If you change how a round plays, bump `VERSION` in `js/party.js` so nobody joins from an old page.

## When every club is too long
Inside 200 yards the caddie trades your longest club for one from your bag that fits. Inside 100 you can also take a stroke and back up. Both are in `js/rules.js` under Dealing. They start with the December 19, 2026 daily, so older scores still check out.

If nothing in your hand is within 15 yards of the right club inside 100 yards, the caddie also hands you a **Bump and run** (`pitch`, hidden from `Object.keys(CARDS)` so it never shows up in shops or bags). It goes the distance to the flag and ignores wind and lie, but it never drops in and the shot scores ×0.5. The swing still counts. It starts with Tours from `tour3-` and the December 20, 2026 daily.

## Late game Tour (seeds starting `tour3-`)
- **Club levels:** each level of Woods, Irons, Wedges or Putter adds ×0.2 to every shot with that family. Buy them in the shop, or take a free one at the 19th hole.
- **Stamps:** Gold (+$2 a swing), Holo (+1 multi), Glass (×2, can shatter), Echo (fires twice). Caddies Goldie, Crystal, Holly and Rerun Ray build on them.
- **Named builds:** cards with `build:` in `CARDS` (Long ball, Glass cannon, Gold rush). `BUILDS` has the names. They only turn up in `tour3-` runs.
- **Heat 1 to 8:** clearing three courses opens the next Heat. The seed ends in `-h3` for Heat 3, so the server knows. The rules are in `HEAT` and `hot(S,n)` in `js/rules.js`. Tours from before keep their old rules and replay the same.

The score server needs the same rules. `rules.js` is close to the upload limit, so shrink it first: `npx esbuild js/rules.js --minify --format=esm --charset=utf8`.

## Dice and the wheel
- **Dice:** give a card `odds:[good,bad]` and `brief:[good,bad]`, and have its `do(x)` call `x.roll(good,bad)`. The card face, the tip, the shot math and the roll on screen all read from those. 4 or higher is good.
- **The wheel:** `WHEEL` in `js/rules.js`. `w` is both the chance in percent and the size of the wedge, so the picture never lies about the odds. They have to add up to 100. Spins cost game cash in the Tour and nothing anywhere else. Don't sell them for real money: app stores and some places treat that as gambling.
- All of it starts with the December 19, 2026 daily and with Tours whose seed starts with `tour2-`.

## The Club Pass
The first course of the Tour is free and the pass opens the rest. It is **off** while `SITE.pass` in `js/online.js` is empty, so the whole Tour is free. To turn it on:
1. Move off GitHub Pages first. Its rules don't allow selling things. Cloudflare Pages works: connect this repo, leave the build command empty, set the output folder to `/`, delete the `CNAME` file, and point stackedbag.app at Cloudflare Pages instead. The address stays the same.
2. In Supabase, under Authentication, URL Configuration, the Site URL should be `https://stackedbag.app`.
3. In Stripe, make a $5 one-time payment link. After payment, send people to `https://YOUR-SITE/?pass=thanks`.
4. In Stripe, add a webhook to `https://bcjxkpurktjrbzepuikb.supabase.co/functions/v1/pass` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded` and `charge.dispute.created`.
5. Save the webhook's signing secret in Supabase, under Edge Functions, Secrets, as `STRIPE_WEBHOOK_SECRET`. Never put it in this repo.
6. Put the payment link in `SITE.pass`, and change GitHub Pages to Cloudflare Pages in `privacy.html`.

The lock is in the browser, so somebody determined could get around it. Refunds and chargebacks take the pass away.

## Portals (itch.io, CrazyGames, Poki)
- `node tools/pack.mjs` makes `dist/stacked-bag.zip`, ready to upload. It leaves out accounts and online scores, so the game never contacts another site.
- `js/portal.js` is the only file to touch for an ad SDK. Set `sdk.rewarded` and the Tour offers "Hit that shot again" and "Double it", once per course each. With no SDK there are no ad buttons.
- A run that used a bonus stays off the leaderboard. The daily never offers one.

## Accounts

Sign-ups, saves and scores live in a Supabase project called `stacked-bag`. The key in `js/online.js` is the public one and is safe in a public repo. The secret one never leaves Supabase.

Accounts work on any address the site is hosted at. The zip for game portals leaves them out.

## Closest to the pin
One hole a day, one swing, scored 0 to 100 from how close you finish: `100 × e^(−feet/30)`, and 100 only for a hole in one (inside 0.18 ft). New visitors and `?vs=p…` challenge links land here first.
- The needle waits until the player taps **I'm ready**, under a three-line how-to. Taps are timed from the event's own timestamp, so a slow frame never moves where the needle stops.
- Everything about the hole and the shot is in `js/pin.js`. `SWEEP` is how fast the needle crosses the bar. The tap is timed to the millisecond.
- Shots go to `pin_shots` through `pin_shot()`, which keeps only the first shot per browser per day and returns `pin_stats()`: the count, how many you beat, a 20-bar chart and the 11 closest balls. Nobody can read the table directly.
- `pin_score()` in the database must match `scoreOf()` in `pin.js`.
- The shot isn't replayed on a server, so a determined cheater could post a fake distance. Delete odd rows by hand if that happens.
- Shared scores end with `?vs=p<number>.<score × 100>.<name>`, and daily scores with `?vs=t<number>.<score × 100>.<name>`.

## The daily: par 3, 4, 5
Three holes a day in three different worlds, the same for everyone. You get 1, 2 and 3 shots, no cards and no clock. Each hole scores like the pin, so a perfect day is 300. It replaced the five-hole card daily on December 30, 2026. That one's rules are still in `rules.js` because party rounds use them.
- Everything is in `js/trio.js`. `CLUBS` has how far each shot goes, how wide a miss is (`spray`) and how quick the needle is (`speed`, lower is harder). `LIES` is what a bad lie does to the needle, and `BACK` is the yards you lose with a drop.
- On a long shot you pick **Safe** or **Send it**. With real players' swings, Safe rounds land around 159 and Send it around 172, with about 3 in 10 long ones lost. Check both again if you change a number.
- A round is saved as its taps only (`D.trios`), and `play(day, moves)` turns them back into shots. The `trio` function gets the same taps, works out the score with the same file and writes `trio_rounds`. Nobody else can write there. Somebody could still send perfect taps, but not a made-up score.
- Changing the holes or the shot changes rounds that are half done, so ship those late at night (UTC), and deploy the `trio` function at the same time: `npx esbuild supabase/functions/trio/index.ts --bundle --minify --format=esm --charset=utf8` makes the one small file to upload.
- `trio_board(day, sid, week)` is the board: the top 10, how many you beat and your own row. The week adds up Monday to Sunday.
- The swing and the ball flight are the pin's: `tapLane()` and `flyShot()` in `js/app.js`, `flyPin()` and `puttPin()` in `js/scene.js`.

## Bring 3 friends
Every link a player shares carries `r=<code>`, their own 8-letter code kept in localStorage (`stackedbag.ref`). A browser that opens a link with `r=` and has never played remembers it, and once it plays anything (a pin shot, a daily or a Tour) it is counted once through `credit_friend()`. `friend_count()` returns how many friends a code has brought. At 3 the player's ball turns gold. It only changes how the ball looks.

## Closest to the pin look
The pin uses a calmer version of the 3D course: `stage.tidy` (set in the pin and the daily) leaves out the crowd and the golf cart and shrinks the flag, the aim dots are hidden, and other players' balls are soft white. `body.pinui` in `css/style.css` gives the pin its own clean screen.
- From Dec 26 the pin's course is picked at random from all eight each day (`landOf()` in `js/pin.js`), never twice in a row, and sand or ponds beside water or out of bounds are trimmed back from the edge (`tidy()`).
- The result shows your pin streak, best and last 7 days (`D.pinLog`, this browser only), and tomorrow's course.
- `js/flat.js` is a retired 2D version (Logan preferred the 3D). It no longer turns on.

## Graphics on Auto
Phones start on Medium. Computers start on High, and on their first visit the game times a few real frames (`bench()` in `js/scene.js`). Slower than 14 ms a frame drops them to Medium. After that, the render loop in `js/app.js` lowers the pixel count and then the level whenever frames run slow. While a swing needle is up, and on menus, the 3D is drawn at 30 a second so the needle stays smooth.

## The address
The game lives at https://stackedbag.app. The domain is registered at Cloudflare, and its DNS points at GitHub Pages (four A records for `@` and a `www` CNAME to `ldeezzytv.github.io`, all grey cloud / DNS only). The `CNAME` file in this repo tells GitHub Pages to serve it there, and the old github.io address redirects. `SITE.url` in `js/online.js` must match, or player counts stop.
