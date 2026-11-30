"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const W = require("../world.js");
const Q = require("../quests.js");

const chapter = s => Q.list(s).find(q => q.id === "chart");
const reload = s => W.resumeSave(JSON.parse(JSON.stringify(s)));

for (const [rain, site, investigate, clue] of [
  ["ferry", "canal", "traceGate", "gatePrint"],
  ["granary", "town", "unfoldLoft", "loftSlip"],
]) {
  for (const [decision, evidence, other, outcome] of [
    ["fileChart", "reviewReceipt", "copyChart", "filed"],
    ["copyChart", "borderCopy", "fileChart", "copied"],
  ]) {
    test(rain + " save can finish the old chart as " + outcome, () => {
      let s = W.fresh();
      Object.assign(s, { firstRain: rain, day: 12, deed: "owned", waterCase: { openedDay: 4, outcome: "commons" } });
      s.cleared.sluice = true;
      s.trackedQuest = "rain";
      const old = structuredClone(s);
      s = reload(s);
      assert.ok(W.chart.valid(s));
      assert.equal(Q.tracked(Q.list(s), s.trackedQuest).id, "chart");
      assert.equal(chapter(s).step.action, investigate);
      assert.deepEqual(s, old);
      assert.equal(W.act(s, investigate), false);
      assert.ok(W.travel(s, site));
      const day = s.day;
      assert.ok(W.act(s, investigate));
      assert.equal(s.day, day);
      assert.equal(s.inventory[clue], 1);
      assert.equal(W.act(s, investigate), false);
      assert.equal(W.act(s, "alignChart"), false);
      s = reload(s);
      assert.equal(chapter(s).step.place, "academy");
      assert.ok(W.travel(s, "academy"));
      assert.equal(W.act(s, decision), false);
      assert.ok(W.act(s, "alignChart"));
      assert.equal(W.act(s, "alignChart"), false);
      s = reload(s);
      assert.ok(W.chart.valid(s));
      assert.equal(chapter(s).step.action, "readChart");
      assert.ok(W.act(s, decision));
      assert.equal(s.inventory.alignedChart, undefined);
      assert.equal(s.inventory[evidence], 1);
      assert.equal(s.day, day + 1);
      s = reload(s);
      assert.equal(W.act(s, other), false);
      assert.equal(W.act(s, decision), false);
      assert.ok(W.chart.valid(s));
      assert.equal(chapter(s).result, W.chart.endings[outcome]);
      assert.equal(s.firstRain, rain);
      assert.equal(s.waterCase.outcome, "commons");
      assert.match(W.describe(s, outcome === "filed" ? "village" : "canal"), outcome === "filed" ? /复勘告示/ : /雁回渡/);
    });
  }
}

test("the chart does not open before the rain resolves or accept mixed provenance", () => {
  const s = W.fresh();
  assert.equal(chapter(s), undefined);
  Object.assign(s, { firstRain: "loft", waterCase: { openedDay: 1, outcome: "franchise" }, place: "town" });
  assert.equal(chapter(s), undefined);
  assert.equal(W.act(s, "unfoldLoft"), false);
  assert.ok(W.act(s, "drySeeds"));
  assert.equal(chapter(s).step.action, "unfoldLoft");
  s.inventory.gatePrint = 1;
  assert.equal(W.chart.valid(s), false);
  delete s.inventory.gatePrint;
  s.inventory.reviewReceipt = 1;
  assert.equal(W.chart.valid(s), false);
});
