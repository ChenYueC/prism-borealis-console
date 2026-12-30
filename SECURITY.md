# Security & Privacy Boundaries

Borealis is an independent, zero-dependency visual theme for Antigravity and Obsidian Prism (`GPL-3.0-only`). This document summarizes its local-only trust model, cryptographic verification boundaries, and safe troubleshooting guidelines.

## 1. Local Debugging & Host Scope

- **Localhost-only CDP**: The standalone runner connects exclusively to the local Antigravity DevTools port (`127.0.0.1` / `localhost` / `[::1]`) and restricts injection to eligible workbench pages (`devtools://`, `plugin:`, `agy-*`, `/launchpad`, `/viewer`, `/sandbox`, and external URLs are rejected).
- **Zero binary patching**: Borealis never modifies Antigravity executables, `app.asar`, or host SQLite databases. Shortcut setup adds only `--remote-debugging-port=0` to verified Antigravity launchers (`--no-shortcut` skips launcher changes). Keep the debugging port private to the local machine.
- **No hidden helpers**: All installers and shortcut edits run in transparent, zero-dependency Node.js (`standalone/win-lnk.cjs` on Windows) without hidden PowerShell, VBS, or WMI wrappers.

## 2. Cryptographic Integrity & Updates

- **Ed25519 V2 + SHA-256**: Every file inside `prism-dlc/` is verified against the official Ed25519 V2 signature and per-file SHA-256 manifest (`prism-dlc/dlc.manifest.json`) before injection or asset serving. Symlinks, Zip-Slip paths, header mismatches, and undeclared files are rejected.
- **Opt-out update checks**: Background GitHub release checks can be toggled off at any time in Quick Settings or `config.json` (`"autoUpdate": false`), after which zero scheduled outbound requests are issued.
- **Scoped updates**: Legacy V2 manifests authorize updates strictly to verified `prism-dlc/` files. Outer shell replacement additionally requires signed outer digests (`integrity.outerFiles`).

## 3. Privacy & Diagnostics

- **Zero telemetry**: Borealis collects no analytics, usage tracking, account tokens, or conversation content.
- **Bounded preferences**: In-page settings writes are restricted to normalized presentation keys (`standalone/privacy.mjs`); pages cannot alter update endpoints or inject arbitrary keys.
- **Offline diagnostics**: Run `node tools/diagnose.mjs` for a closed-schema local package check. Never share personal `config.json` files, conversations, accounts, debug logs, or unredacted screenshots in public issues.

## 4. Reporting Security Issues & Antivirus False Positives

- For security vulnerabilities, please open a private security advisory on GitHub rather than posting exploit details publicly.
- If local security software flags an archive, pause installation, verify the release SHA-256 against `SHA256SUMS.txt` on GitHub Releases, and report the exact release tag and hash—never disable endpoint protection.
