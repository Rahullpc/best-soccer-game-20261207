// The screenshot scenes behind ?shot=start|play|goal|end. Each one plays the
// real rules forward from a fresh world for a fixed stretch, steered by a
// simple autopilot that plays the home side the way a decent player would —
// chase the ball, dribble at goal, pass when pressed, shoot in range — so
// every frame is what a real match looks like, and the same seed always
// gives the same frame.
import { STEP } from './config.js';
import {
  PHASE_PLAY, PHASE_GOAL, PHASE_FULL, createWorld, startMatch, step,
  ballCarrier, nearestToBall,
} from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';

/** The autopilot's input for the home side, from the world as it stands.
 * It plays the home side the way the AI plays the away side — same shooting
 * range, same press distance, same goal-side marking when defending — so a
 * scripted match stays balanced and a screenshot shows a real contest. */
export function autopilotInput(world) {
  const controlled = world.players.find((p) => p.controlled);
  const ball = world.ball;
  const input = { moveX: 0, moveY: 0, sprint: false, passPressed: false, shootPressed: false, click: null };
  if (!controlled) return input;
  const carrier = ballCarrier(world);
  if (carrier === controlled) {
    const distGoal = Math.hypot(1162 - controlled.x, 360 - controlled.y);
    let nearestOpp = Infinity;
    for (const o of world.players) {
      if (o.team === 'home') continue;
      nearestOpp = Math.min(nearestOpp, Math.hypot(o.x - controlled.x, o.y - controlled.y));
    }
    if (world.mustPass) {
      input.passPressed = true;
      return input;
    }
    if (distGoal < 300 && Math.abs(controlled.y - 360) < 200) {
      input.shootPressed = true;
      input.moveY = controlled.y > 360 ? -1 : 1;
      return input;
    }
    if (nearestOpp < 28) {
      input.passPressed = true;
      return input;
    }
    let dy = 360 - controlled.y;
    let nearest = null;
    let nd = Infinity;
    for (const o of world.players) {
      if (o.team === 'home') continue;
      const d = Math.hypot(o.x - controlled.x, o.y - controlled.y);
      if (d < nd) {
        nd = d;
        nearest = o;
      }
    }
    if (nearest && nd < 90) dy += controlled.y < nearest.y ? -110 : 110;
    const dx = 1162 - controlled.x;
    const len = Math.hypot(dx, dy) || 1;
    input.moveX = dx / len;
    input.moveY = dy / len;
    input.sprint = distGoal > 420;
    return input;
  }
  if (carrier && carrier.team === 'away') {
    // Press when already close to the ball, otherwise mark goal-side —
    // a permanent extra presser would tilt every scripted match.
    const dist = Math.hypot(ball.x - controlled.x, ball.y - controlled.y);
    let tx;
    let ty;
    if (dist < 120) {
      tx = ball.x;
      ty = ball.y;
    } else {
      tx = ball.x + (150 - ball.x) * 0.25;
      ty = ball.y + (360 - ball.y) * 0.25;
    }
    const dx = tx - controlled.x;
    const dy = ty - controlled.y;
    const len = Math.hypot(dx, dy) || 1;
    input.moveX = dx / len;
    input.moveY = dy / len;
    // Sprint when the ball is in our half — the press has to match a break.
    input.sprint = ball.x < 640;
    return input;
  }
  // Loose ball: run at its intercept point.
  const lead = Math.min(0.35, Math.hypot(ball.x - controlled.x, ball.y - controlled.y) / 400);
  const dx = ball.x + ball.vx * lead - controlled.x;
  const dy = ball.y + ball.vy * lead - controlled.y;
  const len = Math.hypot(dx, dy) || 1;
  input.moveX = dx / len;
  input.moveY = dy / len;
  input.sprint = false;
  return input;
}

function runSteps(world, seconds, audio, until) {
  const n = Math.floor(seconds / STEP);
  for (let i = 0; i < n; i += 1) {
    step(world, STEP, autopilotInput(world), audio);
    if (until && until(world)) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, goal or end; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, world, seed) {
  if (name === 'play') {
    startMatch(world, null);
    // Mid-match, frozen the instant a pass is flying.
    runSteps(world, 58, null, (w) => w.time > 40 && !w.ball.owner && Math.hypot(w.ball.vx, w.ball.vy) > 300);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'goal') {
    // Try a few seeds until the autopilot scores past the opening minutes;
    // the frame freezes just after the ball crosses the line, banner and
    // crowd in full voice, the goal mouth still visible beneath it.
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const w = createWorld(seed + attempt * 7);
      startMatch(w, null);
      runSteps(w, 25, null);
      const scored = runSteps(w, 125, null, (x) => x.phase === PHASE_GOAL);
      if (scored) {
        Object.assign(world, w);
        runSteps(world, 0.6, null);
        return { screen: SCREEN_PLAY };
      }
    }
    // Fallback: a late-match frame with the scoreboard telling the story.
    startMatch(world, null);
    runSteps(world, 120, null);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    startMatch(world, null);
    runSteps(world, 160, null);
    return { screen: world.phase === PHASE_FULL ? SCREEN_OVER : SCREEN_PLAY };
  }
  // start: the kick-off — both teams in shape, ball on the spot, 0-0.
  startMatch(world, null);
  runSteps(world, 2, null);
  return { screen: SCREEN_PLAY };
}

export { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER };
