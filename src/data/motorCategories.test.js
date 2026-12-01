import { expect, test } from "vitest";
import { categorizeMotorcycle } from "./motorCategories";

test.each([
  ["CBR600RR", "Sport"],
  ["PCX150", "Matic"],
  ["CRF450R", "Trail/Adventure"],
  ["Rebel 500", "Cruiser"],
  ["Gold Wing", "Touring"],
  ["MT-07", "Naked/Standard"],
  ["TRX250", "ATV/UTV"],
  ["Ninja e-1", "Elektrik/Hybrid"],
  ["model tak dikenal", "Lainnya"],
])("categorizes %s as %s", (model, expectedCategory) => {
  expect(categorizeMotorcycle(model)).toBe(expectedCategory);
});
