# Recordings

These are the only recorded sounds in the game. There are no spoken lines. What people say shows as text on screen.

`npm run build` packs every `mp3`, `m4a`, `ogg` and `wav` file here into the game. The file name is the id the game plays it by.

## Loons

`loon-1.mp3`, `loon-2.mp3` and `loon-3.mp3` are cut from [Loons.ogg](https://commons.wikimedia.org/wiki/File:Loons.ogg) on Wikimedia Commons. The recording is by the U.S. Fish and Wildlife Service and is in the public domain. The cuts are mono, with low rumble removed and the level raised. Any file here named `loon-*` joins the mix.

## The Extravaganza

A missing one is skipped, except the cannon, which the game then makes itself.

| File | What it is |
| --- | --- |
| `crowd` | A large outdoor crowd, talking. It loops |
| `cheer`, `clap` | A big cheer, and a smaller one |
| `cannon` | The starting cannon |
| `anthem` | The national anthem. The ceremony waits for it, up to 110 seconds. A Quick event starts at `ANTHEM.second` in `src/data/event.js` |

Where the recordings come from:

- `anthem.mp3` is The United States Air Force Band with singers, from [TheStarSpangledBanner](https://archive.org/details/TheStarSpangledBanner) on the Internet Archive. It is a public domain work of the U.S. government.
- `crowd.mp3` mixes two outdoor picnics from [SSE Library: CROWDS](https://archive.org/details/SSE_Library_CROWDS), released as CC0 by the USC film archive. `cheer.mp3` uses two outdoor cheers from the same library.
- `cannon.mp3` is a black powder blast over a heavier one, from [SSE Library: EXPLOSIONS](https://archive.org/details/SSE_Library_EXPLOSIONS), also CC0. The echo is the same recording, played back softer and lower.
- `clap.mp3`, and the applause under `cheer.mp3`, are from the SFX Kit by Wyzowl, released as CC0. They came from the `sfx-brain-kit` package on npm.
