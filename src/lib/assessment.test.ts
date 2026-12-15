import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assess,
  CHECKLISTS,
  SEAFOOD_TYPES,
  type Answers,
  type PhotoMeasures,
  type SeafoodType,
} from "./assessment.ts";

const good: PhotoMeasures = {
  brightness: 0.5,
  edgeSharpness: 0.4,
  darkSpotRatio: 0,
  dullYellowBrownRatio: 0,
  shortSidePx: 1200,
};

const allNormal = (type: SeafoodType): Answers =>
  Object.fromEntries(CHECKLISTS[type].map((i) => [i.id, "normal" as const]));

test("clear only with a usable photo and every item answered normal", () => {
  for (const type of SEAFOOD_TYPES) {
    assert.equal(assess(type, allNormal(type), good).verdict, "clear");
    assert.equal(assess(type, allNormal(type), null).verdict, "incomplete");
    assert.equal(assess(type, {}, good).verdict, "incomplete");
  }
});

test("a poor photo never yields clear", () => {
  const blurry = { ...good, edgeSharpness: 0.01 };
  assert.equal(assess("fish", allNormal("fish"), blurry).verdict, "incomplete");
});

test("any danger sign rejects, even with no photo", () => {
  for (const type of SEAFOOD_TYPES) {
    assert.equal(assess(type, { smell: "abnormal" }, null).verdict, "reject");
  }
  assert.equal(assess("shellfish", { closed: "abnormal" }, good).verdict, "reject");
});

test("one warning gives caution, two reject", () => {
  const one = { ...allNormal("fish"), eyes: "abnormal" as const };
  assert.equal(assess("fish", one, good).verdict, "caution");
  const two = { ...one, gills: "abnormal" as const };
  assert.equal(assess("fish", two, good).verdict, "reject");
});

test("photo concerns lower a clear result but dark shells are ignored", () => {
  const dark = { ...good, darkSpotRatio: 0.3 };
  assert.equal(assess("fish", allNormal("fish"), dark).verdict, "caution");
  assert.equal(assess("shellfish", allNormal("shellfish"), dark).verdict, "clear");
});

test("answers from another type do not count", () => {
  assert.equal(assess("squid", { eyes: "abnormal" }, good).verdict, "incomplete");
});

test("a skipped item can never support clear", () => {
  const skipped: Answers = { ...allNormal("fish"), eyes: "na" };
  assert.equal(assess("fish", skipped, good).verdict, "incomplete");
  assert.equal(assess("fish", { ...skipped, smell: "abnormal" }, good).verdict, "reject");
});

test("non-finite photo measures are a problem, never clear", () => {
  const bad = { ...good, edgeSharpness: Number.NaN };
  assert.equal(assess("fish", allNormal("fish"), bad).verdict, "incomplete");
});
