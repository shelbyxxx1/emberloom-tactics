// Turn engine: speed order, movement flood, damage maths, enemy brain.
import { COLS, ROWS, MAP, TERRAIN, startingRoster } from './data.js';

export const key = (x, y) => x + ',' + y;
export const inside = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const terrainAt = (x, y) => TERRAIN[MAP[y][x]];
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function newBattle() {
  const units = startingRoster();
  const state = {
    units, round: 1, queue: [], turnIndex: 0,
    phase: 'move', abilityMode: false, over: null,
    log: ['The Hollow Night spills over the embergrass.', 'Stitch every foe shut before round 9.'],
    banner: '', hover: null, cursor: { x: 1, y: 3 }, shake: 0,
  };
  beginRound(state);
  return state;
}

export function beginRound(state) {
  state.queue = state.units.filter(u => u.hp > 0)
    .sort((a, b) => b.spd - a.spd || (a.side === 'hero' ? -1 : 1));
  state.turnIndex = 0;
  for (const u of state.units) u.acted = false;
  startTurn(state);
}

export function activeUnit(state) {
  return state.queue[state.turnIndex] || null;
}

function startTurn(state) {
  const u = activeUnit(state);
  state.phase = 'move';
  state.abilityMode = false;
  if (u) {
    state.cursor = { x: u.x, y: u.y };
    state.banner = u.side === 'hero' ? `${u.name}'s turn — move, then strike` : `${u.name} stirs in the dark…`;
  }
}

export function unitAt(state, x, y) {
  return state.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Dijkstra flood honouring terrain cost and bodies in the way.
export function reachableTiles(state, unit) {
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inside(x, y)) continue;
      const blocker = unitAt(state, x, y);
      if (blocker && blocker.id !== unit.id) continue;
      const cost = cur.cost + terrainAt(x, y).cost;
      if (cost > unit.move) continue;
      if (cost < (best.get(key(x, y)) ?? Infinity)) {
        best.set(key(x, y), cost);
        frontier.push({ x, y, cost });
      }
    }
  }
  return best;
}

export function effectiveRange(unit) {
  return unit.range + terrainAt(unit.x, unit.y).rangeBonus;
}

// Deterministic, previewable damage: hill hits harder, cover soaks.
export function previewDamage(state, attacker, defender) {
  const hillBonus = MAP[attacker.y][attacker.x] === 'H' ? 1 : 0;
  const cover = terrainAt(defender.x, defender.y).cover;
  const raw = attacker.dmg + hillBonus;
  const dealt = Math.max(1, raw - cover);
  return { raw, cover, dealt, kills: dealt >= defender.hp, left: Math.max(0, defender.hp - dealt) };
}

export function targetsInRange(state, unit) {
  const range = effectiveRange(unit);
  return state.units.filter(u => u.hp > 0 && u.side !== unit.side && dist(unit, u) <= range);
}

function say(state, line) {
  state.log.unshift(line);
  state.log = state.log.slice(0, 7);
}

function checkEnd(state) {
  const heroes = state.units.some(u => u.side === 'hero' && u.hp > 0);
  const foes = state.units.some(u => u.side === 'foe' && u.hp > 0);
  if (!foes) state.over = 'win';
  else if (!heroes) state.over = 'lose';
  else if (state.round > 8) state.over = 'lose';
  if (state.over === 'win') say(state, 'Every hollow is stitched shut. Dawn returns.');
  if (state.over === 'lose') say(state, 'The night keeps its memories. The loom goes dark.');
  return !!state.over;
}

export function strike(state, attacker, defender, label) {
  const p = previewDamage(state, attacker, defender);
  defender.hp = p.left;
  defender.flash = 12;
  state.shake = p.kills ? 7 : 3;
  say(state, `${attacker.name} ${label || 'strikes'} ${defender.name} for ${p.dealt}` +
    (p.cover > 0 ? ` (${p.raw} − ${p.cover} cover)` : '') +
    (p.kills ? ' — stitched shut!' : ` · ${defender.hp} HP left`));
  return p;
}

export function useAbility(state, unit, target) {
  if (unit.kind === 'gossamer') {
    target.bound = 1;
    strike(state, unit, target, 'binds');
    say(state, `${target.name} is bound: no move next turn.`);
  } else if (unit.kind === 'ember') {
    strike(state, unit, target, 'ignites');
    for (const u of state.units) {
      if (u.hp > 0 && u.side === 'foe' && u.id !== target.id && dist(u, target) === 1) {
        u.hp = Math.max(0, u.hp - 3); u.flash = 12;
        say(state, `Flame leaps to ${u.name} for 3.`);
      }
    }
  } else if (unit.kind === 'pillar') {
    const healed = Math.min(7, target.maxHp - target.hp);
    target.hp += healed; target.flash = 12;
    say(state, `Pillar mends ${target.name} for ${healed} HP.`);
  } else if (unit.kind === 'lurk') {
    strike(state, unit, target, 'vanish-strikes');
    const spots = [...reachableTiles(state, { ...unit, move: 2 }).keys()]
      .map(s => s.split(',').map(Number))
      .filter(([x, y]) => !unitAt(state, x, y));
    if (spots.length) {
      spots.sort((a, b) => (Math.abs(b[0] - target.x) + Math.abs(b[1] - target.y)) - (Math.abs(a[0] - target.x) + Math.abs(a[1] - target.y)));
      unit.x = spots[0][0]; unit.y = spots[0][1];
      say(state, 'Lurk is gone before the echo lands.');
    }
  }
}

export function endTurn(state) {
  const u = activeUnit(state);
  if (u) { u.acted = true; if (u.bound > 0) u.bound--; }
  if (checkEnd(state)) return;
  state.turnIndex++;
  while (state.turnIndex < state.queue.length && state.queue[state.turnIndex].hp <= 0) state.turnIndex++;
  if (state.turnIndex >= state.queue.length) {
    state.round++;
    if (checkEnd(state)) return;
    say(state, `— Round ${state.round} —`);
    beginRound(state);
    return;
  }
  startTurn(state);
}

// Enemy brain: close on the frailest reachable hero, prefer a killing blow,
// otherwise take the hill or the cover on the way in.
export function planEnemyTurn(state, unit) {
  const heroes = state.units.filter(u => u.side === 'hero' && u.hp > 0);
  const tiles = unit.bound > 0 ? new Map([[key(unit.x, unit.y), 0]]) : reachableTiles(state, unit);
  let best = null;
  for (const k of tiles.keys()) {
    const [x, y] = k.split(',').map(Number);
    const ghost = { ...unit, x, y };
    for (const hero of heroes) {
      const d = dist(ghost, hero);
      const range = unit.range + terrainAt(x, y).rangeBonus;
      if (d <= range) {
        const p = previewDamage(state, ghost, hero);
        const score = 1000 + (p.kills ? 500 : 0) + p.dealt * 10 - hero.hp;
        if (!best || score > best.score) best = { score, x, y, target: hero };
      }
    }
    const nearest = Math.min(...heroes.map(h => Math.abs(h.x - x) + Math.abs(h.y - y)));
    const score = -nearest * 10 + terrainAt(x, y).cover * 4 + (MAP[y][x] === 'H' ? 6 : 0);
    if (!best || score > best.score) best = { score, x, y, target: null };
  }
  return best;
}

export function runEnemyTurn(state) {
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'foe' || state.over) return;
  const plan = planEnemyTurn(state, unit);
  if (plan) {
    unit.x = plan.x; unit.y = plan.y;
    if (plan.target && plan.target.hp > 0) strike(state, unit, plan.target, 'mauls');
    else say(state, `${unit.name} drifts closer through the ${terrainAt(unit.x, unit.y).name.toLowerCase()}.`);
  }
  endTurn(state);
}
