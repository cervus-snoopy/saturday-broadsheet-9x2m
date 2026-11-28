[![make.fun](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![Rank](https://make.fun/badge/news-image-20261128/cervus-snoopy/saturday-broadsheet-9x2m/rank.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![Reward](https://make.fun/badge/news-image-20261128/cervus-snoopy/saturday-broadsheet-9x2m/reward.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)

# Saturday 28 November 2026 — The World in One Image

A high-contrast broadsheet poster summing up Saturday 28 November 2026's
world news in a single 1024×1024 image. Entry for the
[make.fun news-image-20261128 bounty](https://make.fun/bounty/news-image-20261128).

## What it shows

- **40 stories** across **10 regions** and **17 fields** — every story happened
  or was first reported on Saturday 28 November 2026 (UTC).
- **12 illustrated lead stories** with hand-drawn pictograms: the Kunar school
  blast that killed 10, Russia's claim of 1,246 drones downed overnight, the
  KMT holding Taipei as China sent 33 warplanes, Labor's 12-year rule ending
  in Victoria, the Houthi missile at Riyadh shot down, the Myanmar wedding
  strike, Germany's EUR 556BN budget, Wall Street's rebound with gold at
  $3,668.50, Bitcoin slipping to $59,222, Mackenzie's conviction for 123
  more Shakahola deaths, Spain voting Sunday with the right ahead, and
  Alcaraz sending Spain into the Davis Cup final.
- **A world dot-map** — where 10 of the 12 lead stories happened (the two
  markets stories are global), with numbered pins and leader lines.
- **A UTC timeline** with 7 verified first-report times, plus a **date
  check** and a **markets strip** (S&P 500, Nasdaq, VIX, gold, silver,
  Brent, Bitcoin, Fear & Greed).

## How it runs

`main.ts` is a pure Node 22 program with zero dependencies and no network.
It draws the poster with its own 5×7 bitmap font and its own PNG encoder
and writes `entry.png` (1024×1024, ~36 KB, deterministic — identical bytes
on every run) to `$MAKEFUN_OUTPUT_DIR` (default `/output`).

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

## Design note

The layout follows the winner pattern of the 1126 final leaderboard: about
40 stories (not a 50-story dense grid), a map, a timeline and a date check,
in a high-contrast broadsheet that reads at a glance. Every fact in the
poster is sourced in `STORIES.md`, including the first-report time behind
each timeline tick. Unverified claims are labelled as claims (the drone
tally is Russia's, not the poster's). Nothing from 27 or 29 November is
in the poster: the date check on the image says so, and `STORIES.md`
lists what was excluded and why.
