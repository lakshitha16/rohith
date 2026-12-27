(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const LOGICAL_WIDTH = 800;
  const LOGICAL_HEIGHT = 600;
  const PIXEL = 4; // Base pixel-art unit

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

  const keys = new Set();

  const player = {
    x: LOGICAL_WIDTH / 2 - 16,
    y: LOGICAL_HEIGHT / 2 - 20,
    width: 32,
    height: 40,
    speed: 190,
    facing: "down",
    isMoving: false,
    walkTimer: 0,
  };

  // Pre-generated static environment details (grass tufts, flowers, fireflies)
  const grassTufts = [];
  const flowers = [];
  const fireflies = [];

  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function initEnvironmentDetails() {
    const rand = seededRandom(42);

    for (let i = 0; i < 95; i++) {
      grassTufts.push({
        x: Math.floor((rand() * LOGICAL_WIDTH) / PIXEL) * PIXEL,
        y: Math.floor((rand() * LOGICAL_HEIGHT) / PIXEL) * PIXEL,
        variant: Math.floor(rand() * 3),
      });
    }

    const flowerColors = ["#f472b6", "#facc15", "#60a5fa", "#fb923c", "#f8fafc"];
    for (let i = 0; i < 36; i++) {
      flowers.push({
        x: Math.floor((rand() * LOGICAL_WIDTH) / PIXEL) * PIXEL,
        y: Math.floor((rand() * LOGICAL_HEIGHT) / PIXEL) * PIXEL,
        color: flowerColors[Math.floor(rand() * flowerColors.length)],
      });
    }

    for (let i = 0; i < 18; i++) {
      fireflies.push({
        baseX: rand() * LOGICAL_WIDTH,
        baseY: rand() * LOGICAL_HEIGHT,
        phase: rand() * Math.PI * 2,
        speed: 0.8 + rand() * 1.2,
        radius: 6 + rand() * 12,
      });
    }
  }

  function startGame() {
    game.state = GameState.PLAYING;
    game.elapsedTime = 0;
    player.x = LOGICAL_WIDTH / 2 - player.width / 2;
    player.y = LOGICAL_HEIGHT / 2 - player.height / 2;
    player.facing = "down";
    player.isMoving = false;
    player.walkTimer = 0;
  }

  function togglePause() {
    if (game.state === GameState.PLAYING) {
      game.state = GameState.PAUSED;
    } else if (game.state === GameState.PAUSED) {
      game.state = GameState.PLAYING;
    }
  }

  function handleKeyDown(event) {
    keys.add(event.code);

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
    } else if (
      event.code === "ArrowUp" ||
      event.code === "ArrowDown" ||
      event.code === "ArrowLeft" ||
      event.code === "ArrowRight"
    ) {
      event.preventDefault();
    }
  }

  function handleKeyUp(event) {
    keys.delete(event.code);
  }

  function handleCanvasClick() {
    if (game.state === GameState.MENU) {
      startGame();
    } else if (game.state === GameState.PAUSED) {
      togglePause();
    }
  }

  function updatePlayer(dt) {
    let dx = 0;
    let dy = 0;

    if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const length = Math.hypot(dx, dy);
      dx /= length;
      dy /= length;

      if (Math.abs(dx) > Math.abs(dy)) {
        player.facing = dx < 0 ? "left" : "right";
      } else {
        player.facing = dy < 0 ? "up" : "down";
      }

      player.x += dx * player.speed * dt;
      player.y += dy * player.speed * dt;
      player.isMoving = true;
      player.walkTimer += dt * 10;
    } else {
      player.isMoving = false;
      player.walkTimer = 0;
    }

    // Clamp player inside canvas boundaries
    player.x = Math.max(0, Math.min(LOGICAL_WIDTH - player.width, player.x));
    player.y = Math.max(0, Math.min(LOGICAL_HEIGHT - player.height, player.y));
  }

  function update(dt) {
    game.pulsePhase += dt * 2.2;

    if (game.state === GameState.PLAYING) {
      game.elapsedTime += dt;
      updatePlayer(dt);
    }
  }

  function pxRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawGrassland() {
    // Base lush meadow green
    pxRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, "#3b7a47");

    // Subtle pixel-art grass patches
    const patches = [
      { x: 40, y: 60, w: 180, h: 120, c: "#438a50" },
      { x: 520, y: 80, w: 220, h: 140, c: "#346e3f" },
      { x: 140, y: 380, w: 240, h: 160, c: "#438a50" },
      { x: 560, y: 400, w: 200, h: 150, c: "#346e3f" },
      { x: 300, y: 200, w: 200, h: 180, c: "#458e52" },
    ];
    for (const p of patches) {
      pxRect(p.x, p.y, p.w, p.h, p.c);
    }

    // Grass tufts
    for (const t of grassTufts) {
      const c = t.variant === 0 ? "#2d6036" : t.variant === 1 ? "#53a35e" : "#285731";
      pxRect(t.x, t.y, PIXEL, PIXEL * 2, c);
      pxRect(t.x + PIXEL * 2, t.y - PIXEL, PIXEL, PIXEL * 3, c);
      pxRect(t.x + PIXEL * 4, t.y, PIXEL, PIXEL * 2, c);
    }

    // Wildflowers
    for (const f of flowers) {
      pxRect(f.x, f.y, PIXEL, PIXEL, f.color);
      pxRect(f.x + PIXEL, f.y + PIXEL, PIXEL, PIXEL, "#fef08a");
    }
  }

  function drawStonePaths() {
    // Connecting stone paths between landmarks
    const pathSegments = [
      // Horizontal main path
      { x: 150, y: 288, w: 500, h: 44 },
      // Vertical path to North Shrine
      { x: 378, y: 120, w: 44, h: 180 },
      // Vertical path to South Fountain
      { x: 378, y: 310, w: 44, h: 180 },
      // Branch to West Ruins
      { x: 150, y: 160, w: 40, h: 140 },
      // Branch to East Sundial
      { x: 610, y: 300, w: 40, h: 140 },
    ];

    // Dirt border under stones
    for (const seg of pathSegments) {
      pxRect(seg.x - 4, seg.y - 4, seg.w + 8, seg.h + 8, "#6b5b45");
      pxRect(seg.x, seg.y, seg.w, seg.h, "#8c7b65");
    }

    // Cobblestone pattern
    const stones = [
      // Main horizontal stones
      ...Array.from({ length: 18 }, (_, i) => ({
        x: 160 + i * 28,
        y: 294 + (i % 2) * 14,
        w: 20,
        h: 16,
      })),
      // North vertical stones
      ...Array.from({ length: 6 }, (_, i) => ({
        x: 384 + (i % 2) * 12,
        y: 130 + i * 26,
        w: 18,
        h: 18,
      })),
      // South vertical stones
      ...Array.from({ length: 6 }, (_, i) => ({
        x: 384 + (i % 2) * 12,
        y: 332 + i * 26,
        w: 18,
        h: 18,
      })),
    ];

    for (const s of stones) {
      pxRect(s.x, s.y, s.w, s.h, "#a8a29e");
      pxRect(s.x, s.y, s.w, PIXEL, "#d6d3d1"); // top highlight
      pxRect(s.x, s.y + s.h - PIXEL, s.w, PIXEL, "#78716c"); // bottom shadow
    }
  }

  function drawAncientRuins() {
    // 1. North-West Broken Temple Ruins
    pxRect(90, 80, 140, 84, "#57534e"); // stone platform
    pxRect(94, 84, 132, 76, "#78716c");
    pxRect(102, 92, 116, 60, "#44403c"); // inner shadow

    // Broken pillars on platform
    drawPillar(104, 62, 48);
    drawPillar(196, 70, 40);
    // Fallen stone block
    pxRect(142, 118, 36, 16, "#a8a29e");
    pxRect(142, 118, 36, 4, "#d6d3d1");
    // Moss accents
    pxRect(104, 96, 16, 8, "#4d7c0f");
    pxRect(188, 128, 24, 8, "#4d7c0f");

    // 2. South-West Ruined Archway
    pxRect(84, 420, 24, 80, "#78716c");
    pxRect(168, 420, 24, 80, "#78716c");
    pxRect(80, 412, 116, 18, "#a8a29e");
    pxRect(80, 412, 116, 4, "#d6d3d1");
    pxRect(96, 416, 20, 8, "#4d7c0f"); // moss
  }

  function drawPillar(x, y, height) {
    pxRect(x, y, 20, height, "#a8a29e");
    pxRect(x, y, 4, height, "#d6d3d1"); // left highlight
    pxRect(x + 16, y, 4, height, "#57534e"); // right shadow
    pxRect(x - 4, y, 28, 8, "#d6d3d1"); // capital
    pxRect(x - 4, y + height - 6, 28, 6, "#78716c"); // base
  }

  function drawLandmarks() {
    // 1. Central Ancient Obelisk / Crystal Shrine (North-Center)
    pxRect(356, 76, 88, 48, "#57534e");
    pxRect(364, 80, 72, 40, "#78716c");
    // Obelisk body
    pxRect(384, 34, 32, 56, "#94a3b8");
    pxRect(388, 26, 24, 10, "#cbd5e1");
    pxRect(394, 20, 12, 8, "#e2e8f0");
    // Glowing rune crystal
    const glow = 0.7 + 0.3 * Math.sin(game.pulsePhase * 1.5);
    pxRect(394, 46, 12, 20, `rgba(56, 189, 248, ${glow.toFixed(2)})`);
    pxRect(398, 50, 4, 12, "#e0f2fe");

    // 2. South-Center Mossy Fountain
    pxRect(352, 470, 96, 64, "#57534e");
    pxRect(360, 476, 80, 52, "#0284c7"); // water
    // Shimmering water pixels
    const shimmerOffset = Math.floor((Math.sin(game.pulsePhase) + 1) * 4) * PIXEL;
    pxRect(372 + shimmerOffset, 492, 16, 4, "#7dd3fc");
    pxRect(396 - shimmerOffset, 508, 12, 4, "#bae6fd");
    // Fountain center spout
    pxRect(392, 484, 16, 24, "#a8a29e");
    pxRect(396, 480, 8, 6, "#e2e8f0");

    // 3. East Rune Sundial
    pxRect(588, 420, 84, 68, "#57534e");
    pxRect(596, 426, 68, 56, "#a8a29e");
    pxRect(604, 434, 52, 40, "#78716c");
    // Gnomon
    pxRect(626, 438, 8, 24, "#facc15");
    pxRect(622, 458, 16, 6, "#ca8a04");

    // 4. North-East Standing Stones Circle
    drawPillar(610, 96, 44);
    drawPillar(664, 114, 38);
    drawPillar(636, 140, 34);
  }

  function drawTree(x, y, scale = 1) {
    const s = scale;
    // Shadow
    pxRect(x + 4 * s, y + 44 * s, 32 * s, 8 * s, "rgba(0, 0, 0, 0.25)");
    // Trunk
    pxRect(x + 14 * s, y + 28 * s, 12 * s, 20 * s, "#78350f");
    pxRect(x + 14 * s, y + 28 * s, 4 * s, 20 * s, "#92400e");
    // Canopy layers (pixel-art style)
    pxRect(x + 4 * s, y + 12 * s, 32 * s, 20 * s, "#166534");
    pxRect(x, y + 16 * s, 40 * s, 12 * s, "#15803d");
    pxRect(x + 8 * s, y + 4 * s, 24 * s, 16 * s, "#22c55e");
    pxRect(x + 12 * s, y, 16 * s, 8 * s, "#4ade80");
  }

  function drawTrees() {
    const treePositions = [
      { x: 16, y: 18, s: 1.1 },
      { x: 248, y: 20, s: 1.0 },
      { x: 484, y: 24, s: 1.05 },
      { x: 730, y: 24, s: 1.1 },
      { x: 18, y: 220, s: 1.0 },
      { x: 736, y: 230, s: 1.05 },
      { x: 20, y: 510, s: 1.1 },
      { x: 240, y: 520, s: 0.95 },
      { x: 500, y: 516, s: 1.0 },
      { x: 728, y: 506, s: 1.1 },
    ];

    for (const t of treePositions) {
      drawTree(t.x, t.y, t.s);
    }
  }

  function drawFireflies() {
    for (const f of fireflies) {
      const t = game.pulsePhase * f.speed + f.phase;
      const x = f.baseX + Math.cos(t) * f.radius;
      const y = f.baseY + Math.sin(t * 1.3) * f.radius;
      const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2));
      ctx.fillStyle = `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(x), Math.round(y), PIXEL, PIXEL);
    }
  }

  function drawEnvironment() {
    drawGrassland();
    drawStonePaths();
    drawAncientRuins();
    drawLandmarks();
    drawTrees();
    drawFireflies();
  }

  function drawMenu() {
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Title
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 48px system-ui, -apple-system, sans-serif";
    ctx.fillText("Memory Landmark", LOGICAL_WIDTH / 2, 240);

    // Subtitle
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "18px system-ui, -apple-system, sans-serif";
    ctx.fillText("Phase 02 — Pixel-Art Adventure Environment", LOGICAL_WIDTH / 2, 286);

    // Prompt
    const alpha = 0.7 + 0.3 * Math.sin(game.pulsePhase * 1.5);
    ctx.fillStyle = `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
    ctx.font = "600 20px system-ui, -apple-system, sans-serif";
    ctx.fillText("Click or Press Space to Explore", LOGICAL_WIDTH / 2, 360);

    ctx.restore();
  }

  function drawPlayingHUD() {
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
    ctx.fillRect(16, 16, 260, 34);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, 260, 34);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "600 14px system-ui, -apple-system, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText(`Time: ${game.elapsedTime.toFixed(1)}s  •  P / Esc: Pause`, 28, 33);
    ctx.restore();
  }

  function drawPaused() {
    drawPlayingHUD();

    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 40px system-ui, -apple-system, sans-serif";
    ctx.fillText("Paused", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 16);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "18px system-ui, -apple-system, sans-serif";
    ctx.fillText("Click or Press P / Esc to Resume", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 28);
    ctx.restore();
  }

  function drawPlayer() {
    const x = Math.round(player.x);
    const y = Math.round(player.y);
    const step = player.isMoving ? Math.sin(player.walkTimer) : 0;
    const bob = player.isMoving ? Math.abs(Math.cos(player.walkTimer)) * 2 : 0;

    // Ground shadow
    pxRect(x + 4, y + 34, 24, 6, "rgba(0, 0, 0, 0.3)");

    // Boots (animated walk cycle)
    const leftBootOffset = step > 0.2 ? -3 : step < -0.2 ? 2 : 0;
    const rightBootOffset = step < -0.2 ? -3 : step > 0.2 ? 2 : 0;
    pxRect(x + 6, y + 30 + leftBootOffset, 8, 8, "#451a03");
    pxRect(x + 18, y + 30 + rightBootOffset, 8, 8, "#451a03");

    // Explorer tunic & belt
    pxRect(x + 6, y + 16 - bob, 20, 16, "#2563eb");
    pxRect(x + 6, y + 26 - bob, 20, 4, "#92400e");
    pxRect(x + 14, y + 26 - bob, 4, 4, "#facc15"); // belt buckle

    // Cape / backpack depending on facing
    if (player.facing === "up") {
      pxRect(x + 6, y + 16 - bob, 20, 14, "#b45309"); // backpack
      pxRect(x + 8, y + 18 - bob, 16, 4, "#d97706");
    } else if (player.facing === "left") {
      pxRect(x + 22, y + 16 - bob, 6, 12, "#b45309");
    } else if (player.facing === "right") {
      pxRect(x + 4, y + 16 - bob, 6, 12, "#b45309");
    }

    // Arms
    pxRect(x + 2, y + 18 - bob, 4, 10, "#fde68a");
    pxRect(x + 26, y + 18 - bob, 4, 10, "#fde68a");

    // Head
    pxRect(x + 6, y + 2 - bob, 20, 16, "#fde68a");
    // Hair / explorer hood
    pxRect(x + 4, y - bob, 24, 8, "#7c2d12");
    if (player.facing === "up") {
      pxRect(x + 6, y + 4 - bob, 20, 12, "#7c2d12");
    } else if (player.facing === "left") {
      pxRect(x + 8, y + 8 - bob, 4, 4, "#0f172a"); // eye
    } else if (player.facing === "right") {
      pxRect(x + 20, y + 8 - bob, 4, 4, "#0f172a"); // eye
    } else {
      // Facing down: two eyes
      pxRect(x + 10, y + 8 - bob, 4, 4, "#0f172a");
      pxRect(x + 18, y + 8 - bob, 4, 4, "#0f172a");
    }
  }

  function render() {
    ctx.imageSmoothingEnabled = false;
    drawEnvironment();

    if (game.state === GameState.MENU) {
      drawMenu();
    } else if (game.state === GameState.PLAYING) {
      drawPlayer();
      drawPlayingHUD();
    } else if (game.state === GameState.PAUSED) {
      drawPlayer();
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
    initEnvironmentDetails();

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    canvas.addEventListener("click", handleCanvasClick);

    requestAnimationFrame(gameLoop);
  }

  init();
})();
