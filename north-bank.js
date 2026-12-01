"use strict";

const NorthBank = (() => {
  const title = "人在北岸，户口还在河里";
  const items = {
    emptyWeighing: ["空秤验单", "盘上无物，秤星停在六十斤。渡规一百二十斤折一丁，空秤便算半个人。"],
    northRoster: ["催缴册夹页", "第二页抄满了灭家村人的名字。交割处写着北干渠总栈，页角的水纹与七号井的刻度相同。"],
  };
  const weights = [
    { id: "liftIron", name: "铁砣", jin: 20 },
    { id: "liftCopper", name: "铜砣", jin: 10 },
    { id: "liftStone", name: "石砣", jin: 5 },
  ];
  const ending = "灭霸截回了寄往家里的催缴单。册子下一页全是灭家村人的名字，收款处都写着北干渠总栈。";
  function reading(c) {
    return weights.reduce((sum, w) => sum + (c.lifted.includes(w.id) ? 0 : w.jin), 60);
  }
  function valid(s) {
    const c = s.northCase;
    const beast = s.battle?.id === "scaleBeast";
    if (s.place === "northBank" && s.ferryChapter !== "done") return false;
    if (c === undefined) return !s.inventory.northRoster && !s.inventory.emptyWeighing && !beast;
    if (s.ferryChapter !== "done" || !c || !Array.isArray(c.lifted) ||
        c.lifted.length !== new Set(c.lifted).size || !c.lifted.every(id => weights.some(w => w.id === id)) ||
        ![null, "proof", "force"].includes(c.verdict)) return false;
    const weighed = c.lifted.length === weights.length;
    if ((s.inventory.emptyWeighing || 0) !== Number(weighed) || (c.verdict === "proof" && !weighed)) return false;
    if (s.inventory.northRoster && (s.inventory.northRoster !== 1 || !c.verdict)) return false;
    return !beast || (s.place === "northBank" && !s.inventory.northRoster &&
      (s.battle.outcome === "victory" ? c.verdict === "force" : c.verdict === null));
  }
  function orders(s, add, log, startBattle) {
    if (s.place !== "northBank" || s.ferryChapter !== "done") return;
    const c = s.northCase;
    if (!c) {
      add("readDemand", "揭开写着灭家村的黄单", "渡务所正把这批单据装上回村的信船。", () => {
        s.northCase = { lifted: [], verdict: null };
        const crossing = s.inventory.ferryGauge ? "灭霸看看自己的鞋：「我踩石头过的河。他们扣的是哪条船上的包？」" : "灭霸摸了摸一路背在肩上的包，又对了一眼渡簿。船上只记过他一个。";
        log(s, `黄单写着：「脚印已登北岸，行李仍在河中。灭家村欠半丁滞留费。」${crossing}落款是昨夜三更，旁边的停航告示却写着昨夜无船。船工拍拍邮袋：「等你来柜台签收，我才封袋。」`, "northBank");
      });
      return;
    }
    if (!c.verdict) {
      for (const weight of weights.filter(w => !c.lifted.includes(w.id))) {
        add(weight.id, `取下${weight.jin}斤${weight.name}`, "把砝码搁回架子，观察秤星。", () => {
          c.lifted.push(weight.id);
          if (c.lifted.length === weights.length) {
            s.inventory.emptyWeighing = 1;
            log(s, "最后一枚砣离盘，指针还压着六十斤。秤脚刻着「百二十斤折一丁」。灭霸把空盘和秤星拓在同一张纸上：「这半个人平时吃几碗饭？」空秤验单已收入背包。", "northBank");
          } else log(s, `灭霸把${weight.name}放回架上。秤杆轻轻一弹，停在${reading(c)}斤。`, "northBank");
        });
      }
      if (s.inventory.emptyWeighing) add("contestDemand", "用空秤验单翻案", "请柜员照验单复秤，把催缴单从信袋里取回。", () => {
        c.verdict = "proof";
        log(s, "柜员把自己的午饭放上秤，账上当场多出半个厨子。他默默取出灭家的黄单，盖了个「撤催」，把底册推到柜前。", "northBank");
      });
      add("challengeScale", "拦住信袋，质疑镇秤铜兽", "铜兽代柜员核账。可直接交手，撤回后仍能查秤。", startBattle);
    } else if (!s.inventory.northRoster) {
      add("turnRoster", "翻看催缴底册的下一页", "信船还没解缆。看看下一封信要寄到哪家。", () => {
        s.inventory.northRoster = 1;
        log(s, "第二页，灭建国。再往下翻，田头借过镰刀的、祠堂檐下递过沙袋的，一个都没少。每家都欠半丁，每笔都汇往北干渠总栈。灭霸抄下夹页，把自己的黄单折好：「这一船信先别发。我去问问，谁把一个村都落在河里了。」", "northBank");
      });
    }
  }
  return { title, items, weights, reading, valid, orders, ending };
})();
if (typeof module !== "undefined" && module.exports) module.exports = NorthBank;
