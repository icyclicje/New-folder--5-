# 🫎 New Folder 5

A campfire word game for **2–8 campers**. Everyone sits on a stump around the fire while the **Mivimoose** gallops to whoever's turn it is and starts puffing up. Name something that fits the category on the trail sign before it goes **POOF**. A right answer nobody has used sends the moose running to the next camper. If it poofs on you, you lose a life. The last camper standing wins.

It runs in the browser with no build step, and every picture and sound is made in code.

## Quick start

```bash
npm install
cp .env.example .env     # optional: add ANTHROPIC_API_KEY to turn on the AI Ranger
npm start                # http://localhost:3000
```

On first boot the server downloads the Krillion archive in the background, newest day first. You can play as soon as the first day is in.

## How points work

| Tier | Points | What it means |
|---|---|---|
| 🪵 Kindling | 10 | what nearly everyone says first |
| 🥾 Trailhead | 30 | most people get there within a minute |
| 🏕️ Backcountry | 60 | fans and well-read people get there |
| 🌲 Deep Woods | 90 | real, but few people have heard of it |
| 🦌 Golden Antler | 150 | one hidden answer per category, with a fun fact |

Bonuses are added on top:

| Bonus | Points | When |
|---|---|---|
| ⚡ Quick feet | +10 / +5 | you answer within 3 / 5 seconds |
| 🔥 Hot trail | +5 to +25 | from your third good answer in a row; a poof resets it |
| 🐾 Fresh tracks | +15 | a right answer the ranger hadn't mapped, Backcountry or deeper |
| 😅 Close shave | +10 | less than 1.5 seconds left on the fuse |
| 🎒 Full pack | +50 | once a game, for an answer in every regular tier |

Points also roast your 🍡 marshmallow. A full roast is an extra life, and you can hold one life more than you started with.

### The Golden Antler

The Golden Antler is **obscure but guessable**. It isn't the rarest answer on the list, because nobody could guess that. The definition comes from measuring about 800 Krillion golden answers against their own lists: they sit around the border between Backcountry and Deep Woods.

A good one makes the table say "oh, of course!" and comes with a true, surprising fact. *Name something in a tackle box* → **Priest**, the small club named for administering the last rites.

### The Moose Token

When a game starts, every camper reaches into the bag once, with a **1 in 100,000** chance of finding the Moose Token. If anyone finds it, the whole game turns gold: everyone gets the special look, every right answer is a Golden Antler, and everyone in the game keeps a token crown and banner.

The draw happens on the server, so a browser can't influence it. Set `MIVI_TOKEN_ODDS=1` to see it in every game.

## Ways to play

| Mode | Rule |
|---|---|
| 🔥 Campfire Classic | A visible fuse every turn |
| ❓ Mystery Fuse | One hidden fuse for the whole round |
| 🌋 Wildfire | The fuse gets shorter with every pass |
| 🌲 Deep Woods | Kindling answers don't count |
| 🥜 Trail Mix | A new category every turn |
| ⚔️ Duel (1v1) | One category for the whole match; clear it all and it's a tie |
| 🐺 Lone Wolf | One life |

**Gimmicks** add special rounds every few rounds, every round or every turn:

- **🪓 Leader's Pick.** A camper types any category and the ranger builds it on the spot. The carver can be whoever has the most lives, each camper in turn, or someone at random.
- **📣 Echo Trail.** The last answer becomes the seed of the next category.

**Ways in:**

- Share a room code or an invite link (`/r/ABCD`), or make the campsite public.
- **Quick Trek** finds a ranked game of up to 8. **Quick 1v1 Duel** finds a single opponent. Both change your Elo rating.
- Practise against Cub, Ranger and Legend critter bots. They never appear in ranked games.

**Campsite rules** (lobby → "More campsite rules") cover lives, fuse, game length, trail length, who carves, the easiest tier that counts, the moose's path, whether a Golden Antler heals, and what everyone can see.

**The 📒 Field Guide** holds your own categories. Type a category or a whole topic and the ranger builds it, search the full Krillion archive (by name, or by an answer it contains), or write one by hand. It imports and exports JSON.

**The 🛶 Trading Post** has critters, hats and name banners, unlocked by wins, Golden Antlers and rating.

### Typing answers

Autocorrect is strong by default (Off / Gentle / Strong). It handles typos, sound-alikes ("sekwoya"), plurals, abbreviations, surnames ("van gogh"), words in any order, and naming the category too ("golden retriever dog"). A tie goes to an unused answer, then to the more common, lower-scoring one.

While you hold the moose, a private chip shows what your answer will match, whether the ranger is checking it, and whether it's already taken. It says nothing about words that aren't on the map, so you can't fish for answers.

## The AI Ranger

With `ANTHROPIC_API_KEY` set, Claude (`claude-opus-5-6` by default) builds the categories and referees the answers.

**Building a category**

1. A first quick call tidies the wording, sizes the category up and lists the answers people say first. The round can start at 12 answers, usually after about 4 seconds.
2. A second call picks the Golden Antler, and another checks that it's valid, true and fair before it's hidden.
3. Then the category is searched from 2–9 different angles at once. For knots that means climbing, sailing, fishing and neckties.
4. Wikidata or Wikipedia lists add the long tail, and Claude strikes out anything they got wrong.
5. Questions about recent or niche things (a channel's videos, this year's releases) use web search.

**Refereeing.** Any answer that isn't on the map gets checked live, on every kind of category, usually in under 2 seconds. If it's wrong, the ranger says why. If the ranger can't be reached, it says so, and the answer isn't remembered as wrong. Hitting Enter with another answer while a check is running swaps it in. An answer that can't count (already hiked, too common) doesn't cancel the check.

**If something is wrong with the key** (missing, rejected, out of credit), the home page says so and the game carries on with the free sources.

**What it costs.** In testing, a brand-new category cost about **$0.30** and a referee call about **1¢** with Opus 5.6. Finished categories are saved, so the same question is free the next time. Krillion and Campfire categories only use the referee.

**Data retention.** Claude Opus 5.6 needs an Anthropic organization with 30-day data retention. If yours has zero data retention, set `MIVI_AI_MODEL=claude-opus-5-5`.

### Without a key

The ranger still works, from free sources:

- **Known categories** (Krillion, Campfire Classics, anything built before) load instantly.
- **Questions that name a kind of thing** ("a breed of sheep", "a Swiss cheese") are built from Wikidata and from Wikipedia lists and categories, ranked by how well known each answer is.
- **Open-ended questions** ("something in a tackle box") use word associations. These are rough, and the sign says "Word associations" so you know.

Set `MIVI_CONTACT` to your site's address or an email. Wikimedia allows 10 requests a minute without contact details and 200 with them, and the ranger is much better with 200.

## Settings

Put these in `.env` for local runs, or under **Variables** on Railway.

| Variable | Default | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | | Turns on the AI Ranger |
| `MIVI_CONTACT` | | Site address or email sent to Wikidata and Wikipedia, for the larger allowance |
| `MIVI_AI_MODEL` | `claude-opus-5-6` | Model for building categories |
| `MIVI_AI_SLICE_MODEL` | same as above | A cheaper model for the bulk lists |
| `MIVI_AI_JUDGE_MODEL` | same as above | A faster model for the live referee |
| `MIVI_AI_WAVES` | `0` | Extra searches while a category is in play |
| `MIVI_AI_CONCURRENCY` | `16` | Claude requests at once |
| `MIVI_AI_FAST` | off | `1` turns on fast mode, at a higher price. Works with `claude-opus-5-5`, not 5.6 |
| `MIVI_AI_FALLBACKS` | on | `0` stops a declined request from being retried on another Claude model |
| `MIVI_TOKEN_ODDS` | `100000` | Moose Token odds, 1 in this many. `1` means every game |
| `MIVI_QLEVER_URL` | qlever.dev | Another Wikidata query engine |
| `DATA_DIR` | `./data` | Where profiles, ratings and saved categories live |
| `KRILLION_SYNC` | on | `0` stops the Krillion download |
| `KRILLION_MAX_DAYS` | `0` | How many days of Krillion to fetch; `0` means all |
| `PORT` | `3000` | |

## Deploy to Railway

1. Push this folder to a GitHub repo. In Railway: **New Project → Deploy from GitHub repo**.
2. Railway detects Node, runs `npm start` and sets `PORT`. The included `railway.json` sets the `/healthz` health check.
3. Add a **Volume** mounted at `/data` and set `DATA_DIR=/data`, so profiles, ratings and saved categories survive redeploys.
4. Set `ANTHROPIC_API_KEY` and `MIVI_CONTACT`.
5. Under **Settings → Networking**, click **Generate Domain** and share `https://<your-app>.up.railway.app/r/CODE` with friends.

Run a single instance: rooms live in memory.

## Testing

With the server running, `npm run check` plays real games over Socket.IO. `BASE=http://host:port` points it somewhere else, and `QUICK=1` runs only the rules checks. Against a server started with `MIVI_TOKEN_ODDS=1` it also plays a Moose Token game.

## Project layout

```
server/
  index.js       Express + Socket.IO, matchmaking, API routes
  room.js        lobby, chat and the game engine (turns, fuses, gimmicks, rating)
  scoring.js     points, bonuses and end-of-game awards
  token.js       the Moose Token draw
  questions.js   question sources: known → Claude → free sources
  ai.js          Claude: building categories, picking antlers, refereeing
  golden.js      picking a Golden Antler without Claude
  hunt.js        free sources: Wikipedia lists and categories, word associations
  wikidata.js    free sources: Wikidata classes, plus a live referee
  wikimedia.js   one shared, rate-limited doorway to Wikipedia and Wikidata
  krillion.js    Krillion archive download and cache
  fallback.js    archive search and the last-resort word board
  answers.js     answer lists, matching and autocorrect
  bots.js        critter bots
  profiles.js    profiles and Elo
  cosmetics.js   Trading Post catalog
  data/bank/     Campfire Classics (36 hand-built categories)
public/          the browser side: index.html, css/, js/
  js/critters.js, moose.js                     the campers with their outfits and hats, and the moose
  js/scene.js, textures.js, art.js, icons.js   the camp, the wood and paper, the campfire and stumps
  js/sfx.js      synthesized forest sounds
scripts/selftest.js
```

Settings and storage keys still start with `MIVI_` / `mivi-`, from the game's first name, so existing deployments and saved profiles keep working. The moose is still called the Mivimoose.

## Credits

Inspired by party games like Bomb Party and Krillion's Puffer Party, re-imagined as an original campsite game. Krillion daily prompts and tiers come from the public fan archive at wordanswer.today, cached once per day and fetched politely. Facts come from Wikidata and Wikipedia; word associations from Datamuse. Fonts: National Park and Patrick Hand.
