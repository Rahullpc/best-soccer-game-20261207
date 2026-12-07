// Derbi Senja — every pixel: stadium, crowd, pitch, players, ball, HUD and
// the screens (title, goal, half-time, full-time). Canvas 2D only.
import {
  BALL, FIELD, GOAL, MATCH_SECONDS, PITCH, PALETTE, TEAMS, FONT, CROWD_DOT_COLORS,
} from './config.js';
import { makeRng, pick } from './random.js';
import { clockText, manOfTheMatch, PHASE_TITLE, PHASE_GOAL, PHASE_HALF, PHASE_FULL, PHASE_DEAD } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const rng = makeRng(20261207);
const CROWD = [];
for (let i = 0; i < 640; i += 1) {
  const zone = i % 4;
  let x;
  let y;
  if (zone === 0) {
    x = 20 + rng() * 1240;
    y = 10 + rng() * 62;
  } else if (zone === 1) {
    x = 20 + rng() * 1240;
    y = 648 + rng() * 62;
  } else if (zone === 2) {
    x = 12 + rng() * 92;
    y = 100 + rng() * 520;
  } else {
    x = 1176 + rng() * 92;
    y = 100 + rng() * 520;
  }
  CROWD.push({ x, y, color: pick(rng, CROWD_DOT_COLORS), phase: rng() * Math.PI * 2, size: 2.4 + rng() * 2.2 });
}

const BOARDS = ['DERBI SENJA', 'GARUDA SENJA', 'ELANG PESISIR', 'STADION SENJA', 'SEPAK BOLA', 'MAKE.FUN'];
let confetti = [];
let lastPhase = '';

function spawnConfetti() {
  confetti = [];
  for (let i = 0; i < 160; i += 1) {
    confetti.push({
      x: 100 + rng() * 1080,
      y: -20 - rng() * 200,
      vx: (rng() - 0.5) * 60,
      vy: 60 + rng() * 120,
      color: pick(rng, ['#ffd23f', '#e23b3b', '#2f6fe0', '#f2f5f8', '#7bc96f']),
      size: 4 + rng() * 5,
      rot: rng() * Math.PI,
    });
  }
}

function drawCrowd(ctx, world, t) {
  const bounce = 1 + world.excitement * 7;
  for (const dot of CROWD) {
    const lift = Math.abs(Math.sin(t * 5 + dot.phase)) * bounce * world.excitement;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - lift, dot.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBoards(ctx) {
  ctx.save();
  ctx.font = 'bold 15px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const boards = [
    { x: PITCH.x, y: PITCH.y - 12, w: PITCH.w },
    { x: PITCH.x, y: PITCH.y + PITCH.h + 12, w: PITCH.w },
  ];
  for (const b of boards) {
    const n = BOARDS.length;
    const w = b.w / n;
    for (let i = 0; i < n; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#f2f5f8' : '#ffd23f';
      ctx.fillRect(b.x + i * w + 2, b.y - 9, w - 4, 18);
      ctx.fillStyle = '#141821';
      ctx.fillText(BOARDS[i], b.x + i * w + w / 2, b.y + 1);
    }
  }
  ctx.restore();
}

function drawPitch(ctx) {
  // Mowing stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(PITCH.x + (i * PITCH.w) / stripes, PITCH.y, PITCH.w / stripes, PITCH.h);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line + centre circle.
  ctx.beginPath();
  ctx.moveTo(640, PITCH.y);
  ctx.lineTo(640, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 360, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(640, 360, 4, 0, Math.PI * 2);
  ctx.fill();
  // Boxes, spots and arcs, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), 360 - 158, 150, 316);
    ctx.strokeRect(Math.min(x0, x0 + dir * 62), 360 - 92, 62, 184);
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, 360, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, 360, 66, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy] of [[PITCH.x, PITCH.y], [PITCH.x + PITCH.w, PITCH.y], [PITCH.x, PITCH.y + PITCH.h], [PITCH.x + PITCH.w, PITCH.y + PITCH.h]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
    const y0 = 360 - GOAL.halfWidth;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x0, y0, GOAL.depth, GOAL.halfWidth * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x0 + (i * GOAL.depth) / 4, y0);
      ctx.lineTo(x0 + (i * GOAL.depth) / 4, y0 + GOAL.halfWidth * 2);
      ctx.stroke();
    }
    for (let i = 0; i <= 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x0, y0 + (i * GOAL.halfWidth * 2) / 6);
      ctx.lineTo(x0 + GOAL.depth, y0 + (i * GOAL.halfWidth * 2) / 6);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(side === 0 ? PITCH.x - 4 : PITCH.x + PITCH.w, y0 - 4, 4, 8);
    ctx.fillRect(side === 0 ? PITCH.x - 4 : PITCH.x + PITCH.w, y0 + GOAL.halfWidth * 2 - 4, 4, 8);
  }
}

function drawPlayer(ctx, p, world) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 9, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled ring + name.
  if (p.controlled) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(p.name.toUpperCase(), p.x, p.y - 26);
    // Stamina bar.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - 20, p.y + 20, 40, 5);
    ctx.fillStyle = p.stamina > 30 ? '#7bc96f' : '#e23b3b';
    ctx.fillRect(p.x - 19, p.y + 21, 38 * (p.stamina / 100), 3);
  }
  // Body.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.kitDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.fx * 11, p.y + p.fy * 11);
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Diving keeper leans.
  if (p.role === 'GK' && p.diveT > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.diveY);
    ctx.stroke();
  }
}

const trail = [];
function drawBall(ctx, world) {
  const ball = world.ball;
  trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (trail.length > 14) trail.shift();
  for (let i = 0; i < trail.length; i += 1) {
    const tp = trail[i];
    ctx.fillStyle = `rgba(246,246,240,${(i / trail.length) * 0.25})`;
    ctx.beginPath();
    ctx.arc(tp.x, tp.y - tp.z * 0.5, BALL.radius * (0.4 + 0.6 * (i / trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow shrinks as the ball rises.
  const shScale = Math.max(0.35, 1 - ball.z / 160);
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 6, 8 * shScale, 3.5 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball with pentagon dots — reads at speed.
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - ball.z * 0.5, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - ball.z * 0.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  for (const a of [0.6, 2.2, 3.8, 5.4]) {
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 5, ball.y - ball.z * 0.5 + Math.sin(a) * 5, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, world) {
  const x = 430;
  const y = 6;
  const w = 420;
  const h = 52;
  ctx.fillStyle = PALETTE.board;
  ctx.strokeStyle = PALETTE.boardEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e23b3b';
  ctx.font = 'bold 17px ' + FONT;
  ctx.fillText('GAR', x + 52, y + 18);
  ctx.fillStyle = '#2f6fe0';
  ctx.fillText('ELA', x + w - 52, y + 18);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText(`${world.score.home}  :  ${world.score.away}`, x + w / 2, y + 19);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillText(`${clockText(world)}   •   BABAK ${world.half === 1 ? 'PERTAMA' : 'KEDUA'}`, x + w / 2, y + 41);
}

function drawTicker(ctx, world) {
  ctx.fillStyle = 'rgba(12,14,20,0.85)';
  ctx.fillRect(0, 688, FIELD.width, 32);
  const currentMinute = Math.min(90, Math.floor((world.time / MATCH_SECONDS) * 90));
  const last = world.events[world.events.length - 1];
  if (!last) return;
  ctx.font = '15px ' + FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  // A stale event reads as a bug next to a live clock: after a few quiet
  // minutes the ticker falls back to a neutral line stamped with now.
  if (currentMinute - last.minute > 4) {
    ctx.fillText(`${String(currentMinute).padStart(2, '0')}'  Derbi Senja terus berjalan — kedua tim saling menekan.`, 16, 704);
  } else {
    ctx.fillText(`${String(last.minute).padStart(2, '0')}'  ${last.text}`, 16, 704);
  }
}

function banner(ctx, title, sub, color) {
  // A high strip: the goal mouths and the ball stay visible beneath it.
  ctx.fillStyle = PALETTE.banner;
  ctx.fillRect(0, 130, FIELD.width, 120);
  ctx.fillStyle = color;
  ctx.fillRect(0, 130, FIELD.width, 5);
  ctx.fillRect(0, 245, FIELD.width, 5);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = 'bold 64px ' + FONT;
  ctx.fillText(title, 640, 180);
  if (sub) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText(sub, 640, 225);
  }
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(10,12,18,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 84px ' + FONT;
  ctx.fillText('DERBI SENJA', 640, 240);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText('Garuda Senja  vs  Elang Pesisir', 640, 300);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '19px ' + FONT;
  ctx.fillText('WASD / Panah bergerak  •  SPASI oper  •  X tembak  •  SHIFT sprint  •  Klik mouse oper / tembak', 640, 350);
  ctx.fillText('Satu pertandingan 90 menit — siapa yang mengangkat trofi senja?', 640, 382);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText('Tekan SPASI untuk kick-off', 640, 440);
  if (best) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '17px ' + FONT;
    ctx.fillText(`Hasil terbaikmu: ${best}`, 640, 480);
  }
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(10,12,18,0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const motm = manOfTheMatch(world);
  const result = world.winner === null
    ? 'HASIL IMBANG'
    : world.winner === 'home' ? 'GARUDA SENJA MENANG!' : 'ELANG PESISIR MENANG!';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 54px ' + FONT;
  ctx.fillText('PELUIT PANJANG', 640, 150);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 40px ' + FONT;
  ctx.fillText(`GAR ${world.score.home}  :  ${world.score.away} ELA`, 640, 220);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 30px ' + FONT;
  ctx.fillText(result, 640, 272);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px ' + FONT;
  const scorers = world.scorers.length > 0
    ? world.scorers.map((s) => `${s.minute}' ${s.name} (${TEAMS[s.team].short})`).join('   •   ')
    : 'Tanpa gol — pertahanan kedua tim terlalu rapat.';
  ctx.fillText(`Pencetak gol:  ${scorers}`, 640, 322);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Pemain terbaik: ${motm.name} (${TEAMS[motm.team].short}) — ${motm.goals} gol, ${motm.shots} tembakan, ${motm.saves} penyelamatan`, 640, 358);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillText('Tekan R untuk main lagi', 640, 420);
}

/** Draw one frame. `screen` is title / play / over; `t` is wall seconds. */
export function render(ctx, world, screen, t, best) {
  ctx.save();
  if (world.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  // Stadium.
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawCrowd(ctx, world, t);
  ctx.fillStyle = PALETTE.standEdge;
  ctx.fillRect(0, 78, FIELD.width, 6);
  ctx.fillRect(0, 636, FIELD.width, 6);
  drawBoards(ctx);
  drawPitch(ctx);
  drawGoals(ctx);
  for (const p of world.players) drawPlayer(ctx, p, world);
  drawBall(ctx, world);
  drawScoreboard(ctx, world);
  drawTicker(ctx, world);

  // Confetti while a goal or the final whistle is celebrated.
  if ((world.phase === PHASE_GOAL || world.phase === PHASE_FULL) && lastPhase !== world.phase) {
    spawnConfetti();
  }
  lastPhase = world.phase;
  if (confetti.length > 0) {
    for (const c of confetti) {
      c.x += c.vx * 0.016;
      c.y += c.vy * 0.016;
      c.rot += 0.05;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.6);
      ctx.restore();
    }
    confetti = confetti.filter((c) => c.y < 740);
  }

  if (world.phase === PHASE_GOAL) {
    const scorer = world.scorers[world.scorers.length - 1];
    banner(ctx, 'GOOOL!', scorer ? `${scorer.name} mencetak gol di menit ${scorer.minute}'` : '', PALETTE.gold);
  } else if (world.phase === PHASE_HALF) {
    banner(ctx, 'BABAK PERTAMA USAI', `GAR ${world.score.home} : ${world.score.away} ELA — istirahat sejenak`, PALETTE.text);
  } else if (world.phase === PHASE_DEAD) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.banner;
    ctx.fillRect(440, 330, 400, 44);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 22px ' + FONT;
    ctx.textBaseline = 'middle';
    ctx.fillText(world.deadReason, 640, 353);
  }

  if (screen === SCREEN_TITLE || world.phase === PHASE_TITLE) drawTitle(ctx, world, best);
  if (screen === SCREEN_OVER || world.phase === PHASE_FULL) drawFullTime(ctx, world);
  ctx.restore();
}
