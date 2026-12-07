// Derbi Senja — the match itself: players, ball, rules, AI and the clock.
// One fixed step (STEP) whatever the display rate; a seeded RNG keeps a
// scripted match deterministic.
import {
  AI, BALL, FIELD, GOAL, MATCH_SECONDS, GAME_MINUTES, PITCH, PLAYER,
  SQUAD, AWAY_SQUAD, TEAMS, COMMENTARY,
} from './config.js';
import { makeRng, range } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_HALF = 'halftime';
export const PHASE_FULL = 'fulltime';
export const PHASE_DEAD = 'dead';

function makePlayer(team, def, mirror) {
  const x = mirror ? FIELD.width - def[3] : def[3];
  return {
    team, num: def[0], name: def[1], role: def[2],
    x, y: def[4], vx: 0, vy: 0,
    homeX: x, homeY: def[4],
    fx: team === 'home' ? 1 : -1, fy: 0,
    stamina: PLAYER.staminaMax,
    tackleTimer: 0,
    diveT: 0, diveY: 0,
    goals: 0, shots: 0, saves: 0,
    controlled: false,
  };
}

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const world = {
    seed, rng,
    time: 0, half: 1,
    score: { home: 0, away: 0 },
    players: [],
    ball: { x: 640, y: 360, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: 'home' },
    phase: PHASE_TITLE,
    phaseTimer: 0,
    events: [],
    scorers: [],
    excitement: 0.3,
    shake: 0,
    kickoffTeam: 'home',
    deadReason: '',
    deadTeam: 'home',
    deadSpot: { x: 640, y: 360 },
    winner: null,
  };
  for (const def of SQUAD) world.players.push(makePlayer('home', def, false));
  for (const def of AWAY_SQUAD) world.players.push(makePlayer('away', def, true));
  resetKickoff(world, 'home');
  world.events.push({ minute: 0, text: 'Selamat datang di Derbi Senja — Garuda Senja vs Elang Pesisir.' });
  return world;
}

function say(world, text) {
  const minute = Math.floor((world.time / MATCH_SECONDS) * GAME_MINUTES);
  world.events.push({ minute, text });
  if (world.events.length > 30) world.events.shift();
}

export function clockText(world) {
  const total = (world.time / MATCH_SECONDS) * GAME_MINUTES;
  const m = Math.min(90, Math.floor(total));
  const s = Math.floor((total - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ballCarrier(world) {
  return world.ball.owner;
}

export function nearestToBall(world, team, includeGk = false) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== team) continue;
    if (!includeGk && p.role === 'GK') continue;
    const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function setControlled(world, player) {
  for (const p of world.players) p.controlled = false;
  if (player) player.controlled = true;
}

function resetKickoff(world, team) {
  for (const p of world.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.stamina = PLAYER.staminaMax;
    p.tackleTimer = 0;
    p.diveT = 0;
    p.fx = p.team === 'home' ? 1 : -1;
    p.fy = 0;
  }
  // Two forwards at the centre spot for the kick-off.
  const fw = world.players.find((p) => p.team === team && p.role === 'FW');
  const mf = world.players.find((p) => p.team === team && p.role === 'MF');
  fw.x = 640 - (team === 'home' ? 14 : -14);
  fw.y = 360;
  mf.x = 640 + (team === 'home' ? 22 : -22);
  mf.y = 360;
  world.ball.x = 640;
  world.ball.y = 360;
  world.ball.z = 0;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.vz = 0;
  world.ball.owner = fw;
  world.ball.lastTouch = team;
  world.ball.lastTouchPlayer = fw;
  world.kickoffTeam = team;
  // A kick-off must be passed first — nobody dribbles straight at goal
  // from the centre spot.
  world.mustPass = true;
  setControlled(world, team === 'home' ? fw : nearestToBall(world, 'home'));
}

function goalX(team) {
  return team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
}

function ownGoalX(team) {
  return team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
}

function clampToPitch(p) {
  p.x = Math.max(PITCH.x + 6, Math.min(PITCH.x + PITCH.w - 6, p.x));
  p.y = Math.max(PITCH.y + 6, Math.min(PITCH.y + PITCH.h - 6, p.y));
}

function movePlayer(world, p, dx, dy, sprint, dt) {
  const len = Math.hypot(dx, dy);
  if (len < 0.01) {
    p.vx *= Math.max(0, 1 - 8 * dt);
    p.vy *= Math.max(0, 1 - 8 * dt);
  } else {
    const wantSprint = sprint && p.stamina > PLAYER.sprintFloor;
    // A pressed carrier is slowed (jockeying), so the press can catch him.
    const pressFactor = p.pressed ? 0.68 : 1;
    const speed = (wantSprint ? PLAYER.sprintSpeed : PLAYER.speed)
      * (0.72 + 0.28 * (p.stamina / PLAYER.staminaMax)) * pressFactor;
    const tx = (dx / len) * speed;
    const ty = (dy / len) * speed;
    p.vx += (tx - p.vx) * Math.min(1, 10 * dt);
    p.vy += (ty - p.vy) * Math.min(1, 10 * dt);
    p.fx = dx / len;
    p.fy = dy / len;
    if (wantSprint) p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
  }
  if (!sprint || p.stamina <= PLAYER.sprintFloor) {
    const regen = len < 0.01 ? PLAYER.staminaRegen : PLAYER.staminaRegenMoving;
    p.stamina = Math.min(PLAYER.staminaMax, p.stamina + regen * dt);
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p);
}

/** Pick the pass target: best aligned with `dir`, open, and not too far. */
function choosePassTarget(world, from, dir) {
  let best = null;
  let bestScore = -Infinity;
  for (const p of world.players) {
    if (p.team !== from.team || p === from) continue;
    const dx = p.x - from.x;
    const dy = p.y - from.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30) continue;
    const align = (dx * dir.x + dy * dir.y) / dist;
    let nearestOpp = Infinity;
    for (const o of world.players) {
      if (o.team === from.team) continue;
      nearestOpp = Math.min(nearestOpp, Math.hypot(o.x - p.x, o.y - p.y));
    }
    const score = align * 2 + Math.min(1, nearestOpp / 120) - dist / 350;
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

function doPass(world, from, target, audio) {
  if (!target) return false;
  const ball = world.ball;
  const lead = 0.28;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.min(BALL.passSpeed, 380 + dist * 0.9);
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = 0;
  ball.owner = null;
  ball.lastTouch = from.team;
  ball.lastTouchPlayer = from;
  // Only the intended receiver can trap a firm pass on the fly; an
  // opponent has to get properly in the lane to cut it out.
  ball.passTarget = target;
  world.mustPass = false;
  if (audio) audio.pass();
  return true;
}

function doShoot(world, from, aimY, audio) {
  // No shooting straight from a kick-off — pass first.
  if (world.mustPass) return false;
  const ball = world.ball;
  const gx = goalX(from.team);
  const dx = gx - ball.x;
  const dy = aimY - ball.y;
  const dist = Math.hypot(dx, dy);
  const jitter = dist > 380 ? range(world.rng, -26, 26) : range(world.rng, -10, 10);
  const speed = BALL.shootSpeed * (0.9 + Math.min(0.1, dist / 4000));
  ball.vx = (dx / dist) * speed;
  ball.vy = ((dy + jitter) / dist) * speed;
  ball.vz = BALL.shootRise;
  ball.owner = null;
  ball.lastTouch = from.team;
  ball.lastTouchPlayer = from;
  ball.passTarget = null;
  from.shots += 1;
  world.excitement = Math.min(1, world.excitement + 0.35);
  if (audio) audio.kick(1);
  // The keeper reads the shot and dives — a beat late, and not always to
  // exactly the right spot, so a well-placed shot beats him.
  const gk = world.players.find((p) => p.team !== from.team && p.role === 'GK');
  gk.diveT = AI.gkDiveTime;
  gk.diveDelay = AI.gkReactDelay;
  gk.diveY = aimY + jitter + range(world.rng, -AI.gkDiveError, AI.gkDiveError);
  return true;
}

function trapBall(world, p) {
  const ball = world.ball;
  ball.owner = p;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.z = 0;
  ball.lastTouch = p.team;
  ball.lastTouchPlayer = p;
  ball.passTarget = null;
  if (p.team === 'home') setControlled(world, p);
}

function awardDeadBall(world, reason, team, spot) {
  world.phase = PHASE_DEAD;
  world.phaseTimer = 0.9;
  world.deadReason = reason;
  world.deadTeam = team;
  world.deadSpot = spot;
}

function restartDeadBall(world) {
  const ball = world.ball;
  ball.x = world.deadSpot.x;
  ball.y = world.deadSpot.y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  const taker = nearestToBall(world, world.deadTeam, true);
  ball.owner = taker;
  ball.lastTouch = world.deadTeam;
  ball.lastTouchPlayer = taker;
  if (world.deadTeam === 'home') setControlled(world, taker);
  world.phase = PHASE_PLAY;
}

function onGoal(world, scoringTeam, scorer, audio) {
  world.score[scoringTeam] += 1;
  scorer.goals += 1;
  const minute = Math.floor((world.time / MATCH_SECONDS) * GAME_MINUTES);
  world.scorers.push({ name: scorer.name, team: scoringTeam, minute });
  say(world, COMMENTARY.goal(scorer.name, TEAMS[scoringTeam].short));
  world.phase = PHASE_GOAL;
  world.phaseTimer = 2.4;
  world.excitement = 1;
  world.shake = 10;
  if (audio) {
    audio.cheer(true);
    audio.horn();
  }
}

function afterGoalKickoff(world, audio) {
  const lastScorer = world.scorers[world.scorers.length - 1];
  const conceded = lastScorer.team === 'home' ? 'away' : 'home';
  resetKickoff(world, conceded);
  world.phase = PHASE_PLAY;
  if (audio) audio.whistle();
}

function checkGoalAndOut(world, audio) {
  const ball = world.ball;
  const cy = 360;
  const inMouth = Math.abs(ball.y - cy) < GOAL.halfWidth;
  // Right goal — home attacks right.
  if (ball.x > PITCH.x + PITCH.w + 4) {
    if (inMouth && ball.z < GOAL.barHeight) {
      const shooter = ball.lastTouchPlayer;
      const scorer = shooter && shooter.team === 'home' ? shooter : nearestToBall(world, 'home');
      onGoal(world, 'home', scorer, audio);
      return;
    }
    if (inMouth) {
      say(world, COMMENTARY.miss);
      awardDeadBall(world, 'Tendangan gawang', 'away', { x: PITCH.x + 150, y: 360 });
      return;
    }
    awardDeadBall(world, ball.lastTouch === 'away' ? 'Tendangan sudut' : 'Tendangan gawang',
      ball.lastTouch === 'away' ? 'home' : 'away',
      ball.lastTouch === 'away'
        ? { x: PITCH.x + PITCH.w - 30, y: ball.y < cy ? PITCH.y + 24 : PITCH.y + PITCH.h - 24 }
        : { x: PITCH.x + 150, y: 360 });
    return;
  }
  if (ball.x < PITCH.x - 4) {
    if (inMouth && ball.z < GOAL.barHeight) {
      const shooter = ball.lastTouchPlayer;
      const scorer = shooter && shooter.team === 'away' ? shooter : nearestToBall(world, 'away');
      onGoal(world, 'away', scorer, audio);
      return;
    }
    if (inMouth) {
      say(world, COMMENTARY.miss);
      awardDeadBall(world, 'Tendangan gawang', 'home', { x: PITCH.x + PITCH.w - 150, y: 360 });
      return;
    }
    awardDeadBall(world, ball.lastTouch === 'home' ? 'Tendangan sudut' : 'Tendangan gawang',
      ball.lastTouch === 'home' ? 'away' : 'home',
      ball.lastTouch === 'home'
        ? { x: PITCH.x + 30, y: ball.y < cy ? PITCH.y + 24 : PITCH.y + PITCH.h - 24 }
        : { x: PITCH.x + PITCH.w - 150, y: 360 });
    return;
  }
  if (ball.y < PITCH.y - 4 || ball.y > PITCH.y + PITCH.h + 4) {
    const team = ball.lastTouch === 'home' ? 'away' : 'home';
    awardDeadBall(world, 'Lemparan ke dalam', team, {
      x: Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.w - 40, ball.x)),
      y: ball.y < PITCH.y ? PITCH.y + 20 : PITCH.y + PITCH.h - 20,
    });
  }
}

/** Where an AI player wants to be when its team does not have the ball. */
function holdingSpot(world, p) {
  const attack = TEAMS[p.team].attack;
  const ballX = world.ball.x;
  const shift = ((ballX - 640) / 640) * 120 * attack;
  const shiftY = ((world.ball.y - 360) / 360) * 60;
  return { x: p.homeX + shift, y: p.homeY + shiftY };
}

function aiMove(world, p, dt) {
  const ball = world.ball;
  const carrier = ball.owner;
  const myBall = carrier && carrier.team === p.team;
  const oppBall = carrier && carrier.team !== p.team;
  const attackX = goalX(p.team);

  if (p.role === 'GK') {
    // Guard the line, track the ball, dive when a shot comes in.
    if (p.diveT > 0) {
      p.diveT -= dt;
      if (p.diveDelay > 0) {
        p.diveDelay -= dt;
      } else {
        const dy = p.diveY - p.y;
        const step = Math.sign(dy) * AI.gkDiveSpeed * dt;
        p.y += Math.abs(step) > Math.abs(dy) ? dy : step;
      }
      p.x += (ownGoalX(p.team) + (p.team === 'home' ? AI.gkLine : -AI.gkLine) - p.x) * Math.min(1, 4 * dt);
      return { x: 0, y: 0, sprint: false, pass: false, shoot: false };
    }
    const targetY = Math.max(360 - GOAL.halfWidth + 10, Math.min(360 + GOAL.halfWidth - 10, ball.y));
    const tx = ownGoalX(p.team) + (p.team === 'home' ? AI.gkLine : -AI.gkLine);
    const dx = tx - p.x;
    const dy = targetY - p.y;
    return { x: dx, y: dy, sprint: false, pass: false, shoot: false };
  }

  if (myBall && carrier === p) {
    // Dribble at goal, pass when pressed, shoot in range.
    const distGoal = Math.hypot(attackX - p.x, 360 - p.y);
    let nearestOpp = Infinity;
    for (const o of world.players) {
      if (o.team === p.team) continue;
      nearestOpp = Math.min(nearestOpp, Math.hypot(o.x - p.x, o.y - p.y));
    }
    if (world.mustPass) {
      return { x: 0, y: 0, sprint: false, pass: true, dir: { x: attackX - p.x, y: 0 } };
    }
    if (distGoal < AI.shootRange && Math.abs(p.y - 360) < 200) {
      return { x: 0, y: 0, sprint: false, pass: false, shoot: true, aimY: 360 + (p.y > 360 ? -38 : 38) };
    }
    if (nearestOpp < AI.passPressure) {
      return { x: 0, y: 0, sprint: false, pass: true, dir: { x: attackX - p.x, y: 0 } };
    }
    // Steer around the nearest defender.
    let dy = 360 - p.y;
    let nearest = null;
    let nd = Infinity;
    for (const o of world.players) {
      if (o.team === p.team) continue;
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < nd) {
        nd = d;
        nearest = o;
      }
    }
    if (nearest && nd < 90) dy += (p.y < nearest.y ? -110 : 110);
    return { x: attackX - p.x, y: dy, sprint: distGoal > 420, pass: false, shoot: false };
  }

  if (oppBall || !carrier) {
    // Chase: the nearest two press, the rest hold shape — but a holder
    // steps up when the carrier runs straight at him.
    const rank = world.players
      .filter((q) => q.team === p.team && q.role !== 'GK')
      .map((q) => ({ q, d: Math.hypot(q.x - ball.x, q.y - ball.y) }))
      .sort((a, b) => a.d - b.d);
    const idx = rank.findIndex((r) => r.q === p);
    const ballDist = Math.hypot(p.x - ball.x, p.y - ball.y);
    if ((idx >= 0 && idx < AI.chaseCount) || ballDist < AI.engageRange) {
      // Run at the ball's intercept point, not where it is now, so a
      // midfielder can cut out a pass instead of chasing its shadow.
      let tx = ball.x;
      let ty = ball.y;
      if (!carrier) {
        const lead = Math.min(0.35, ballDist / 400);
        tx = ball.x + ball.vx * lead;
        ty = ball.y + ball.vy * lead;
      }
      // Match a sprinting carrier stride for stride, and sprint whenever
      // the ball is in our defensive third — otherwise a fast break from
      // kick-off strolls straight through.
      const carrierSpeed = carrier ? Math.hypot(carrier.vx, carrier.vy) : 0;
      const ownX = ownGoalX(p.team);
      const danger = Math.abs(ball.x - ownX) < 420;
      return { x: tx - p.x, y: ty - p.y, sprint: !carrier || carrierSpeed > 200 || danger, pass: false, shoot: false };
    }
    const spot = holdingSpot(world, p);
    return { x: spot.x - p.x, y: spot.y - p.y, sprint: false, pass: false, shoot: false };
  }

  // Teammate has it: spread out, offer a lane.
  const spot = holdingSpot(world, p);
  const spread = p.role === 'FW' ? 60 : 0;
  return {
    x: spot.x + (p.team === 'home' ? spread : -spread) - p.x,
    y: spot.y - p.y,
    sprint: false, pass: false, shoot: false,
  };
}

function applyAction(world, p, act, audio) {
  if (act.pass && world.ball.owner === p) {
    const dir = act.dir || { x: p.fx, y: p.fy };
    const len = Math.hypot(dir.x, dir.y) || 1;
    const target = choosePassTarget(world, p, { x: dir.x / len, y: dir.y / len });
    doPass(world, p, target, audio);
  } else if (act.shoot && world.ball.owner === p) {
    doShoot(world, p, act.aimY ?? 360, audio);
  }
}

/**
 * One fixed step. `input` is the human input for the home side (or null when
 * the match is driven by the autopilot); `audio` may be null (headless sim).
 */
export function step(world, dt, input, audio) {
  if (world.phase === PHASE_GOAL || world.phase === PHASE_HALF || world.phase === PHASE_DEAD) {
    world.phaseTimer -= dt;
    world.excitement = Math.max(0.3, world.excitement - dt * 0.25);
    if (world.phaseTimer <= 0) {
      if (world.phase === PHASE_GOAL) afterGoalKickoff(world, audio);
      else if (world.phase === PHASE_HALF) {
        world.half = 2;
        say(world, COMMENTARY.secondHalf);
        resetKickoff(world, 'away');
        world.phase = PHASE_PLAY;
        if (audio) audio.whistle();
      } else restartDeadBall(world);
    }
    return;
  }
  if (world.phase !== PHASE_PLAY) return;

  world.time += dt;
  const halfEnd = MATCH_SECONDS / 2;
  if (world.half === 1 && world.time >= halfEnd) {
    say(world, COMMENTARY.halftime);
    world.phase = PHASE_HALF;
    world.phaseTimer = 3;
    if (audio) audio.whistle(true);
    return;
  }
  if (world.time >= MATCH_SECONDS) {
    world.phase = PHASE_FULL;
    world.winner = world.score.home === world.score.away ? null
      : world.score.home > world.score.away ? 'home' : 'away';
    say(world, COMMENTARY.fulltime);
    if (audio) audio.whistle(true);
    return;
  }

  world.excitement = Math.max(0.3, world.excitement - dt * 0.12);
  world.shake = Math.max(0, world.shake - dt * 26);

  const ball = world.ball;
  const carrier = ball.owner;

  // --- human-controlled home player ---
  const controlled = world.players.find((p) => p.controlled);
  if (controlled && input) {
    movePlayer(world, controlled, input.moveX, input.moveY, input.sprint, dt);
    if (input.passPressed && carrier === controlled) {
      const dir = input.click
        ? { x: input.click.x - controlled.x, y: input.click.y - controlled.y }
        : { x: controlled.fx, y: controlled.fy };
      const len = Math.hypot(dir.x, dir.y) || 1;
      const target = choosePassTarget(world, controlled, { x: dir.x / len, y: dir.y / len });
      doPass(world, controlled, target, audio);
    } else if (input.shootPressed && carrier === controlled) {
      if (world.mustPass) {
        const dir = { x: controlled.fx, y: controlled.fy };
        const len = Math.hypot(dir.x, dir.y) || 1;
        const target = choosePassTarget(world, controlled, { x: dir.x / len, y: dir.y / len });
        doPass(world, controlled, target, audio);
      } else {
        const aimY = 360 + (input.moveY !== 0 ? Math.sign(input.moveY) * 38 : (controlled.y > 360 ? -38 : 38));
        doShoot(world, controlled, aimY, audio);
      }
    }
  }

  // --- everyone else thinks ---
  for (const p of world.players) {
    if (p === controlled) continue;
    const act = aiMove(world, p, dt);
    const len = Math.hypot(act.x, act.y);
    if (len > 4) movePlayer(world, p, act.x / len, act.y / len, act.sprint, dt);
    else {
      p.vx *= Math.max(0, 1 - 8 * dt);
      p.vy *= Math.max(0, 1 - 8 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      clampToPitch(p);
    }
    applyAction(world, p, act, audio);
  }

  // --- tackling: a defender glued to the carrier wins the ball ---
  // Mark the carrier pressed when an opponent is tight on him; movePlayer
  // slows a pressed carrier, so the press can actually catch him.
  for (const p of world.players) p.pressed = false;
  if (ball.owner) {
    let nearestOppD = Infinity;
    for (const o of world.players) {
      if (o.team === ball.owner.team || o.role === 'GK') continue;
      nearestOppD = Math.min(nearestOppD, Math.hypot(o.x - ball.owner.x, o.y - ball.owner.y));
    }
    if (nearestOppD < 34) ball.owner.pressed = true;
  }
  if (ball.owner) {
    for (const o of world.players) {
      if (o.team === ball.owner.team || o.role === 'GK') continue;
      const d = Math.hypot(o.x - ball.owner.x, o.y - ball.owner.y);
      if (d < PLAYER.tackleRange) {
        o.tackleTimer += dt;
        if (o.tackleTimer > PLAYER.tackleHold && world.rng() < PLAYER.tackleChance * dt * 10) {
          const old = ball.owner;
          ball.owner = null;
          ball.vx = (o.x - old.x) * 4;
          ball.vy = (o.y - old.y) * 4 + (world.rng() - 0.5) * 120;
          ball.lastTouch = o.team;
          // The ball is live for everyone only after a beat — a tackle is a
          // 50/50, not a guaranteed turnover.
          ball.noTrapUntil = world.time + 0.35;
          o.tackleTimer = 0;
          if (audio) audio.kick(0.5);
          break;
        }
      } else {
        o.tackleTimer = 0;
      }
    }
  }

  // --- ball ---
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.fx * BALL.dribbleGap;
    ball.y = o.y + o.fy * BALL.dribbleGap;
    ball.z = 0;
    ball.vx = o.vx;
    ball.vy = o.vy;
  } else {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.z > 0 || ball.vz !== 0) {
      ball.z += ball.vz * dt;
      ball.vz -= BALL.gravity * dt;
      if (ball.z <= 0) {
        ball.z = 0;
        ball.vz = 0;
      }
    }
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 0) {
      const ns = Math.max(0, speed - BALL.friction * speed * dt - 14 * dt);
      ball.vx = (ball.vx / speed) * ns;
      ball.vy = (ball.vy / speed) * ns;
    }
    // Trapping: anyone close to a slow-enough ball takes it. The keeper
    // reaches a little further — his box is his. A firm pass (over 380)
    // can only be trapped by its intended receiver or the keeper.
    const ballSpeed = Math.hypot(ball.vx, ball.vy);
    if (ballSpeed < 640 && ball.z < 34 && world.time >= (ball.noTrapUntil ?? 0)) {
      let best = null;
      let bestD = Infinity;
      for (const p of world.players) {
        if (ballSpeed > 380 && p !== ball.passTarget && p.role !== 'GK') continue;
        const d = Math.hypot(p.x - ball.x, p.y - ball.y);
        const reach = p.role === 'GK' ? 27 : 21;
        if (d < reach && d < bestD) {
          bestD = d;
          best = p;
        }
      }
      if (best) {
        // Only a fast ball or a rising shot counts as a real save.
        const wasShot = Math.hypot(ball.vx, ball.vy) > 600 || ball.z > 10;
        trapBall(world, best);
        if (best.role === 'GK' && wasShot) {
          best.saves += 1;
          say(world, COMMENTARY.save(best.name));
          world.excitement = Math.min(1, world.excitement + 0.3);
        }
      }
    }
    checkGoalAndOut(world, audio);
  }

  // Keep the controlled player on the home man nearest the ball.
  if (!ball.owner || ball.owner.team !== 'home') {
    const next = nearestToBall(world, 'home');
    if (next && next !== controlled) setControlled(world, next);
  }
}

/** Start a match from the title screen. */
export function startMatch(world, audio) {
  resetKickoff(world, 'home');
  world.time = 0;
  world.half = 1;
  world.score = { home: 0, away: 0 };
  world.scorers = [];
  world.events = [{ minute: 0, text: COMMENTARY.kickoff }];
  world.phase = PHASE_PLAY;
  if (audio) audio.whistle();
}

/** The player of the match: most goals, then most saves, then the forward. */
export function manOfTheMatch(world) {
  let best = null;
  let bestScore = -1;
  for (const p of world.players) {
    const s = p.goals * 10 + p.saves * 3 + p.shots;
    if (s > bestScore) {
      bestScore = s;
      best = p;
    }
  }
  return best;
}
