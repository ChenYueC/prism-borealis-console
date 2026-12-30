# Borealis Development Guide

Read [Architecture](.github/ARCHITECTURE.md) and [Security Boundaries](SECURITY.md) before making changes.

- Edit authored modules in `src/`, `standalone/`, `build/`, or `tools/`. Keep `prism-dlc/` as the verified Ed25519 V2 signed baseline—never hand-edit generated candidate output or prebuilt engine bundles without maintainer approval and re-signing.
- Keep commits focused and run `npm test`, `npm run build`, `npm run health`, `node build/candidate.mjs --release-check`, and `npm run pack -- --json` before wrapping up.
- Run automated tests strictly in isolated temporary `HOME` directories with synthetic data—never touch real host configs, user conversations, signing keys, or active production installs.
- Report failures, skipped checks, and unverified device boundaries honestly; never weaken assertions or lower visual/high-refresh quality to pass tests.
