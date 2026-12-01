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
test("a saved batch charges once and a safe early harvest supplies a combat dose", () => {
  let s = apprentice();
  const fire = id => W.tendStove(s, id, () => .5);
  assert.ok(fire("light"));
  assert.equal(fire("light"), false);
  assert.equal(fire("collect"), false);
  assert.ok(fire("hold"));
  W.travel(s, "village");
  assert.equal(fire("hold"), false);
  s = W.resumeSave(JSON.parse(JSON.stringify(s)));
  assert.ok(W.alchemy.valid(s));
  W.travel(s, "academy");
  assert.ok(fire("hold"));
  assert.ok(fire("collect"));
  assert.equal(fire("collect"), false);
  assert.deepEqual([s.inventory.herb, s.inventory.pill], [0, 1]);
  W.travel(s, "canal"); W.act(s, "spar");
  s.battle.spirit = 0;
  assert.ok(W.fight(s, "pill"));
  assert.deepEqual([s.inventory.pill, s.battle.spirit], [0, 1]);
});
test("final heat sets double or ordinary yield; excessive and insufficient heat spoil the batch", () => {
  for (const [wind, actions, count] of [
    [.5, ["hold","hold","hold"], 2], [.5, ["hold","hold","vent"], 1],
    [.99, ["stoke","stoke"], 0], [0, ["vent"], 0],
  ]) {
    const s = apprentice();
    for (const id of ["light", ...actions]) assert.ok(W.tendStove(s, id, () => wind));
    assert.equal(s.inventory.pill || 0, count);
    assert.equal(s.brew, undefined);
    assert.equal(W.tendStove(s, "light"), false);
    assert.ok(W.alchemy.valid(s));
  }
});
