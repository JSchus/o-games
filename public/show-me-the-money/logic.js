// Show Me The Money: the rules (no drawing here), so they can be tested on their own.
// You're born, then every turn is one year of your life. Make choices, earn coins,
// get a job, buy property... and try to live as long as you can.

export const SAVE_KEY = "o-games:show-me-the-money:save";

/** A small random-number maker that can be seeded, so tests always get the same "luck". */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const JOBS = [
  { id: "dogwalker", name: "Dog Walker", emoji: "🐕", pay: 1500, smarts: 0, school: "none" },
  { id: "cashier", name: "Cashier", emoji: "🛒", pay: 4000, smarts: 20, school: "none" },
  { id: "cook", name: "Cook", emoji: "🍳", pay: 6000, smarts: 30, school: "none" },
  { id: "mechanic", name: "Mechanic", emoji: "🔧", pay: 12000, smarts: 40, school: "trade" },
  { id: "builder", name: "Builder", emoji: "🏗️", pay: 14000, smarts: 35, school: "trade" },
  { id: "teacher", name: "Teacher", emoji: "🍎", pay: 16000, smarts: 55, school: "college" },
  { id: "nurse", name: "Nurse", emoji: "🩺", pay: 22000, smarts: 60, school: "college" },
  { id: "engineer", name: "Engineer", emoji: "🚀", pay: 32000, smarts: 75, school: "college" },
  { id: "doctor", name: "Doctor", emoji: "👩‍⚕️", pay: 50000, smarts: 90, school: "college" },
];

export const PROPERTIES = [
  { id: "shack", name: "Tiny Cabin", emoji: "🛖", price: 4000, rent: 400, home: true },
  { id: "condo", name: "Small Apartment", emoji: "🏢", price: 15000, rent: 1500, home: true },
  { id: "house", name: "Family House", emoji: "🏡", price: 40000, rent: 4000, home: true },
  { id: "shop", name: "Corner Shop", emoji: "🏪", price: 60000, rent: 7500, home: false },
  { id: "tower", name: "Apartment Tower", emoji: "🏙️", price: 200000, rent: 26000, home: false },
  { id: "mansion", name: "Mansion", emoji: "🏰", price: 500000, rent: 50000, home: true },
];

export const SCHOOLS = {
  trade: { name: "Trade School", emoji: "🧰", cost: 3000, years: 2 },
  college: { name: "College", emoji: "🎓", cost: 8000, years: 4 },
};

/** Living costs per year. Renting needs a deposit to move in. */
export const RENT = 3000;
export const DEPOSIT = 1500;
export const FOOD = 1000;

export function newLife(rng = Math.random) {
  const names = ["Sky", "River", "Jordan", "Max", "Riley", "Sam", "Alex", "Charlie", "Robin", "Quinn"];
  return {
    name: names[Math.floor(rng() * names.length)],
    age: 0,
    money: 0,
    health: 80 + Math.floor(rng() * 20),
    happy: 80,
    smarts: 5 + Math.floor(rng() * 15),
    home: "parents", // parents | street | rent | own
    job: null,
    school: null, // { kind, left }
    degree: "none", // none | trade | college
    owned: [], // property ids
    alive: true,
    log: [{ age: 0, text: "👶 You were born! Your life starts now." }],
  };
}

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(v)));
export const job = (id) => JOBS.find((j) => j.id === id);
export const property = (id) => PROPERTIES.find((p) => p.id === id);

export function stage(life) {
  if (life.age < 6) return "little";
  if (life.age < 18) return "kid";
  if (life.age < 65) return "adult";
  return "senior";
}

/** Everything you own, plus your coins. */
export function netWorth(life) {
  return life.money + life.owned.reduce((n, id) => n + (property(id)?.price ?? 0), 0);
}

/** The chance (0–1) you get a job when you apply. Harder from the streets. */
export function jobChance(life, j) {
  if (j.school !== "none" && !(life.degree === j.school || (life.degree === "college" && j.school === "trade"))) return 0;
  const gap = life.smarts - j.smarts;
  let p = gap >= 15 ? 0.95 : gap >= 0 ? 0.7 : gap >= -10 ? 0.3 : 0.05;
  if (life.home === "street") p *= 0.5;
  return p;
}

/** The choices you can make this year (pick one). */
export function choices(life) {
  if (!life.alive) return [];
  const s = stage(life);
  const list = [];
  if (s === "little") {
    list.push({ id: "play", label: "Play outside", emoji: "🛝", hint: "+health +happy" });
    list.push({ id: "read", label: "Read picture books", emoji: "📚", hint: "+smarts" });
    list.push({ id: "friends", label: "Make friends", emoji: "🧸", hint: "+happy" });
    return list;
  }
  if (s === "kid") {
    list.push({ id: "study", label: "Study hard", emoji: "📖", hint: "+smarts" });
    list.push({ id: "sports", label: "Play sports", emoji: "⚽", hint: "+health +happy" });
    list.push({ id: "chores", label: "Do chores for coins", emoji: "🧹", hint: "+coins" });
    if (life.age >= 14) list.push({ id: "parttime", label: "Part-time job", emoji: "🍦", hint: "+more coins, -smarts" });
    list.push({ id: "fun", label: "Hang out with friends", emoji: "🎮", hint: "+happy" });
    return list;
  }
  // Adults and seniors
  if (life.home === "street") list.push({ id: "rent", label: "Rent an apartment", emoji: "📦", hint: `🪙 ${DEPOSIT.toLocaleString()} deposit, then 🪙 ${RENT.toLocaleString()} a year`, disabled: life.money < DEPOSIT });
  if (life.school) list.push({ id: "school", label: `Keep going to ${SCHOOLS[life.school.kind].name}`, emoji: SCHOOLS[life.school.kind].emoji, hint: `${life.school.left} year${life.school.left > 1 ? "s" : ""} left` });
  if (!life.school && s === "adult") {
    for (const [kind, sc] of Object.entries(SCHOOLS)) {
      if (life.degree === kind || (life.degree === "college" && kind === "trade")) continue;
      list.push({ id: `enroll:${kind}`, label: `Go to ${sc.name}`, emoji: sc.emoji, hint: `🪙 ${sc.cost.toLocaleString()} a year, ${sc.years} years`, disabled: life.money < sc.cost });
    }
  }
  if (s === "adult" && !life.school) list.push({ id: "apply", label: life.job ? "Look for a better job" : "Look for a job", emoji: "💼", hint: "Pick a job to apply for" });
  if (life.job) list.push({ id: "overtime", label: "Work extra hours", emoji: "⏰", hint: "+50% pay, -health -happy" });
  list.push({ id: "exercise", label: "Exercise", emoji: "🏃", hint: "+health" });
  list.push({ id: "doctor", label: "Visit the doctor", emoji: "🩺", hint: "🪙 500, +lots of health", disabled: life.money < 500 });
  list.push({ id: "vacation", label: "Take a vacation", emoji: "🏖️", hint: "🪙 2,000, +lots of happy", disabled: life.money < 2000 });
  list.push({ id: "property", label: "Buy or sell property", emoji: "🏠", hint: "Homes and buildings" });
  if (s === "senior" && life.job) list.push({ id: "retire", label: "Retire", emoji: "🧓", hint: "Stop working, +happy" });
  list.push({ id: "relax", label: "Take it easy", emoji: "🛋️", hint: "+happy" });
  return list;
}

/**
 * Lives one year: does the chosen thing, pays the bills, maybe something surprising happens,
 * then you get a year older. Returns a new life (the old one isn't changed).
 * `extra` is the job or property picked for "apply" / "buy:<id>" / "sell:<id>" / "move:<id>".
 */
export function liveYear(prev, choice, rng = Math.random) {
  if (!prev.alive) return prev;
  const life = structuredClone(prev);
  const notes = [];
  const say = (t) => notes.push(t);
  const s = stage(life);

  // 1. The choice
  const [kind, arg] = choice.split(":");
  switch (kind) {
    case "play": life.health += 6; life.happy += 6; say("🛝 You played outside all year."); break;
    case "read": life.smarts += 7; say("📚 You read lots of books."); break;
    case "friends": life.happy += 10; say("🧸 You made new friends."); break;
    case "study": life.smarts += 8; life.happy -= 2; say("📖 You studied hard. Your grades went up!"); break;
    case "sports": life.health += 7; life.happy += 4; say("⚽ You played sports and got stronger."); break;
    case "chores": { const c = 100 + Math.floor(rng() * 100); life.money += c; say(`🧹 You did chores and earned 🪙 ${c}.`); break; }
    case "parttime": { const c = 600 + Math.floor(rng() * 400); life.money += c; life.smarts -= 2; say(`🍦 Your part-time job paid 🪙 ${c}.`); break; }
    case "fun": life.happy += 9; say("🎮 You had a great time with friends."); break;
    case "school": break; // handled below
    case "enroll": {
      const sc = SCHOOLS[arg];
      if (sc && !life.school) { life.school = { kind: arg, left: sc.years }; if (life.job) { say(`👋 You left your job as a ${job(life.job).name} to study.`); life.job = null; } say(`${sc.emoji} You started ${sc.name}!`); }
      break;
    }
    case "apply": {
      const j = job(arg);
      if (!j) break;
      if (rng() < jobChance(life, j)) { life.job = j.id; say(`🎉 You got the job: ${j.emoji} ${j.name}!`); }
      else say(`😕 You didn't get the ${j.name} job this time.${j.school !== "none" && jobChance(life, j) === 0 ? ` You need ${SCHOOLS[j.school].name}.` : " More smarts would help."}`);
      break;
    }
    case "overtime": { const j = job(life.job); const extra = Math.round(j.pay * 0.5); life.money += extra; life.health -= 6; life.happy -= 6; say(`⏰ You worked extra and earned 🪙 ${extra.toLocaleString()} more.`); break; }
    case "exercise": life.health += 10; life.happy += 2; say("🏃 You exercised a lot this year."); break;
    case "doctor": if (life.money >= 500) { life.money -= 500; life.health += 20; say("🩺 The doctor helped you feel better."); } break;
    case "vacation": if (life.money >= 2000) { life.money -= 2000; life.happy += 25; life.health += 5; say("🏖️ What a vacation!"); } break;
    case "buy": {
      const p = property(arg);
      if (p && life.money >= p.price) { life.money -= p.price; life.owned.push(p.id); say(`🔑 You bought a ${p.emoji} ${p.name}!`); if (p.home && life.home !== "own" && s !== "kid") { life.home = "own"; say(`🏠 You moved into your ${p.name}.`); } }
      break;
    }
    case "sell": {
      const i = life.owned.indexOf(arg), p = property(arg);
      if (p && i >= 0) {
        const price = Math.round(p.price * (0.8 + rng() * 0.4));
        life.owned.splice(i, 1);
        life.money += price;
        say(`💰 You sold your ${p.name} for 🪙 ${price.toLocaleString()}.`);
        if (life.home === "own" && !life.owned.some((id) => property(id).home)) { life.home = life.money >= DEPOSIT + RENT ? "rent" : "street"; say(life.home === "rent" ? "📦 You moved into a rented apartment." : "😢 You have nowhere to live now."); }
      }
      break;
    }
    case "rent": if (life.money >= DEPOSIT && life.home === "street") { life.money -= DEPOSIT; life.home = "rent"; say("📦 You paid a deposit and rented an apartment. You have a home again!"); } break;
    case "retire": say(`🧓 You retired from being a ${job(life.job).name}.`); life.job = null; life.happy += 10; break;
    case "relax": life.happy += 6; say("🛋️ You took it easy this year."); break;
  }

  // 2. School
  if (life.school) {
    const sc = SCHOOLS[life.school.kind];
    if (life.money >= sc.cost) {
      life.money -= sc.cost;
      life.smarts += 8;
      life.school.left -= 1;
      if (life.school.left <= 0) { life.degree = life.school.kind; life.school = null; say(`${sc.emoji} You graduated from ${sc.name}! Better jobs are open now.`); }
      else say(`${sc.emoji} Another year of ${sc.name} done.`);
    } else { life.school = null; say(`😟 You couldn't pay for ${sc.name}, so you had to stop.`); }
  }

  // 3. Money in and out (adults)
  if (life.age >= 18) {
    if (life.home === "parents") { life.home = life.money >= DEPOSIT ? "rent" : "street"; if (life.home === "rent") { life.money -= DEPOSIT; say("🏠 You moved out of your parents' home into a rented apartment."); } else say("😢 You moved out, but you couldn't afford a place. You're living on the streets."); }
    const pay = life.job ? job(life.job).pay : 0;
    const rentIn = life.owned.reduce((n, id) => n + (life.home === "own" && property(id).home && id === homeId(life) ? 0 : property(id).rent), 0);
    const pension = s === "senior" && !life.job ? 6000 : 0;
    const bills = FOOD + (life.home === "rent" ? RENT : 0);
    life.money += pay + rentIn + pension - bills;
    if (pay) say(`💼 Your job paid 🪙 ${pay.toLocaleString()}.`);
    if (rentIn) say(`🏘️ Your properties earned 🪙 ${rentIn.toLocaleString()} in rent.`);
    if (pension) say(`👵 Your pension paid 🪙 ${pension.toLocaleString()}.`);
    say(`🧾 Bills: 🪙 ${bills.toLocaleString()} (${life.home === "rent" ? "rent and food" : "food"}).`);
    if (life.money < 0) {
      if (life.home === "rent") { life.home = "street"; say("😢 You couldn't pay the rent, so you lost your apartment. You're living on the streets."); }
      if (life.owned.length && life.money < 0) {
        const id = life.owned.pop(), p = property(id);
        life.money += Math.round(p.price * 0.7);
        say(`🏷️ You had to sell your ${p.name} to pay your bills.`);
        if (life.home === "own" && !life.owned.some((o) => property(o).home)) { life.home = "street"; say("😢 You have nowhere to live now."); }
      }
      life.money = Math.max(0, life.money);
    }
  }
  if (life.home === "street") {
    life.health -= 8;
    life.happy -= 10;
    say("🥶 Life on the streets is hard. Get a job and save 🪙 " + DEPOSIT.toLocaleString() + " to rent a place.");
  }

  // 4. Surprises
  const r = rng();
  if (r < 0.06) { const c = 100 + Math.floor(rng() * 400) * (life.age >= 18 ? 5 : 1); life.money += c; say(`🍀 Lucky! You found 🪙 ${c.toLocaleString()}.`); }
  else if (r < 0.12) { life.health -= 15; say("🤒 You got really sick this year."); }
  else if (r < 0.16 && life.age >= 18 && life.money > 0) { const c = Math.min(life.money, 500 + Math.floor(rng() * 1500)); life.money -= c; say(`🔧 Your stuff broke. Fixing it cost 🪙 ${c.toLocaleString()}.`); }
  else if (r < 0.19 && life.job && life.age >= 18) { const j = job(life.job); const next = JOBS[JOBS.indexOf(j) + 1]; if (next && jobChance(life, next) > 0.3) { life.job = next.id; say(`📈 You got promoted to ${next.emoji} ${next.name}!`); } }
  else if (r < 0.21 && life.owned.length) { const c = 2000; life.money = Math.max(0, life.money - c); say(`🌪️ A storm damaged your property. Repairs cost 🪙 ${c.toLocaleString()}.`); }
  else if (r < 0.23 && life.age < 18) { life.smarts += 5; say("🏅 You won a prize at school!"); }

  // 5. Getting older
  life.age += 1;
  if (life.age > 45) life.health -= Math.floor((life.age - 45) / 5) + (rng() < 0.5 ? 1 : 0);
  if (life.happy < 20) life.health -= 4;
  life.health = clamp(life.health, 0, maxHealth(life.age));
  life.happy = clamp(life.happy);
  life.smarts = clamp(life.smarts);

  if (life.age === 16) say(`💡 At 18 you'll move out. Save 🪙 ${DEPOSIT.toLocaleString()} so you can rent a place!`);
  life.log = [...notes.map((text) => ({ age: life.age, text })), ...life.log].slice(0, 60);
  if (life.health <= 0) {
    life.alive = false;
    life.log.unshift({ age: life.age, text: `🕊️ Your life has ended at age ${life.age}. You had a net worth of 🪙 ${netWorth(life).toLocaleString()}.` });
  }
  return life;
}

/** Bodies wear out: the highest your health can be at an age. Nobody lives past about 105. */
export function maxHealth(age) {
  return Math.max(0, 100 - Math.max(0, age - 55) * 2);
}

/** Which owned property you live in (the best home you own). */
export function homeId(life) {
  const homes = life.owned.filter((id) => property(id).home);
  return homes.sort((a, b) => property(b).price - property(a).price)[0] ?? null;
}

/** Score for the high-score list: years lived, plus a bonus for what you built up. */
export function score(life) {
  return life.age * 100 + Math.floor(netWorth(life) / 100);
}

export function loadSave(raw) {
  const base = { life: null, best: [] };
  if (!raw || typeof raw !== "object") return base;
  const best = Array.isArray(raw.best) ? raw.best.filter((b) => b && typeof b.age === "number").slice(0, 5) : [];
  const life = raw.life && typeof raw.life === "object" && typeof raw.life.age === "number" ? raw.life : null;
  return { life, best };
}

export function addBest(best, life) {
  return [...best, { name: life.name, age: life.age, worth: netWorth(life), score: score(life) }].sort((a, b) => b.score - a.score).slice(0, 5);
}
