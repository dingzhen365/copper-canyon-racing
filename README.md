# Copper Canyon

An original, offline, zero-dependency Canvas racing game. A folded canyon circuit combines a launch straight, a tight eastern hook and a climbing double S. Six distinct pixel vehicles race for three laps.

Run `node serve.ts` and open `http://localhost:8080`. Click **Enter the grid** or press Enter. Drive with arrows or WASD, brake before corners, hold Space to rotate into a drift, and cross the teal charge strip for a short acceleration burst. P pauses, R restarts and M toggles sound.

`npm test` runs deterministic simulation and keyboard-handler tests. `node scripts/verify.mjs` starts the server, drives a full race using Chromium keyboard events, captures four real JPEG screenshots, checks image caps, and builds the dossier twice to check byte equality. It requires permission to listen on localhost and launch Chromium.

See [REPORT.md](REPORT.md) for the current verification status. Browser validation and screenshots are still pending because the current execution environment denies local sockets. This is not yet a submission-ready build.

The kit infrastructure (`main.ts`, `serve.ts`, `vendor/makefun-game.ts`, `LICENSE`) is unchanged. All game source and procedural art were authored for this project. No external resources are loaded.
