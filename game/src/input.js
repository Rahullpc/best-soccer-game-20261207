// Keyboard + mouse, in logical-field coordinates. Movement keys drive the
// controlled player; Space passes, X shoots, Shift sprints, P pauses, M mutes.
// A mouse click passes toward the clicked spot (or shoots when the click is
// inside the opponent's box); the click point is kept for one step only.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    passPressed: false,
    shootPressed: false,
    click: null,
    clickShoot: false,
  };
  let passQueued = false;
  let shootQueued = false;

  function scalePoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  }

  function recompute() {
    let x = 0;
    let y = 0;
    if (keys.has('arrowleft') || keys.has('a')) x -= 1;
    if (keys.has('arrowright') || keys.has('d')) x += 1;
    if (keys.has('arrowup') || keys.has('w')) y -= 1;
    if (keys.has('arrowdown') || keys.has('s')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    state.moveX = x;
    state.moveY = y;
    state.sprint = keys.has('shift');
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (k === ' ') {
      if (!e.repeat) passQueued = true;
    } else if (k === 'x' || k === 'k') {
      if (!e.repeat) shootQueued = true;
    } else {
      keys.add(k);
    }
    recompute();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.toLowerCase());
    recompute();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    recompute();
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = scalePoint(e.clientX, e.clientY);
    state.click = p;
    // A click deep inside the opponent's box is a shot, anywhere else a pass.
    state.clickShoot = p.x > 1020;
    if (state.clickShoot) shootQueued = true;
    else passQueued = true;
  });

  return {
    state,
    /** Pull the one-shot presses out; call once per simulation step. */
    consume() {
      state.passPressed = passQueued;
      state.shootPressed = shootQueued;
      passQueued = false;
      shootQueued = false;
      const click = state.click;
      const clickShoot = state.clickShoot;
      state.click = null;
      state.clickShoot = false;
      return { click, clickShoot };
    },
    isDown(key) {
      return keys.has(key);
    },
  };
}
