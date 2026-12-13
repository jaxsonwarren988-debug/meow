# Singularity Arcade integration

## Source inspection

- Supplied URL: <https://tinyurl.com/opiumdotbest>
- Redirect destination resolved by the page fetcher: `https://d3op67uavifw2z.cloudfront.net/`
- The public page fetch returned only an opaque `New Tab` response. Its live content and embed/API behavior could not be verified from this environment.
- Related public source inspected: <https://github.com/jaxsonwarren988-debug/singularity>
- Source revision: `134bf1c8d9f4f3bcd85421b2e25263bde5dd643b`
- The repository tree contained no `LICENSE` or `COPYING` file. The integration was made at the request of the user, who states they own the source site. Do not describe the source as open-source or license-cleared.

## Integrated content

The three source game modules were transpiled from TSX to JavaScript ES modules and included as `src/components/singularity-games-{modern,native,extra}.js`. The adaptation is isolated to standalone games and a small runtime adapter. It includes no Singularity proxy, filter-evasion, tab-cloaking, remote-admin, or telemetry features. Source links and this provenance note are visible in the game catalog. The icon dependency is `lucide-react` 1.91.0 (ISC; recorded in the npm lockfile).

Games are registered in `src/data/singularity-games.json`, exposed inside the existing Omen Game Library at `/books`, and listed as a separate Games-category entry in All Apps and the App Store. Their code groups are dynamically imported only when a game is opened. Favorites and recently played IDs use Omen's existing persisted game preferences. Best scores remain in browser local storage under the original per-game keys.

Integrated games: Slope 3D: Hyper Run; Geometry Dash: Neon Pulse; Void Survivors; Cyber Doom 3D; Tetris Effect: Overdrive; Jetpack Overdrive; Cyber Slash; 2048: Quantum Edition; Neon Drift; Stack Tower; Minesweeper Neo; Word Cipher.

## Limits

The live CloudFront site could not be inspected beyond its opaque page response, so the relationship between that deployment and the inspected repository is not independently confirmed. The games integrated here come from the public GitHub source at the pinned revision, not by scraping the CloudFront deployment. Each game offers an explicit external link to the user-supplied original URL. The upstream repository has no explicit license file; retain the user-provided ownership context and attribution if redistributing these modules.
