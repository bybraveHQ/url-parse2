# Changelog

Maintained fork of [unshiftio/url-parse](https://github.com/unshiftio/url-parse) (unmaintained since 2022, ~163M downloads/month).

## 2.0.1 — 2026-07-05

### Security
- **#241 — SSRF / allowlist bypass** (advisory GHSA-9pv6-g64m-xhrq): Unicode confusable full stops (U+3002, U+FF0E, U+FF61) in the hostname are now normalized to an ASCII dot, matching the platform `URL`.
- **#239** — prototype-pollution guard: `__proto__`, `constructor` and `prototype` are never copied from a location object.

### Added
- **#132** — `keepDefaultPort` option.
- **#162** — `searchParams` getter returning a `URLSearchParams`.
- **#168** — ESM entry, `exports` map and bundled TypeScript types.

### Fixed
- **#38** — `origin` is `''` for empty/relative input instead of the truthy `'null'` (opaque `'null'` kept for non-special schemes).
