# NEON ARCADE

> A little browser arcade. Three games, personal bests, achievements, original synth audio, and offline play.

**Live site:** https://samuelphe.github.io/neon-arcade/  
**Repository:** https://github.com/SamuelPhe/neon-arcade  
**Creator:** [Samuel Phe](https://github.com/SamuelPhe)

## The games

| Game | Challenge | Goal |
| --- | --- | --- |
| **Neon Runner** | Endless runner | Jump over obstacles and build the highest distance score. |
| **Memory Flip** | Memory puzzle | Find all six matching pairs before the 45-second timer ends. |
| **Reflex Lab** | Reaction test | Complete five rounds and improve your average reaction time. |

## Highlights

- Dark neon identity with responsive desktop and mobile layouts.
- Three playable games with keyboard and touch-friendly controls.
- Wider **Reflex Lab** play area on desktop.
- Synthesized sound effects, original looping arcade music, and master volume control.
- Personal bests, total plays, and four unlockable achievements.
- A hidden easter egg waiting to be discovered.
- Installable as a Progressive Web App (PWA) on supported browsers.
- Offline-ready: the first successful online visit caches the page and game assets.
- Progress saved locally in the browser with `localStorage`.
- No framework, build step, package manager, backend, or external audio files required.

## Run locally

Open `index.html` directly for a basic preview, or use a local server to test the service worker and PWA:

```bash
python -m http.server 8000
```

Visit http://localhost:8000.

## Install and play offline

1. Open the live site while connected to the internet.
2. Wait for the page to finish loading so the service worker can cache the arcade assets.
3. On supported browsers, use **Install App** when the browser offers it. On iPhone/iPad, use Share → Add to Home Screen.
4. Open NEON ARCADE once after installation. The cached games can then be opened without an internet connection.

The first visit and first cache installation require internet. Updates are fetched when online; a newly deployed version replaces the previous cache.

## Deploy with GitHub Pages

1. Open **Settings → Pages**.
2. Choose **Deploy from a branch**, branch **`main`**, folder **`/ (root)`**.
3. Save and wait for the Pages deployment workflow to finish.

## Project structure

```text
.
├── index.html
├── manifest.webmanifest
├── sw.js
├── README.md
├── .nojekyll
└── assets/
    ├── favicon.svg
    ├── pwa-icon.svg
    ├── css/style.css
    └── js/
        ├── app.js
        └── games.js
```

## Saved progress

Scores and achievements are stored in the current browser on the current device. They are not shared between visitors and will not automatically follow a player to another device. A global leaderboard would need a backend service.

---

**Designed & developed by [Samuel Phe](https://github.com/SamuelPhe).**  
Made to be played. Built with HTML, CSS, and JavaScript.
