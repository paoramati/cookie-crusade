(() => {
  const canvas = document.querySelector("#game-canvas");
  const context = canvas.getContext("2d");
  const button = document.querySelector("#start-button");
  const status = document.querySelector("#game-status");
  const state = Game.createGame();
  let previousTime = 0;

  function resizeCanvas() {
    const ratio = window.devicePixelRatio || 1;
    const width = Game.WIDTH;
    const height = Game.HEIGHT;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    Game.render(context, state);
  }

  button.addEventListener("click", () => {
    Game.start(state);
    button.disabled = true;
    status.textContent = "Game running. Position: 400, 250";
    Game.render(context, state);
  });

  GameInput.attachInput(canvas, state, Game);

  function frame(time) {
    const delta = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
    previousTime = time;
    Game.update(state, delta);
    if (state.started) {
      status.textContent = `Game running. Position: ${Math.round(state.player.x)}, ${Math.round(state.player.y)}`;
    }
    Game.render(context, state);
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  requestAnimationFrame(frame);
})();
