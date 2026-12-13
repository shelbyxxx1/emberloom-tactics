// Input, turn flow and screenshot staging for Emberloom Tactics.
import { TILE, BOARD_X, BOARD_Y, COLS, ROWS } from './data.js';
import { newBattle, activeUnit, reachableTiles, unitAt, strike, useAbility, endTurn, runEnemyTurn, key, dist, effectiveRange } from './engine.js';
import { drawBattle } from './render.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
let state = newBattle();
let enemyTimer = 0;
let tick = 0;

function restart() {
  state = newBattle();
  enemyTimer = 0;
}

function tileFromEvent(ev) {
  const rect = canvas.getBoundingClientRect();
  const px = (ev.clientX - rect.left) * (canvas.width / rect.width);
  const py = (ev.clientY - rect.top) * (canvas.height / rect.height);
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}

function chooseTile(tile) {
  if (state.over) { restart(); return; }
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'hero') return;
  state.cursor = { ...tile };
  const clicked = unitAt(state, tile.x, tile.y);

  if (state.phase === 'move') {
    if (unit.bound > 0) { state.phase = 'act'; return; }
    if (reachableTiles(state, unit).has(key(tile.x, tile.y)) && !clicked) {
      unit.x = tile.x; unit.y = tile.y;
      state.phase = 'act';
      state.banner = `${unit.name} advances — now strike, use [A], or wait`;
    } else if (clicked && clicked.id === unit.id) {
      state.phase = 'act';
      state.banner = `${unit.name} holds ground — strike, use [A], or wait`;
    }
    return;
  }

  // act phase
  if (state.abilityMode) {
    const reach = unit.kind === 'pillar' ? 3 : effectiveRange(unit);
    const valid = clicked && dist(unit, clicked) <= reach &&
      (unit.kind === 'pillar' ? clicked.side === 'hero' && clicked.hp < clicked.maxHp : clicked.side === 'foe');
    if (valid) { useAbility(state, unit, clicked); endTurn(state); }
    else state.abilityMode = false;
    return;
  }
  if (clicked && clicked.side === 'foe' && dist(unit, clicked) <= effectiveRange(unit)) {
    strike(state, unit, clicked);
    endTurn(state);
  }
}

canvas.addEventListener('click', ev => {
  const tile = tileFromEvent(ev);
  if (tile) chooseTile(tile);
  else if (state.over) restart();
});
canvas.addEventListener('mousemove', ev => { state.hover = tileFromEvent(ev); });

window.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (k === 'r') { restart(); return; }
  if (state.over) return;
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'hero') return;
  const moves = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1], h: [-1, 0], l: [1, 0], k: [0, -1], j: [0, 1] };
  if (moves[k]) {
    ev.preventDefault();
    state.cursor.x = Math.max(0, Math.min(COLS - 1, state.cursor.x + moves[k][0]));
    state.cursor.y = Math.max(0, Math.min(ROWS - 1, state.cursor.y + moves[k][1]));
    state.hover = { ...state.cursor };
  } else if (k === 'enter') {
    chooseTile({ ...state.cursor });
  } else if (k === ' ') {
    ev.preventDefault();
    if (state.phase === 'move') { state.phase = 'act'; }
    else endTurn(state);
  } else if (k === 'a') {
    if (state.phase === 'move') state.phase = 'act';
    state.abilityMode = !state.abilityMode;
    state.banner = state.abilityMode ? `${unit.name} readies an ability — pick a ringed target` : `${unit.name}'s turn`;
  }
});

// Staged moments for screenshots: the same engine and painter, mid-battle.
function stageShot(n) {
  const byKind = kind => state.units.filter(u => u.kind === kind);
  const place = (u, x, y, hp) => { u.x = x; u.y = y; if (hp) u.hp = hp; };
  place(byKind('gossamer')[0], 4, 3);
  place(byKind('lurk')[0], 3, 1, 14);
  place(byKind('ember')[0], 2, 5);
  place(byKind('pillar')[0], 4, 5, 19);
  place(byKind('hollow')[0], 6, 2, 9);
  place(byKind('hollow')[1], 7, 5, 13);
  place(byKind('marrow')[0], 6, 4, 16);
  place(byKind('marrow')[1], 8, 6, 22);
  place(byKind('lantern')[0], 8, 1, 8);
  place(byKind('lantern')[1], 7, 6, 11);
  state.round = 3;
  state.log = ['Ember ignites Marrow for 6 — flame leaps to Hollow for 3.', 'Lurk vanish-strikes Lantern, gone before the echo.', 'Pillar holds the ruin door. Cover soaks 3.', '— Round 3 —'];
  const gossamer = byKind('gossamer')[0];
  state.queue = [...state.units].sort((a, b) => b.spd - a.spd);
  state.turnIndex = state.queue.findIndex(u => u.id === gossamer.id);
  state.phase = 'move';
  state.cursor = { x: 6, y: 4 };
  state.hover = { x: 6, y: 4 };
  state.banner = "Gossamer's turn — move, then strike";
  if (n === 2) {
    state.phase = 'act';
    state.abilityMode = true;
    state.banner = 'Gossamer readies Bind — pick a ringed target';
  }
  if (n === 3) {
    const ember = byKind('ember')[0];
    state.turnIndex = state.queue.findIndex(u => u.id === ember.id);
    state.phase = 'act';
    state.cursor = { x: 6, y: 4 };
    state.hover = { x: 6, y: 4 };
    state.banner = "Ember's turn — Ignite splashes neighbours";
    state.log = ['Preview: Ignite will splash Marrow and both neighbours.', ...state.log];
  }
  if (n === 4) {
    for (const u of state.units) if (u.side === 'foe') u.hp = 0;
    state.over = 'win';
    state.round = 5;
    state.log = ['Every hollow is stitched shut. Dawn returns.', 'Gossamer binds the last Lantern.', ...state.log];
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(Number(shot));

function frame() {
  tick++;
  for (const u of state.units) if (u.flash > 0) u.flash--;
  if (state.shake > 0) state.shake--;
  const unit = activeUnit(state);
  if (!shot && unit && unit.side === 'foe' && !state.over) {
    if (++enemyTimer > 55) { enemyTimer = 0; runEnemyTurn(state); }
  } else enemyTimer = 0;
  drawBattle(ctx, state, tick);
  requestAnimationFrame(frame);
}
frame();
