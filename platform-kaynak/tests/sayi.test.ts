import { expect, test } from "vitest";
import { sayiOku } from "../packages/core/src/index.ts";

test.each([
  ["1.500", 1500], ["12.500", 12500], ["1.500,50", 1500.5], ["1.234.567,89", 1234567.89], ["1.500,", 1500],
  ["1500,50", 1500.5], ["1500.50", 1500.5], ["2.8", 2.8], ["2,8", 2.8], ["0.150", 0.15], ["0,125", 0.125], ["1,234", 1.234], ["0", 0],
])("para ve miktar: %s", (m, v) => expect(sayiOku(m)).toBe(v));

test.each([["1.500", 1.5], ["2.800", 2.8], ["0.150", 0.15], ["12,5", 12.5], ["1.500,50", 1500.5]])("ölçü: %s", (m, v) => expect(sayiOku(m, true)).toBe(v));

test("boş metin null, bozuk metin undefined", () => {
  expect(sayiOku("  ")).toBeNull();
  for (const m of ["abc", "1,2,3", "1.50,5", "-5", "1,500.50", "1.500.50"]) expect(sayiOku(m)).toBeUndefined();
});
