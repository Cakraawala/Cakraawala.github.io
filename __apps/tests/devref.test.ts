import { describe, expect, it } from "vitest";
import { HEADERS, MIMES, STATUS, STATUS_GROUPS } from "@/data/devref";

describe("developer reference data", () => {
  it("status codes are unique, sorted and in a known class", () => {
    const codes = STATUS.map((s) => s.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect([...codes].sort((a, b) => a - b)).toEqual(codes);
    for (const c of codes) expect(STATUS_GROUPS[Math.floor(c / 100)]).toBeDefined();
  });
  it("headers and mime types are unique and well formed", () => {
    expect(new Set(HEADERS.map((h) => h.name.toLowerCase())).size).toBe(HEADERS.length);
    for (const h of HEADERS) expect(h.example.startsWith(`${h.name}: `)).toBe(true);
    expect(new Set(MIMES.map((m) => m.ext)).size).toBe(MIMES.length);
    for (const m of MIMES) expect(m.type).toMatch(/^[a-z]+\/[a-z0-9.+-]+$/);
  });
});
