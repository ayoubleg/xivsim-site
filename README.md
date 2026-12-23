# XIVSim · Website

[Live site](https://xivsim.raidslop.workers.dev/) · [Strategy viewer](https://xivsim.raidslop.workers.dev/strats.html) · [Analyzer](https://xivsim.raidslop.workers.dev/analyze.html) · [Contributing](AGENTS.md)

Follow a mechanic step by step, see where each role moves and open the same exercise in the simulator.
The analyzer lets you review a sample or a supported FF Logs pull and investigate mistakes on the timeline.
Community additions to strategy guides, alternate solutions and improvements to the analyzer are welcome as pull requests.

The website of [xivsim](https://github.com/ayoubleg/xivsim): a strategy viewer, a log analysis page (FF Logs pulls) and the
help pages. Static pages (`public/`) plus a Python build step (`build.py`) that exports data from the packs and sources of
the simulator. No framework, no bundler; the scripts are plain ES modules.

## Build and test

Requires Python 3.11+ and Node 22+. The build reads a checkout of the simulator, so point to it:

```sh
cp .env.example .env              # set XIVSIM_ROOT (checkout of xivsim) and XIVSIM_EXTRACT_ROOT (xivsim-extract)
python -I build.py                # writes data/ (generated, not committed)
node --test tests/*.test.mjs
python -I -m unittest discover -s tests
```

`build.py` uses `xivsim-cli` from the simulator checkout (`target*/release/`) for the reference runs; without it the
strategy viewer shows the tables only (`--no-reference`).

Serving: the pages are served by the Worker or the local Python server of
[xivsim-server](https://github.com/ayoubleg/xivsim-server), which reads this folder through `XIVSIM_SITE_ROOT`.
Its public profile links to GitHub Releases. Its private profile lists authenticated downloads.
The optional name generator uses `XIVSIM_TOOLS_ROOT` for [xivsim-tools](https://github.com/ayoubleg/xivsim-tools).

## Related repositories

[xivsim](https://github.com/ayoubleg/xivsim) (engine and packs), [xivsim-extract](https://github.com/ayoubleg/xivsim-extract),
[xivsim-server](https://github.com/ayoubleg/xivsim-server).

## Licence

GPL-3.0-only (`LICENSE`, `NOTICE.md`; the main notice is in the xivsim repository). Fonts: SIL OFL 1.1 (texts in `public/fonts/`).

FINAL FANTASY is a registered trademark of Square Enix Holdings Co., Ltd. This repository contains no file from the game and is
not affiliated with or endorsed by SQUARE ENIX.
