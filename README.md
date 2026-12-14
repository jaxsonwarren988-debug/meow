# Omen — browser desktop environment

Omen is a Next.js / React website that presents a desktop-style workspace in the browser. It is not a native Linux desktop. Its terminal runs against Omen's browser-local virtual filesystem; access to files on the computer requires the user to select them.

## Run locally

```bash
npm install
npm run dev
```

Node.js 20.9+ is required by Next.js 16. PostgreSQL is optional: without `DATABASE_URL`, Omen runs in local-only mode. Optional weather and wallpaper-discovery providers may use their own server-side keys; none are required for the apps below.

## Desktop and apps

- `/os`: desktop shell with draggable/resizable windows, an All Apps panel, categories, search, favorites, recently used apps, grid/list views, Spotlight, workspaces, and dock.
- `/notes`: local notes with search, tags, autosave status, backup copy, and cross-tab coordination.
- `/tasks`: local task list with priorities, due dates, completion and filters.
- `/clock`: local clock, focus timer and stopwatch. Active timer countdowns run while the app is open.
- `/calculator`: safe arithmetic parser and local length, mass, volume, and temperature conversions.
- `/json`: JSON format/minify/validation with local autosave and readable parse errors.
- `/markdown`: local Markdown editing and escaped preview; raw HTML is not executed.
- `/diff`: local text/file comparison in a Web Worker. It invokes the compiled Rust/WASM module when present; otherwise the interface clearly identifies the bounded JavaScript worker fallback.
- `/books`: searchable, paginated game catalog. Game content loads only after selection and requires its upstream to remain available.
- `/slate` and `/launch`: browser launch surfaces. External sites may refuse embedding; Omen does not override destination `X-Frame-Options` or CSP and provides a safe new-tab route.
- `/files`, `/terminal`, `/tools`: browser-local virtual filesystem, simulated terminal commands, calculator/timer/notes/utilities.
- `/plugins`: existing desktop applets/tweaks plus a first-party Plugin Center. Plugins do not run downloaded JavaScript in the main application.
- `/wallpapers`: local wallpaper selection, user-selected media, and optional remote discovery. Bundled artwork is generated placeholder content, not photographic 4K/HDR masters.

## Persistence

Notes, tasks, JSON drafts, Markdown drafts, and plugin settings use versioned browser-local records with a backup copy, debounce, status, and same-browser-tab coordination. They are not cross-device synced. Browser data can be cleared or evicted; export the Settings backup for important Galaxy state. The Clock app's active countdown is intentionally session-only.

## First-party plugin API

See [`docs/plugin-api.md`](docs/plugin-api.md). The versioned manifests live in `src/lib/first-party-plugins.ts`. The functional bundled plugins are a focus timer widget, timezone-aware world clock, and local wallpaper/accent preset pack. Their controls are independent (install, enable/disable, configure, uninstall). Plugin preferences are stored under a versioned namespaced key. This is a reviewable first-party system, not an isolation boundary for malicious application code; arbitrary third-party executable plugins are not supported.

## Rust/WASM Text Diff

The Rust crate is [`rust/text-diff`](rust/text-diff). The app's dedicated JavaScript worker fetches `/wasm/text_diff.wasm` on the first comparison, then reuses the worker and its compiled WASM exports for later comparisons during that Text Diff session. Source includes a raw C ABI, bounded LCS diff, and Rust unit tests. Build prerequisites and commands are documented in [`rust/text-diff/README.md`](rust/text-diff/README.md):

```bash
rustup target add wasm32-unknown-unknown
cargo test --manifest-path rust/text-diff/Cargo.toml
npm run build:wasm
```

The build copies a compiled binary to `public/wasm/text_diff.wasm`. This checkout's current environment did not include Rust/Cargo, so no compiled artifact is committed; until you build it, `/diff` will transparently use its tested JavaScript Web Worker fallback. The site does not silently label fallback results as Rust.

## Generated media

`public/` includes generated placeholder icons, wallpapers, short gradient video samples, audio, store artwork, and all game-card thumbnails. Regenerate with `python3 scripts/generate-assets.py` (requires Pillow and `imageio-ffmpeg`). Replace procedural placeholders with appropriately licensed production artwork before public launch.

## Checks

```bash
npm exec tsc -- --noEmit --pretty false
npm run lint
npm run test:text-diff
node --test tests/*.test.mjs
npm run build
npm run build:wasm # requires Rust/Cargo and wasm32 target
```
