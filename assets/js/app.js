(() => {
  const STORAGE_KEY = "neon-arcade-v1";
  const defaults = { sound: true, music: false, volume: 35, plays: 0, scores: { runner: 0, memory: 0, reflex: 0 }, completedMemory: false, history: [] };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        ...defaults,
        ...saved,
        music: saved.music === true,
        volume: Number.isFinite(saved.volume) ? Math.min(100, Math.max(0, saved.volume)) : defaults.volume,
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
  let audioContext = null;
  let masterGain = null;
  let musicTimer = null;
  let musicStep = 0;
  let installPrompt = null;
  const modal = $("#game-modal");
  const modalPanel = $(".modal-panel", modal);
  const stage = $("#game-stage");
  const soundButton = $("#sound-toggle");
  const musicButton = $("#music-toggle");
  const volumeControl = $("#volume-control");
  const installButton = $("#install-button");

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch { showToast("BROWSER STORAGE IS FULL OR DISABLED"); }
  }

  function ensureAudio() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      if (!audioContext) {
        audioContext = new AudioContextClass();
        masterGain = audioContext.createGain();
        masterGain.gain.value = state.volume / 100;
        masterGain.connect(audioContext.destination);
      }
      if (audioContext.state === "suspended") audioContext.resume();
      return audioContext;
    } catch {
      showToast("AUDIO IS NOT AVAILABLE IN THIS BROWSER");
      return null;
    }
  }

  function playTone(type = "click") {
    if (!state.sound) return;
    const context = ensureAudio();
    if (!context) return;
    const tones = { click: [440, .07], score: [740, .12], win: [880, .22], error: [180, .15] };
    const [frequency, duration] = tones[type] || tones.click;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const now = context.currentTime;
    oscillator.type = type === "error" ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(frequency, now);
    envelope.gain.setValueAtTime(.0001, now);
    envelope.gain.exponentialRampToValueAtTime(.24, now + .012);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(masterGain);
    oscillator.start(now);
    oscillator.stop(now + duration + .02);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  }

  // Original synthesized arcade loop: no external audio files or network required.
  function musicNote() {
    if (!state.music || !audioContext || document.hidden) return;
    const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46, 523.25, 659.25, 783.99, 987.77, 880, 783.99, 659.25, 587.33];
    const frequency = notes[musicStep % notes.length];
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(frequency, now);
    envelope.gain.setValueAtTime(.0001, now);
    envelope.gain.exponentialRampToValueAtTime(.065, now + .025);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + .2);
    oscillator.connect(envelope);
    envelope.connect(masterGain);
    oscillator.start(now);
    oscillator.stop(now + .22);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    musicStep += 1;
  }

  function startMusic() {
    if (!state.music || musicTimer) return;
    if (!ensureAudio()) return;
    musicStep = 0;
    musicNote();
    musicTimer = setInterval(musicNote, 240);
  }

  function stopMusic() {
    clearInterval(musicTimer);
    musicTimer = null;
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
    musicButton.setAttribute("aria-pressed", String(state.music));
    $("#sound-state").textContent = state.sound ? "ON" : "OFF";
    $("#music-state").textContent = state.music ? "ON" : "OFF";
    $("#sound-label").textContent = state.sound ? "AUDIO ON" : "AUDIO OFF";
    $(".sound-icon", soundButton.parentElement).textContent = state.sound ? "♪" : "×";
    volumeControl.value = state.volume;
    $("#volume-value").textContent = `${state.volume}%`;
    if (masterGain) masterGain.gain.setTargetAtTime(state.volume / 100, audioContext.currentTime, .04);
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
    modalPanel.classList.toggle("reflex-mode", gameId === "reflex");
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
    modalPanel.classList.remove("reflex-mode");
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    stage.innerHTML = "";
  }

  $$("[data-game]").forEach(button => button.addEventListener("click", () => openGame(button.dataset.game)));
  $("#modal-close").addEventListener("click", closeGame);
  modal.addEventListener("click", event => { if (event.target.matches("[data-close-modal]")) closeGame(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeGame(); });

  soundButton.addEventListener("click", () => {
    state.sound = !state.sound;
    saveState();
    renderStats();
    playTone("click");
  });

  musicButton.addEventListener("click", () => {
    state.music = !state.music;
    saveState();
    renderStats();
    if (state.music) startMusic();
    else stopMusic();
    playTone("click");
  });

  volumeControl.addEventListener("input", () => {
    state.volume = Number(volumeControl.value);
    saveState();
    renderStats();
  });

  document.addEventListener("visibilitychange", () => {
    if (!audioContext) return;
    if (document.hidden) audioContext.suspend();
    else if (state.music || state.sound) audioContext.resume();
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

  // Install prompt is only shown by browsers that support the PWA prompt.
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    installButton.hidden = false;
  });
  installButton.addEventListener("click", async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    installButton.hidden = true;
  });
  window.addEventListener("appinstalled", () => {
    installButton.hidden = true;
    showToast("NEON ARCADE INSTALLED — HAVE FUN!");
  });

  // The first successful visit caches the whole arcade for later offline play.
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => showToast("OFFLINE CACHE COULD NOT BE STARTED"));
    });
  }
  window.addEventListener("offline", () => showToast("OFFLINE MODE — ARCADE READY"));
  window.addEventListener("online", () => showToast("BACK ONLINE — WELCOME BACK"));

  $("#year").textContent = new Date().getFullYear();
  renderStats();
  if (state.music) {
    // Browsers require a user gesture before starting audio after reload.
    state.music = false;
    saveState();
    renderStats();
  }
})();