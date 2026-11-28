(() => {
  const symbols = ["✳", "◈", "⌁", "✦", "⚡", "◇"];
  const shuffle = items => [...items].sort(() => Math.random() - .5);
  const button = (label, extra = "") => `<button class="game-button ${extra}" type="button">${label}</button>`;

  function memory(root, api) {
    root.innerHTML = `
      <div class="game-hud"><span>TIME LEFT <b id="memory-time">45</b>S</span><span>PAIRS <b id="memory-pairs">0 / 6</b></span><span>MOVES <b id="memory-moves">0</b></span></div>
      <div class="memory-board" aria-label="Kartu memory game"></div>
      <div class="runner-help">FIND ALL SIX PAIRS BEFORE TIME RUNS OUT.</div>`;
    const board = root.querySelector(".memory-board");
    const timeLabel = root.querySelector("#memory-time");
    const pairLabel = root.querySelector("#memory-pairs");
    const movesLabel = root.querySelector("#memory-moves");
    let cards = shuffle([...symbols, ...symbols]).map((symbol, id) => ({ id, symbol, matched: false }));
    let selected = [];
    let moves = 0;
    let pairs = 0;
    let seconds = 45;
    let locked = false;
    let finished = false;
    let timer = null;
    let mismatchTimer = null;

    cards.forEach(card => {
      const tile = document.createElement("button");
      tile.className = "memory-tile";
      tile.type = "button";
      tile.textContent = "?";
      tile.setAttribute("aria-label", "Kartu tertutup");
      tile.addEventListener("click", () => {
        if (locked || finished || card.matched || selected.some(item => item.card.id === card.id)) return;
        api.sound("click");
        tile.textContent = card.symbol;
        tile.classList.add("revealed");
        tile.setAttribute("aria-label", `Kartu ${card.symbol}`);
        selected.push({ card, tile });
        if (selected.length === 2) {
          moves += 1;
          movesLabel.textContent = moves;
          const [first, second] = selected;
          if (first.card.symbol === second.card.symbol) {
            first.card.matched = second.card.matched = true;
            first.tile.classList.replace("revealed", "matched");
            second.tile.classList.replace("revealed", "matched");
            first.tile.disabled = second.tile.disabled = true;
            selected = [];
            pairs += 1;
            pairLabel.textContent = `${pairs} / 6`;
            api.sound("score");
            if (pairs === 6) finish(true);
          } else {
            locked = true;
            mismatchTimer = setTimeout(() => {
              mismatchTimer = null;
              selected.forEach(item => {
                item.tile.textContent = "?";
                item.tile.classList.remove("revealed");
                item.tile.setAttribute("aria-label", "Kartu tertutup");
              });
              selected = [];
              locked = false;
            }, 650);
          }
        }
      });
      board.append(tile);
    });

    function finish(won) {
      if (finished) return;
      finished = true;
      clearInterval(timer);
      clearTimeout(mismatchTimer);
      mismatchTimer = null;
      const score = won ? Math.max(100, pairs * 100 + seconds * 10 - moves * 3) : pairs * 80;
      api.complete(score, { completed: won });
      root.innerHTML = `<div class="result-panel"><div class="game-symbol">${won ? "✦" : "⌁"}</div><h3>${won ? "MEMORY MASTERED." : "TIME IS UP."}</h3><div class="result-score">${score}</div><div class="result-caption">${won ? `ALL PAIRS FOUND IN ${moves} MOVES` : `${pairs} OF 6 PAIRS FOUND`}</div><div class="game-actions">${button("PLAY AGAIN")}<button class="game-button secondary" type="button" data-close>BACK TO ARCADE</button></div></div>`;
      root.querySelector(".game-button").addEventListener("click", api.replay);
      root.querySelector("[data-close]").addEventListener("click", () => document.querySelector("#modal-close").click());
    }

    timer = setInterval(() => {
      seconds -= 1;
      timeLabel.textContent = seconds;
      if (seconds <= 0) finish(false);
    }, 1000);
    return () => {
      clearInterval(timer);
      clearTimeout(mismatchTimer);
    };
  }

  function reflex(root, api) {
    root.innerHTML = `
      <div class="game-hud"><span>ROUND <b id="reflex-round">01 / 05</b></span><span>BEST <b>${api.best || 0}</b> MS</span></div>
      <div class="round-dots"><span></span><span></span><span></span><span></span><span></span></div>
      <button class="reflex-box" id="reflex-box" type="button"><span><h3>READY?</h3><p>PRESS TO START</p></span></button>
      <div class="runner-help">WAIT FOR THE GREEN SIGNAL. DON'T CLICK TOO EARLY.</div>`;
    const box = root.querySelector("#reflex-box");
    const roundLabel = root.querySelector("#reflex-round");
    const dots = [...root.querySelectorAll(".round-dots span")];
    let round = 0;
    let startedAt = 0;
    let timeout = null;
    let phase = "intro";
    let results = [];
    let finished = false;

    function setMessage(title, subtitle, className = "") {
      box.className = `reflex-box ${className}`;
      box.innerHTML = `<span><h3>${title}</h3><p>${subtitle}</p></span>`;
    }

    function schedule(callback, delay) {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        timeout = null;
        callback();
      }, delay);
    }

    function nextRound() {
      phase = "waiting";
      roundLabel.textContent = `${String(round + 1).padStart(2, "0")} / 05`;
      setMessage("WAIT FOR IT...", "CLICK ONLY WHEN THE SCREEN TURNS GREEN", "waiting");
      schedule(() => {
        phase = "ready";
        startedAt = performance.now();
        setMessage("TAP NOW!", "CLICK AS FAST AS YOU CAN", "ready");
      }, 1400 + Math.random() * 2300);
    }

    function finish() {
      if (finished) return;
      finished = true;
      const average = Math.round(results.reduce((sum, value) => sum + value, 0) / results.length);
      const score = Math.max(0, 1000 - average);
      api.complete(score);
      root.innerHTML = `<div class="result-panel"><div class="game-symbol">⚡</div><h3>REACTION COMPLETE.</h3><div class="result-score">${average}<small style="font-size:15px">ms</small></div><div class="result-caption">AVERAGE REACTION TIME · SCORE ${score}</div><div class="game-actions">${button("TRY AGAIN")}<button class="game-button secondary" type="button" data-close>BACK TO ARCADE</button></div></div>`;
      root.querySelector(".game-button").addEventListener("click", api.replay);
      root.querySelector("[data-close]").addEventListener("click", () => document.querySelector("#modal-close").click());
    }

    box.addEventListener("click", () => {
      if (finished) return;
      if (phase === "intro") {
        api.sound("click");
        nextRound();
      } else if (phase === "waiting") {
        clearTimeout(timeout);
        phase = "early";
        api.sound("error");
        setMessage("TOO SOON!", "WAIT FOR THE GREEN SIGNAL", "too-soon");
        schedule(() => { phase = "intro"; setMessage("TRY AGAIN?", "PRESS TO START THE NEXT ROUND"); }, 800);
      } else if (phase === "ready") {
        const elapsed = Math.round(performance.now() - startedAt);
        results.push(elapsed);
        dots[round].classList.add("done");
        round += 1;
        api.sound("score");
        if (round >= 5) finish();
        else {
          phase = "between";
          setMessage(`${elapsed} MS`, "NICE. TAP FOR THE NEXT ROUND.");
          roundLabel.textContent = `${String(round + 1).padStart(2, "0")} / 05`;
          phase = "next";
        }
      } else if (phase === "next") nextRound();
    });
    return () => clearTimeout(timeout);
  }

  function runner(root, api) {
    root.innerHTML = `
      <div class="game-hud"><span>DISTANCE <b id="runner-score">000</b></span><span>BEST <b>${api.best || 0}</b></span><span>LEVEL <b id="runner-level">01</b></span></div>
      <div class="runner-wrap"><canvas class="runner-canvas" id="runner-canvas" width="900" height="330" aria-label="Neon Runner game"></canvas></div>
      <div class="runner-help">SPACE / ↑ / TAP TO JUMP — AVOID THE OBSTACLES.</div>
      <div class="game-actions"><button class="game-button" id="runner-start">START RUN</button></div>`;
    const canvas = root.querySelector("#runner-canvas");
    const ctx = canvas.getContext("2d");
    const scoreLabel = root.querySelector("#runner-score");
    const levelLabel = root.querySelector("#runner-level");
    const startButton = root.querySelector("#runner-start");
    let raf = 0;
    let running = false;
    let score = 0;
    let speed = 5;
    let spawn = 0;
    let lastTime = 0;
    let player = { x: 115, y: 250, vy: 0, width: 25, height: 32, grounded: true };
    let obstacles = [];
    let stars = Array.from({ length: 36 }, () => ({ x: Math.random() * canvas.width, y: Math.random() * 200, size: Math.random() * 1.8 + .4 }));
    const ground = 285;

    function jump() {
      if (!running) return;
      if (player.grounded) {
        player.vy = -12.5;
        player.grounded = false;
        api.sound("click");
      }
    }

    function keyHandler(event) {
      if (["Space", "ArrowUp"].includes(event.code)) {
        event.preventDefault();
        jump();
      }
    }
    document.addEventListener("keydown", keyHandler);
    canvas.addEventListener("pointerdown", jump);

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, "#202441"); bg.addColorStop(1, "#111827");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
      stars.forEach(star => { ctx.fillStyle = "#c3c7e8"; ctx.globalAlpha = .35 + Math.sin((score + star.x) * .02) * .2; ctx.fillRect(star.x, star.y, star.size, star.size); });
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#a58bff"; ctx.globalAlpha = .12;
      for (let i = 0; i < 10; i++) ctx.fillRect(i * 105 - (score * 2 % 105), 0, 1, ground);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#c2ff69"; ctx.shadowColor = "#c2ff69"; ctx.shadowBlur = 12; ctx.fillRect(0, ground, canvas.width, 2); ctx.shadowBlur = 0;
      ctx.fillStyle = "#a58bff";
      for (let i = 0; i < 18; i++) ctx.fillRect(i * 58 - (score * 4 % 58), ground + 17, 25, 1);
      // Player
      ctx.fillStyle = "#c2ff69"; ctx.shadowColor = "#c2ff69"; ctx.shadowBlur = 14;
      ctx.fillRect(player.x, player.y, player.width, player.height);
      ctx.fillStyle = "#151b27"; ctx.fillRect(player.x + 15, player.y + 7, 5, 5); ctx.shadowBlur = 0;
      // Obstacles
      obstacles.forEach(obstacle => {
        ctx.fillStyle = "#a58bff"; ctx.shadowColor = "#a58bff"; ctx.shadowBlur = 12;
        ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
        ctx.fillStyle = "#ded5ff"; ctx.fillRect(obstacle.x + 3, obstacle.y + 3, 3, obstacle.height - 6);
      });
      ctx.shadowBlur = 0;
    }

    function endRun() {
      running = false; cancelAnimationFrame(raf);
      startButton.disabled = false;
      const finalScore = Math.floor(score);
      api.complete(finalScore);
      root.querySelector(".runner-help").textContent = "RUN OVER — CAN YOU BEAT THAT SCORE?";
      startButton.textContent = "RUN AGAIN";
      startButton.focus();
      startButton.dataset.ended = "true";
    }

    function frame(time) {
      if (!running) return;
      const delta = Math.min((time - (lastTime || time)) / 16.67, 2.5);
      lastTime = time;
      score += .12 * delta * speed;
      speed = Math.min(5 + score / 65, 11);
      levelLabel.textContent = String(Math.min(99, 1 + Math.floor(score / 30))).padStart(2, "0");
      scoreLabel.textContent = String(Math.floor(score)).padStart(3, "0");
      player.vy += .68 * delta;
      player.y += player.vy * delta;
      if (player.y + player.height >= ground) { player.y = ground - player.height; player.vy = 0; player.grounded = true; }
      spawn -= delta;
      if (spawn <= 0) {
        const height = 25 + Math.random() * 32;
        obstacles.push({ x: canvas.width + 10, y: ground - height, width: 17 + Math.random() * 9, height });
        spawn = 72 + Math.random() * 40 - speed * 2;
      }
      obstacles.forEach(obstacle => obstacle.x -= speed * delta * 1.5);
      obstacles = obstacles.filter(obstacle => obstacle.x + obstacle.width > -5);
      for (const obstacle of obstacles) {
        if (player.x + player.width - 5 > obstacle.x && player.x + 5 < obstacle.x + obstacle.width && player.y + player.height - 3 > obstacle.y) { endRun(); break; }
      }
      draw();
      if (running) raf = requestAnimationFrame(frame);
    }

    startButton.addEventListener("click", () => {
      if (running) return;
      score = 0; speed = 5; spawn = 20; obstacles = []; lastTime = 0;
      player = { x: 115, y: ground - 32, vy: 0, width: 25, height: 32, grounded: true };
      running = true; startButton.textContent = "RUNNING..."; startButton.disabled = true; startButton.dataset.ended = "false";
      root.querySelector(".runner-help").textContent = "SPACE / ↑ / TAP TO JUMP — KEEP MOVING.";
      raf = requestAnimationFrame(frame);
    });
    draw();
    return () => { running = false; cancelAnimationFrame(raf); document.removeEventListener("keydown", keyHandler); canvas.removeEventListener("pointerdown", jump); };
  }

  window.ArcadeGames = { runner, memory, reflex };
})();
