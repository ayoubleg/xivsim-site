# Contributing to the website

For a strategy, start in `public/js/strats/` with the nearest phase. Register the guide in `public/js/strats/index.js` and check its role text, diagram and practice link. Combat logic and bot positions live in [xivsim](https://github.com/ayoubleg/xivsim/tree/main/packs). Link a companion PR if those change.

For a finding in the analyzer, begin with a small anonymized fixture in `tests/`. Compare the expected role, time and result in `public/js/analysis.js` and the pull view. Never attach a private report or an API secret.

Follow the [build steps](README.md#build-and-test), run the Node and Python tests, and check the affected page on a narrow and a wide viewport in each supported language. Keep generated data out of commits.

## Submit for review

Use a fork and a topic branch from `main`. Review the staged diff and follow the [project contribution guide](https://github.com/ayoubleg/xivsim/blob/main/CONTRIBUTING.md). Submit a pull request with reproduction steps, checks run, results and any gaps. Coding assistants should prepare the PR text and open it when authorized. Preserve unrelated edits, stop only processes you started by PID and remove your temporary files.
