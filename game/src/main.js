// Derbi Senja — boot, the frame loop and the ?shot= screenshot mode.
// A real match runs at a fixed 60 Hz step; a screenshot scene plays the
// real rules forward from a seed and renders one frame.
import { FIELD, STEP, BEST_KEY } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import {
  PHASE_TITLE, PHASE_FULL, createWorld, startMatch, step,
} from './world.js';
import { render, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = createAudio();
const input = createInput(canvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

let best = null;
try {
  best = window.localStorage.getItem(BEST_KEY);
} catch {
  best = null;
}

const world = createWorld(seed);
let screen = SCREEN_TITLE;
let paused = false;

function fit() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.floor(FIELD.width * scale);
  canvas.height = Math.floor(FIELD.height * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}
window.addEventListener('resize', fit);
fit();

function draw(t) {
  render(ctx, world, screen, t, best);
  if (paused) {
    ctx.fillStyle = 'rgba(10,12,18,0.7)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#f2f5f8';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JEDA — tekan P untuk lanjut', 640, 360);
  }
}

function announce() {
  if (!status) return;
  const last = world.events[world.events.length - 1];
  status.textContent = last
    ? `Garuda Senja ${world.score.home}, Elang Pesisir ${world.score.away}. ${last.text}`
    : '';
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'm') {
    const muted = audio.toggleMute();
    if (status) status.textContent = muted ? 'Suara dimatikan.' : 'Suara dinyalakan.';
    return;
  }
  if (k === 'p' && world.phase !== PHASE_TITLE) {
    paused = !paused;
    return;
  }
  if (world.phase === PHASE_TITLE && (k === ' ' || k === 'enter')) {
    audio.unlock();
    startMatch(world, audio);
    screen = SCREEN_PLAY;
    announce();
    return;
  }
  if (world.phase === PHASE_FULL && k === 'r') {
    try {
      window.localStorage.setItem(BEST_KEY, `GAR ${world.score.home} : ${world.score.away} ELA`);
      best = window.localStorage.getItem(BEST_KEY);
    } catch {
      /* storage unavailable — the match still restarts */
    }
    world.phase = PHASE_TITLE;
    screen = SCREEN_TITLE;
  }
});
canvas.addEventListener('mousedown', () => audio.unlock());

if (shotName) {
  // Screenshot mode: stage the scene, draw one frame, signal readiness.
  const staged = stageShot(shotName, world, seed);
  screen = staged.screen;
  draw(1.2);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  let frames = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!paused) {
      acc += dt;
      while (acc >= STEP) {
        const click = input.consume();
        const s = input.state;
        step(world, STEP, {
          moveX: s.moveX,
          moveY: s.moveY,
          sprint: s.sprint,
          passPressed: s.passPressed,
          shootPressed: s.shootPressed,
          click: click.click,
          clickShoot: click.clickShoot,
        }, audio);
        acc -= STEP;
      }
      if (world.phase === PHASE_FULL && screen !== SCREEN_OVER) {
        screen = SCREEN_OVER;
        try {
          window.localStorage.setItem(BEST_KEY, `GAR ${world.score.home} : ${world.score.away} ELA`);
          best = window.localStorage.getItem(BEST_KEY);
        } catch {
          /* storage unavailable */
        }
      }
    }
    draw(now / 1000);
    frames += 1;
    if (frames % 120 === 0) announce();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
