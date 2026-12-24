// Race To The Finish: screens, drawing and controls. The rules live in logic.js.
import {
  MAX_LEVEL, RACERS, SAVE_KEY, TRACKS, UPGRADES,
  bump, buildTrack, buyUpgrade, carStats, cpuInput, cpuStats, loadSave, ordinal, pointAt,
  prizeFor, recordRace, standings, startGrid, startSpot, stepCar, trackProgress, unlocked, upgradeCost,
} from "/o-games/race-to-the-finish/logic.js";

const $ = (id) => document.getElementById(id);
const COLORS = ["#e84a5f", "#3d8bff", "#2fbf71", "#b45cff", "#ff9f1c", "#14c4c4", "#f45bb2", "#8bc34a", "#795548", "#9e9e9e", "#00bcd4", "#cddc39"];

let save = read();
function read() {
  try { return loadSave(JSON.parse(localStorage.getItem(SAVE_KEY) || "null")); } catch { return loadSave(null); }
}
function write() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode: progress lasts until the tab closes */ }
}

function show(id) {
  for (const s of document.querySelectorAll(".screen")) s.classList.toggle("hidden", s.id !== id);
}

// ---------- Garage ----------

function garage() {
  show("garage");
  $("money").textContent = save.money.toLocaleString();
  const stats = carStats(save.up);
  const levels = UPGRADES.reduce((n, u) => n + save.up[u.id], 0);
  const name = levels === 0 ? "Trash Basic Car" : levels < 6 ? "Fixed-Up Car" : levels < 12 ? "Street Racer" : levels < 18 ? "Pro Racer" : "Champion Supercar";
  $("car-card").innerHTML = `
    <h3 style="margin:0">🚗 Your car: ${name}</h3>
    ${bar("Top speed", (stats.top - 200) / 260)}
    ${bar("Take-off", (stats.accel - 100) / 240)}
    ${bar("Grip", (stats.grip - 3) / 7)}
    ${bar("Nitro", stats.nitro / 4.5)}`;
  $("upgrades").innerHTML = UPGRADES.map((u) => {
    const lvl = save.up[u.id], cost = upgradeCost(lvl);
    const dots = "●".repeat(lvl) + "○".repeat(MAX_LEVEL - lvl);
    return `<div class="tile"><h3>${u.emoji} ${u.name}</h3><span class="small">${u.text}</span><span class="dots">${dots}</span>
      ${cost === null ? `<button class="btn" disabled>Maxed out!</button>` : `<button class="btn" data-buy="${u.id}" ${save.money < cost ? "disabled" : ""}>Upgrade · 🪙 ${cost}</button>`}</div>`;
  }).join("");
  $("tracks").innerHTML = TRACKS.map((t, i) => {
    const open = unlocked(save, i), best = save.best[t.id];
    return `<div class="tile ${open ? "" : "locked"}"><h3>${t.emoji} ${t.name}</h3>
      <span class="small">${t.laps} laps · 1st place wins 🪙 ${prizeFor(1, t)}</span>
      <span class="small">${best ? `Best: ${ordinal(best)} · Next start: ${ordinal(startSpot(save, t))} on the grid` : `You start at the back (${ordinal(RACERS)})`}</span>
      ${open ? `<button class="btn" data-race="${i}">Race!</button>` : `<button class="btn" disabled>🔒 Top 3 on ${TRACKS[i - 1].name}</button>`}</div>`;
  }).join("");
}

function bar(label, v) {
  return `<div class="stat"><span>${label}</span><div class="bar"><i style="width:${Math.round(Math.max(0.04, Math.min(1, v)) * 100)}%"></i></div></div>`;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.buy) { save = buyUpgrade(save, b.dataset.buy); write(); garage(); }
  if (b.dataset.race) startRace(Number(b.dataset.race));
});

// ---------- Controls ----------

if (navigator.maxTouchPoints > 0 || "ontouchstart" in window) document.body.classList.add("touch-on");

const keys = { left: false, right: false, gas: false, brake: false, nitro: false };
const KEYMAP = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "gas", KeyW: "gas", ArrowDown: "brake", KeyS: "brake", Space: "nitro" };
addEventListener("keydown", (e) => { const k = KEYMAP[e.code]; if (k && race) { keys[k] = true; e.preventDefault(); } });
addEventListener("keyup", (e) => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
for (const btn of document.querySelectorAll("#touch button")) {
  const k = btn.dataset.k;
  const on = (e) => { e.preventDefault(); keys[k] = true; btn.classList.add("on"); };
  const off = (e) => { e.preventDefault(); keys[k] = false; btn.classList.remove("on"); };
  btn.addEventListener("pointerdown", on);
  btn.addEventListener("pointerup", off);
  btn.addEventListener("pointercancel", off);
  btn.addEventListener("pointerleave", off);
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
}
addEventListener("blur", () => { for (const k in keys) keys[k] = false; });

// ---------- Race ----------

let race = null;
const canvas = $("canvas"), ctx = canvas.getContext("2d");

function startRace(index) {
  const track = buildTrack(TRACKS[index]);
  const spot = startSpot(save, track);
  const cars = startGrid(track, spot);
  const pStats = carStats(save.up);
  for (const c of cars) {
    c.stats = c.player ? pStats : cpuStats(c.skill, track);
    c.color = c.player ? "#ffd23d" : COLORS[Number(c.id.slice(3)) % COLORS.length];
  }
  document.querySelector(".nitro-btn").classList.toggle("hidden", pStats.nitro <= 0);
  race = { index, track, cars, player: cars.find((c) => c.player), time: -3, done: false, startSpot: spot, last: performance.now(), lapSeen: -1 };
  for (const k in keys) keys[k] = false;
  show("race");
  resize();
  requestAnimationFrame(loop);
}

$("quit").addEventListener("click", () => { race = null; garage(); });

function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", () => race && resize());

function loop(now) {
  if (!race) return;
  const dt = Math.min(0.05, (now - race.last) / 1000);
  race.last = now;
  update(dt);
  if (!race) return;
  draw();
  requestAnimationFrame(loop);
}

function update(dt) {
  const r = race, t = r.track;
  r.time += dt;
  const cd = $("countdown");
  if (r.time < 0) { cd.textContent = String(Math.ceil(-r.time)); return; }
  cd.textContent = r.time < 0.8 ? "GO!" : "";

  for (let step = 0; step < 2; step++) {
    const h = dt / 2;
    for (const c of r.cars) {
      const input = c.player
        ? (c.finished !== null ? { steer: 0, gas: false, brake: true, nitro: false } : { steer: (keys.right ? 1 : 0) - (keys.left ? 1 : 0), gas: keys.gas, brake: keys.brake, nitro: keys.nitro })
        : cpuInput(t, c, c.stats);
      stepCar(c, input, c.stats, (c.off ?? 0) > t.width / 2 ? "grass" : "road", h);
    }
    bump(r.cars);
    for (const c of r.cars) {
      const lapBefore = c.lap;
      c.off = trackProgress(t, c);
      if (c.lap > lapBefore && c.lap >= 0) c.nitro = c.stats.nitro; // nitro refills every lap
      if (c.finished === null && c.lap >= t.laps) c.finished = r.time;
      for (const hz of t.hazards) {
        if (Math.hypot(c.x - hz.x, c.y - hz.y) > hz.r + 6) continue;
        if (hz.type === "oil" && c.spinT <= 0 && Math.hypot(c.vx, c.vy) > 80) c.spinT = 0.7;
        if (hz.type === "boost") c.boostT = 0.9;
      }
    }
  }

  const order = standings(t, r.cars);
  const place = order.indexOf(r.player) + 1;
  const lap = Math.min(t.laps, Math.max(1, r.player.lap + 1));
  $("hud-pos").textContent = `${ordinal(place)} / ${RACERS}`;
  $("hud-lap").textContent = r.player.finished !== null ? "Finished!" : `Lap ${lap} / ${t.laps}`;
  $("nitro-bar").classList.toggle("hidden", r.player.stats.nitro <= 0);
  $("nitro-fill").style.width = `${(r.player.nitro / (r.player.stats.nitro || 1)) * 100}%`;
  if (r.player.lap !== r.lapSeen && r.player.lap >= 1 && r.player.finished === null) cd.textContent = r.player.lap === t.laps - 1 ? "LAST LAP!" : "";
  r.lapSeen = r.player.lap;

  if (r.player.finished !== null) {
    r.doneFor = (r.doneFor ?? 0) + dt;
    if (r.doneFor > 1.5) finish(order);
  }
}

function finish(order) {
  const r = race;
  race = null;
  const place = order.indexOf(r.player) + 1;
  const track = TRACKS[r.index];
  const before = save;
  save = recordRace(save, track, place);
  write();
  const nextOpen = r.index + 1 < TRACKS.length && !unlocked(before, r.index + 1) && unlocked(save, r.index + 1);
  $("res-emoji").textContent = place === 1 ? "🏆" : place <= 3 ? "🥇" : place <= 10 ? "🏁" : "🚗";
  $("res-title").textContent = `You finished ${ordinal(place)}!`;
  $("res-prize").textContent = `+ 🪙 ${prizeFor(place, track)} coins`;
  $("res-note").textContent = [
    `You started ${ordinal(r.startSpot)} and finished ${ordinal(place)}.`,
    nextOpen ? `🔓 New track open: ${TRACKS[r.index + 1].emoji} ${TRACKS[r.index + 1].name}!` : place > 3 ? "Upgrade your car in the garage to go faster!" : "",
  ].filter(Boolean).join(" ");
  $("res-top").innerHTML = order.slice(0, 5).map((c) => `<li class="${c.player ? "you" : ""}">${c.player ? "You!" : `Racer ${Number(c.id.slice(3)) + 1}`}</li>`).join("")
    + (place > 5 ? `<li value="${place}" class="you">You!</li>` : "");
  $("res-again").onclick = () => startRace(r.index);
  $("res-garage").onclick = garage;
  $("countdown").textContent = "";
  show("results");
}

// ---------- Drawing ----------

function draw() {
  const r = race, t = r.track, p = r.player;
  const w = innerWidth, h = innerHeight;
  const zoom = Math.min(1.1, Math.max(0.55, Math.min(w, h) / 620));
  ctx.fillStyle = t.grass;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h * 0.55);
  ctx.scale(zoom, zoom);
  ctx.translate(-p.x, -p.y);

  // Road: a curb edge, the road, then a dashed middle line.
  path(t);
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = t.width + 14;
  ctx.setLineDash([24, 24]);
  ctx.stroke();
  ctx.strokeStyle = "#e23b3b";
  ctx.lineDashOffset = 24;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
  ctx.strokeStyle = t.road;
  ctx.lineWidth = t.width;
  ctx.stroke();
  ctx.strokeStyle = "#ffffff55";
  ctx.lineWidth = 3;
  ctx.setLineDash([22, 26]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Start / finish line (checkered).
  const s0 = pointAt(t, 0);
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(Math.atan2(s0.dy, s0.dx));
  const sq = 10, rows = Math.ceil(t.width / sq);
  for (let i = 0; i < rows; i++) for (let j = 0; j < 2; j++) {
    ctx.fillStyle = (i + j) % 2 ? "#111" : "#fff";
    ctx.fillRect(j * sq - sq, -t.width / 2 + i * sq, sq, sq);
  }
  ctx.restore();

  for (const hz of t.hazards) {
    if (hz.type === "oil") {
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.ellipse(hz.x, hz.y, hz.r, hz.r * 0.7, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4a3a7a88";
      ctx.beginPath();
      ctx.ellipse(hz.x - 6, hz.y - 4, hz.r * 0.4, hz.r * 0.25, 0.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "#ffd23d";
      ctx.font = "bold 30px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2);
      ctx.fillStyle = "#ffd23d55";
      ctx.fill();
      ctx.fillStyle = "#ffd23d";
      ctx.fillText("»", hz.x, hz.y);
    }
  }

  for (const c of r.cars) drawCar(c);
  ctx.restore();
  minimap(t, r.cars, w);
}

function path(t) {
  ctx.beginPath();
  t.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

function drawCar(c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.a);
  ctx.fillStyle = "#0006";
  ctx.fillRect(-12, -7, 26, 16);
  ctx.fillStyle = c.color;
  roundRect(-13, -8, 26, 16, 4);
  ctx.fill();
  ctx.fillStyle = "#1b2a44";
  ctx.fillRect(1, -6, 6, 12);
  ctx.fillStyle = "#111";
  ctx.fillRect(-10, -10, 6, 3); ctx.fillRect(-10, 7, 6, 3); ctx.fillRect(5, -10, 6, 3); ctx.fillRect(5, 7, 6, 3);
  if (c.boostT > 0 || (c.player && keys.nitro && c.nitro > 0)) {
    ctx.fillStyle = "#3dd8ff";
    ctx.beginPath(); ctx.moveTo(-13, -4); ctx.lineTo(-26, 0); ctx.lineTo(-13, 4); ctx.fill();
  }
  ctx.restore();
  if (c.player) {
    ctx.fillStyle = "#ffd23d";
    ctx.font = "bold 14px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("YOU", c.x, c.y - 18);
  }
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function minimap(t, cars, w) {
  const size = Math.min(130, w * 0.3);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of t.pts) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  const k = (size - 16) / Math.max(maxX - minX, maxY - minY);
  const ox = w - size - 10, oy = 56;
  ctx.fillStyle = "#000a";
  ctx.fillRect(ox, oy, size, size);
  ctx.save();
  ctx.translate(ox + 8, oy + 8);
  ctx.beginPath();
  t.pts.forEach(([x, y], i) => (i ? ctx.lineTo((x - minX) * k, (y - minY) * k) : ctx.moveTo((x - minX) * k, (y - minY) * k)));
  ctx.closePath();
  ctx.strokeStyle = "#fff9";
  ctx.lineWidth = 3;
  ctx.stroke();
  for (const c of cars) {
    ctx.fillStyle = c.player ? "#ffd23d" : "#ff6b6b";
    ctx.beginPath();
    ctx.arc((c.x - minX) * k, (c.y - minY) * k, c.player ? 4 : 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

garage();
