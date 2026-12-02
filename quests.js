"use strict";

// Goals use the same orders and calendar as the map, including NPC schedules and the ferry.
const Quests = ((world, water, rain) => {
  function nextAction(start, action, place, lastDay = Infinity) {
    const sites = place ? [place] : [start.place, ...Object.keys(world.places).filter(id => id !== start.place)];
    let first = null;
    for (const site of sites) {
      const visit = structuredClone(start);
      if (site !== start.place && !world.travel(visit, site)) continue;
      const arrival = visit.day;
      // The longest ordinary NPC route repeats every four days.
      while (visit.day <= Math.min(arrival + 4, lastDay) && (!first || visit.day < first.day)) {
        const order = world.orders(visit).find(o => o.id === action && !o.disabled);
        if (order) {
          first = { place: site, action, name: order.name, day: visit.day, arrival, visit };
          break;
        }
        world.act(visit, "wait");
      }
    }
    return first;
  }

  function waterTask(s) {
    const base = { id: "water", title: water.title };
    const notice = water.notice(s);
    if (s.waterCase.outcome) return { ...base, result: notice.status + "。" + water.endings[s.waterCase.outcome].terms };
    const last = s.waterCase.openedDay + water.term - 1;
    const routes = [];
    if (s.inventory.diagnosis || s.lesson) routes.push([
      ...(!s.inventory.diagnosis ? [["inspectGear"]] : []), ["signWarranty", "village"],
    ]);
    if (s.debt) routes.push([["signFranchise"]]);
    routes.push([
      ...(!s.inventory.measure && !s.inventory.notches ? [["takeMeasure", "village"]] : []),
      ...(!s.inventory.notches ? [["gaugeFlow", "canal"]] : []), ["signCommons", "village"],
    ]);
    const options = [];
    for (const route of routes) {
      let at = s, first = null;
      for (const [action, place] of route) {
        const step = nextAction(at, action, place, last);
        if (!step) { first = null; break; }
        first ??= step;
        at = structuredClone(step.visit);
        world.act(at, action);
      }
      if (first) options.push(first);
    }
    return { ...base, deadline: notice.date, step: options[0], alternatives: options.slice(1),
      note: options.length ? "递案当日定约。" : "按当前凭据和路程已赶不上递案。可歇脚或继续游历，落印后查看裁决。" };
  }

  function list(state) {
    const s = { ...state, battle: null };
    const tasks = [];
    const late = s.deed === "taken";
    if (late || s.deedLate) tasks.push({ id: "land", title: "灭家的田契", result: "第五日交割，买家接管。仍可向学宫申诉或向买家租田。" });
    const land = { id: late || s.deedLate ? "appeal" : "land", title: late || s.deedLate ? "交割后重议田契" : "灭家的田契" };
    if (["owned", "leased"].includes(s.deed)) tasks.push({ ...land, result: world.deeds[s.deed][1] });
    else {
      const inv = s.inventory;
      const step = !inv.witness ? nextAction(s, "witness") : !inv.record ? nextAction(s, "archive", "academy")
        : nextAction(s, "file", "academy") || (inv.herb ? nextAction(s, "sell", "town") : nextAction(s, "gather", "canal"));
      const alternatives = s.broker ? [nextAction(s, "favor")].filter(Boolean) : [];
      tasks.push({ ...land, step, alternatives, deadline: late ? "已交割 · 可补办" : "第 5 日清晨交割",
        note: late ? "学宫申诉需两份凭据和 2 灵石，或与买家订佃约。" : "收条和地册齐全即可当堂对证，问话、查档均不耗日。" });
    }
    if (s.waterCase) tasks.push(waterTask(s));
    const stage = rain.stage(s);
    if (stage) {
      const base = { id: "rain", title: rain.title };
      if (stage === "ferry" || stage === "granary") tasks.push({ ...base, result: rain.notice(s).text });
      else {
        const [action, place] = { ready: ["readRain", "village"], meeting: ["chooseLock", "village"],
          lock: ["rigGate", "canal"], bank: ["signalGate", "village"], seed: ["lashSeeds", "village"], loft: ["drySeeds", "town"] }[stage];
        const step = nextAction(s, action, place);
        if (stage === "meeting" && step) Object.assign(step, { action: "readRain", name: "回祠堂檐下商议" });
        tasks.push({ ...base, step, note: rain.notice(s).text });
      }
    }
    const chartStage = world.chart.stage(s);
    if (chartStage) {
      const chapter = { id: "chart", title: world.chart.title };
      if (world.chart.endings[chartStage]) tasks.push({ ...chapter, result: world.chart.endings[chartStage] });
      else {
        const [action, place, note] = {
          gate: ["traceGate", "canal", "渡索磨亮了闸石背面，去废渠闸口拓下石纹。"],
          loft: ["unfoldLoft", "town", "晒过谷的账簿还留在青瓦镇桥头阁楼，去看看夹页。"],
          archive: ["alignChart", "academy", "带凭证去学宫西厢，在旧渠图上认出七号渡口。"],
          choose: ["fileChart", "academy", "旧图已经校合。可以交图复勘，也可以留拓片追查北岸。"],
        }[chartStage];
        const step = nextAction(s, action, place);
        if (chartStage === "choose" && step) Object.assign(step, { action: "readChart", name: "决定旧图去向" });
        tasks.push({ ...chapter, step, note });
      }
    }
    const ferryStage = world.ferry.stage(s);
    if (ferryStage) {
      const chapter = { id: "ferry", title: world.ferry.title };
      if (ferryStage === "done") tasks.push({ ...chapter, result: world.ferry.ending });
      else {
        const viaBoat = Boolean(s.inventory.reviewReceipt);
        const [action, place, note] = {
          ready: ["briefFerry", "village", "回灭家村和灭建国看看下茬灵谷的水够不够。"],
          depart: [viaBoat ? "showFerryWrit" : "readFerryStones", "ferry", viaBoat ? "带复勘回执去雁回渡找船工。" : "照拓片找到雁回渡的踏脚石。"],
          bank: ["askWellGuard", "ferry", "请石狮勘验凭证，或到北岸勘井和它交手。"],
          admitted: ["examineNorthWell", "ferry", "石狮已让开井口，看看水到底往哪走。"],
        }[ferryStage];
        tasks.push({ ...chapter, step: nextAction(s, action, place), note });
      }
    }
    if (ferryStage === "done") {
      const chapter = { id: "northCase", title: world.north.title };
      const c = s.northCase;
      if (s.inventory.northRoster) tasks.push({ ...chapter, result: world.north.ending });
      else {
        const weight = c && world.north.weights.find(w => !c.lifted.includes(w.id));
        const [action, note] = !c ? ["readDemand", "循七号井的纤道去北岸渡务所，在公示栏找寄给灭家的黄单。"]
          : c.verdict ? ["turnRoster", "催缴单已截回。去渡务柜台翻看底册的下一页。"]
          : weight ? [weight.id, "到旧秤棚逐个取下砝码，看看空盘读数。也可直接去柜台质疑铜兽。"]
          : ["contestDemand", "带空秤验单去渡务柜台翻案。"];
        tasks.push({ ...chapter, step: nextAction(s, action, "northBank"), note,
          alternatives: c && !c.verdict ? [nextAction(s, "challengeScale", "northBank")].filter(Boolean) : [] });
      }
    }
    if (s.inventory.northRoster) tasks.push(world.depot.task(s, (action, place) => nextAction(s, action, place)));
    tasks.push({ id: "bank", title: "帮灭建国修田埂",
      ...(s.inventory.shoes ? { result: "田埂修好了，踩泥草鞋已收入背包，可穿在鞋子位。" }
        : { step: nextAction(s, "mendBank", "village"), note: "修田埂耗 1 日，报酬是身法 +120 的踩泥草鞋。" }) });
    tasks.push({ id: "sluice", title: "重开废渠",
      ...(s.cleared.sluice ? { result: "功德水表已停摆，获得手持法器分水令。" }
        : { step: nextAction(s, "fight", "canal"), note: "打赢功德水表可得分水令。交手不耗郡历。" }) });
    if (s.place === "academy" || s.alchemyStage) {
      const side = { id: "alchemy", title: world.alchemy.title };
      if (s.alchemyStage === "learned") tasks.push({ ...side, result: "已领回气丸丹方。可随时到学宫备用小炉炼丹。" });
      else tasks.push({ ...side, step: nextAction(s, s.alchemyStage ? "correctScale" : "inspectPills", "academy"),
        note: "学宫东厢的备用小炉旁，药童正对着一盘焦丹犯愁。" });
    }
    return tasks;
  }
  function tracked(tasks, id) {
    const active = tasks.filter(t => !t.result);
    return active.find(t => t.id === id) || active.find(t => t.id === "land")
      || active.find(t => t.id === "water") || active.find(t => t.id === "rain") || active.find(t => t.id === "chart")
      || active.find(t => t.id === "ferry") || active.find(t => t.id === "northCase") || active.find(t => t.id === "depot") || active[0];
  }
  function describe(step, s) {
    if (!step) return "";
    const when = step.day === s.day ? "今日" : "第 " + step.day + " 日";
    const wait = step.day - step.arrival;
    return when + " · " + world.places[step.place].name + " · " + step.name
      + (wait ? "（" + (step.place === s.place ? "原地" : "抵达后") + "等 " + wait + " 日）" : "");
  }
  return { list, tracked, describe };
})(typeof module !== "undefined" && module.exports ? require("./world.js") : World,
   typeof module !== "undefined" && module.exports ? require("./water-case.js") : WaterCase,
   typeof module !== "undefined" && module.exports ? require("./first-rain.js") : FirstRain);
if (typeof module !== "undefined" && module.exports) module.exports = Quests;
