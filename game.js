(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const LOGICAL_WIDTH = 800;
  const LOGICAL_HEIGHT = 600;

  const GameState = Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
  });

  const game = {
    state: GameState.MENU,
    elapsedTime: 0,
    lastTimestamp: 0,
    pulsePhase: 0,
  };

  function startGame() {
    game.state = GameState.PLAYING;
    game.elapsedTime = 0;
  }

  function togglePause() {
    if (game.state === GameState.PLAYING) {
      game.state = GameState.PAUSED;
    } else if (game.state === GameState.PAUSED) {
      game.state = GameState.PLAYING;
    }
  }

  function handleKeyDown(event) {
    if (event.code === "Space" || event.code === "Enter") {
      if (game.state === GameState.MENU) {
        event.preventDefault();
        startGame();
      }
    } else if (event.code === "Escape" || event.code === "KeyP") {
      if (game.state === GameState.PLAYING || game.state === GameState.PAUSED) {
        event.preventDefault();
        togglePause();
      }
    }
  }

  function handleCanvasClick() {
    if (game.state === GameState.MENU) {
      startGame();
    } else if (game.state === GameState.PAUSED) {
      togglePause();
    }
  }

  function update(dt) {
    game.pulsePhase += dt * 2.2;

    if (game.state === GameState.PLAYING) {
      game.elapsedTime += dt;
    }
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    gradient.addColorStop(0, "#0f172a");
    gradient.addColorStop(1, "#1e293b");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle grid for spatial landmark feel
    ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
    ctx.lineWidth = 1;
    const gridSize = 40;

    for (let x = gridSize; x < LOGICAL_WIDTH; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
      ctx.stroke();
    }

    for (let y = gridSize; y < LOGICAL_HEIGHT; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
      ctx.stroke();
    }
  }

  function drawMenu() {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Decorative landmark beacon
    const pulseRadius = 36 + Math.sin(game.pulsePhase) * 6;
    ctx.beginPath();
    ctx.arc(LOGICAL_WIDTH / 2, 190, pulseRadius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(LOGICAL_WIDTH / 2, 190, 14, 0, Math.PI * 2);
    ctx.fillStyle = "#38bdf8";
    ctx.fill();

    // Title
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 48px system-ui, -apple-system, sans-serif";
    ctx.fillText("Memory Landmark", LOGICAL_WIDTH / 2, 285);

    // Subtitle
    ctx.fillStyle = "#94a3b8";
    ctx.font = "18px system-ui, -apple-system, sans-serif";
    ctx.fillText("Phase 01 — Project Setup", LOGICAL_WIDTH / 2, 330);

    // Prompt
    const alpha = 0.65 + 0.35 * Math.sin(game.pulsePhase * 1.5);
    ctx.fillStyle = `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
    ctx.font = "600 20px system-ui, -apple-system, sans-serif";
    ctx.fillText("Click or Press Space to Start", LOGICAL_WIDTH / 2, 420);

    ctx.restore();
  }

  function drawPlaying() {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
    ctx.fillText("Game Loop Active", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 20);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "18px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      `Elapsed Time: ${game.elapsedTime.toFixed(1)}s  •  Press P or Esc to Pause`,
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT / 2 + 24
    );

    ctx.restore();
  }

  function drawPaused() {
    drawPlaying();

    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 40px system-ui, -apple-system, sans-serif";
    ctx.fillText("Paused", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 16);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "18px system-ui, -apple-system, sans-serif";
    ctx.fillText("Click or Press P / Esc to Resume", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 28);
    ctx.restore();
  }

  function render() {
    drawBackground();

    if (game.state === GameState.MENU) {
      drawMenu();
    } else if (game.state === GameState.PLAYING) {
      drawPlaying();
    } else if (game.state === GameState.PAUSED) {
      drawPaused();
    }
  }

  function gameLoop(timestamp) {
    if (!game.lastTimestamp) {
      game.lastTimestamp = timestamp;
    }

    const dt = Math.min((timestamp - game.lastTimestamp) / 1000, 0.1);
    game.lastTimestamp = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  function init() {
    canvas.width = LOGICAL_WIDTH;
    canvas.height = LOGICAL_HEIGHT;

    window.addEventListener("keydown", handleKeyDown);
    canvas.addEventListener("click", handleCanvasClick);

    requestAnimationFrame(gameLoop);
  }

  init();
})();
