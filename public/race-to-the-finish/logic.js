// Race To The Finish: the rules (no drawing here), so they can be tested on their own.
// Tracks, the car's handling, the computer drivers, standings, prize money and upgrades.

export const RACERS = 24; // 24 starting-grid spots
export const SAVE_KEY = "o-games:race-to-the-finish:save";

/** Tracks get harder and longer: the harder the track, the more laps. */
export const TRACKS = [
  {
    id: "sunny-loop", name: "Sunny Loop", emoji: "🌞", laps: 2, width: 150, prize: 120, ai: 0,
    grass: "#5fbf4a", road: "#5a5a66",
    points: [[0, 0], [700, 0], [1000, 250], [900, 600], [500, 700], [100, 650], [-200, 400], [-150, 100]],
    hazards: [],
  },
  {
    id: "pine-hills", name: "Pine Hills", emoji: "🌲", laps: 3, width: 130, prize: 200, ai: 1,
    grass: "#3e9a45", road: "#55555f",
    points: [[0, 0], [600, -60], [950, 150], [800, 450], [1100, 750], [800, 1000], [350, 850], [150, 550], [-250, 600], [-350, 250]],
    hazards: [{ at: 0.42, side: 0.25, type: "boost" }, { at: 0.8, side: -0.2, type: "oil" }],
  },
  {
    id: "canyon-zigzag", name: "Canyon Zigzag", emoji: "🏜️", laps: 4, width: 115, prize: 300, ai: 2,
    grass: "#d49a5a", road: "#6b5a4e",
    points: [[0, 0], [500, 0], [700, 300], [400, 450], [700, 650], [1100, 550], [1250, 900], [800, 1150], [300, 1050], [100, 800], [-250, 950], [-400, 550], [-200, 250]],
    hazards: [{ at: 0.18, side: 0.2, type: "oil" }, { at: 0.35, side: -0.2, type: "boost" }, { at: 0.55, side: -0.25, type: "oil" }, { at: 0.75, side: 0.25, type: "boost" }],
  },
  {
    id: "frosty-peaks", name: "Frosty Peaks", emoji: "❄️", laps: 5, width: 105, prize: 420, ai: 3,
    grass: "#dfeef7", road: "#6a7380",
    points: [[0, 0], [450, -100], [650, 150], [450, 350], [750, 500], [1050, 300], [1300, 550], [1100, 900], [700, 850], [550, 1150], [150, 1100], [0, 800], [-350, 900], [-500, 500], [-250, 300]],
    hazards: [{ at: 0.1, side: -0.2, type: "oil" }, { at: 0.27, side: 0.2, type: "boost" }, { at: 0.45, side: 0.15, type: "oil" }, { at: 0.62, side: -0.2, type: "boost" }, { at: 0.86, side: 0.2, type: "oil" }],
  },
  {
    id: "volcano-rush", name: "Volcano Rush", emoji: "🌋", laps: 6, width: 95, prize: 600, ai: 4,
    grass: "#3a2a2a", road: "#4a4a52",
    points: [[0, 0], [400, -150], [700, 0], [600, 300], [900, 450], [1250, 250], [1450, 600], [1200, 850], [1450, 1150], [1000, 1300], [700, 1050], [400, 1300], [0, 1200], [100, 850], [-300, 750], [-450, 400], [-200, 200]],
    hazards: [{ at: 0.08, side: 0.2, type: "boost" }, { at: 0.22, side: -0.15, type: "oil" }, { at: 0.38, side: 0.2, type: "oil" }, { at: 0.5, side: -0.2, type: "boost" }, { at: 0.66, side: 0.15, type: "oil" }, { at: 0.82, side: -0.2, type: "oil" }],
  },
];

/** The four things you can upgrade, 5 levels each. Level 0 is the trash basic car. */
export const UPGRADES = [
  { id: "engine", name: "Engine", emoji: "🔥", text: "Higher top speed" },
  { id: "accel", name: "Turbo", emoji: "🚀", text: "Faster take-off" },
  { id: "tires", name: "Tires", emoji: "🛞", text: "Better grip on corners" },
  { id: "nitro", name: "Nitro", emoji: "⚡", text: "A burst of speed each lap" },
];
export const MAX_LEVEL = 5;

export function upgradeCost(level) {
  if (level >= MAX_LEVEL) return null;
  return Math.round((100 * Math.pow(level + 1, 1.6)) / 10) * 10;
}

/** How a car drives, from its upgrade levels. */
export function carStats(up = {}) {
  const e = up.engine ?? 0, a = up.accel ?? 0, t = up.tires ?? 0, n = up.nitro ?? 0;
  return {
    top: 230 + 42 * e,
    accel: 120 + 40 * a,
    grip: 4.2 + 1.1 * t,
    turn: 2.5 + 0.12 * t,
    nitro: 0.9 * n, // seconds of nitro per lap
  };
}

/** Coins for a finishing place (1 = first) on a track. Everyone gets something. */
export function prizeFor(place, track) {
  const share = Math.pow((RACERS - place) / (RACERS - 1), 1.6);
  return Math.round(track.prize * (3 * share + 0.4));
}

export function newSave() {
  return { money: 0, up: { engine: 0, accel: 0, tires: 0, nitro: 0 }, best: {}, grid: {}, races: 0 };
}

/** Reads a save, filling in anything missing (so old saves keep working). */
export function loadSave(raw) {
  const base = newSave();
  if (!raw || typeof raw !== "object") return base;
  const up = { ...base.up };
  for (const u of UPGRADES) up[u.id] = clampInt(raw.up?.[u.id], 0, MAX_LEVEL);
  return {
    money: Math.max(0, Math.floor(Number(raw.money) || 0)),
    up,
    best: typeof raw.best === "object" && raw.best ? { ...raw.best } : {},
    grid: typeof raw.grid === "object" && raw.grid ? { ...raw.grid } : {},
    races: Math.max(0, Math.floor(Number(raw.races) || 0)),
  };
}

function clampInt(v, lo, hi) {
  const n = Math.floor(Number(v) || 0);
  return Math.min(hi, Math.max(lo, n));
}

export function buyUpgrade(save, id) {
  const level = save.up[id] ?? 0;
  const cost = upgradeCost(level);
  if (cost === null || save.money < cost) return save;
  return { ...save, money: save.money - cost, up: { ...save.up, [id]: level + 1 } };
}

/** A track is open once you finish in the top 3 on the track before it. */
export function unlocked(save, index) {
  if (index === 0) return true;
  const prev = TRACKS[index - 1];
  return !!prev && (save.best[prev.id] ?? 99) <= 3;
}

/** Your starting spot (1–24): the back of the grid the first time, then where you last finished there. */
export function startSpot(save, track) {
  return clampInt(save.grid[track.id] ?? RACERS, 1, RACERS);
}

/** Saves a finished race: prize money, best place and next grid spot. */
export function recordRace(save, track, place) {
  const prize = prizeFor(place, track);
  return {
    ...save,
    money: save.money + prize,
    best: { ...save.best, [track.id]: Math.min(save.best[track.id] ?? 99, place) },
    grid: { ...save.grid, [track.id]: place },
    races: save.races + 1,
  };
}

// ---------- Track shape ----------

/** Smooths the corner points into a closed loop of small steps, with distances along it. */
export function buildTrack(track) {
  const p = track.points;
  const pts = [];
  const STEPS = 14;
  for (let i = 0; i < p.length; i++) {
    const p0 = p[(i - 1 + p.length) % p.length], p1 = p[i], p2 = p[(i + 1) % p.length], p3 = p[(i + 2) % p.length];
    for (let s = 0; s < STEPS; s++) {
      const t = s / STEPS, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1], b = pts[i % pts.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = cum[pts.length];
  const hazards = track.hazards.map((h) => {
    const at = pointAt({ pts, cum, length }, h.at * length);
    return { ...h, x: at.x - at.ny * h.side * track.width, y: at.y + at.nx * h.side * track.width, r: h.type === "oil" ? 26 : 24 };
  });
  return { ...track, pts, cum, length, hazards };
}

/** The point at distance `s` along the track, with its direction (dx, dy) and left-pointing normal. */
export function pointAt(t, s) {
  const L = t.length;
  s = ((s % L) + L) % L;
  let lo = 0, hi = t.pts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (t.cum[mid] <= s) lo = mid;
    else hi = mid - 1;
  }
  const a = t.pts[lo], b = t.pts[(lo + 1) % t.pts.length];
  const seg = t.cum[lo + 1] - t.cum[lo] || 1;
  const k = (s - t.cum[lo]) / seg;
  const dx = (b[0] - a[0]) / seg, dy = (b[1] - a[1]) / seg;
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, dx, dy, nx: -dy, ny: dx };
}

/** Where a point is on the track: distance along it and how far from the middle. Searches near `hint` if given. */
export function locate(t, x, y, hint) {
  const n = t.pts.length;
  let best = Infinity, bestS = 0;
  const from = hint === undefined ? 0 : -40, to = hint === undefined ? n : 40;
  const start = hint === undefined ? 0 : indexAt(t, hint);
  for (let j = from; j < to; j++) {
    const i = (((start + j) % n) + n) % n;
    const a = t.pts[i], b = t.pts[(i + 1) % n];
    const vx = b[0] - a[0], vy = b[1] - a[1];
    const len2 = vx * vx + vy * vy || 1;
    const k = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / len2));
    const px = a[0] + vx * k, py = a[1] + vy * k;
    const d = Math.hypot(x - px, y - py);
    if (d < best) {
      best = d;
      bestS = t.cum[i] + k * (t.cum[i + 1] - t.cum[i]);
    }
  }
  return { s: bestS, off: best };
}

function indexAt(t, s) {
  const L = t.length;
  s = ((s % L) + L) % L;
  let lo = 0, hi = t.pts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (t.cum[mid] <= s) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** How sharply the track turns ahead of `s` (0 = straight, bigger = tighter). */
export function bendAhead(t, s, near, far) {
  const a = pointAt(t, s + near), b = pointAt(t, s + far);
  const cross = a.dx * b.dy - a.dy * b.dx, dot = a.dx * b.dx + a.dy * b.dy;
  return Math.abs(Math.atan2(cross, dot));
}

// ---------- Cars ----------

/** Lines up all 24 cars behind the start line. The player's car goes in grid spot `playerSpot` (1–24). */
export function startGrid(t, playerSpot, rng = Math.random) {
  const cars = [];
  const others = Array.from({ length: RACERS - 1 }, (_, i) => i);
  for (let spot = 1; spot <= RACERS; spot++) {
    const row = Math.floor((spot - 1) / 2), side = (spot - 1) % 2 === 0 ? 0.25 : -0.25;
    const s = t.length - 30 - row * 34;
    const p = pointAt(t, s);
    const isPlayer = spot === playerSpot;
    const driver = isPlayer ? -1 : others.shift();
    cars.push({
      id: isPlayer ? "you" : `cpu${driver}`,
      player: isPlayer,
      spot,
      x: p.x + p.nx * side * t.width,
      y: p.y + p.ny * side * t.width,
      a: Math.atan2(p.dy, p.dx),
      vx: 0,
      vy: 0,
      s,
      lap: -1,
      nitro: 0,
      boostT: 0,
      spinT: 0,
      finished: null,
      // Computer drivers: how good they are (0–1), which lane they like and how late they brake.
      skill: isPlayer ? 0 : 0.2 + 0.8 * (driver / (RACERS - 2)) * (0.85 + 0.15 * rng()),
      lane: (rng() - 0.5) * 0.5,
    });
  }
  return cars;
}

/** How fast a computer driver's car is on this track (they get better on harder tracks). */
export function cpuStats(skill, track) {
  const lift = track.ai / 4; // 0 on the first track, 1 on the last
  return {
    top: 175 + 95 * skill + 175 * lift * (0.55 + 0.45 * skill),
    accel: 100 + 70 * skill + 140 * lift,
    grip: 3.6 + 1.6 * skill + 3.2 * lift,
    turn: 2.5 + 0.3 * lift,
    nitro: 0,
  };
}

/** Steering for a computer driver: aim a little way ahead, slow down for tight bends. */
export function cpuInput(t, car, stats) {
  const speed = Math.hypot(car.vx, car.vy);
  const ahead = pointAt(t, car.s + 55 + speed * 0.35);
  const tx = ahead.x + ahead.nx * car.lane * t.width, ty = ahead.y + ahead.ny * car.lane * t.width;
  let diff = Math.atan2(ty - car.y, tx - car.x) - car.a;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  const bend = bendAhead(t, car.s, 30, 110 + speed * 0.5);
  const safe = stats.top * Math.max(0.42, 1 - bend * (0.62 - 0.18 * car.skill));
  return { steer: Math.max(-1, Math.min(1, diff * 2.8)), gas: speed < safe, brake: speed > safe * 1.12, nitro: false };
}

/**
 * Moves one car forward by `dt` seconds. `surface` is "road" or "grass".
 * The car slides a little when it turns: grip pulls the sideways speed back to zero.
 */
export function stepCar(car, input, stats, surface, dt) {
  const grass = surface === "grass";
  if (car.spinT > 0) {
    car.spinT -= dt;
    car.a += 9 * dt;
    input = { steer: 0, gas: false, brake: false, nitro: false };
  }
  let fwd = car.vx * Math.cos(car.a) + car.vy * Math.sin(car.a);
  const steerPower = Math.min(1, Math.abs(fwd) / 110) * Math.sign(fwd || 1);
  car.a += input.steer * stats.turn * steerPower * dt;
  const fx = Math.cos(car.a), fy = Math.sin(car.a);
  fwd = car.vx * fx + car.vy * fy;
  let side = -car.vx * fy + car.vy * fx;

  let boosting = car.boostT > 0;
  if (input.nitro && car.nitro > 0) {
    car.nitro = Math.max(0, car.nitro - dt);
    boosting = true;
  }
  if (car.boostT > 0) car.boostT -= dt;

  const top = stats.top * (grass ? 0.5 : 1) * (boosting ? 1.35 : 1);
  if (boosting) fwd += (stats.accel + 200) * dt;
  else if (input.gas) fwd += stats.accel * dt * Math.max(0.15, 1 - fwd / top);
  if (input.brake) fwd -= (fwd > 0 ? 420 : 120) * dt;
  if (!input.gas && !input.brake && !boosting) fwd *= 1 - 0.7 * dt;
  if (fwd > top) fwd -= Math.min(fwd - top, (grass ? 500 : 260) * dt);
  fwd = Math.max(-70, fwd);
  side *= Math.max(0, 1 - stats.grip * (grass ? 0.6 : 1) * dt);

  car.vx = fwd * fx - side * fy;
  car.vy = fwd * fy + side * fx;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
}

/** Updates a car's place on the track, counting a lap each time it crosses the start line forwards. */
export function trackProgress(t, car) {
  const prev = car.s;
  const where = locate(t, car.x, car.y, prev);
  const L = t.length;
  if (prev > L * 0.75 && where.s < L * 0.25) car.lap += 1;
  else if (prev < L * 0.25 && where.s > L * 0.75) car.lap -= 1;
  car.s = where.s;
  return where.off;
}

/** How far a car has gone in the whole race. */
export function distance(t, car) {
  return car.lap * t.length + car.s;
}

/** Order of the cars: finished cars by finishing time, then everyone else by distance. */
export function standings(t, cars) {
  return [...cars].sort((a, b) => {
    if (a.finished !== null && b.finished !== null) return a.finished - b.finished;
    if (a.finished !== null) return -1;
    if (b.finished !== null) return 1;
    return distance(t, b) - distance(t, a);
  });
}

/** Pushes overlapping cars apart (cars are circles of radius `r`). */
export function bump(cars, r = 11) {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d === 0 || d >= r * 2) continue;
      const push = (r * 2 - d) / 2, nx = dx / d, ny = dy / d;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) {
        a.vx += rel * nx * 0.5; a.vy += rel * ny * 0.5;
        b.vx -= rel * nx * 0.5; b.vy -= rel * ny * 0.5;
      }
    }
  }
}

export function ordinal(n) {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
