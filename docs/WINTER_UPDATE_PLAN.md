# WebMinecraft Winter & Major Update

## Release direction

A major Bedrock-inspired update that preserves the current game, saves, multiplayer architecture, character system, and browser-first delivery. This is an additive upgrade, not a rewrite.

## Repository baseline

- Default branch: `main`
- Update branch: `winter-major-update`
- Runtime: Vite + Three.js ES modules
- Multiplayer server: Node.js + `ws`, under `Game_base/server`
- Client systems are already organized under `Game_base` (accounts, admin, assets, core, inventory, multiplayer, player, server, ui, world).
- Static textures and public assets remain under root `public/`.
- GitHub Pages deployment builds with `npm ci` and `npm run build`.
- A separate verification workflow also runs the Vite production build for pull requests and non-main pushes.

## Existing systems to protect

- Browser-based world saves and world synchronization
- World seeds and world types
- Existing chunk generation, visibility, and render-distance settings
- Water physics and water rendering
- Player controls, camera, and interaction
- Inventory, hotbar, crafting, and survival systems
- Character editor and appearance identity
- Multiplayer room/networking modes and player synchronization
- Account, friends, and player-data synchronization
- Existing Vite transform compatibility patches in `vite.config.js`

Do not move or replace these systems until their imports, persistence formats, and runtime dependencies are mapped and tested.

## Audit findings and risks

1. `Game_base/core/main.js` is the main runtime composition point. It creates the Three.js scene, renderer, camera, lighting, world, water, clouds, settings, and gameplay loop. Changes here have a wide regression radius.
2. `Game_base/world/world.js` owns block IDs, world seed state, chunk dimensions, render distance, and chunk-load concurrency. Existing saves may depend on stable block IDs and world serialization.
3. `Game_base/core/performance.js` applies device-specific settings at startup. Touch and low-power profiles intentionally reduce shadows, pixel ratio, and render distance.
4. `vite.config.js` contains source-transform compatibility patches for terrain, gameplay UI, TNT/gravel physics, multiplayer UI, and main runtime wiring. These patches are production behavior today and must be understood before refactoring their target files.
5. The server startup path includes a preparation step in `Game_base/server/start.js` and a watchdog/production entry point. Server changes need separate validation from the static site build.
6. The project already has dedicated build/deploy workflows. A successful local or CI production build is a release gate; no build has been run as part of this repository inspection.

## Work sequence

### Stage 0 — Baseline and regression map
- Record the current main commit and preserve it as the rollback point.
- Map runtime imports and startup order.
- Identify save schemas, block ID assumptions, and multiplayer message formats.
- Run the current production build and capture any pre-existing failures.
- Create a regression checklist for desktop, touch, singleplayer, and multiplayer.

### Stage 1 — Performance and rendering
- Profile chunk generation, chunk meshing, visibility updates, water updates, and render-loop costs.
- Fix measurable bottlenecks before adding expensive visual effects.
- Introduce graphics improvements behind settings/device profiles.
- Preserve low-power and touch-device defaults.

### Stage 2 — Winter event (isolated seasonal layer)
- Add a seasonal feature module that can be enabled/disabled without rewriting world generation.
- Start with client-side snowfall and winter ambience.
- Add opt-in world decoration and event rewards only after persistence behavior is defined.
- Never silently rewrite existing world blocks or saves when the event toggles.

### Stage 3 — World and gameplay improvements
- Expand terrain/biome variety only after documenting current generation and seed determinism.
- Improve interactions and inventory incrementally.
- Keep block IDs and saved-world compatibility stable; any schema change needs migration and backup coverage.

### Stage 4 — Multiplayer and character reliability
- Document all room modes and authoritative state paths.
- Verify block changes, world seeds, player appearance, join/leave, and reconnection behavior.
- Preserve existing server and player-hosted modes unless a measured defect requires a targeted change.

### Stage 5 — UI polish and release
- Keep the square-corner, dark-grey, Bedrock-inspired visual language.
- Verify desktop and mobile layouts.
- Run production build, save compatibility checks, and multiplayer smoke tests before merging.

## Release gates

- [ ] Existing singleplayer worlds load without data loss.
- [ ] Existing world seeds and block IDs remain compatible.
- [ ] Existing multiplayer room modes still connect.
- [ ] Block changes are visible to late joiners.
- [ ] Character appearance and saved character data remain intact.
- [ ] Desktop and touch-device performance are measured.
- [ ] Winter features can be disabled without damaging normal worlds.
- [ ] `npm run build` succeeds.
- [ ] GitHub Pages deployment succeeds.
- [ ] Multiplayer server smoke test succeeds.

## Working rule

Make small, reviewable commits on `winter-major-update`. Do not push experimental changes directly to `main`. Every change must state what existing behavior it touches and how it was verified.
