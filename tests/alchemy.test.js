"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const W = require("../world.js");
const Q = require("../quests.js");
const quest = s => Q.list(s).find(q => q.id === "alchemy");
function apprentice() {
  const s = W.fresh();
  assert.equal(W.alchemy.valid(s), true);
  W.travel(s, "academy");
  assert.equal(W.tendStove(s, "light"), false);
  assert.equal(quest(s).step.action, "inspectPills");
  assert.ok(W.act(s, "inspectPills"));
  assert.equal(quest(s).step.action, "correctScale");
  assert.ok(W.act(s, "correctScale"));
  assert.ok(quest(s).result);
  assert.equal(W.act(s, "correctScale"), false);
  assert.equal(s.inventory.herb, 1);
  return s;
}
test("a single stroke survives reload, charges once and yields a combat dose", () => {
  let s = apprentice();
  const fire = id => W.tendStove(s, id);
  assert.ok(fire("light"));
  for (const action of ["lightDouble", "collect", 0]) assert.equal(fire(action), false);
  assert.ok(fire(1)); assert.ok(fire(0));
  for (const action of [1, 2, 0]) assert.equal(fire(action), false);
  W.travel(s, "village");
  assert.equal(fire(4), false);
  s = W.resumeSave(structuredClone(s));
  assert.ok(W.alchemy.valid(s));
  assert.deepEqual(s.brew.path, [1, 0]);
  W.travel(s, "academy");
  for (const action of [4, 3, 2, 1, 3, "collect"]) assert.ok(fire(action));
  assert.equal(fire("collect"), false);
  assert.deepEqual([s.inventory.herb, s.inventory.pill], [0, 1]);
  W.travel(s, "canal"); W.act(s, "spar"); s.battle.spirit = 0;
  assert.ok(W.fight(s, "pill"));
  assert.deepEqual([s.inventory.pill, s.battle.spirit], [0, 1]);
});

test("a different valid route works; a retry keeps the original herb and pattern", () => {
  for (const [light, path, pills] of [
    ["light", [3, 4, 0, 1, 2, 3, 1], 1],
    ["lightDouble", [5, 0, 2, 4, 0, 1, 2, 3, 4, 5], 2],
  ]) {
    const s = apprentice();
    for (const action of [light, path[0], path[1], "reset", ...path]) assert.ok(W.tendStove(s, action));
    assert.equal(W.tendStove(s, "reset"), false);
    assert.ok(W.tendStove(s, "collect"));
    assert.deepEqual([s.inventory.herb, s.inventory.pill], [0, pills]);
    assert.equal(W.tendStove(s, "light"), false);
  }
});

test("old paid batches retain their progress and an earned harvest", () => {
  for (const round of [0, 1, 2]) {
    const s = apprentice();
    s.inventory.herb = 0;
    s.brew = { round, heat: 4, wind: -1 };
    assert.ok(W.alchemy.valid(s));
    W.resumeSave(s);
    assert.ok(W.alchemy.valid(s));
    assert.equal(s.brew.path.length, [0, 3, 7][round]);
    assert.equal(W.tendStove(s, "collect"), round === 2);
    assert.equal(s.inventory.herb, 0);
  }
});

test("save validation rejects impossible strokes and unknown patterns", () => {
  const s = apprentice();
  for (const path of [[1, 0, 1], [1, 4], [0], [1, 10], ["1"], null]) {
    s.brew = { pattern: "simple", path };
    assert.equal(W.alchemy.valid(s), false);
  }
  s.brew = { pattern: "constructor", path: [] };
  assert.equal(W.alchemy.valid(s), false);
});
