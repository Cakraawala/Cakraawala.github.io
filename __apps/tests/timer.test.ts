import { describe, expect, it } from "vitest";
import { fmtClock, fmtStopwatch, nextPomo, pomoMinutes, POMO_DEFAULT, toMs } from "@/lib/timer";

describe("timer formatting", () => {
  it("clock rounds up and adds hours only when needed", () => {
    expect(fmtClock(25 * 60 * 1000)).toBe("25:00");
    expect(fmtClock(1)).toBe("0:01");
    expect(fmtClock(0)).toBe("0:00");
    expect(fmtClock(3723000)).toBe("1:02:03");
    expect(fmtClock(-5)).toBe("0:00");
  });
  it("stopwatch shows hundredths", () => {
    expect(fmtStopwatch(65432)).toBe("1:05.43");
    expect(fmtStopwatch(3725999)).toBe("1:02:05.99");
  });
  it("form values to ms", () => {
    expect(toMs("1", "2", "3")).toBe(3723000);
    expect(toMs("", "abc", "-4")).toBe(0);
    expect(toMs("500", "0", "0")).toBe(99 * 3600 * 1000);
  });
});

describe("pomodoro", () => {
  it("long break after every 4th focus session", () => {
    const seq = [];
    let phase = "fokus" as const as ReturnType<typeof nextPomo>;
    let done = 0;
    for (let i = 0; i < 8; i++) {
      if (phase === "fokus") done++;
      phase = nextPomo(phase, done, POMO_DEFAULT);
      seq.push(phase);
    }
    expect(seq).toEqual(["istirahat", "fokus", "istirahat", "fokus", "istirahat", "fokus", "panjang", "fokus"]);
    expect(pomoMinutes("panjang", POMO_DEFAULT)).toBe(15);
  });
});
