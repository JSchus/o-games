import { describe, expect, it } from "vitest";
// The games are plain JavaScript in public/ (no types), loaded here to test their rules.
// @ts-expect-error: untyped game file
import * as race from "../public/race-to-the-finish/logic.js";
// @ts-expect-error: untyped game file
import * as life from "../public/show-me-the-money/logic.js";

/* eslint-disable @typescript-eslint/no-explicit-any */
const R = race as any;
const M = life as any;

describe("Race To The Finish", () => {
  it("has 24 racers and harder tracks with more laps", () => {
    expect(R.RACERS).toBe(24);
    const laps = R.TRACKS.map((t: any) => t.laps);
    for (let i = 1; i < laps.length; i++) expect(laps[i]).toBeGreaterThan(laps[i - 1]);
  });

  it("lines up all 24 cars, with you in your grid spot (the back the first time)", () => {
    const t = R.buildTrack(R.TRACKS[0]);
    const save = R.newSave();
    expect(R.startSpot(save, t)).toBe(24);
    const cars = R.startGrid(t, 24, () => 0.5);
    expect(cars).toHaveLength(24);
    expect(cars.filter((c: any) => c.player)).toHaveLength(1);
    expect(cars.find((c: any) => c.player).spot).toBe(24);
  });

  it("pays more for better places, and upgrades cost coins", () => {
    const t = R.TRACKS[0];
    expect(R.prizeFor(1, t)).toBeGreaterThan(R.prizeFor(2, t));
    expect(R.prizeFor(24, t)).toBeGreaterThan(0);
    let save = { ...R.newSave(), money: 100 };
    save = R.buyUpgrade(save, "engine");
    expect(save.up.engine).toBe(1);
    expect(save.money).toBe(0);
    expect(R.buyUpgrade(save, "engine")).toBe(save); // can't afford the next one
    expect(R.carStats(save.up).top).toBeGreaterThan(R.carStats(R.newSave().up).top);
  });

  it("opens the next track after a top-3 finish and starts you where you last finished", () => {
    let save = R.newSave();
    expect(R.unlocked(save, 1)).toBe(false);
    save = R.recordRace(save, R.TRACKS[0], 7);
    expect(R.unlocked(save, 1)).toBe(false);
    expect(R.startSpot(save, R.TRACKS[0])).toBe(7);
    save = R.recordRace(save, R.TRACKS[0], 2);
    expect(R.unlocked(save, 1)).toBe(true);
    expect(save.best["sunny-loop"]).toBe(2);
  });

  it("drives a computer car all the way round, counting laps", () => {
    const t = R.buildTrack(R.TRACKS[0]);
    const [car] = R.startGrid(t, 1, () => 0.5);
    car.skill = 0.5;
    const stats = R.cpuStats(0.5, t);
    for (let i = 0; i < 120 * 90 && car.lap < 1; i++) {
      const off = R.trackProgress(t, car);
      R.stepCar(car, R.cpuInput(t, car, stats), stats, off > t.width / 2 ? "grass" : "road", 1 / 120);
    }
    expect(car.lap).toBeGreaterThanOrEqual(1);
  });

  it("keeps old saves working", () => {
    expect(R.loadSave(null)).toEqual(R.newSave());
    expect(R.loadSave({ money: "50", up: { engine: 9 } }).up.engine).toBe(R.MAX_LEVEL);
  });
});

describe("Show Me The Money", () => {
  it("starts at birth with a little kid's choices", () => {
    const l = M.newLife(M.makeRng(1));
    expect(l.age).toBe(0);
    expect(M.choices(l).map((c: any) => c.id)).toEqual(["play", "read", "friends"]);
  });

  it("each year makes you a year older, and studying makes you smarter", () => {
    const l = M.newLife(M.makeRng(2));
    const next = M.liveYear(l, "read", M.makeRng(3));
    expect(next.age).toBe(1);
    expect(next.smarts).toBeGreaterThan(l.smarts);
    expect(l.age).toBe(0); // the old life isn't changed
  });

  it("puts you on the streets when you can't afford a home, and lets you rent again", () => {
    let l = { ...M.newLife(M.makeRng(4)), age: 18, money: 0 };
    l = M.liveYear(l, "relax", () => 0.99);
    expect(l.home).toBe("street");
    expect(M.choices(l).find((c: any) => c.id === "rent").disabled).toBe(true);
    l = { ...l, money: 10000 };
    l = M.liveYear(l, "rent", () => 0.99);
    expect(l.home).toBe("rent");
  });

  it("needs college for college jobs, and you can buy property to earn rent", () => {
    const l = { ...M.newLife(M.makeRng(5)), age: 25, smarts: 95, home: "rent", money: 20000 };
    expect(M.jobChance(l, M.job("doctor"))).toBe(0);
    expect(M.jobChance({ ...l, degree: "college" }, M.job("doctor"))).toBeGreaterThan(0.5);
    const bought = M.liveYear(l, "buy:condo", () => 0.99);
    expect(bought.owned).toContain("condo");
    expect(bought.home).toBe("own");
  });

  it("ends a life when health runs out, and nobody lives forever", () => {
    expect(M.maxHealth(105)).toBe(0);
    let l = { ...M.newLife(M.makeRng(6)), age: 104, health: 5, home: "rent", money: 1e6 };
    l = M.liveYear(l, "doctor", () => 0.99);
    expect(l.alive).toBe(false);
    expect(M.choices(l)).toEqual([]);
    expect(M.addBest([], l)[0].age).toBe(105);
  });
});
