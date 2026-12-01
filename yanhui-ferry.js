"use strict";

const YanhuiFerry = (() => {
  const title = "雁回渡 · 今日照常停航";
  const items = {
    ferryLog: ["渡簿抄页", "最后一笔封闸令有鉴河宗的印。船工的出勤簿随后就没再写过船客。"],
    ferryGauge: ["旧水尺拓印", "踏脚石下露出了水尺。它的位置与鉴河宗的水位记录差了整整两尺。"],
    dutyTag: ["旧班牌", "七号井石狮用了多年的班牌。正面刻着「第一日」，背面也刻着「第一日」。"],
  };
  const ending = "七号井的水沿石壁流向北边的干渠。钢铁侠认出井口刻度，说当年只约好开井三日。";
  function stage(s) {
    return s.inventory.reviewReceipt || s.inventory.borderCopy ? s.ferryChapter ?? "ready" : null;
  }
  function valid(s) {
    const current = stage(s);
    if (s.ferryChapter !== undefined && !["depart", "bank", "admitted", "done"].includes(current)) return false;
    if (s.place === "ferry" && (!current || current === "ready")) return false;
    const viaBoat = Boolean(s.inventory.reviewReceipt);
    const evidence = s.inventory[viaBoat ? "ferryLog" : "ferryGauge"];
    const other = s.inventory[viaBoat ? "ferryGauge" : "ferryLog"];
    const crossed = ["bank", "admitted", "done"].includes(current);
    if (s.battle?.id === "wellLion" && (s.place !== "ferry" || !crossed ||
        Boolean(s.inventory.dutyTag) !== (s.battle.outcome === "victory"))) return false;
    return !other && (crossed ? evidence === 1 : !evidence) &&
      (!s.inventory.dutyTag || (s.inventory.dutyTag === 1 && ["admitted", "done"].includes(current)));
  }
  function orders(s, add, log, startBattle) {
    const current = stage(s);
    if (s.place === "village" && current === "ready") {
      add("briefFerry", "和灭建国去田边量水", "沿田埂看看，下茬灵谷还有没有水。", () => {
        s.ferryChapter = "depart";
        log(s, "灭建国把竹尺插进渠底，连最低一道刻痕都没湿。「再这么下去，下茬播不了。」钢铁侠寄来的抄簿却写着「下游已放水」。灭建国把竹尺递给灭霸：「去看看上头的水。比这儿深，就问问他们，凭啥不往下放。」", "ferry");
      });
    }
    if (s.place !== "ferry") return;
    if (current === "depart") {
      if (s.inventory.reviewReceipt) {
        add("showFerryWrit", "出示回执，请船工渡河", "今日停航，但渡口照发全勤。", () => {
          s.ferryChapter = "bank";
          s.inventory.ferryLog = 1;
          log(s, "老船工先给空船点了名，才解绳送灭霸过河。「待会儿谁问，你就说我这几年一直在开船。鱼可以作证。」他交出一页渡簿，上面盖着鉴河宗的封闸印。", "ferry");
        });
      } else {
        add("readFerryStones", "照拓片踩石过河", "沿旧图标出的石路走，顺便看看水退到了哪儿。", () => {
          s.ferryChapter = "bank";
          s.inventory.ferryGauge = 1;
          log(s, "石头还在，水比旧图画的低了两尺。灭霸拓下露出来的水尺。船工在对岸喊：「踩石头的也算乘客！」灭霸回头时，他已经在簿上记了一笔「随船步行」。", "ferry");
        });
      }
    }
    if (current === "bank") {
      const viaBoat = Boolean(s.inventory.ferryLog);
      add("askWellGuard", viaBoat ? "请石狮核对封闸印" : "请石狮复测水位",
        "让守井的石狮亲自查一遍，就有机会进井。", () => {
          s.ferryChapter = "admitted";
          log(s, viaBoat ? "石狮认出封闸令上的印，抱着班牌查自己的签字去了。「排班的是上任值班员。上任也是我。你先进去，别妨碍我交接。」"
            : "石狮趴在井栏上比对水尺，越量越低。「少的两尺一定在别处值班。」它让开井口，蹲回去重新数。", "ferry");
        });
    }
    if (["bank", "admitted", "done"].includes(current) && !s.inventory.dutyTag) {
      add("challengeLion", "和七号井石狮交手", "可选首领。石狮举起班牌后，下一回合会盖下重印。", startBattle);
    }
    if (current === "admitted") {
      add("examineNorthWell", "探查七号井", "把竹尺伸到井口，看看水究竟往哪走。", () => {
        s.ferryChapter = "done";
        log(s, "水珠沿着井壁往上爬，汇进北去的干渠。灭霸把一片灵草叶贴上井沿，叶子竟跟着水往上走。回信传来时，钢铁侠只写了一行：「刻度是我画的。当年只说开三日。」", "ferry");
      });
    }
  }
  function win(s) {
    if (s.ferryChapter === "bank") s.ferryChapter = "admitted";
  }
  return { title, items, ending, stage, valid, orders, win };
})();

if (typeof module !== "undefined" && module.exports) module.exports = YanhuiFerry;
