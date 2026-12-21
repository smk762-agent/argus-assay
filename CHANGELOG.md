# Changelog

All notable changes to argus-assay. Versions follow [Semantic Versioning](https://semver.org/); before 1.0 a minor
bump may break things. Releases up to 0.3.0 are recorded only in git.

## [Unreleased]

## [0.4.0] - 2026-12-21

### Breaking changes

Only self-hosted and local runs are affected.

- **assay listens on loopback by default.** `docker compose` publishes it on `127.0.0.1`, and `npm start` and
  `make dev` bind `127.0.0.1`. To serve a LAN, set `WEB_HOST=0.0.0.0` (compose), `ASSAY_BIND=0.0.0.0`
  (`npm start`) or `DEV_HOST=0.0.0.0` (`make dev`).
- **The mock is no longer on by default.** `.env.example` now leaves `COMPOSE_PROFILES` empty. Use
  `docker compose --profile mock up` or set `COMPOSE_PROFILES=mock`. An existing `.env` keeps its value.
- **The mock takes writes only as JSON from assay's own origins**, and listens on loopback. A script or `curl` must
  send `-H "Origin: http://localhost:3108"`; add other origins with `MOCK_ORIGINS`.
- **A build with `ASSAY_MINT_PROXY` set now needs `NEXT_PUBLIC_MINT_URL=/mint`**, and stops otherwise: the browser
  would bypass the proxy.
- **The Docker image runs as the unprivileged `node` user**, not root. Check the ownership of anything you mount
  into it.

### Added

- Teaser project poses (argus-mint wire 1.19): pose files are listed and reviewed, and a teaser's pose can be seen
  and picked.
- A project's own frames (frame ids with `/`), with their status and catalogue pages. The card preview says when a
  frame's effects are not previewed (wire 1.16 and 1.17).
- Hosted demo: deploys through the suite's Pages workflow. A `v*` tag is production, once CI has passed on the
  commit, and every `dev` commit that passes CI is staging.
- Hosted demo: `robots.txt`, `sitemap.xml`, Open Graph and Twitter card tags, IndexNow submission, and the
  Cloudflare Web Analytics script allowed by the CSP.

### Changed

- The argus-mint pin is `0ea42b2` (0.3.2.dev102, wire 1.19), and the demo recording is re-made at it.
- The `/mint` proxy waits up to 10 minutes for argus-mint instead of 30 seconds, so a slow draft no longer returns
  a 500 after it was made.

### Fixed

- A project file is approved only while its content is what the reviewer was shown.
- `/health` capabilities are read again before a write.
- A published draft no longer keeps its card editor open.
- Project editors wait for the backgrounds to load, so a scene or teaser can't be saved against an empty list.
- A cleared number field no longer becomes zero.
- Prev and Next start each draft and sample job fresh.
- A new draft's asset key keeps letters in every script.
- A wallet's refusal shows its own message, not `[object Object]`.
- Links to projects whose id has a space, `#`, `%` or `/` work.
- Every exported page has an `h1` while it loads.
- `docker build` no longer fails on test files.

### Security

- The demo tape is refused if an image or font carries metadata beyond a short allowlist, if a key-like or 32-byte
  value sits outside a hash's field, or if a file can't be inspected.
- A frame font path with an empty, `.` or `..` segment is refused.
- Vulnerable web dependencies are patched, and third-party GitHub Actions are pinned by commit.
