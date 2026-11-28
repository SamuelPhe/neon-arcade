# NEON ARCADE

> A tiny browser arcade. Three games, personal bests, and achievements — built for the joy of pressing play.

**Live site:** https://samuelphe.github.io/neon-arcade/  
**Repository:** https://github.com/SamuelPhe/neon-arcade

## The games

| Game | Challenge | Goal |
| --- | --- | --- |
| **Neon Runner** | Endless runner | Jump over obstacles and build the highest distance score. |
| **Memory Flip** | Memory puzzle | Find all six matching pairs before the 45-second timer ends. |
| **Reflex Lab** | Reaction test | Complete five rounds and improve your average reaction time. |

## Highlights

- Dark neon visual identity with responsive desktop and mobile layouts.
- Three playable mini-games with keyboard and touch-friendly controls.
- Personal bests, total plays, and four unlockable achievements.
- Optional synthesized sound effects — no audio files required.
- A hidden easter egg waiting to be discovered.
- Progress saved locally in the browser with `localStorage`.
- No framework, build step, package manager, or backend required.

## Run locally

Open `index.html` directly, or use a local development server:

```bash
python -m http.server 8000
```

Visit http://localhost:8000.

## Deploy with GitHub Pages

1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose branch **`main`** and folder **`/ (root)`**, then save.
4. After the deployment completes, visit https://samuelphe.github.io/neon-arcade/.

The entry point (`index.html`) lives in the repository root, so no build command is needed.

## Project structure

```text
.
├── index.html
├── README.md
├── .nojekyll
└── assets/
    ├── favicon.svg
    ├── css/
    │   └── style.css
    └── js/
        ├── app.js
        └── games.js
```

## Notes on saved progress

Scores and achievements are stored in the current browser on the current device. They are not shared between visitors and will not automatically follow a player to another device. A global leaderboard would need a backend service.

---

Made to be played. Built with HTML, CSS, and JavaScript.
