"use strict";

const CanalDepot = (() => {
  const title = "请证明你村还有下半身";
  const outlets = {
    pool: { name: "存水池", action: "divertPool", reading: "田沟露底，池尺却涨了三寸。池壁那排「代存」水痕已经叠到了房梁。" },
    paddy: { name: "田沟", action: "divertPaddy", reading: "池尺纹丝不动，试田里的秧叶却抬起了头。三寸水已经过了田头的红线。" },
  };
  function village(c) {
    const home = c.choice === "home";
    const released = ["won", "done"].includes(c.stage);
    if (home) return released ? "自家头茬秧已经挺直，邻田才刚漫过脚背，田头多了一行晚插的秧。" : "水只进了灭家的窄沟。自家秧苗展了叶，隔壁田里还立着干裂的泥壳。";
    return released ? "公渠两岸齐平了水线。第一轮干死的秧苗留着空穴，几户人家正沿同一条水沟补苗。" : "本轮闸口已闭。灭家的田和邻田一样干，灭建国蹲着把还能救的秧苗拢到阴处。";
  }
  function elder(c) {
    if (c.choice === "home") return "「咱家的秧站起来了。隔壁来借水，我扒开田埂，才发现那点水连一道埂都过不去。」";
    return ["won", "done"].includes(c.stage) ? "「头茬赶不上了。这回水过了三家的埂，谁也不用再来借桶。」" : "「晚一水，得补一茬秧。你去把那本账翻明白，别叫孩子们年年补。」";
  }
  function valid(s) {
    const c = s.depot, boss = s.battle?.id === "riverWarden";
    if (s.place === "depot" && !s.inventory.northRoster) return false;
    if (c === undefined) return !boss;
    if (!s.inventory.northRoster || !c || !["offer", "survey", "audit", "won", "done"].includes(c.stage) ||
        typeof c.gate !== "string" || !Object.hasOwn(outlets, c.gate) || !Array.isArray(c.marks) || new Set(c.marks).size !== c.marks.length ||
        !c.marks.every(x => typeof x === "string" && Object.hasOwn(outlets, x))) return false;
    if (c.stage === "offer" ? c.choice !== null || c.marks.length || c.gate !== "pool" : !["home", "all"].includes(c.choice)) return false;
    if (["audit", "won", "done"].includes(c.stage) && c.marks.length !== 2) return false;
    return !boss || (s.place === "depot" && (c.stage === "done" || c.stage === (s.battle.outcome === "victory" ? "won" : "audit")));
  }
  function orders(s, add, log, fight) {
    if (!s.inventory.northRoster) return;
    const c = s.depot;
    const write = text => log(s, text, "depot");
    if (s.place === "village" && c?.choice) {
      if (c.stage === "won") add("settleWater", "同灭建国沿田埂验水", "走到最后一户，记下这轮放水的结果。", () => {
        c.stage = "done";
        write(village(c) + "灭建国说：" + elder(c) + (c.choice === "all" ? "各户在同一张公水回执上摁了手印。" : "他把自家领过水的那张单子贴上公榜，让晚插秧的人家先领下一轮。"));
      });
      return;
    }
    if (s.place !== "depot") return;
    if (!c) {
      add("readOffer", "把催缴册夹页递进夜班窗口", "问清扣下的水记在谁名下。", () => {
        s.depot = { stage: "offer", choice: null, gate: "pool", marks: [] };
        write("小吏拿出半张回执，另一半压在茶壶底：「上半张是你家的人，下半张是你家的水。签字，赶得上这轮放水；要查全村的账，就把回执扣下。」墙上排班表只有三个格子，已经补过十二年的墨。");
      });
      return;
    }
    if (c.stage === "offer") {
      add("signHome", "签字，先放自家半丁水", "本轮只救灭家的田。签后仍能查公账。", () => {
        c.choice = "home"; c.stage = "survey";
        write("灭霸按下手印。小吏拔出最细的一块木闸，水只够过灭家那道埂。他把公账往回一抽，灭霸用手套压住了账角：「我签的是收水，没签下班。」");
      });
      add("holdVillage", "扣下回执，替全村查账", "本轮闸口会关闭，灭家和邻田都要晚一水。", () => {
        c.choice = "all"; c.stage = "survey";
        write("灭霸把回执折好揣进校服。放水的梆子响了三声，村渠一滴水也没领着。小吏递来两根水尺：「你说账不对，就自己走一趟。」");
      });
    }
    if (c.stage === "survey") {
      for (const [id, outlet] of Object.entries(outlets)) {
        if (c.gate !== id) add(outlet.action, "扳闸引向" + outlet.name, "去下游试水田看这股试水落在何处。", () => {
          c.gate = id; write("闸齿落下，试水转向" + outlet.name + "。下游两把尺已经插好。");
        });
      }
      if (!c.marks.includes(c.gate)) add("readStakes", "比对田尺与池尺", "将当前闸向的两处水痕拓在同一页上。", () => {
        c.marks.push(c.gate); write(outlets[c.gate].reading + "水痕已拓下。");
      });
      if (c.marks.length === 2) add("auditNight", "把两道水痕叠在夜班账上", "核对田里实到的水和柜上代存的水。", () => {
        c.stage = "audit";
        write("两次试水，账上都写「已到田」。灭霸将池尺拓痕压上去，小吏终于翻开副册：半丁水全进了「代班河伯交接备用池」。河伯从闸下探头：「我只替三天班。没人来接，水我也不敢交啊。」");
      });
    }
    if (c.stage === "audit" || c.stage === "done") add("duelWarden", c.stage === "done" ? "同河伯再演一次交闸" : "接河伯的三日交闸考",
      c.stage === "done" ? "重演交手，原来的水契继续生效。" : "河伯举链后可以打断泄洪。带裂纹炉盖也可接住洪头，再趁关闸反震。", fight);
  }
  function task(s, next) {
    const c = s.depot;
    const base = { id: "depot", title };
    if (c?.stage === "done") return { ...base, result: village(c) + (c.choice === "home" ? "灭家让出下一轮的先水。" : "全村共存一张公水回执。") };
    let action = "readOffer", place = "depot", note = "带夹页去北干渠总栈的夜班账房。";
    if (c?.stage === "offer") return { ...base, step: next("signHome", place), alternatives: [next("holdVillage", place)], note: "自家先领，或扣单查全村。两条路都能追查半丁水的去处。" };
    if (c?.stage === "survey") {
      if (!c.marks.includes(c.gate)) { action = "readStakes"; note = "去下游试水田，拓下当前闸向的水痕。"; }
      else if (c.marks.length < 2) {
        const other = outlets[c.gate === "pool" ? "paddy" : "pool"];
        action = other.action; note = "到分水闸切换闸向，再去试水田对照。";
      } else { action = "auditNight"; note = "两道水痕已齐，到夜班账房对账。"; }
    }
    if (c?.stage === "audit") { action = "duelWarden"; note = "到分水闸接河伯的交接考。"; }
    if (c?.stage === "won") { action = "settleWater"; place = "village"; note = "公渠已经放水。回灭家村和灭建国走到最后一块田。"; }
    return { ...base, step: next(action, place), note };
  }
  return { title, outlets, village, elder, valid, orders, task };
})();
if (typeof module !== "undefined" && module.exports) module.exports = CanalDepot;
