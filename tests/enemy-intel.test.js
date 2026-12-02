"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const W = require("../world.js");
const C = require("../encounters.js");

test("selection, damage estimates and charge effects depend only on completed actions", () => {
  const s = W.fresh();
  for (const id of Object.keys(C.foes)) {
    const b = C.start(id, s);
    assert.ok(C.validPlan(b) && b.duel);
    assert.ok(C.turn(b, s, "hit"));
    const view = () => [C.roundReport(b), C.commands(b, s)];
    const expected = view();
    const names = [];
    for (const key of ["jab", "slam", "gather", "recover", "rest", "sweep"]) {
      b.duel.move = key;
      if (!C.validPlan(b)) continue;
      names.push(C.intent(b).title);
      assert.deepEqual(view(), expected, id + ":" + key);
    }
    assert.deepEqual(C.techniques(id).map(skill => skill.name).sort(), names.sort());
  }
});

test("older guards select before input, adapt to a block and compare speed", () => {
  const s = W.fresh();
  s.equipped.weapon = "lid";
  const b = C.start("furnace", s);
  const twin = structuredClone(b);
  C.turn(b, s, "brace");
  C.turn(twin, s, "snap");
  assert.equal(b.duel.move, "jab");
  assert.equal(twin.duel.move, "rest");
  const fast = structuredClone(b);
  C.turn(b, s, "hit"); assert.match(b.turns[0].text, /^考勤丹炉先手/);
  s.equipped.feet = "shoes";
  C.turn(fast, s, "hit"); assert.match(fast.turns[0].text, /^灭霸先手/);
});

test("a defeat unlocks once, survives retry and reload, and stays in its own save", () => {
  let s = W.fresh();
  W.travel(s, "academy"); W.act(s, "fight"); W.fight(s, "hit");
  assert.deepEqual(W.resumeSave(structuredClone(s)).foeIntel, []);
  W.fight(s, "leave"); assert.deepEqual(s.foeIntel, []);
  W.act(s, "fight");
  for (let i = 0; i < 4; i++) W.fight(s, "hit");
  assert.equal(s.battle.outcome, "defeat"); assert.ok(s.battle.newIntel);
  s = W.resumeSave(structuredClone(s));
  W.fight(s, "retry");
  for (const move of ["snap","hit","hit","hit","hit","hit"]) W.fight(s, move);
  assert.equal(s.battle.outcome, "victory");
  assert.equal(s.battle.newIntel, undefined);
  assert.deepEqual(s.foeIntel, ["furnace"]);
  assert.deepEqual(W.fresh().foeIntel, []);
});

test("old records unlock proved encounters and exclude peaceful routes", () => {
  const s = W.fresh();
  delete s.foeIntel;
  s.cleared.sluice = true;
  s.inventory.buckle = 1;
  s.northCase = { verdict: "proof" };
  s.journal[0].text = "灭霸败给考勤丹炉，可以重整旗鼓或回地图。";
  W.resumeSave(s); W.resumeSave(s);
  assert.deepEqual([...s.foeIntel].sort(), ["furnace","sluice","thor"]);
});
