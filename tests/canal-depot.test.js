"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const W = require("../world.js");
const C = require("../encounters.js");
const Q = require("../quests.js");
const act = (s, id) => assert.ok(W.act(s, id), id);
const fight = (s, id) => assert.ok(W.fight(s, id), id);
const quest = s => Q.list(s).find(q => q.id === "depot");
function reload(s) {
  assert.ok(W.depot.valid(s));
  assert.ok(W.north.valid(s));
  return W.resumeSave(JSON.parse(JSON.stringify(s)));
}
function arrived(verdict) {
  const s = W.fresh();
  Object.assign(s, { day: 20, realm: "middle", place: "northBank", deed: "leased", firstRain: "ferry", ferryChapter: "done",
    waterCase: { openedDay: 4, outcome: "commons" }, northCase: { verdict, lifted: verdict === "proof" ? W.north.weights.map(w => w.id) : [] } });
  s.cleared.sluice = true;
  s.inventory = { gatePrint: 1, reviewReceipt: 1, ferryLog: 1, lid: 1, ...(verdict === "proof" ? { emptyWeighing: 1 } : {}) };
  assert.equal(W.travel(s, "depot"), false);
  assert.equal(quest(s), undefined);
  act(s, "turnRoster");
  const old = reload(s);
  assert.equal(quest(old).step.place, "depot");
  assert.ok(W.travel(old, "depot")); act(old, "readOffer");
  return old;
}
for (const verdict of ["proof", "force"]) for (const choice of ["home", "all"]) {
  test(verdict + " save can finish " + choice + " across travel, survey, battle reload and return", () => {
    let s = arrived(verdict);
    assert.equal(quest(s).alternatives[0].action, "holdVillage");
    act(s, choice === "home" ? "signHome" : "holdVillage");
    assert.equal(W.act(s, choice === "home" ? "holdVillage" : "signHome"), false);
    assert.ok(W.travel(s, "village"));
    assert.match(W.describe(s, "village"), choice === "home" ? /隔壁田/ : /一样干/);
    assert.equal(W.locationOf("elder", s.day, s), "village");
    assert.match(s.journal[0].text, choice === "home" ? /咱家的秧/ : /晚一水/);
    assert.ok(W.travel(s, "depot"));
    if (verdict === "force") act(s, "divertPaddy");
    act(s, "readStakes");
    assert.equal(W.act(s, "auditNight"), false);
    assert.equal(W.act(s, "readStakes"), false);
    s = reload(s);
    act(s, quest(s).step.action); act(s, "readStakes"); act(s, "auditNight");
    assert.equal(W.act(s, "settleWater"), false);
    act(s, "duelWarden"); fight(s, "hit");
    s = reload(s); assert.equal(s.battle, null);
    assert.equal(s.depot.stage, "audit");
    act(s, "duelWarden"); fight(s, "leave"); act(s, "duelWarden");
    for (let i = 0; i < 35 && !s.battle.outcome; i++) fight(s, C.intent(s.battle).charged ? "snap" : "hit");
    assert.equal(s.battle.outcome, "victory");
    s = reload(s); fight(s, "leave");
    assert.equal(quest(s).step.action, "settleWater");
    assert.ok(W.travel(s, "village")); act(s, "settleWater");
    s = reload(s); assert.equal(s.depot.choice, choice);
    assert.match(quest(s).result, choice === "home" ? /下一轮的先水/ : /公水回执/);
    assert.equal(W.act(s, "settleWater"), false);
    assert.ok(W.travel(s, "depot")); act(s, "duelWarden");
    for (let i = 0; i < 35 && !s.battle.outcome; i++) fight(s, C.intent(s.battle).charged ? "snap" : "hit");
    assert.equal(s.battle.outcome, "victory"); assert.equal(reload(s).depot.stage, "done");
  });
}
test("warden conceals ordinary choices, signals flood and exposes the closing window for a counter", () => {
  const s = arrived("force");
  act(s, "holdVillage"); act(s, "readStakes"); act(s, "divertPaddy"); act(s, "readStakes"); act(s, "auditNight");
  assert.ok(W.equip(s, "lid")); act(s, "duelWarden");
  const b = s.battle;
  b.duel.move = "jab";
  const ordinary = C.roundReport(b);
  b.duel.move = "gather"; assert.deepEqual(ordinary, C.roundReport(b));
  fight(s, "hit"); assert.equal(C.roundReport(b).charging, true);
  const hp = b.health;
  fight(s, "brace"); assert.equal(b.health, hp); assert.equal(b.counterReady, true);
  assert.match(C.roundReport(b).title, /泄洪.*格挡/);
  const armor = b.armor;
  fight(s, "counter"); assert.ok(armor - b.armor > C.attributes(s).attack);
  b.health = 1; b.shield = false; b.duel.move = "slam"; fight(s, "hit");
  assert.equal(b.outcome, "defeat");
  fight(s, "retry"); assert.equal(s.depot.stage, "audit");
  assert.ok(C.validPlan(s.battle));
  assert.equal(C.validPlan({ id: "riverWarden" }), false);
  s.battle.duel.move = "sweep"; assert.equal(C.validPlan(s.battle), false);
});
test("invalid stages, outlet readings and victories cannot skip the chapter", () => {
  const s = arrived("proof");
  s.depot.stage = "won"; assert.equal(W.depot.valid(s), false);
  s.depot.choice = "all"; s.depot.marks = ["pool","pool"]; assert.equal(W.depot.valid(s), false);
  s.depot.marks = ["pool","unknown"]; assert.equal(W.depot.valid(s), false);
  s.depot.marks = ["pool","paddy"]; assert.ok(W.depot.valid(s));
  delete s.inventory.northRoster; assert.equal(W.depot.valid(s), false);
});
