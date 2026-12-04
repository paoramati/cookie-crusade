(() => {
  const WIDTH = 800;
  const HEIGHT = 500;

  function createGame() {
    return {
      started: false,
      player: { x: WIDTH / 2, y: HEIGHT / 2, radius: 16, speed: 240 },
      keys: new Set(),
    };
  }

  function start(state) {
    state.started = true;
  }

  function moveTo(state, x, y) {
    if (!state.started) return;
    state.player.x = Math.max(state.player.radius, Math.min(WIDTH - state.player.radius, x));
    state.player.y = Math.max(state.player.radius, Math.min(HEIGHT - state.player.radius, y));
  }

  function update(state, deltaSeconds) {
    if (!state.started) return;
    const p = state.player;
    const dx = Number(state.keys.has("ArrowRight") || state.keys.has("d") || state.keys.has("D"))
      - Number(state.keys.has("ArrowLeft") || state.keys.has("a") || state.keys.has("A"));
    const dy = Number(state.keys.has("ArrowDown") || state.keys.has("s") || state.keys.has("S"))
      - Number(state.keys.has("ArrowUp") || state.keys.has("w") || state.keys.has("W"));
    const length = Math.hypot(dx, dy) || 1;
    p.x = Math.max(p.radius, Math.min(WIDTH - p.radius, p.x + (dx / length) * p.speed * deltaSeconds));
    p.y = Math.max(p.radius, Math.min(HEIGHT - p.radius, p.y + (dy / length) * p.speed * deltaSeconds));
  }

  function render(ctx, state) {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.strokeStyle = "#263449";
    ctx.lineWidth = 1;
    for (let x = 0; x <= WIDTH; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke();
    }
    for (let y = 0; y <= HEIGHT; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke();
    }
    if (!state.started) {
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "24px system-ui";
      ctx.textAlign = "center";
      ctx.fillText("Press Start game", WIDTH / 2, HEIGHT / 2);
      return;
    }
    ctx.fillStyle = "#a7f3d0";
    ctx.beginPath();
    ctx.arc(state.player.x, state.player.y, state.player.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  window.Game = { createGame, start, moveTo, update, render, WIDTH, HEIGHT };
})();
