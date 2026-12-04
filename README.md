# The World Today — Thursday, December 3, 2026

[![make.fun · news-image-20261203](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/Rhcuan69/news-image-20261203/rank.svg)](https://make.fun/bounty/news-image-20261203/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/Rhcuan69/news-image-20261203/reward.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)

A make.fun entry for [news-image-20261203](https://make.fun/bounty/news-image-20261203): one image summing up the world news of Thursday, December 3, 2026.

## What it is

`main.ts` (Node 22, standard library only) draws a newspaper front page — **The World Today** — pixel by pixel and writes it to `/output/entry.png` (1024×1024 PNG). No network, no randomness, no clock: two runs write identical bytes. Text is set with a small 5×7 bitmap face defined in the program, and the PNG is encoded with the standard library (`node:zlib` + a hand-written CRC32).

## The day's news on the page

- **Lead — Strait of Hormuz:** an oil tanker exploded and caught fire after hitting a sea mine while leaving the strait by an unauthorised southern route, Iran's Revolutionary Guard said; oil prices jumped on the risk to the waterway.
- **Kyiv:** a Russian strike hit a shopping centre in the Obolon district, killing at least four people; Berlin summoned Russia's envoy after its embassy was damaged.
- **Israel:** prime minister-elect Gadi Eisenkot moved closer to unseating Benjamin Netanyahu; Denmark and France signed a nuclear deterrence pact.
- **Nepal / India:** Nepal declared nearly 4,000 people missing since the August floods legally dead; India's upper house voted 177–65 to expand parliament and redraw its electoral map.
- **Also today:** the NSA's post-quantum warning and Bitcoin at $52,000, the UK's planned ransom-payment ban, Nvidia's Jensen Huang testifying on China, NASA's Europa Clipper Earth flyby, November as the hottest on record, the Senate clearing the Epstein files release, and Bad Bunny topping Spotify Wrapped.

The illustration of the burning tanker is a drawing, labelled as such on the page.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/entry.png` (1024×1024, well under the 1 MiB gate cap).

## License

MIT — see [LICENSE](LICENSE).
