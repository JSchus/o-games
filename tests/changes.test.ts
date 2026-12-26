import { beforeEach, describe, expect, it, vi } from "vitest";
import { changeSchema } from "@/lib/change-schema";
import { CHANGE_KINDS, MAX_SUGGESTIONS } from "@/lib/changes";
import { GAMES } from "@/lib/games";
import { ALL_PER_HOUR, PER_DEVICE_PER_HOUR } from "@/lib/ideas";
import type { NewChange } from "@/lib/db/change-store";

vi.hoisted(() => {
  process.env.DATABASE_URL ??= "postgres://test@localhost/test";
});

// A stand-in for the database log, so the route can be tested without Postgres.
const log = vi.hoisted(() => ({ rows: [] as { row: unknown; emailed: boolean; at: number }[] }));
vi.mock("@/lib/db/change-store", () => ({
  dbChangeLog: {
    saves: true,
    add: async (row: NewChange) => void log.rows.push({ row, emailed: false, at: Date.now() }),
    markEmailed: async (id: string) => {
      const r = log.rows.find((x) => (x.row as NewChange).id === id);
      if (r) r.emailed = true;
    },
    count: async (since: Date, device?: string) =>
      log.rows.filter((x) => x.at > since.getTime() && (!device || (x.row as NewChange).deviceId === device)).length,
  },
}));

const { setMailerForTests } = await import("@/lib/mailer");
const { changeEmail } = await import("@/lib/change-email");
const route = await import("@/app/api/changes/route");

const DEVICE = "0b8f6f0e-2c4b-4c8a-9f5e-1a2b3c4d5e6f";
const device = (n: number) => `${String(n).padStart(8, "0")}-2c4b-4c8a-9f5e-1a2b3c4d5e6f`;
const GAME = GAMES.find((g) => !g.url)!;
const OLDER = GAMES.find((g) => g.url);
const change = (extra: Record<string, unknown> = {}) => ({
  game: GAME.slug,
  kind: "add",
  picks: ["level", "enemy"],
  details: "Add a lava world with a fire dragon boss at the end.",
  device: DEVICE,
  ...extra,
});
const post = (body: unknown) => new Request("https://o-games.vercel.app/o-games/api/changes", { method: "POST", body: JSON.stringify(body) });

describe("change choices", () => {
  it("each kind has a tip, an example and unique ideas", () => {
    expect(new Set(CHANGE_KINDS.map((k) => k.id)).size).toBe(CHANGE_KINDS.length);
    for (const k of CHANGE_KINDS) {
      expect(k.tip.length).toBeGreaterThan(20);
      expect(k.example).toMatch(/^e\.g\. /);
      expect(k.suggestions.length).toBeLessThanOrEqual(MAX_SUGGESTIONS);
      expect(new Set(k.suggestions.map((s) => s.id)).size).toBe(k.suggestions.length);
    }
  });

  it("only takes listed games, kinds and ideas, and some written directions", () => {
    expect(changeSchema.safeParse(change()).success).toBe(true);
    expect(changeSchema.safeParse(change({ picks: [] })).success).toBe(true);
    expect(changeSchema.safeParse(change({ game: "not-a-game" })).success).toBe(false);
    // Older games hosted on ChatGPT can't be changed until they're moved here.
    if (OLDER) expect(changeSchema.safeParse(change({ game: OLDER.slug })).success).toBe(false);
    expect(changeSchema.safeParse(change({ kind: "nope" })).success).toBe(false);
    expect(changeSchema.safeParse(change({ picks: ["hints"] })).success).toBe(false); // an "easier" idea, not an "add" one
    expect(changeSchema.safeParse(change({ details: "too short" })).success).toBe(false);
    expect(changeSchema.parse(change({ picks: ["level", "level"] })).picks).toEqual(["level"]);
  });

  it("emails the game, the choices and the directions as plain text", () => {
    const mail = changeEmail("abc", changeSchema.parse(change()));
    expect(mail.subject).toBe(`O Games change request: ${GAME.title}`);
    expect(mail.text).toContain("✨ Add something new");
    expect(mail.text).toContain("🌋 A new level or world, 🐉 A new enemy or boss");
    expect(mail.text).toContain("fire dragon boss");
  });
});

describe("sending a change", () => {
  let sent: { to: string[]; subject: string; text: string }[];
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    log.rows = [];
    sent = [];
    setMailerForTests({ send: async (m) => void sent.push(m) });
  });

  it("says the change box is open", async () => {
    expect(await (await route.GET()).json()).toEqual({ open: true });
  });

  it("logs the change and emails it for review", async () => {
    const res = await route.POST(post(change()));
    expect(res.status).toBe(201);
    expect(log.rows[0]).toMatchObject({ emailed: true, row: { game: GAME.slug, kind: "add", picks: ["level", "enemy"], deviceId: DEVICE } });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.to).toEqual(["info@companychicago.com", "jeff@jeffschuster.com", "jeffsgotmilk@gmail.com"]);
  });

  it("still keeps the change when the email fails", async () => {
    setMailerForTests({ send: async () => Promise.reject(new Error("down")) });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await route.POST(post(change()))).status).toBe(201);
    expect(log.rows[0]).toMatchObject({ emailed: false });
  });

  it("turns away bad answers and quietly drops robots", async () => {
    expect((await route.POST(post(change({ game: "nope" })))).status).toBe(400);
    expect((await route.POST(post(change({ website: "http://spam.example" })))).status).toBe(201);
    expect(log.rows).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it("limits each device, and everyone together, per hour", async () => {
    for (let i = 0; i < PER_DEVICE_PER_HOUR; i++) expect((await route.POST(post(change()))).status).toBe(201);
    expect((await route.POST(post(change()))).status).toBe(429);
    for (let i = 1; log.rows.length < ALL_PER_HOUR; i++) expect((await route.POST(post(change({ device: device(i) })))).status).toBe(201);
    expect((await route.POST(post(change({ device: device(999) })))).status).toBe(429);
  });
});
