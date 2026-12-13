# Omen — browser desktop environment

Omen is a Next.js / React website that presents a desktop-style workspace in the browser. It is not a native Linux desktop: the terminal operates on Omen's virtual filesystem, browser access to files requires the user's selection, and external websites remain subject to their own embedding rules.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Next.js. Node.js 20.9+ is required by Next.js 16.

### Optional PostgreSQL

The app works without a database. Local browser storage is the default; setting `DATABASE_URL` enables server-side preference/state persistence for deployments that configure Postgres. Create tables with the Drizzle schema in `src/db/schema.ts` using your deployment's migration workflow. Keep the URL server-only; never prefix it with `NEXT_PUBLIC_`.

Optional wallpaper discovery providers are configured server-side with `UNSPLASH_ACCESS_KEY`, `PEXELS_API_KEY`, or `PIXABAY_API_KEY`. Without keys, locally bundled artwork remains available. No key is required to build or run the core site.

## Project features

- `/os`: desktop shell with draggable/resizable windows, app menu, search/Spotlight, workspaces, dock, settings, and boot intro.
- `/books`: searchable, paginated game catalog. Game content loads only when selected and depends on the configured upstream host being available; it can also be opened in a separate tab.
- `/slate` and `/launch`: browser-style launch surfaces. External sites may refuse embedding; the safe alternative is opening the destination in a new tab. Omen does not override another site's `X-Frame-Options` or CSP.
- `/files`, `/terminal`, and `/tools`: browser-local virtual filesystem, simulated terminal commands, calculator, notes, timer, and utilities. The terminal is not a host shell.
- `/wallpapers`: local wallpaper selection, user-selected media, and optional remote discovery. Bundled stills and video loops are generated placeholders—not photographic 4K/HDR masters.
- `/settings`: customization, local backup/import, and persistence status. Browser storage can be cleared by the user or evicted by the browser; export backups for important data.
- `/plugins`: permission-gated local plugin configuration. This is not a GitHub plugin marketplace and does not execute arbitrary repository JavaScript in the app context.
- `/security`: local PCAP/PCAPNG file inspection and browser-available network utilities. It is not Nmap, live packet capture, or a general-purpose security scanner.

## Data and privacy

Preferences use browser storage and same-browser coordination; the optional database stores app state only when configured. Local-only mode does not provide cross-device synchronization. The game and optional wallpaper discovery features make requests to their documented upstreams when used. The app does not have unrestricted access to the computer's files, network sockets, camera, or microphone.

## Generated public artwork

`public/` contains generated, deterministic placeholder icons, wallpapers, ambient audio, short gradient videos, store artwork, and game-card thumbnails. Regenerate them with:

```bash
python3 scripts/generate-assets.py
```

The script requires Pillow and `imageio-ffmpeg`. It creates placeholder media to prevent broken-image errors; replace these files with licensed production artwork at the same paths before public launch. Still images are 1920×1080. The generated live gradient loops include 1920×1080 and 3840×2160 encodes, but are short samples rather than finished wallpaper masters.

## Validation

```bash
npm exec tsc -- --noEmit --pretty false
npm run lint
node --test tests/*.test.mjs
npm run build
```

The database is optional for production builds. Lint may report existing warnings; see command output for the current count and locations.
