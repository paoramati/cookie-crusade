(() => {
  function attachInput(canvas, state, game) {
    const onKeyDown = (event) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
        event.preventDefault();
      }
      state.keys.add(event.key);
    };
    const onKeyUp = (event) => state.keys.delete(event.key);
    const onBlur = () => state.keys.clear();
    const onPointerDown = (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * game.WIDTH;
      const y = ((event.clientY - rect.top) / rect.height) * game.HEIGHT;
      game.moveTo(state, x, y);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    canvas.addEventListener("pointerdown", onPointerDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      canvas.removeEventListener("pointerdown", onPointerDown);
    };
  }

  window.GameInput = { attachInput };
})();
