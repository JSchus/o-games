// Show Me The Money: screens and buttons. The rules live in logic.js.
import { JOBS, PROPERTIES, SAVE_KEY, addBest, choices, homeId, job, jobChance, liveYear, loadSave, netWorth, newLife, property, score, stage } from "/o-games/show-me-the-money/logic.js";

const $ = (id) => document.getElementById(id);
let save = read();

function read() {
  try { return loadSave(JSON.parse(localStorage.getItem(SAVE_KEY) || "null")); } catch { return loadSave(null); }
}
function write() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode: the life lasts until the tab closes */ }
}
const coins = (n) => `🪙 ${Math.round(n).toLocaleString()}`;

function startScreen() {
  $("start").classList.remove("hidden");
  $("game").classList.add("hidden");
  $("resume").classList.toggle("hidden", !(save.life && save.life.alive));
  $("best").innerHTML = save.best.length
    ? `<h2>🏆 Longest lives</h2><ol class="best">${save.best.map((b) => `<li>${b.name}: lived to ${b.age}, worth ${coins(b.worth)}</li>`).join("")}</ol>`
    : "";
}

$("new").onclick = () => { save.life = newLife(); write(); render(); };
$("resume").onclick = render;

function render() {
  const life = save.life;
  $("start").classList.add("hidden");
  $("game").classList.remove("hidden");
  $("who").textContent = `${life.alive ? "🙂" : "🕊️"} ${life.name}`;
  $("age").textContent = `Age ${life.age}`;
  $("money").textContent = coins(life.money);
  const home = { parents: "👪 With parents", street: "🥶 The streets", rent: "📦 Renting", own: `🏠 ${property(homeId(life) ?? "")?.name ?? "Own home"}` }[life.home];
  $("home").textContent = home;
  $("job").textContent = life.job ? `${job(life.job).emoji} ${job(life.job).name}` : life.school ? "🎓 Student" : stage(life) === "senior" ? "🧓 Retired" : life.age < 18 ? "🎒 Kid" : "None";
  meter("health", life.health); meter("happy", life.happy); meter("smarts", life.smarts);
  const owned = life.owned.map((id) => property(id).emoji + " " + property(id).name).join(", ");
  $("extra").textContent = [
    life.degree !== "none" ? `🎓 ${life.degree === "college" ? "College" : "Trade school"} graduate` : "",
    life.school ? `In ${life.school.kind === "college" ? "college" : "trade school"}: ${life.school.left} year${life.school.left > 1 ? "s" : ""} left` : "",
    owned ? `You own: ${owned}` : "",
    `Net worth: ${coins(netWorth(life))}`,
  ].filter(Boolean).join(" · ");

  $("sub").classList.add("hidden");
  $("choices").classList.remove("hidden");
  if (!life.alive) {
    $("ask").textContent = `Your life is over. You lived to ${life.age}! Score: ${score(life).toLocaleString()}`;
    $("choices").innerHTML = `<button class="choice" data-c="again"><b>👶 Start a new life</b><span>Try to live even longer</span></button>`;
  } else {
    $("ask").textContent = life.age < 18 ? "What will you do this year?" : "What will you do this year? (Pick one)";
    $("choices").innerHTML = choices(life).map((c) => `<button class="choice" data-c="${c.id}" ${c.disabled ? "disabled" : ""}><b>${c.emoji} ${c.label}</b><span>${c.hint}</span></button>`).join("");
  }
  $("log").innerHTML = life.log.map((l) => `<li class="${l.age === life.age ? "new" : "old"}"><span class="yr">Age ${l.age}</span>${l.text}</li>`).join("");
}

function meter(id, v) {
  const el = $(id);
  el.style.width = `${Math.max(3, v)}%`;
  el.className = v < 30 ? "low" : v < 60 ? "mid" : "";
}

/** A second list of buttons, for picking a job or a property. */
function subMenu(title, items) {
  $("choices").classList.add("hidden");
  const sub = $("sub");
  sub.classList.remove("hidden");
  sub.innerHTML = `<h3 style="margin:0">${title}</h3><div class="choices">${items.map((i) => `<button class="choice" data-c="${i.id}" ${i.disabled ? "disabled" : ""}><b>${i.label}</b><span>${i.hint}</span></button>`).join("")}<button class="choice" data-c="back"><b>← Back</b><span>Pick something else</span></button></div>`;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-c]");
  if (!b || b.disabled) return;
  const c = b.dataset.c, life = save.life;
  if (c === "back") return render();
  if (c === "again") { save.life = newLife(); write(); return render(); }
  if (c === "apply") {
    return subMenu("💼 Which job do you want to apply for?", JOBS.filter((j) => j.id !== life.job).map((j) => {
      const p = jobChance(life, j);
      return { id: `apply:${j.id}`, label: `${j.emoji} ${j.name}`, hint: `${coins(j.pay)} a year · ${p === 0 ? `Needs ${j.school === "college" ? "college" : "trade school"}` : p >= 0.9 ? "Easy to get" : p >= 0.6 ? "Good chance" : p >= 0.25 ? "Maybe" : "Very hard"}` };
    }));
  }
  if (c === "property") {
    const items = PROPERTIES.map((p) => ({ id: `buy:${p.id}`, label: `${p.emoji} Buy ${p.name}`, hint: `${coins(p.price)} · earns ${coins(p.rent)}/yr${p.home ? " · you can live here" : ""}`, disabled: life.money < p.price }));
    for (const id of new Set(life.owned)) { const p = property(id); items.push({ id: `sell:${id}`, label: `💰 Sell ${p.name}`, hint: `About ${coins(p.price)}` }); }
    return subMenu(`🏠 Property (you have ${coins(life.money)})`, items);
  }
  if (!life?.alive) return;
  save.life = liveYear(life, c);
  if (!save.life.alive) save.best = addBest(save.best, save.life);
  write();
  render();
  scrollTo({ top: 0, behavior: "smooth" });
});

startScreen();
