import { describe, it, expect } from "vitest";
import { calculateImportCosts } from "../lib/calc";

describe("calculateImportCosts", () => {
  it("calculates with example values", () => {
    // price 1,500,000 JPY, engine 1500cc
    const res = calculateImportCosts(1500000, 1500, "Car");

    // basic sanity checks: types and positivity
    expect(res.cif).toBeGreaterThan(0);
    expect(res.customsDuty).toBeGreaterThanOrEqual(0);
    expect(res.vat).toBeGreaterThanOrEqual(0);
    expect(res.total).toBeGreaterThan(res.cif);

    // check duty rate boundary for 1500cc -> 40% (because 1000 < cc <= 1500)
    expect(res.dutyRate).toBe(0.4);
  });

  it("applies highest duty for >1500cc", () => {
    const r = calculateImportCosts(1000000, 1600, "Car");
    expect(r.dutyRate).toBe(0.45);
  });

  it("applies lowest duty for <=1000cc", () => {
    const r = calculateImportCosts(500000, 1000, "Car");
    expect(r.dutyRate).toBe(0.35);
  });
});
