/* game.js — ASHEN TIDE state, input, the day-night loop, wolf AI, gathering,
   crafting, and the four staged screenshot states. */

'use strict';

/* A fresh live game: day 1, dawn, empty-handed. */
function newGame(seed) {
  const world = buildWorld(seed);
  return {
    seed: seed,
    world: world,
    ash: buildAsh(seed, 260),
    day: 1,
    minute: 390,              /* 06:30, first light */
    health: 100,
    hunger: 90,
    warmth: 80,
    storm: 0,
    inventory: { wood: 0, stone: 0, berries: 0, flint: 0, fiber: 0, fish: 0 },
    tools: { axe: 1, torch: 1, snare: 0, bandage: 0, arrows: 0 },
    player: { x: world.playerStart.x, y: world.playerStart.y, dir: 1, chopping: false, torch: false, moving: false },
    cam: { x: 700 },
    annotations: [],
    craftOpen: false,
    showResults: false,
    objective: { title: 'Landfall', text: 'Gather 5 emberwood before nightfall' },
    log: ['You wash up on Blacksand Isle. The volcano smokes. Survive 7 days.'],
    over: null,               /* 'won' | 'lost' | null */
    keys: {}
  };
}

/* The four staged frames the screenshots are taken from. Fixed, seeded. */
function stageShot(n) {
  const s = newGame(20261201);
  s.world.fire.fuel = 78;
  if (n === 0) {
    /* Shot 0 — day chop: the spec sentence, literally. */
    s.day = 3;
    s.minute = 600;           /* 10:00 */
    s.health = 82;
    s.hunger = 64;
    s.warmth = 71;
    s.inventory = { wood: 6, stone: 4, berries: 3, flint: 2, fiber: 5, fish: 1 };
    s.tools = { axe: 1, torch: 3, snare: 2, bandage: 2, arrows: 8 };
    s.player = { x: 850, y: 420, dir: 1, chopping: true, torch: false, moving: false };
    s.cam = { x: 560 };
    s.world.trees[0].x = 940;
    s.world.trees[0].y = 430;
    s.world.bushes[0].x = 700;
    s.world.bushes[0].y = 1050;
    s.world.wolves[0].x = 700;
    s.world.wolves[0].y = 300;
    s.world.wolves[0].alert = 22;
    s.world.wolves[0].state = 'stalking';
    s.world.wolves[1].x = 1620;
    s.world.wolves[1].y = 420;
    s.world.wolves[1].alert = 61;
    s.world.wolves[1].state = 'circling';
    s.objective = { title: 'The Chop', text: 'Stock 10 wood + 6 stone before dusk' };
    s.log = ['Chop! Emberwood ×6 — the axe bites clean. A wolf watches from the treeline.'];
    s.annotations = [
      { x: 700, y: 300, dx: 60, dy: -70, text: 'Ashfang — wolf patrol path' },
      { x: 940, y: 430, dx: 40, dy: -90, text: 'Old Ember — chop here (E)' },
      { x: 1180, y: 700, dx: -140, dy: -80, text: 'Campfire — safe light radius' },
      { x: 1420, y: 560, dx: -30, dy: -70, text: 'Snare B — east trap line' },
      { x: 700, y: 1050, dx: 60, dy: -60, text: 'Bloodberry — food (E)' }
    ];
  } else if (n === 1) {
    /* Shot 1 — night wolves at the fire. */
    s.day = 4;
    s.minute = 1380;          /* 23:00 */
    s.health = 74;
    s.hunger = 41;
    s.warmth = 58;
    s.inventory = { wood: 9, stone: 6, berries: 2, flint: 3, fiber: 4, fish: 0 };
    s.tools = { axe: 1, torch: 3, snare: 2, bandage: 2, arrows: 8 };
    s.player = { x: 1150, y: 660, dir: -1, chopping: false, torch: true, moving: false };
    s.cam = { x: 900 };
    s.world.wolves[0].x = 980;
    s.world.wolves[0].y = 620;
    s.world.wolves[0].alert = 78;
    s.world.wolves[0].state = 'hunting';
    s.world.wolves[1].x = 1480;
    s.world.wolves[1].y = 560;
    s.world.wolves[1].alert = 84;
    s.world.wolves[1].state = 'circling';
    s.world.wolves[2].x = 1300;
    s.world.wolves[2].y = 880;
    s.world.wolves[2].alert = 66;
    s.world.wolves[2].state = 'stalking';
    s.world.snares[2].x = 1450;
    s.world.snares[2].y = 980;
    s.objective = { title: 'Wolf Night', text: 'Hold the fire till dawn — do not let it die' };
    s.log = ['Night falls. Hunger −2/mnt. The wolves circle the firelight — torch up!'];
    s.annotations = [
      { x: 980, y: 620, dx: 40, dy: -70, text: 'Ashfang — ALERT 78%!' },
      { x: 1480, y: 560, dx: -60, dy: -110, text: 'Cinder — circling the light' },
      { x: 1180, y: 700, dx: -160, dy: -60, text: 'Campfire — wolves fear the flame' },
      { x: 1290, y: 620, dx: 120, dy: -40, text: 'Shelter — sleep restores HP' }
    ];
  } else if (n === 2) {
    /* Shot 2 — crafting panel open, half-built shelter. */
    s.day = 5;
    s.minute = 900;           /* 15:00 */
    s.health = 88;
    s.hunger = 70;
    s.warmth = 76;
    s.inventory = { wood: 6, stone: 4, berries: 3, flint: 2, fiber: 5, fish: 1 };
    s.tools = { axe: 1, torch: 3, snare: 2, bandage: 2, arrows: 8 };
    s.player = { x: 1240, y: 680, dir: -1, chopping: false, torch: false, moving: false };
    s.cam = { x: 800 };
    s.world.shelter.built = 0.6;
    s.craftOpen = true;
    s.objective = { title: 'Raise the Shelter', text: 'Build shelter 100% — 8 wood + 4 stone' };
    s.log = ['Gathered pile ready: wood ×6 · stone ×4. Craft the shelter before dark.'];
    s.annotations = [
      { x: 1290, y: 620, dx: 30, dy: -80, text: 'Shelter — 60% built, needs 2 wood' },
      { x: 1200, y: 940, dx: -40, dy: -110, text: 'Snare C — caught a hare!' },
      { x: 1180, y: 700, dx: -150, dy: -70, text: 'Gathered pile — wood ×6 · stone ×4' }
    ];
  } else {
    /* Shot 3 — dusk ash-storm, day 7, results strip. */
    s.day = 7;
    s.minute = 1110;          /* 18:30 */
    s.health = 63;
    s.hunger = 38;
    s.warmth = 44;
    s.storm = 0.8;
    s.inventory = { wood: 4, stone: 2, berries: 1, flint: 1, fiber: 2, fish: 2 };
    s.tools = { axe: 1, torch: 1, snare: 1, bandage: 1, arrows: 5 };
    s.player = { x: 1150, y: 660, dir: 1, chopping: false, torch: true, moving: false };
    s.cam = { x: 900 };
    s.world.shelter.built = 1;
    s.world.wolves[0].x = 1020;
    s.world.wolves[0].y = 640;
    s.world.wolves[0].alert = 91;
    s.world.wolves[0].state = 'hunting';
    s.world.wolves[1].x = 1560;
    s.world.wolves[1].y = 600;
    s.world.wolves[1].alert = 73;
    s.world.wolves[1].state = 'circling';
    s.showResults = true;
    s.objective = { title: 'The Last Dawn', text: 'Survive the storm to sunrise — day 7' };
    s.log = ['Ash-storm! Visibility 20%. Two threats at once — wolves AND the storm.'];
    s.annotations = [
      { x: 1020, y: 640, dx: 30, dy: -110, text: 'Ashfang — ALERT 91% in the storm' },
      { x: 1560, y: 600, dx: -60, dy: -70, text: 'Cinder — second threat, same night' },
      { x: 1180, y: 700, dx: -150, dy: -40, text: 'Campfire — last light on the isle' }
    ];
  }
  return s;
}

/* ------------------------------------------------------------ live update */

/* Nearest gatherable within reach of the player. */
function nearestGatherable(state) {
  const p = state.player;
  let best = null;
  let bestD = 70;
  for (const t of state.world.trees) {
    if (t.chopped) continue;
    const d = dist(p.x, p.y, t.x, t.y);
    if (d < bestD) { bestD = d; best = { kind: 'wood', target: t }; }
  }
  for (const r of state.world.rocks) {
    if (r.stone <= 0) continue;
    const d = dist(p.x, p.y, r.x, r.y);
    if (d < bestD) { bestD = d; best = { kind: 'stone', target: r }; }
  }
  for (const b of state.world.bushes) {
    if (b.berries <= 0) continue;
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < bestD) { bestD = d; best = { kind: 'berries', target: b }; }
  }
  return best;
}

function gather(state) {
  const g = nearestGatherable(state);
  if (!g) {
    state.log.push('Nothing to gather here — move closer to a tree, rock or bush.');
    return;
  }
  if (g.kind === 'wood') {
    g.target.wood -= 1;
    state.inventory.wood += 1;
    state.player.chopping = true;
    if (g.target.wood <= 0) g.target.chopped = true;
    state.log.push('Chopped emberwood ×1 — the axe bites clean.');
  } else if (g.kind === 'stone') {
    g.target.stone -= 1;
    state.inventory.stone += 1;
    state.log.push('Cracked stone ×1 — good for tools and the shelter.');
  } else {
    g.target.berries -= 1;
    state.inventory.berries += 1;
    state.log.push('Picked bloodberries ×1 — food for the night.');
  }
}

function craft(state, key) {
  const r = RECIPES.find(function (x) { return x.key === key; });
  if (!r) return;
  for (const k of Object.keys(r.cost)) {
    if ((state.inventory[k] || 0) < r.cost[k]) {
      state.log.push('Not enough ' + k + ' for ' + r.name + ' — need ' + r.cost[k] + '.');
      return;
    }
  }
  for (const k of Object.keys(r.cost)) state.inventory[k] -= r.cost[k];
  if (r.name === 'Shelter') state.world.shelter.built = Math.min(1, state.world.shelter.built + 0.4);
  if (r.name === 'Torch') state.tools.torch += 1;
  if (r.name === 'Snare') state.tools.snare += 1;
  if (r.name === 'Bandage') state.tools.bandage += 1;
  if (r.name === 'Spear') state.tools.arrows += 4;
  state.log.push('Crafted ' + r.name + ' — ' + r.gives + '.');
}

function eat(state) {
  if (state.inventory.berries > 0) {
    state.inventory.berries -= 1;
    state.hunger = Math.min(100, state.hunger + 22);
    state.health = Math.min(100, state.health + 4);
    state.log.push('Ate bloodberries — hunger +22, HP +4.');
  } else if (state.inventory.fish > 0) {
    state.inventory.fish -= 1;
    state.hunger = Math.min(100, state.hunger + 34);
    state.log.push('Ate cooked fish — hunger +34. The snare line feeds you.');
  } else {
    state.log.push('Nothing to eat — gather berries or check the snares.');
  }
}

/* One simulation tick: dt in seconds. */
function update(state, dt) {
  if (state.over) return;
  const p = state.player;
  const speed = 170;
  let mx = 0;
  let my = 0;
  if (state.keys['KeyA'] || state.keys['ArrowLeft']) mx -= 1;
  if (state.keys['KeyD'] || state.keys['ArrowRight']) mx += 1;
  if (state.keys['KeyW'] || state.keys['ArrowUp']) my -= 1;
  if (state.keys['KeyS'] || state.keys['ArrowDown']) my += 1;
  if (mx !== 0 || my !== 0) {
    const len = Math.sqrt(mx * mx + my * my);
    p.x = clamp(p.x + (mx / len) * speed * dt, 40, WORLD_W - 40);
    p.y = clamp(p.y + (my / len) * speed * dt * 0.7, 60, WORLD_H - 40);
    if (mx !== 0) p.dir = mx > 0 ? 1 : -1;
    p.moving = true;
  } else {
    p.moving = false;
  }
  p.chopping = false;

  /* Camera follows the player. */
  state.cam.x = clamp(p.x - CAM_W / 2, 0, WORLD_W - CAM_W);

  /* Clock: one game day = 4 real minutes. */
  state.minute += dt * 6;
  if (state.minute >= 1440) {
    state.minute -= 1440;
    state.day += 1;
    state.log.push('Dawn of day ' + state.day + ' — ' + (EXPEDITIONS[state.day - 1] ? EXPEDITIONS[state.day - 1].name : 'The Last Dawn') + '.');
    if (state.day > 7) {
      state.over = 'won';
      state.log.push('You survived 7 days on Blacksand Isle. The rescue flare rises.');
      return;
    }
    const exp = EXPEDITIONS[state.day - 1];
    if (exp) state.objective = { title: exp.name, text: exp.goal };
  }

  /* Hunger and warmth drain; night is colder. */
  const night = skyFor(state.minute).night;
  state.hunger = Math.max(0, state.hunger - dt * 0.033);
  state.warmth = Math.max(0, state.warmth - dt * (night ? 0.05 : 0.012));
  if (state.hunger <= 0) state.health = Math.max(0, state.health - dt * 0.4);
  if (state.warmth <= 0) state.health = Math.max(0, state.health - dt * 0.3);

  /* Fire burns fuel; a dead fire means the wolves come in. */
  if (state.world.fire.lit) {
    state.world.fire.fuel = Math.max(0, state.world.fire.fuel - dt * 0.15);
    if (state.world.fire.fuel <= 0) {
      state.world.fire.lit = false;
      state.log.push('The campfire died! Feed it wood (stand close, press E) or the wolves close in.');
    }
  }

  /* Wolves: by day they stalk at range; by night they close on the fire. */
  const fire = state.world.fire;
  for (const w of state.world.wolves) {
    const dFire = dist(w.x, w.y, fire.x, fire.y);
    const dPlayer = dist(w.x, w.y, p.x, p.y);
    if (night) {
      w.alert = Math.min(100, w.alert + dt * 1.2);
      if (fire.lit && dFire > 260) {
        w.x += ((fire.x - w.x) / dFire) * 26 * dt;
        w.y += ((fire.y - w.y) / dFire) * 26 * dt;
        w.state = 'circling';
      } else if (!fire.lit && dPlayer > 60) {
        w.x += ((p.x - w.x) / dPlayer) * 34 * dt;
        w.y += ((p.y - w.y) / dPlayer) * 34 * dt;
        w.state = 'hunting';
        if (dPlayer < 90) state.health = Math.max(0, state.health - dt * 3);
      } else {
        w.state = 'circling';
      }
      if (p.torch && dPlayer < 130) {
        w.alert = Math.max(0, w.alert - dt * 6);
        w.x -= ((p.x - w.x) / Math.max(1, dPlayer)) * 40 * dt;
        w.y -= ((p.y - w.y) / Math.max(1, dPlayer)) * 40 * dt;
      }
    } else {
      w.alert = Math.max(0, w.alert - dt * 0.8);
      w.state = 'stalking';
    }
  }

  /* Snares: an armed snare near a wolf has a chance to catch. */
  for (const s of state.world.snares) {
    if (!s.armed || s.caught) continue;
    for (const w of state.world.wolves) {
      if (dist(s.x, s.y, w.x, w.y) < 46) {
        s.caught = true;
        s.armed = false;
        w.alert = 0;
        w.x += 400;
        state.inventory.fish += 1;
        state.log.push('A snare caught a hare! Cooked fish +1 — the trap line works.');
      }
    }
  }

  /* Ash-storm builds on day 6 and 7 evenings. */
  if ((state.day >= 6 && state.minute > 1020) || state.storm > 0) {
    state.storm = Math.min(0.85, state.storm + dt * 0.02);
  } else {
    state.storm = Math.max(0, state.storm - dt * 0.01);
  }

  if (state.health <= 0) {
    state.over = 'lost';
    state.log.push('Kara falls on the black sand. The island keeps its silence.');
  }
}

/* -------------------------------------------------------------- self-test */

/* Runs a scripted play session and returns a JSON report (for ?test=1). */
function selfTest() {
  const s = newGame(20261201);
  const report = { moves: 0, gathered: 0, crafted: 0, eaten: false, errors: [] };
  try {
    s.player.x = 940;
    s.player.y = 430;
    s.keys['KeyD'] = true;
    update(s, 0.5);
    s.keys['KeyD'] = false;
    report.moves = s.player.x > 940 ? 1 : 0;
    s.player.x = s.world.trees[0].x;
    s.player.y = s.world.trees[0].y;
    gather(s);
    report.gathered = s.inventory.wood;
    s.inventory.wood = 8;
    s.inventory.stone = 4;
    craft(s, '1');
    report.crafted = s.world.shelter.built > 0.6 ? 1 : 0;
    s.inventory.berries = 2;
    const before = s.hunger;
    eat(s);
    report.eaten = s.hunger > before;
    for (let i = 0; i < 600; i++) update(s, 0.1);
    report.dayAfter60s = s.day;
    report.wolfAlertNight = Math.max.apply(null, s.world.wolves.map(function (w) { return w.alert; }));
    report.over = s.over;
  } catch (err) {
    report.errors.push(String(err && err.message ? err.message : err));
  }
  return report;
}
