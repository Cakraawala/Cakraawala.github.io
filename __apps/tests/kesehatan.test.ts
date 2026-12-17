import { describe, expect, it } from "vitest";
import { bedtimesFor, bmi, bmiBand, bmr, calorieGoals, hhmm, normalWeight, parseHHMM, tdee, wakeTimesFrom, water } from "@/lib/kesehatan";

describe("bmi", () => {
  it("computes and classifies", () => {
    expect(bmi(70, 175)).toBe(22.9);
    expect(bmiBand(22.9, "kemenkes").label).toBe("Normal");
    expect(bmiBand(25.0, "kemenkes").label).toBe("Normal");
    expect(bmiBand(25.1, "kemenkes").label).toBe("Gemuk ringan");
    expect(bmiBand(27.1, "kemenkes").label).toBe("Gemuk berat (obesitas)");
    expect(bmiBand(16.9, "kemenkes").label).toBe("Kurus berat");
    expect(bmiBand(25, "who").label).toBe("Berat badan lebih");
    expect(bmiBand(30, "who").label).toBe("Obesitas");
    expect(bmi(0, 170)).toBeNaN();
  });
  it("normal weight range for a height", () => {
    expect(normalWeight(170, "kemenkes")).toEqual([53.5, 72.2]);
  });
});

describe("energy", () => {
  it("Mifflin-St Jeor and activity", () => {
    expect(bmr("pria", 70, 175, 30)).toBe(1649);
    expect(bmr("wanita", 55, 160, 25)).toBe(1264);
    expect(tdee(1649, "sedang")).toBe(2556);
  });
  it("goals never go under the floor", () => {
    const g = calorieGoals(1500, "wanita");
    expect(g.lose05).toEqual({ kcal: 1200, floored: true });
    expect(g.gain05.kcal).toBe(2000);
  });
});

describe("water", () => {
  it("scales with weight and exercise", () => {
    expect(water(60, 0, false)).toEqual([1800, 2100]);
    expect(water(60, 30, true)).toEqual([2650, 2950]);
  });
});

describe("sleep", () => {
  it("parses and wraps times", () => {
    expect(parseHHMM("6:30")).toBe(390);
    expect(parseHHMM("24:00")).toBeNull();
    expect(hhmm(-30)).toBe("23:30");
  });
  it("bedtimes and wake times by 90-minute cycles", () => {
    expect(bedtimesFor(parseHHMM("06:00")!).map((b) => hhmm(b.at))).toEqual(["20:45", "22:15", "23:45"]);
    expect(wakeTimesFrom(parseHHMM("23:00")!).map((b) => hhmm(b.at))).toEqual(["05:15", "06:45", "08:15"]);
  });
});
