// The move table for both fighters: startup, active, recovery, reach,
// damage, knockback, meter cost. Each move has its own reach, speed and
// recovery, so the match-up can be learned.
//
// Frames are at 60 Hz. `reach` is the hitbox length in front of the
// fighter's chest. `height` is the hitbox band: 'mid' (chest), 'low'
// (shins), 'high' (head and above, anti-air).
//
// Ash hits harder and slower; Mara is quicker with longer legs.

const MOVES = {
  jab: {
    label: 'Jab',
    startup: 5, active: 3, recovery: 8,
    reach: 72, height: 'mid', damage: 4, knockback: 55,
    meterCost: 0, hitstop: HITSTOP_JAB, push: 26,
    per: { ash: { damage: 5, reach: 68 }, mara: { damage: 4, reach: 78 } },
  },
  heavy: {
    label: 'Heavy',
    startup: 14, active: 4, recovery: 22,
    reach: 98, height: 'mid', damage: 12, knockback: 240,
    meterCost: 0, hitstop: HITSTOP_HEAVY, push: 60,
    per: { ash: { damage: 14, reach: 96, startup: 15 }, mara: { damage: 11, reach: 108, startup: 13 } },
  },
  sweep: {
    label: 'Sweep',
    startup: 10, active: 4, recovery: 17,
    reach: 84, height: 'low', damage: 7, knockback: 150,
    meterCost: 0, hitstop: HITSTOP_HEAVY, push: 40, knockdown: true,
    per: { ash: { damage: 8, reach: 80 }, mara: { damage: 6, reach: 92 } },
  },
  uppercut: {
    label: 'Uppercut',
    startup: 8, active: 5, recovery: 19,
    reach: 62, height: 'high', damage: 9, knockback: 120,
    meterCost: 0, hitstop: HITSTOP_HEAVY, push: 30, launch: true,
    per: { ash: { damage: 10, reach: 60 }, mara: { damage: 8, reach: 66 } },
  },
  projectile: {
    label: 'Ember / Wave',
    startup: 12, active: 2, recovery: 16,
    reach: 0, height: 'mid', damage: 6, knockback: 90,
    meterCost: PROJECTILE_METER_COST, hitstop: HITSTOP_JAB, push: 20,
    per: { ash: { damage: 7 }, mara: { damage: 5 } },
  },
  super: {
    label: 'Forge Eruption / Storm Surge',
    startup: 20, active: 8, recovery: 32,
    reach: 0, height: 'mid', damage: 18, knockback: 320,
    meterCost: SUPER_METER_COST, hitstop: HITSTOP_SUPER, push: 90,
    per: { ash: { damage: 20 }, mara: { damage: 16 } },
  },
};

// Resolve a move for one fighter (base values with the fighter's override).
function moveFor(moveId, fighterId) {
  const m = MOVES[moveId];
  const over = m.per && m.per[fighterId];
  if (!over) return m;
  return Object.assign({}, m, over);
}

// Hitbox band (vertical span, in pixels above the ground) for a move.
function moveBand(moveId) {
  if (moveId === 'sweep') return { top: 34, bottom: 0 };
  if (moveId === 'uppercut') return { top: 210, bottom: 60 };
  return { top: 150, bottom: 40 }; // mid: chest height
}
