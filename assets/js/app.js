(() => {
  const STORAGE_KEY = "neon-arcade-v1";
  const defaults = { sound: true, plays: 0, scores: { runner: 0, memory: 0, reflex: 0 }, completedMemory: false, history: [] };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        ...defaults,
        ...saved,
        scores: { ...defaults.scores, ...(saved.scores || {}) },
        history: Array.isArray(saved.history) ? saved.history : []
      };
    } catch {
      return { ...defaults, scores: { ...defaults.scores }, history: [] };
    }
  }

  let state = loadState();
  let activeCleanup = null;
  let toastTimer;
  let logoClicks = 0;
  let logoClickTimer;
  const modal = $("#game-modal");
  const stage = $("#game-stage");
  const soundButton = $("#sound-toggle");

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch { showToast("BROWSER STORAGE IS FULL OR DISABLED"); }
  }

  function playTone(type = "click") {
    if (!state.sound) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const tones = { click: [440, .045], score: [740, .12], win: [880, .22], error: [180, .15] };
      const [frequency, duration] = tones[type] || tones.click;
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.045, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + duration);
      oscillator.onended = () => context.close();
    } catch { /* Audio is optional; the games remain playable without it. */ }
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function achievements() {
    return {
      first: state.plays >= 1,
      runner: state.scores.runner >= 30,
      memory: state.completedMemory,
      marathon: state.plays >= 10
    };
  }

  function renderStats() {
    const unlocked = achievements();
    const count = Object.values(unlocked).filter(Boolean).length;
    $("#total-plays").textContent = String(state.plays).padStart(2, "0");
    $("#best-run").textContent = String(state.scores.runner).padStart(3, "0");
    $("#achievement-count").innerHTML = `${String(count).padStart(2, "0")}<span class="stat-muted"> / 04</span>`;
    $("#best-runner").textContent = String(state.scores.runner).padStart(3, "0");
    $("#best-memory").textContent = String(state.scores.memory).padStart(3, "0");
    $("#best-reflex").textContent = String(state.scores.reflex).padStart(3, "0");
    $$("[data-achievement]").forEach(item => {
      const isUnlocked = unlocked[item.dataset.achievement];
      item.classList.toggle("unlocked", isUnlocked);
      $(".achievement-lock", item).textContent = isUnlocked ? "UNLOCKED ✓" : "LOCKED";
    });
    soundButton.setAttribute("aria-pressed", String(state.sound));
    $("#sound-label").textContent = state.sound ? "SOUND ON" : "SOUND OFF";
    $(".sound-icon", soundButton).textContent = state.sound ? "♪" : "×";
  }

  function recordResult(gameId, score, result = {}) {
    const previous = state.scores[gameId] || 0;
    state.plays += 1;
    state.scores[gameId] = Math.max(previous, Math.max(0, Math.round(score)));
    if (gameId === "memory" && result.completed) state.completedMemory = true;
    state.history.unshift({ game: gameId, score: Math.max(0, Math.round(score)), date: Date.now() });
    state.history = state.history.slice(0, 20);
    saveState();
    renderStats();
    playTone("win");
    if (state.scores[gameId] > previous) showToast("NEW PERSONAL BEST — NICE WORK!");
  }

  function openGame(gameId) {
    const game = window.ArcadeGames?.[gameId];
    if (!game) return;
    if (activeCleanup) activeCleanup();
    stage.innerHTML = "";
    const metadata = {
      runner: ["GAME 001 / ENDLESS RUNNER", "NEON RUNNER"],
      memory: ["GAME 002 / CONCENTRATION", "MEMORY FLIP"],
      reflex: ["GAME 003 / SPEED TEST", "REFLEX LAB"]
    }[gameId];
    $("#modal-kicker").textContent = metadata[0];
    $("#modal-title").textContent = metadata[1];
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    playTone("click");
    activeCleanup = game(stage, {
      sound: playTone,
      complete: (score, result) => recordResult(gameId, score, result),
      replay: () => openGame(gameId),
      best: state.scores[gameId] || 0
    }) || null;
    $("#modal-close").focus();
  }

  function closeGame() {
    if (!modal.classList.contains("open")) return;
    if (activeCleanup) activeCleanup();
    activeCleanup = null;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    stage.innerHTML = "";
  }

  $$("[data-game]").forEach(button => button.addEventListener("click", () => openGame(button.dataset.game)));
  $("#modal-close").addEventListener("click", closeGame);
  modal.addEventListener("click", event => { if (event.target.matches("[data-close-modal]")) closeGame(); });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeGame();
  });

  soundButton.addEventListener("click", () => {
    state.sound = !state.sound;
    saveState();
    renderStats();
    playTone("click");
  });

  // A small hidden surprise: click the brand mark five times.
  $(".brand").addEventListener("click", () => {
    logoClicks += 1;
    clearTimeout(logoClickTimer);
    logoClickTimer = setTimeout(() => { logoClicks = 0; }, 1300);
    if (logoClicks >= 5) {
      logoClicks = 0;
      const secret = $("#secret-message");
      secret.classList.add("show");
      playTone("win");
      setTimeout(() => secret.classList.remove("show"), 2400);
    }
  });

  $("#year").textContent = new Date().getFullYear();
  renderStats();
})();
