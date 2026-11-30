/* world.js — the island of ASHEN TIDE: one seeded build of everything the
   game draws and plays with. Terrain, zones, resources, structures, wolves. */

'use strict';

var WORLD_W = 2400;
var WORLD_H = 1400;

/* The three biomes, named for the legend and the minimap. */
var ZONES = [
  { id: 'grove', name: 'Emberwood Grove', x: 60, y: 80, w: 900, h: 620, tint: '#2a1f14' },
  { id: 'shore', name: 'Blacksand Shore', x: 60, y: 760, w: 1100, h: 560, tint: '#241a20' },
  { id: 'ridge', name: 'Obsidian Ridge', x: 1020, y: 80, w: 1320, h: 1240, tint: '#1c1713' }
];

/* The 7-day campaign: each day a named expedition with a goal. */
var EXPEDITIONS = [
  { day: 1, name: 'Landfall', goal: 'Gather 5 emberwood', medal: 'done' },
  { day: 2, name: 'First Fire', goal: 'Light the campfire', medal: 'done' },
  { day: 3, name: 'The Chop', goal: 'Stock 10 wood + 6 stone', medal: 'done' },
  { day: 4, name: 'Wolf Night', goal: 'Hold the fire till dawn', medal: 'done' },
  { day: 5, name: 'Raise the Shelter', goal: 'Build shelter 100%', medal: 'active' },
  { day: 6, name: 'Ash Storm', goal: 'Ride out the storm', medal: 'locked' },
  { day: 7, name: 'The Last Dawn', goal: 'Survive to sunrise', medal: 'locked' }
];

/* Crafting recipes: name, cost, what it gives, key. */
var RECIPES = [
  { key: '1', name: 'Shelter', cost: { wood: 8, stone: 4 }, gives: 'Shelter +40%', icon: 'house' },
  { key: '2', name: 'Spear', cost: { wood: 2, flint: 1 }, gives: 'Wolf damage +1', icon: 'spear' },
  { key: '3', name: 'Snare', cost: { fiber: 3 }, gives: 'Trap a wolf / catch food', icon: 'snare' },
  { key: '4', name: 'Torch', cost: { wood: 1, fiber: 1 }, gives: 'Light + wolf ward', icon: 'torch' },
  { key: '5', name: 'Bandage', cost: { fiber: 2, berries: 1 }, gives: 'Heal +25 HP', icon: 'bandage' }
];

/* Build the whole island from one seed. Everything placed here is fixed. */
function buildWorld(seed) {
  const rnd = mulberry32(seed);
  const world = {
    seed: seed,
    speckles: [],
    cracks: [],
    trees: [],
    rocks: [],
    bushes: [],
    shards: [],
    water: { x: 240, y: 980, w: 520, h: 220 },
    fire: { x: 1180, y: 700, lit: true, fuel: 78 },
    shelter: { x: 1290, y: 620, built: 0.6 },
    rack: { x: 1090, y: 800 },
    snares: [
      { x: 980, y: 560, armed: true, caught: false, name: 'Snare A — north line' },
      { x: 1420, y: 560, armed: true, caught: false, name: 'Snare B — east line' },
      { x: 1200, y: 940, armed: false, caught: true, name: 'Snare C — caught a hare' }
    ],
    wolves: [
      { name: 'Ashfang', x: 760, y: 300, alert: 22, state: 'stalking' },
      { name: 'Cinder', x: 1620, y: 420, alert: 61, state: 'circling' },
      { name: 'Smoketail', x: 1900, y: 900, alert: 84, state: 'hunting' }
    ],
    playerStart: { x: 1120, y: 640 }
  };

  /* Black-sand speckle field: thousands of dots give the ground texture. */
  for (let i = 0; i < 4200; i++) {
    const x = rnd() * WORLD_W;
    const y = rnd() * WORLD_H;
    const pick = rnd();
    let color = '#2e2620';
    if (pick < 0.22) color = '#3d2f22';
    else if (pick < 0.38) color = '#241c16';
    else if (pick < 0.48) color = '#4a3423';
    else if (pick < 0.55) color = '#5c3a20';
    world.speckles.push({ x: x, y: y, r: 0.6 + rnd() * 2.2, color: color });
  }

  /* Glowing lava cracks snaking across the ground. */
  for (let c = 0; c < 7; c++) {
    let x = 200 + rnd() * 2000;
    let y = 120 + rnd() * 1160;
    const pts = [{ x: x, y: y }];
    const steps = 6 + Math.floor(rnd() * 5);
    for (let s = 0; s < steps; s++) {
      x += randRange(rnd, -90, 130);
      y += randRange(rnd, -70, 70);
      pts.push({ x: x, y: y });
    }
    world.cracks.push({ pts: pts, w: 1.5 + rnd() * 2 });
  }

  /* Emberwood trees: dark trunks, ember-orange canopies. */
  const treeNames = ['Old Ember', 'Cinderwood', 'Ashmother', 'Coalbark', 'Flametip',
    'Smoketree', 'Ember Twin', 'Redroot', 'Charwood', 'Glowbark', 'Ashen Oak', 'Firepine'];
  for (let i = 0; i < 12; i++) {
    const gx = 120 + rnd() * 780;
    const gy = 140 + rnd() * 500;
    world.trees.push({
      x: gx, y: gy, h: 64 + rnd() * 46, name: treeNames[i],
      wood: 3, chopped: false
    });
  }
  /* Two lone trees on the ridge for the night frame. */
  world.trees.push({ x: 1560, y: 300, h: 88, name: 'Lone Ember', wood: 3, chopped: false });
  world.trees.push({ x: 1980, y: 620, h: 74, name: 'Ridge Ember', wood: 3, chopped: false });

  /* Stone nodes and obsidian shards. */
  for (let i = 0; i < 9; i++) {
    world.rocks.push({
      x: 1080 + rnd() * 1180, y: 160 + rnd() * 1080,
      r: 16 + rnd() * 26, stone: 2, name: 'Stone ' + (i + 1)
    });
  }
  for (let i = 0; i < 16; i++) {
    world.shards.push({
      x: rnd() * WORLD_W, y: rnd() * WORLD_H,
      s: 4 + rnd() * 10, a: rnd() * Math.PI
    });
  }

  /* Berry bushes on the shore side. */
  const bushNames = ['Bloodberry', 'Ashberry', 'Cinderberry', 'Emberberry', 'Nightberry', 'Coalberry'];
  for (let i = 0; i < 6; i++) {
    world.bushes.push({
      x: 180 + rnd() * 820, y: 820 + rnd() * 420,
      r: 20 + rnd() * 12, berries: 3, name: bushNames[i]
    });
  }
  return world;
}

/* Ash motes drifting in the air: seeded positions, animated by tick. */
function buildAsh(seed, count) {
  const rnd = mulberry32(seed + 777);
  const motes = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      x: rnd() * WORLD_W, y: rnd() * WORLD_H,
      s: 0.8 + rnd() * 2.4, v: 6 + rnd() * 22, drift: randRange(rnd, -8, 8)
    });
  }
  return motes;
}
