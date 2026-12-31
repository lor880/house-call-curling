// Mouse and keyboard: aim, Q/E handle rotation, hold-to-charge, sweeping.
export function attachInput(canvas, handlers) {
  const toGameCoords = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    handlers.onAim(toGameCoords(event));
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) handlers.onPress(toGameCoords(event));
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) handlers.onRelease();
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'q') handlers.onCurl(-1);
    else if (key === 'e') handlers.onCurl(1);
    else if (key === ' ') { event.preventDefault(); handlers.onSweepKey(true); }
    else if (key === 'm') handlers.onToggleSound();
    else if (key === 'r') handlers.onRestart();
    else if (key === 'enter') handlers.onConfirm();
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') handlers.onSweepKey(false);
  });
}
