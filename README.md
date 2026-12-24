# Jelly Battle — HTML5

An unofficial browser remake of the classic 20:20 Flash game, built with vanilla JavaScript and original SVG character artwork.

[Play Jelly Battle](https://jelly-battle.agreeable-answer.workers.dev)

## Play

You are blue. Outlast three AI opponents on a 15 × 5 keyboard arena. Choose a key within two squares, then press **Space** or wait for the countdown. Everyone jumps together while the icons shift down one row: aim below the icon you want.

- Click a highlighted key or use the arrow keys to select a landing.
- Easy / Medium / Hard give you 15 / 12 / 8 seconds per turn.
- Landing clashes trigger a Jelly Off: roll 1–10; the loser takes damage and is displaced.
- Pause, sound effects, fullscreen, replay and an in-game field manual are included.
- Ranks and points are stored locally in your browser. Single-player has three AI rivals; private online rooms support four human players.

| Color | Tiles |
| --- | --- |
| Pink — weapons | Handbags, Blast, Laser, Air Strike, Random Drop, Nukes |
| Blue — buffs | Invisible, De-Bonus, Shield, Freeze, Jelly Rage, Triple Jump |
| Yellow — utility | Teleport |
| Red — traps | Mines |
| Green — healing | Health recovery, Super Jelly (full health) |

Rules are audited against the [Flash Gaming Wiki](https://flashgaming.fandom.com/wiki/Jelly_Battle). See [the rules reference](docs/rules.md) for damage, durations, resolution order and implementation assumptions. Strike hits rivals in the firing jelly’s row and column, matching the wiki Laser rule. Blast, Nuke, and Air Strike do not damage the jelly that set them off. Online rooms use a new server implementation. Some original mechanics remain unverified; this remake does not claim exact source-code equivalence.

## Run locally

Requires a current Node.js release. The local game server needs no package installation:

```sh
npm run dev
```

Open http://127.0.0.1:4173.

```sh
npm test       # Gameplay and UI regression tests
npm run build # Write deployable browser assets to dist/
```

## Deploy to Cloudflare

Install the pinned deployment dependencies, authenticate with your own Cloudflare account, then deploy:

```sh
npm ci
npx wrangler login
npm test
npm run deploy
```

If you have multiple accounts, set `CLOUDFLARE_ACCOUNT_ID` in your local environment or deployment settings. Keep tokens and account configuration outside Git. The Worker name in `wrangler.jsonc` can be changed for your own deployment.

The build publishes only `index.html`, `src/app.mjs`, `src/engine.mjs`, and `src/style.css`. Tests, documentation and the local server are excluded. Automatic Git deployment is not configured in this repository.

## Project structure

- `src/engine.mjs` — gameplay and AI
- `src/app.mjs` — rendering, jump animation and controls
- `src/style.css` — responsive interface
- `src/engine.test.mjs` — engine checks
- `src/app.test.mjs` — help, pause and keyboard regression checks
- `scripts/build.mjs` — static asset packaging
- `server.mjs` — local preview server

Google Fonts are optional network resources with local font fallbacks. Single-player needs no backend. Online play uses the Cloudflare Worker and one SQLite-backed Durable Object per room. The page is marked `noindex`.

## Credits

The original Jelly Battle was created by **20:20**. This is an unofficial remake using new artwork, without an emulator or the original Flash binary.

- [Original game on Flash Museum](https://flashmuseum.net/game/jelly-battle-1xk/)
- [Historical review and player discussion](https://games.jayisgames.com/review/jelly-battle.php)


## Online multiplayer

Click **Play with friends**, enter a name and create a room. Share its invite link with three friends. Each player joins and clicks **Ready**; the host starts the match. Choose a key and click **Lock jump** (or press Space). All living players locking their moves resolves the turn early; otherwise the server resolves at the shared 12-second deadline. Missing moves hold position. Eliminated players can watch until the last survivor wins. Ready up again in the lobby for a rematch.

Moves and random combat results are validated and resolved on the server. A locked jump stays locked for that turn. Other players see who has locked, but not their selected keys. After each resolve, clients have five seconds for the jump animation before the next lock window opens. Clients poll the room every 900 ms and can catch up on recent resolved turns; room state survives Worker restarts. Browser clocks are adjusted to the server deadline. Online play cannot be paused and does not award local single-player rank points. Invisible opponents stay hidden in coordinates, events and effects.

Refresh the same tab to reconnect automatically; its session token is kept in sessionStorage, never in the invite URL. Closing the tab can lose that seat. Lobby seats may be reclaimed after 60 seconds disconnected. Matches close after everyone has been disconnected for 90 seconds; rooms expire after a day without updates. Invite rooms have no account system or public matchmaking.

For local multiplayer development:

```sh
npm ci
npm run dev:online
# Open http://localhost:8787 in four independent browser tabs or devices.
node scripts/check-online.mjs http://localhost:8787
```

`npm run dev` remains a static, single-player-only preview. The Cloudflare deployment includes `worker/index.mjs`, the `ROOMS` and `REGISTRY` Durable Object bindings, and their SQLite migrations. The API runs on `/api/*`; only browser assets are publicly served. Room codes are issued by the registry, unknown codes are rejected, and create requests are rate limited. Deploying online play provisions the room backend on your Cloudflare account.
