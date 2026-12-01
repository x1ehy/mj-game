"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const Trial = require("../cultivation-trial.js");

test("the middle realm route requires a final adjustment before promotion", () => {
  const run = Trial.start("middle");
  assert.equal(run.route.gates.length, 4);
  for (const technique of ["steady", "gather", "release"]) assert.ok(Trial.step(run, technique));
  assert.equal(run.qi, 5);
  assert.equal(run.outcome, null);
  const mistake = structuredClone(run);
  assert.ok(Trial.step(mistake, "steady"));
  assert.equal(mistake.outcome, "failed");
  assert.ok(Trial.step(run, "release"));
  assert.equal(run.qi, 4);
  assert.equal(run.outcome, "passed");
  assert.equal(Trial.step(run, "gather"), false);
});

test("a late realm run can clear four gates by saving both one-use techniques", () => {
  const run = Trial.start("late");
  const techniques = ["steady", "steady", "release", "gather"];
  for (const [i, qi] of [7, 5, 6, 5].entries()) {
    assert.ok(Trial.step(run, techniques[i]));
    assert.equal(run.qi, qi);
  }
  assert.equal(run.outcome, "passed");
  assert.deepEqual(run.remaining, { gather: 0, release: 0 });
});

test("spending a late realm technique too early can strand the run; retry begins fresh", () => {
  const run = Trial.start("late");
  assert.ok(Trial.step(run, "release"));
  assert.ok(Trial.step(run, "gather"));
  assert.equal(run.index, 2);
  const snapshot = structuredClone(run);
  assert.equal(Trial.step(run, "release"), false);
  assert.deepEqual(run, snapshot);
  assert.ok(Trial.step(run, "steady"));
  assert.equal(run.outcome, "failed");
  assert.equal(run.qi, 8);
  assert.equal(Trial.step(run, "gather"), false);
  const retry = Trial.start("late");
  assert.equal(retry.qi, 5);
  assert.deepEqual(retry.remaining, { gather: 1, release: 1 });
});
