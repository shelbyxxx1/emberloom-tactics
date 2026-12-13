// Emberloom Tactics — roster, terrain and the one map that must end.
export const COLS = 10;
export const ROWS = 8;
export const TILE = 72;
export const BOARD_X = 36;
export const BOARD_Y = 118;

// . plain   F pinewood   H hill   W shallows   R ruin
export const MAP = [
  '....FF....',
  '.H..FF..R.',
  '..W....FF.',
  '.WW.HH....',
  '....HH..F.',
  '.R....WW..',
  '..FF..W.H.',
  '....FF....',
];

export const TERRAIN = {
  '.': { name: 'Embergrass', cost: 1, cover: 0, rangeBonus: 0, blurb: 'open ground' },
  F: { name: 'Pinewood', cost: 2, cover: 2, rangeBonus: 0, blurb: '+2 cover, slow' },
  H: { name: 'Lantern Hill', cost: 1, cover: 0, rangeBonus: 1, blurb: '+1 range, +1 damage' },
  W: { name: 'Shallows', cost: 3, cover: -1, rangeBonus: 0, blurb: 'exposed, very slow' },
  R: { name: 'Old Ruin', cost: 2, cover: 3, rangeBonus: 0, blurb: '+3 cover, slow' },
};

export const CLASSES = {
  gossamer: { title: 'Gossamer', role: 'Shadow-stitcher', hp: 16, move: 4, range: 3, dmg: 6, spd: 8, glyph: 'G', hue: '#7fe7d2', ability: 'Bind', abilityText: 'Bind: pin a foe — it loses its next move.' },
  ember: { title: 'Ember', role: 'Flame-weaver', hp: 15, move: 3, range: 4, dmg: 7, spd: 5, glyph: 'E', hue: '#ffb35c', ability: 'Ignite', abilityText: 'Ignite: splash fire on a foe and its neighbours.' },
  pillar: { title: 'Pillar', role: 'Oath-warden', hp: 26, move: 3, range: 1, dmg: 9, spd: 3, glyph: 'P', hue: '#ffd98a', ability: 'Mend', abilityText: 'Mend: restore 7 HP to an ally in reach 3.' },
  lurk: { title: 'Lurk', role: 'Night-runner', hp: 18, move: 5, range: 2, dmg: 8, spd: 7, glyph: 'L', hue: '#c9a7ff', ability: 'Vanish', abilityText: 'Vanish: strike, then slip 2 tiles away unseen.' },
  hollow: { title: 'Hollow', role: 'Memory-wraith', hp: 12, move: 4, range: 2, dmg: 4, spd: 6, glyph: 'h', hue: '#9fb4ff', ability: '—', abilityText: '' },
  marrow: { title: 'Marrow', role: 'Bone-hulk', hp: 20, move: 3, range: 1, dmg: 7, spd: 4, glyph: 'm', hue: '#ff8f8f', ability: '—', abilityText: '' },
  lantern: { title: 'Lantern', role: 'Grave-light', hp: 10, move: 3, range: 3, dmg: 5, spd: 5, glyph: '✦', hue: '#ffe9a3', ability: '—', abilityText: '' },
};

let nextId = 1;
export function makeUnit(kind, side, x, y) {
  const c = CLASSES[kind];
  return {
    id: nextId++, kind, side, x, y,
    name: c.title, hp: c.hp, maxHp: c.hp,
    move: c.move, range: c.range, dmg: c.dmg, spd: c.spd,
    bound: 0, acted: false, flash: 0,
  };
}

export function startingRoster() {
  nextId = 1;
  return [
    makeUnit('gossamer', 'hero', 1, 3),
    makeUnit('ember', 'hero', 0, 5),
    makeUnit('pillar', 'hero', 2, 5),
    makeUnit('lurk', 'hero', 1, 1),
    makeUnit('hollow', 'foe', 7, 2),
    makeUnit('hollow', 'foe', 8, 5),
    makeUnit('marrow', 'foe', 8, 3),
    makeUnit('marrow', 'foe', 9, 6),
    makeUnit('lantern', 'foe', 9, 1),
    makeUnit('lantern', 'foe', 7, 6),
  ];
}
