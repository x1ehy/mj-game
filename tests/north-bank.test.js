"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const W = require("../world.js");
const Q = require("../quests.js");
const C = require("../encounters.js");
const chapter = s => Q.list(s).find(q => q.id === "northCase");
const reload = s => W.resumeSave(structuredClone(s));
const act = (s, id) => assert.ok(W.act(s, id), id);
const fight = (s, id) => assert.ok(W.fight(s, id), id);

function oldWell(boat) {
  const s = W.fresh();
  Object.assign(s, { day: 20, place: "ferry", deed: "leased", realm: "middle", firstRain: "ferry",
    waterCase: { openedDay: 4, outcome: "commons" }, ferryChapter: "admitted", trackedQuest: "ferry" });
  s.cleared.sluice = true;
  s.inventory = { gatePrint: 1, [boat ? "reviewReceipt" : "borderCopy"]: 1, [boat ? "ferryLog" : "ferryGauge"]: 1 };
  assert.equal(W.travel(s, "northBank"), false);
  assert.equal(chapter(s), undefined);
  act(s, "examineNorthWell");
  assert.ok(W.ferry.valid(s));
  assert.ok(W.north.valid(s));
  assert.equal(Q.tracked(Q.list(s), "ferry").step.action, "readDemand");
  assert.ok(W.travel(s, "northBank"));
  assert.equal(W.act(s, "challengeScale"), false);
  act(s, "readDemand");
  assert.equal(chapter(s).alternatives[0].action, "challengeScale");
  return s;
}

test("reweigh in any order, leave, reload, and keep both pieces of evidence", () => {
  let s = oldWell(true);
  assert.equal(W.act(s, "contestDemand"), false);
  act(s, "liftStone");
  assert.equal(W.north.reading(s.northCase), 90);
  assert.equal(W.act(s, "liftStone"), false);
  assert.ok(W.travel(s, "academy"));
  assert.equal(W.act(s, "liftIron"), false);
  for (let i = 0; i < 6; i++) act(s, "wait");
  s = reload(s);
  assert.ok(W.travel(s, "northBank"));
  act(s, "liftCopper"); act(s, "liftIron");
  assert.equal(W.north.reading(s.northCase), 60);
  assert.equal(chapter(s).step.action, "contestDemand");
  act(s, "contestDemand");
  assert.equal(W.act(s, "challengeScale"), false);
  assert.ok(W.north.valid(s));
  act(s, "turnRoster");
  assert.equal(W.act(s, "turnRoster"), false);
  assert.equal(chapter(s).result, W.north.ending);
  assert.equal(s.inventory.emptyWeighing, 1);
  assert.equal(s.inventory.northRoster, 1);
  assert.ok(W.north.valid(reload(s)));
});

test("the beast can be interrupted; defeat, retreat and unfinished battle reload keep the case open", () => {
  let s = oldWell(false);
  act(s, "challengeScale");
  fight(s, "hit");
  assert.equal(C.roundReport(s.battle).charging, true);
  s = reload(s);
  assert.equal(s.battle, null);
  assert.equal(s.northCase.verdict, null);
  act(s, "challengeScale"); fight(s, "leave");
  act(s, "liftCopper");
  act(s, "challengeScale");
  s.battle.health = 1;
  fight(s, "hit"); fight(s, "hit");
  assert.equal(s.battle.outcome, "defeat");
  assert.ok(W.north.valid(s));
  fight(s, "retry"); fight(s, "hit");
  const hp = s.battle.health;
  fight(s, "snap");
  assert.equal(s.battle.health, hp);
  assert.match(s.battle.turns[0].text, /归零扣/);
  while (!s.battle.outcome) fight(s, C.intent(s.battle).heavy ? "snap" : "hit");
  assert.equal(s.battle.outcome, "victory");
  assert.equal(s.northCase.verdict, "force");
  assert.ok(W.north.valid(reload(s)));
  fight(s, "leave");
  assert.equal(W.act(s, "challengeScale"), false);
  assert.equal(s.inventory.emptyWeighing, undefined);
  act(s, "turnRoster");
  assert.equal(s.inventory.northRoster, 1);
  assert.equal(chapter(s).result, W.north.ending);
});

test("an unopened case and contradictory evidence cannot enter an old save", () => {
  const s = W.fresh();
  assert.ok(W.north.valid(s));
  s.place = "northBank"; assert.equal(W.north.valid(s), false);
  const opened = oldWell(false);
  opened.northCase.lifted = ["liftIron", "liftIron"]; assert.equal(W.north.valid(opened), false);
  opened.northCase.lifted = []; opened.inventory.emptyWeighing = 1; assert.equal(W.north.valid(opened), false);
  delete opened.inventory.emptyWeighing; opened.inventory.northRoster = 1; assert.equal(W.north.valid(opened), false);
});
