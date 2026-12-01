"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const W = require("../world.js");
const Q = require("../quests.js");
const C = require("../encounters.js");

const chapter = state => Q.list(state).find(task => task.id === "ferry");
const reload = state => W.resumeSave(JSON.parse(JSON.stringify(state)));

function oldSave(chartItem) {
  const state = W.fresh();
  Object.assign(state, { day: 12, place: "academy", deed: "leased", firstRain: "ferry",
    waterCase: { openedDay: 3, outcome: "commons" }, trackedQuest: "chart" });
  state.cleared.sluice = true;
  state.inventory = { gatePrint: 1, [chartItem]: 1 };
  assert.ok(W.chart.valid(state));
  return reload(state);
}

for (const [chartItem, crossing, evidence, other] of [
  ["reviewReceipt", "showFerryWrit", "ferryLog", "readFerryStones"],
  ["borderCopy", "readFerryStones", "ferryGauge", "showFerryWrit"],
]) {
  test(crossing + " is available to the corresponding old save and reaches the well without combat", () => {
    let state = oldSave(chartItem);
    assert.ok(W.ferry.valid(state));
    assert.equal(W.travel(state, "ferry"), false);
    assert.equal(Q.tracked(Q.list(state), state.trackedQuest).step.action, "briefFerry");
    assert.ok(W.travel(state, "village"));
    assert.ok(W.act(state, "briefFerry"));
    assert.equal(chapter(state).step.action, crossing);
    assert.ok(W.travel(state, "ferry"));
    assert.equal(W.act(state, "challengeLion"), false);
    assert.equal(W.act(state, other), false);
    assert.ok(W.act(state, crossing));
    assert.equal(state.inventory[evidence], 1);
    assert.equal(W.act(state, crossing), false);
    assert.equal(chapter(state).step.action, "askWellGuard");
    assert.ok(W.travel(state, "academy"));
    state = reload(state);
    assert.ok(W.travel(state, "ferry"));
    assert.ok(W.act(state, "askWellGuard"));
    assert.equal(chapter(state).step.action, "examineNorthWell");
    assert.ok(W.act(state, "examineNorthWell"));
    assert.equal(W.act(state, "examineNorthWell"), false);
    state = reload(state);
    assert.ok(W.ferry.valid(state));
    assert.equal(state.inventory.dutyTag, undefined);
    assert.equal(chapter(state).result, W.ferry.ending);
    assert.ok(W.orders(state).some(action => action.id === "challengeLion"));
  });
}

test("stone lion telegraphs an interruptible heavy hit and awards its gear once", () => {
  let state = oldSave("reviewReceipt");
  assert.ok(W.travel(state, "village"));
  assert.ok(W.act(state, "briefFerry"));
  assert.ok(W.travel(state, "ferry"));
  assert.ok(W.act(state, "showFerryWrit"));
  state.realm = "middle";
  const day = state.day;
  assert.ok(W.act(state, "challengeLion"));
  assert.ok(W.ferry.valid(state));
  assert.match(C.forecast(state.battle, state).hint, /下一回合/);
  assert.ok(W.fight(state, "hit"));
  assert.equal(C.forecast(state.battle, state).warning, true);
  assert.ok(W.fight(state, "snap"));
  assert.equal(state.battle.health, 24_000);
  assert.ok(C.intent(state.battle).exposed);
  for (const move of ["hit", "hit", "snap", "hit"]) assert.ok(W.fight(state, move));
  assert.equal(state.battle.outcome, "victory");
  assert.equal(state.inventory.dutyTag, 1);
  state = reload(state);
  assert.ok(W.ferry.valid(state));
  assert.ok(W.fight(state, "leave"));
  assert.ok(W.equip(state, "dutyTag"));
  assert.equal(state.day, day);
  assert.equal(W.act(state, "challengeLion"), false);
  assert.equal(chapter(state).step.action, "examineNorthWell");
});
