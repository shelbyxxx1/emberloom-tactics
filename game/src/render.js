// Canvas painter: board, silhouettes, overlays, turn rail, unit card.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, MAP, CLASSES } from './data.js';
import { activeUnit, reachableTiles, targetsInRange, previewDamage, terrainAt, unitAt, key, dist, effectiveRange } from './engine.js';

const TILE_FILL = { '.': '#2e4a3a', F: '#1d3a2c', H: '#6b5a35', W: '#27506e', R: '#4a4358' };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawTerrain(ctx, x, y, ch) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  ctx.fillStyle = TILE_FILL[ch];
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.07)';
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(10,14,28,0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
  ctx.save();
  ctx.translate(px, py);
  if (ch === 'F') {
    for (const [tx, ty, s] of [[18, 46, 1], [38, 34, 1.25], [54, 50, .9]]) {
      ctx.fillStyle = '#123524';
      ctx.beginPath(); ctx.moveTo(tx, ty - 26 * s); ctx.lineTo(tx - 11 * s, ty); ctx.lineTo(tx + 11 * s, ty); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2f7a4d';
      ctx.beginPath(); ctx.moveTo(tx, ty - 30 * s); ctx.lineTo(tx - 8 * s, ty - 8 * s); ctx.lineTo(tx + 8 * s, ty - 8 * s); ctx.closePath(); ctx.fill();
    }
  } else if (ch === 'H') {
    ctx.strokeStyle = 'rgba(255,217,138,.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(10, 54); ctx.quadraticCurveTo(36, 22, 62, 54); ctx.stroke();
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(36, 26, 4, 0, 7); ctx.fill();
  } else if (ch === 'W') {
    ctx.strokeStyle = 'rgba(160,220,255,.8)'; ctx.lineWidth = 3;
    for (const wy of [24, 40, 56]) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) ctx.lineTo(8 + i * 14, wy + (i % 2 ? -4 : 4));
      ctx.stroke();
    }
  } else if (ch === 'R') {
    ctx.fillStyle = '#6d6484';
    ctx.fillRect(14, 26, 12, 34); ctx.fillRect(44, 18, 12, 42); ctx.fillRect(12, 18, 46, 8);
    ctx.fillStyle = 'rgba(255,233,163,.9)'; ctx.fillRect(31, 40, 9, 12);
  } else {
    ctx.fillStyle = 'rgba(255,180,90,.5)';
    for (const [ex, ey] of [[16, 20], [52, 14], [34, 56], [60, 44]]) { ctx.beginPath(); ctx.arc(ex, ey, 2, 0, 7); ctx.fill(); }
  }
  ctx.restore();
}

// Distinct silhouettes per class so the board reads at thumbnail size.
function drawUnitBody(ctx, unit, cx, cy) {
  const c = CLASSES[unit.kind];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(0, 24, 20, 6, 0, 0, 7); ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = unit.side === 'hero' ? '#fff3d6' : '#2a0f1e';
  ctx.fillStyle = c.hue;
  if (unit.kind === 'pillar' || unit.kind === 'marrow') {
    rr(ctx, -17, -20, 34, 44, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-17, -4, 34, 7);
  } else if (unit.kind === 'lurk' || unit.kind === 'hollow') {
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(17, 20); ctx.lineTo(4, 12); ctx.lineTo(-4, 22); ctx.lineTo(-17, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (unit.kind === 'lantern') {
    ctx.beginPath(); ctx.arc(0, -2, 17, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = c.hue; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 20, -2 + Math.sin(a) * 20); ctx.lineTo(Math.cos(a) * 27, -2 + Math.sin(a) * 27); ctx.stroke();
    }
  } else {
    ctx.beginPath(); ctx.moveTo(0, -27); ctx.quadraticCurveTo(19, -8, 15, 22); ctx.lineTo(-15, 22); ctx.quadraticCurveTo(-19, -8, 0, -27); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#141a33';
  ctx.beginPath(); ctx.arc(0, -12, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(c.glyph, 0, -11);
  if (unit.bound > 0) {
    ctx.strokeStyle = '#7fe7d2'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-18, 8); ctx.lineTo(18, -6); ctx.moveTo(-18, -6); ctx.lineTo(18, 8); ctx.stroke();
  }
  ctx.restore();
}

function drawHp(ctx, unit, px, py) {
  const w = 54, x = px + (TILE - w) / 2, y = py + TILE - 13;
  ctx.fillStyle = 'rgba(8,10,22,.8)'; rr(ctx, x - 1, y - 1, w + 2, 9, 4); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = unit.side === 'hero' ? '#69e58a' : '#ff7a7a';
  if (frac > 0) { rr(ctx, x, y, w * frac, 7, 3); ctx.fill(); }
  ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(`${unit.hp}`, px + TILE / 2, y - 3);
}

export function drawBattle(ctx, state, tick) {
  ctx.clearRect(0, 0, 1280, 800);
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#1b2347'); grad.addColorStop(1, '#0d1126');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(255,233,180,.85)';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173) % 1280, sy = (i * 97) % 110;
    ctx.globalAlpha = .25 + ((i * 37) % 60) / 100;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Title block
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('EMBERLOOM TACTICS', 36, 58);
  ctx.fillStyle = '#e8dcc0'; ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText('Stitch the Hollow Night shut — grid, ranges, turn order, one map that ends.', 38, 88);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`ROUND ${state.round} / 8`, 1244, 52);
  const foesLeft = state.units.filter(u => u.side === 'foe' && u.hp > 0).length;
  ctx.font = '18px Georgia, serif'; ctx.fillStyle = '#ffb3b3';
  ctx.fillText(`${foesLeft} foes still unstitched`, 1244, 82);

  const active = activeUnit(state);
  const shakeX = state.shake > 0 ? Math.sin(tick * 2.4) * state.shake * .5 : 0;
  ctx.save();
  ctx.translate(shakeX, 0);

  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(ctx, x, y, MAP[y][x]);

  // Movement flood + attack rings for the active hero
  if (active && active.side === 'hero' && !state.over) {
    if (state.phase === 'move' && active.bound === 0) {
      for (const k of reachableTiles(state, active).keys()) {
        const [x, y] = k.split(',').map(Number);
        if (x === active.x && y === active.y) continue;
        ctx.fillStyle = 'rgba(127,231,210,.34)';
        rr(ctx, BOARD_X + x * TILE + 4, BOARD_Y + y * TILE + 4, TILE - 8, TILE - 8, 10); ctx.fill();
        ctx.strokeStyle = 'rgba(210,255,244,.85)'; ctx.lineWidth = 2; ctx.stroke();
      }
    }
    const reach = state.abilityMode && active.kind === 'pillar' ? 3 : effectiveRange(active);
    for (const u of state.units) {
      if (u.hp <= 0) continue;
      const allyTarget = state.abilityMode && active.kind === 'pillar' && u.side === 'hero' && u.hp < u.maxHp;
      const foeTarget = u.side === 'foe' && !(state.abilityMode && active.kind === 'pillar');
      if ((allyTarget || foeTarget) && dist(active, u) <= reach && state.phase !== 'move') {
        ctx.strokeStyle = allyTarget ? '#69e58a' : '#ff5f6d'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(BOARD_X + u.x * TILE + TILE / 2, BOARD_Y + u.y * TILE + TILE / 2, 31 + Math.sin(tick / 6) * 2, 0, 7); ctx.stroke();
      }
    }
  }

  // Cursor
  ctx.strokeStyle = '#ffe9a3'; ctx.lineWidth = 3;
  rr(ctx, BOARD_X + state.cursor.x * TILE + 2, BOARD_Y + state.cursor.y * TILE + 2, TILE - 4, TILE - 4, 10); ctx.stroke();

  for (const u of [...state.units].sort((a, b) => a.y - b.y)) {
    if (u.hp <= 0) continue;
    const px = BOARD_X + u.x * TILE, py = BOARD_Y + u.y * TILE;
    if (active && u.id === active.id) {
      ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(px + TILE / 2, py + TILE / 2, 33, 0, 7); ctx.stroke();
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.moveTo(px + TILE / 2 - 8, py - 2); ctx.lineTo(px + TILE / 2 + 8, py - 2); ctx.lineTo(px + TILE / 2, py + 9); ctx.closePath(); ctx.fill();
    }
    drawUnitBody(ctx, u, px + TILE / 2, py + TILE / 2 - 2);
    if (u.flash > 0) {
      ctx.fillStyle = `rgba(255,90,90,${Math.min(.55, u.flash / 20)})`;
      rr(ctx, px + 6, py + 6, TILE - 12, TILE - 12, 12); ctx.fill();
    }
    drawHp(ctx, u, px, py);
  }
  ctx.restore();

  drawSidePanel(ctx, state, active);
  if (state.over) drawEndCard(ctx, state);
}

function drawSidePanel(ctx, state, active) {
  const x = 792, w = 452;
  ctx.fillStyle = 'rgba(16,20,42,.88)'; rr(ctx, x, 108, w, 600, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,.4)'; ctx.lineWidth = 1.5; ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('TURN ORDER  ·  fastest first', x + 20, 140);
  state.queue.forEach((u, i) => {
    const cx = x + 24 + i * 42, cy = 176;
    ctx.globalAlpha = u.hp <= 0 ? .25 : (u.acted ? .45 : 1);
    ctx.fillStyle = u.side === 'hero' ? '#24443a' : '#4a2436';
    rr(ctx, cx, cy - 24, 38, 48, 9); ctx.fill();
    if (active && u.id === active.id && !state.over) { ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.fillStyle = CLASSES[u.kind].hue; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(CLASSES[u.kind].glyph, cx + 19, cy + 2);
    ctx.fillStyle = '#e8dcc0'; ctx.font = '12px Georgia, serif';
    ctx.fillText(`spd ${u.spd}`, cx + 19, cy + 18);
    ctx.globalAlpha = 1;
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText(state.over ? (state.over === 'win' ? 'DAWN RETURNS' : 'THE LOOM GOES DARK') : state.banner, x + 20, 252, w - 40);

  const focus = (state.hover && unitAt(state, state.hover.x, state.hover.y)) || active;
  if (focus) {
    const c = CLASSES[focus.kind];
    ctx.fillStyle = c.hue; ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText(`${focus.name}`, x + 20, 300);
    ctx.fillStyle = '#e8dcc0'; ctx.font = 'italic 17px Georgia, serif';
    ctx.fillText(`${c.role} · ${focus.side === 'hero' ? 'your stitcher' : 'of the Hollow Night'}`, x + 20, 326);
    ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#fff8e6';
    ctx.fillText(`HP ${focus.hp}/${focus.maxHp}    MOVE ${focus.move}    RANGE ${effectiveRange(focus)}    DMG ${focus.dmg}    SPD ${focus.spd}`, x + 20, 358);
    const t = terrainAt(focus.x, focus.y);
    ctx.fillStyle = '#cdbf9f'; ctx.font = '17px Georgia, serif';
    ctx.fillText(`Standing in ${t.name}: ${t.blurb}.`, x + 20, 386);
    if (focus.side === 'hero') {
      ctx.fillStyle = '#7fe7d2'; ctx.font = 'bold 18px Georgia, serif';
      ctx.fillText(`[A] ${c.ability}`, x + 20, 418);
      ctx.fillStyle = '#e8dcc0'; ctx.font = '16px Georgia, serif';
      ctx.fillText(c.abilityText, x + 20, 442, w - 40);
    }
  }

  // Damage preview for the hovered / cursored foe
  let previewLine = '';
  if (active && active.side === 'hero' && !state.over) {
    const aim = state.hover || state.cursor;
    const foe = unitAt(state, aim.x, aim.y);
    if (foe && foe.side === 'foe') {
      const p = previewDamage(state, active, foe);
      previewLine = dist(active, foe) <= effectiveRange(active)
        ? `Preview: ${active.name} → ${foe.name} deals ${p.dealt}${p.cover ? ` (${p.raw} − ${p.cover} cover)` : ''}${p.kills ? ' — KILLING STITCH' : `, leaves ${p.left} HP`}`
        : `Preview: ${foe.name} is ${dist(active, foe)} away — range ${effectiveRange(active)}, step closer.`;
    } else if (state.phase === 'move') {
      previewLine = active.bound > 0 ? `${active.name} is bound: no move this turn.` : `Teal tiles: ${active.name} can move ${active.move} (terrain costs apply).`;
    } else {
      previewLine = state.abilityMode ? 'Ability armed — click a ringed target.' : 'Click a red-ringed foe, press A for ability, or Space to wait.';
    }
  }
  if (previewLine) {
    ctx.fillStyle = 'rgba(255,95,109,.16)'; rr(ctx, x + 16, 462, w - 32, 54, 10); ctx.fill();
    ctx.fillStyle = '#ffd9dc'; ctx.font = 'bold 17px Georgia, serif';
    wrapText(ctx, previewLine, x + 28, 486, w - 56, 21);
  }

  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('BATTLE LOG', x + 20, 552);
  ctx.font = '16px Georgia, serif';
  state.log.slice(0, 6).forEach((line, i) => {
    ctx.fillStyle = i === 0 ? '#fff8e6' : '#c9bb99';
    ctx.fillText(line, x + 20, 580 + i * 24, w - 40);
  });

  ctx.fillStyle = '#9fb4ff'; ctx.font = '15px Georgia, serif';
  ctx.fillText('Pinewood/ruin = cover · hill = +range · shallows = exposed', x + 20, 738, w - 40);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) { ctx.fillText(line, x, yy); line = word; yy += lineHeight; }
    else line = trial;
  }
  if (line) ctx.fillText(line, x, yy);
}

function drawEndCard(ctx, state) {
  ctx.fillStyle = 'rgba(8,10,24,.62)'; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#171e3d'; rr(ctx, 340, 270, 600, 260, 22); ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = state.over === 'win' ? '#ffd98a' : '#ff9aa5';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText(state.over === 'win' ? '✦ DAWN RETURNS ✦' : 'THE NIGHT KEEPS YOU', 640, 365);
  ctx.fillStyle = '#f3ead8'; ctx.font = '21px Georgia, serif';
  const heroes = state.units.filter(u => u.side === 'hero' && u.hp > 0).length;
  ctx.fillText(state.over === 'win'
    ? `All six hollows stitched shut in round ${state.round}, ${heroes} stitchers standing.`
    : 'The emberloom unravels. Re-thread and try another line.', 640, 412);
  ctx.fillStyle = '#7fe7d2'; ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Press R or click to weave again', 640, 472);
}
