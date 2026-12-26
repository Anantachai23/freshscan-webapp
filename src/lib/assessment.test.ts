import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assess,
  CHECKLISTS,
  photoChecks,
  photoProblems,
  SEAFOOD_TYPES,
  type Answers,
  type Context,
  type PhotoMeasures,
  type SeafoodType,
} from "./assessment.ts";
import { measureQuality } from "./quality.ts";

const good: PhotoMeasures = {
  brightness: 0.5,
  edgeSharpness: 0.4,
  darkSpotRatio: 0,
  dullYellowBrownRatio: 0,
  shortSidePx: 1200,
  focus: 200,
  glare: 0,
};

const ctx: Context = { storage: "cold", eating: "cooked" };

const allNormal = (type: SeafoodType): Answers =>
  Object.fromEntries(CHECKLISTS[type].map((i) => [i.id, "normal" as const]));

test("clear only with a usable photo, every item normal and context answered", () => {
  for (const type of SEAFOOD_TYPES) {
    assert.equal(assess(type, allNormal(type), good, ctx).verdict, "clear");
    assert.equal(assess(type, allNormal(type), null, ctx).verdict, "incomplete");
    assert.equal(assess(type, {}, good, ctx).verdict, "incomplete");
    assert.equal(assess(type, allNormal(type), good, {}).verdict, "incomplete");
    assert.equal(assess(type, allNormal(type), good, { storage: "cold" }).verdict, "incomplete");
  }
});

test("a poor photo never yields clear", () => {
  const blurry = { ...good, edgeSharpness: 0.01 };
  assert.equal(assess("fish", allNormal("fish"), blurry, ctx).verdict, "incomplete");
});

test("any danger sign rejects, even with no photo and no context", () => {
  for (const type of SEAFOOD_TYPES) {
    assert.equal(assess(type, { smell: "abnormal" }, null, {}).verdict, "reject");
  }
  assert.equal(assess("shellfish", { closed: "abnormal" }, good, ctx).verdict, "reject");
});

test("one warning gives caution, two reject", () => {
  const one = { ...allNormal("fish"), eyes: "abnormal" as const };
  assert.equal(assess("fish", one, good, ctx).verdict, "caution");
  const two = { ...one, gills: "abnormal" as const };
  assert.equal(assess("fish", two, good, ctx).verdict, "reject");
});

test("photo concerns lower a clear result but dark shells are ignored", () => {
  const dark = { ...good, darkSpotRatio: 0.3 };
  assert.equal(assess("fish", allNormal("fish"), dark, ctx).verdict, "caution");
  assert.equal(assess("shellfish", allNormal("shellfish"), dark, ctx).verdict, "clear");
});

test("answers from another type do not count", () => {
  assert.equal(assess("squid", { eyes: "abnormal" }, good, ctx).verdict, "incomplete");
});

test("a skipped item can never support clear", () => {
  const skipped: Answers = { ...allNormal("fish"), eyes: "na" };
  assert.equal(assess("fish", skipped, good, ctx).verdict, "incomplete");
  assert.equal(assess("fish", { ...skipped, smell: "abnormal" }, good, ctx).verdict, "reject");
});

test("non-finite photo measures are a problem, never clear", () => {
  const bad = { ...good, edgeSharpness: Number.NaN };
  assert.equal(assess("fish", allNormal("fish"), bad, ctx).verdict, "incomplete");
  assert.ok(photoChecks(bad).some((c) => !c.ok));
});

test("food left out too long is rejected whatever it looks like", () => {
  const out = assess("fish", allNormal("fish"), good, { ...ctx, storage: "long" });
  assert.equal(out.verdict, "reject");
  assert.ok(out.reasons.length > 0);
});

test("unknown storage history cannot be clear", () => {
  assert.equal(
    assess("shrimp", allNormal("shrimp"), good, { ...ctx, storage: "unknown" }).verdict,
    "caution",
  );
});

test("raw eating is never clear; vulnerable eaters are rejected", () => {
  const raw: Context = { ...ctx, eating: "raw" };
  assert.equal(assess("fish", allNormal("fish"), good, raw).verdict, "caution");
  assert.equal(
    assess("fish", allNormal("fish"), good, { ...raw, vulnerable: true }).verdict,
    "reject",
  );
  // Vulnerable eaters who cook the food are not rejected by that alone.
  assert.equal(
    assess("fish", allNormal("fish"), good, { ...ctx, vulnerable: true }).verdict,
    "clear",
  );
});

test("reasons list every trigger", () => {
  const out = assess("fish", { smell: "abnormal", eyes: "abnormal" }, good, {
    storage: "long",
    eating: "raw",
  });
  assert.equal(out.verdict, "reject");
  assert.ok(out.reasons.length >= 4);
});

test("food chilled for more than two days cannot be clear", () => {
  assert.equal(
    assess("fish", allNormal("fish"), good, { ...ctx, storage: "old" }).verdict,
    "caution",
  );
});

test("a soft or glaring photo cannot support a clear result", () => {
  assert.ok(photoProblems({ ...good, focus: 10 }).length > 0);
  assert.ok(photoProblems({ ...good, glare: 0.3 }).length > 0);
  assert.equal(photoProblems(good).length, 0);
});

test("focus measure separates detail from a flat image", () => {
  const side = 64;
  const flat = new Uint8Array(side * side * 4).fill(128);
  const checker = new Uint8Array(side * side * 4);
  for (let p = 0; p < side * side; p++) {
    checker.fill((p + Math.floor(p / side)) % 2 ? 200 : 40, p * 4, p * 4 + 4);
  }
  assert.ok(measureQuality(flat, side, side).focus < 1);
  assert.ok(measureQuality(checker, side, side).focus > 1000);
});
