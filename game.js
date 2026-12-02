"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const slots = SaveSlots.create(() => localStorage);
  let state = World.fresh();
  let activeSlot = null;
  let menuPage = "home";
  let continueSlot = null;
  let opening = null;
  let resetTarget = null;
  let selected = state.place;
  let sceneOpen = false;
  let scenePoint = null;
  let routeQuest = null;
  let atlasReturn = null;
  let chartOpen = false;
  let stoveOpen = false;
  let legacyOpen = false;
  let wallTaps = 0;
  let story = null;
  let fieldReceipt = null;
  let panel = "";
  let bagCategory = "gear";
  let bagItem = null;
  let bagSlot = "";
  let lastSave = null;
  let saveMessage = "";
  let playback = null;
  let crossing = null;
  let trial = null;
  let trialMotion = null;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const fullAtlas = matchMedia("(min-width: 64rem) and (min-height: 34rem)");
  const compactStalls = matchMedia("(max-width: 48rem), (max-width: 63.999rem) and (orientation: landscape) and (max-height: 34rem)");
  const trialDialog = $("trial-dialog");
  const localScenes = {
    depot: {
      intro: "沿渠在夜班账房、分水闸与下游试水田之间走动。",
      points: {
        wheel: { name: "分水闸", emblem: "canal", x: 20, y: 53, actions: ["divertPool", "divertPaddy", "duelWarden"], lore: "两条槽共用一道闸。河伯的一杯冷茶搁在轮盘旁。" },
        office: { name: "夜班账房", emblem: "notice", x: 51, y: 48, actions: ["readOffer", "signHome", "holdVillage", "auditNight"], lore: "一盏夜灯挂在窗口。案上摊着正册，茶壶底下还垫着一张半截的单据。" },
        plots: { name: "下游试水田", emblem: "herbs", x: 77, y: 62, actions: ["readStakes"], lore: "一把水尺插在田头，另一把插在存水池边，两尺的红线原在同一高度。" },
      },
    },
    northBank: {
      intro: "沿北岸查公示、验旧秤，也可以直接到柜台讨回催缴单。",
      points: {
        notice: { name: "公示栏", emblem: "notice", x: 20, y: 53, actions: ["readDemand"], lore: "回村的催缴单压在红绳下。一张盖了昨夜的章，旁边却贴着昨夜的停航告示。" },
        scale: { name: "旧秤棚", emblem: "scale", x: 49, y: 60, actions: World.north.weights.map(w => w.id), lore: "秤杆下压着三枚砝码。逐个取下来，就能看见空盘究竟多重。" },
        counter: { name: "渡务柜台", emblem: "merchant", x: 79, y: 48, actions: ["contestDemand", "challengeScale", "turnRoster"], lore: "镇秤铜兽蹲在柜边，尾巴钩着信袋。旁边摊着一份催缴底册。" },
      },
    },
    ferry: {
      intro: "沿码头或踏脚石过河，去北岸看看七号井。",
      points: {
        landing: { name: "停航码头", emblem: "ferry", x: 22, y: 63, actions: ["showFerryWrit"],
          lore: "渡船系在桩上，船工坐在岸边给自己记全勤。", available: s => Boolean(s.inventory.reviewReceipt) },
        stones: { name: "踏脚石", emblem: "crossing", x: 49, y: 54, actions: ["readFerryStones"],
          lore: "河中央露着一排石头。几块石头脚边粘着新退下来的泥。", available: s => Boolean(s.inventory.borderCopy) },
        well: { name: "北岸勘井", emblem: "canal", x: 83, y: 43, actions: ["askWellGuard", "challengeLion", "examineNorthWell"],
          lore: "石狮抱着班牌守在井口，背后的干渠一路通进山里。", available: s => World.ferry.stage(s) !== "depart" },
      },
    },
    canal: {
      intro: "查看闸口、渠边药圃和试锤台。",
      points: {
        gate: { name: "闸口", emblem: "canal", x: 49, y: 45, actions: ["traceGate", "rigGate", "gaugeFlow", "inspectGear", "canalFind", "salvageGate"] },
        herbs: { name: "渠边药圃", emblem: "herbs", x: 18, y: 63, actions: ["gather", "flowPractice"],
          lore: "引气草贴着石垄长。拨开叶子，还能看见渠工留下的旧物。" },
        arena: { name: "试锤台", emblem: "arena", x: 80, y: 61, actions: ["spar"],
          lore: "托尔在石台上试锤。想切磋就上台，打完随时可以回渠边歇脚。" },
      },
    },
    town: {
      intro: "逛药摊、火箭摊位和桥头茶棚。",
      points: {
        pharmacy: { name: "药摊", emblem: "pharmacy", x: 19, y: 60, actions: ["sell", "buyPill"] },
        rocket: { name: "火箭摊位", emblem: "merchant", x: 49, y: 52,
          actions: ["broker", "pay", "favor", "repay", "talkRocket", "buyJacket", "cashSlip", "signFranchise"] },
        tea: { name: "桥头茶棚", emblem: "tea", x: 83, y: 61, actions: ["bridgeTea"] },
        loft: { name: "桥头阁楼", emblem: "academy", x: 36, y: 28, actions: ["unfoldLoft", "drySeeds"],
          available: s => ["loft", "granary"].includes(FirstRain.stage(s)),
          lore: "阁楼上还留着晒谷用的竹匾。学宫寄放的卷宗顺着木架一直排到屋脊。" },
      },
    },
  };
  function pointForAction(place, id) {
    if (!localScenes[place]) return null;
    if (place === "canal" && id === "fight") return state.waterCase?.outcome ? "arena" : "gate";
    return Object.keys(localScenes[place].points).find(point => localScenes[place].points[point].actions.includes(id));
  }

  const isCount = n => Number.isSafeInteger(n) && n >= 0;
  function validSave(s) {
    if (!s || ![1, 2, 3, 4, 5].includes(s.version) || !Object.hasOwn(World.places, s.place) || !Object.hasOwn(World.deeds, s.deed)) return false;
    if (![s.day, s.stones, s.xp].every(isCount) || s.day < 1 || !s.inventory || !s.cleared) return false;
    if (!["debt", "introduced", "lesson", "broker"].every(key => typeof s[key] === "boolean")) return false;
    if (s.version < 5 && typeof s.trained !== "boolean") return false;
    if (s.version === 5 && (typeof s.realm !== "string" || !Object.hasOwn(World.realmNames, s.realm) || typeof s.hideTips !== "boolean"
      || !Array.isArray(s.discoveries) || !s.discoveries.every(id => World.discoveryIds.includes(id)))) return false;
    if (!Object.entries(s.inventory).every(([id, n]) => Object.hasOwn(World.items, id) && isCount(n))) return false;
    if (s.foeIntel !== undefined && (!Array.isArray(s.foeIntel) || new Set(s.foeIntel).size !== s.foeIntel.length ||
        !s.foeIntel.every(id => typeof id === "string" && Object.hasOwn(Encounters.foes, id)))) return false;
    if (s.version >= 4) {
      if (!s.equipped || typeof s.equipped !== "object" || Array.isArray(s.equipped)
        || Object.keys(s.equipped).length !== Object.keys(Encounters.slots).length) return false;
      for (const slot of Object.keys(Encounters.slots)) {
        const id = s.equipped[slot];
        if (id !== null && (typeof id !== "string" || Encounters.gear[id]?.slot !== slot || !s.inventory[id])) return false;
      }
    } else if (s.equipped !== null && (typeof s.equipped !== "string" || !Object.hasOwn(Encounters.gear, s.equipped) || !s.inventory[s.equipped])) return false;
    if (!["furnace", "sluice"].every(key => typeof s.cleared[key] === "boolean")) return false;
    if (s.version >= 2 && !WaterCase.valid(s)) return false;
    if (!FirstRain.valid(s) || !CanalChart.valid(s) || !World.ferry.valid(s) || !World.alchemy.valid(s) || !World.north.valid(s) || !World.depot.valid(s)) return false;
    if (!Array.isArray(s.journal) || !s.journal.length || !s.journal.every(x => x && isCount(x.day) && typeof x.text === "string")) return false;
    const b = s.battle;
    if (b === null) return true;
    const fighter = s.version === 5 ? s : { trained: s.trained };
    const hero = s.version >= 3 ? Encounters.attributes(fighter, s.version === 3 ? Encounters.loadout(s.equipped) : s.equipped) : null;
    const maxHealthOK = hero ? b?.maxHealth === hero.maxHealth : [5, 7, 100, 140].includes(b?.maxHealth);
    const spiritLimits = s.version === 5 ? [hero.maxSpirit] : [2, 3];
    return b && Object.hasOwn(Encounters.foes, b.id) && [b.round, b.health, b.maxHealth, b.spirit, b.maxSpirit, b.armor].every(isCount)
      && (b.snapReadyAt === undefined || isCount(b.snapReadyAt))
      && [b.sweepNext, b.counterReady].every(flag => flag === undefined || typeof flag === "boolean")
      && Encounters.validPlan(b) && (![5, 7].includes(b.maxHealth) || !b.duel)
      && (b.thorReward === undefined || (b.thorReward === true && b.id === "thor" && b.outcome === "victory" && s.inventory.buckle > 0))
      && b.round > 0 && maxHealthOK && spiritLimits.includes(b.maxSpirit)
      && b.health <= b.maxHealth && b.spirit <= b.maxSpirit && b.armor <= Encounters.foes[b.id].armor / World.armorScale(s)
      && [null, "victory", "defeat"].includes(b.outcome) && Array.isArray(b.turns) && b.turns.length
      && b.turns.every(x => x && isCount(x.round) && typeof x.text === "string");
  }
  function parseSave(raw) {
    try {
      const data = JSON.parse(raw);
      return validSave(data) ? data : null;
    } catch { return null; }
  }
  function load(data, { raw, persistent }) {
    state = data ? World.resumeSave(data) : World.fresh();
    lastSave = raw;
    saveMessage = persistent ? `已存入槽位 ${activeSlot}` : "进度暂存在此标签页";
    selected = state.place;
    sceneOpen = Object.hasOwn(localScenes, state.place);
    scenePoint = null;
    routeQuest = null;
    atlasReturn = null;
    chartOpen = false;
    stove.leave();
    stoveOpen = false;
    legacyOpen = false;
    wallTaps = 0;
    story = null;
    fieldReceipt = null;
  }
  function save() {
    if (!activeSlot) return;
    // Until a fight is settled, the slot retains the last exploration snapshot.
    if (state.battle && !state.battle.outcome) {
      saveMessage = "战斗中 · 读档回到开战前";
      return;
    }
    const raw = JSON.stringify(state);
    const persistent = slots.write(activeSlot, raw);
    lastSave = raw;
    saveMessage = persistent ? `已存入槽位 ${activeSlot}` : "进度暂存在此标签页";
  }
  function checkForNewerSave() {
    if (!activeSlot) return false;
    const entry = slots.read(activeSlot);
    if (!entry.persistent || entry.raw === lastSave) return false;
    const data = parseSave(entry.raw);
    if (!data) {
      showMenu("slots", "当前槽位已在另一页清除或无法读取。请选择要继续的存档。");
      return true;
    }
    closeDialog("reset-dialog");
    closeDialog("trial-dialog");
    load(data, entry);
    render();
    if ($("ledger").open) renderLedger();
    announce("另一页已更新当前槽位，请按当前局势重新选择。");
    return true;
  }
  window.addEventListener("storage", event => {
    if (activeSlot && (event.key === SaveSlots.key(activeSlot) || event.key === null)) checkForNewerSave();
    else if (!activeSlot && !opening && (event.key === null || SaveSlots.ids.some(id => event.key === SaveSlots.key(id)))) renderMenu();
  });
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  const heroTemplate = $("hero-art");
  const wearsLegacyMask = () => state.equipped.head === "legacyMask";
  function heroImage(face, small = false) {
    return `art/characters/thanos-${small ? "avatar" : "portrait"}-${face}.webp`;
  }
  function mountHero(mount, small = false) {
    if (!mount.querySelector(".hero-portrait")) mount.append(heroTemplate.content.cloneNode(true));
    for (const photo of mount.querySelectorAll(".hero-photo")) {
      const source = heroImage(photo.dataset.face, small);
      const base = photo.firstElementChild;
      if (base.getAttribute("href") !== source) base.setAttribute("href", source);
      const mask = photo.querySelector(".worn-mask");
      if (wearsLegacyMask()) {
        if (!mask.hasAttribute("href")) mask.setAttribute("href", "art/items/worn-mask.webp");
      } else mask.removeAttribute("href");
    }
  }
  function loadArt(id) {
    const image = $(id);
    if (!image.hasAttribute("src")) image.src = image.dataset.src;
  }
  const warmImages = new Map();
  function warmArt(source) {
    if (warmImages.has(source)) return;
    const image = new Image();
    image.fetchPriority = "low";
    image.src = source;
    warmImages.set(source, image);
  }
  function thanosHearingReply() {
    if (state.inventory.diagnosis) return ["smug", "这回验单上有签名。谁要再收钱，先把制造人和赔款人请来。"];
    if (state.inventory.notches) return ["smug", "我把水量刻在斗上了。斗没学过算账，应该比水表靠谱。"];
    if (state.inventory.measure) return ["steady", "我去闸口放水。谁都别动桌上那把算盘，回来我要对数。"];
    if (state.debt) return ["hurt", "一株草还没还，人情已经长利息了。"];
    return ["steady", "账单给我看。河流了三十年，头回听说它也得交学费。"];
  }
  function announce(text) { $("update").textContent = text; }
  function actionButton(option, primary = false) {
    const btn = el("button", undefined, primary ? "command command-primary" : "command");
    btn.type = "button"; btn.dataset.action = option.id; btn.disabled = !!option.disabled;
    if (option.id === "advance") btn.setAttribute("aria-haspopup", "dialog");
    if (option.kind === "discovery") btn.classList.add("discovery-command");
    const name = option.kind === "discovery" ? "见闻 · " + option.name : option.name;
    btn.append(el("span", name, "command-name"), el("span", option.desc, "command-description"));
    return btn;
  }
  function renderTips() {
    const battle = state.battle;
    let field = "", duel = "";
    if (!state.hideTips) {
      if (battle?.duel && battle.round === 1 && !battle.outcome) {
        duel = "双方各自选招，先比优先度，再比身法。首战分出胜负后，郡中纪事会收录对手的情报。";
      } else if (!battle) {
        if (state.inventory.shoes && state.equipped.feet !== "shoes" && state.day <= 6) {
          field = "草鞋已入包。打开背包的「装备 → 鞋子」即可穿上。";
        } else if (state.day <= 2 && !state.inventory.witness) {
          field = "点「定位」找下一步。确认动身才会赶路。";
        }
      }
    }
    $("field-tip").hidden = !field;
    $("field-tip-copy").textContent = field;
    $("duel-tip").hidden = !duel;
    $("duel-tip-copy").textContent = duel;
  }
  function renderWaterCase(here) {
    const note = WaterCase.notice(state);
    const rain = FirstRain.notice(state);
    $("rain-notice").hidden = !rain;
    if (rain) {
      $("rain-status").textContent = rain.status;
      $("rain-copy").textContent = rain.text;
    }
    $("water-notice").hidden = !note || !!rain;
    if (note && !rain) {
      if (!$("hearing-art").hasAttribute("src")) $("hearing-art").src = "art/locations/water-hearing.webp";
      $("water-title").textContent = WaterCase.title;
      $("water-status").textContent = note.status;
      $("water-date").textContent = note.date;
      $("water-copy").textContent = note.text;
    }
    const voices = here ? WaterCase.statements(state, state.place) : [];
    $("water-voices").hidden = !voices.length;
    if (!voices.length) $("water-voices").open = false;
    $("voice-lines").replaceChildren(...voices.flatMap(([id, line]) => [el("dt", World.people[id].name), el("dd", line)]));
    if (voices.length) {
      const [mood, line] = thanosHearingReply();
      $("hearing-face").dataset.mood = mood;
      $("hearing-reply").textContent = line;
    }
  }
  function layoutTrail() {
    const line = $("route-trail");
    line.hidden = state.place === selected || !!state.battle;
    if (line.hidden || crossing) return;
    const from = World.places[state.place], to = World.places[selected];
    const map = $("atlas-map");
    const dx = map.clientWidth * (to.x - from.x) / 100, dy = map.clientHeight * (to.y - from.y) / 100;
    Object.assign(line.style, { left: from.x + "%", top: from.y + "%",
      width: Math.hypot(dx, dy) + "px", transform: `rotate(${Math.atan2(dy, dx)}rad)` });
  }
  new ResizeObserver(layoutTrail).observe($("atlas-map"));
  function renderFieldGauges(atPoint) {
    const c = state.depot;
    const plot = selected === "depot" && atPoint && scenePoint === "plots" && c?.stage === "survey";
    const village = selected === "village" && state.place === "village" && c?.choice;
    const figure = $("field-gauges");
    figure.hidden = !plot && !village;
    if (figure.hidden) return;
    const released = ["won", "done"].includes(c.stage);
    const rows = plot ? [["田沟", c.gate === "paddy" ? 3 : 0], ["存水池", c.gate === "pool" ? 3 : 0]]
      : [["灭家秧田", c.choice === "home" || released ? 3 : 0], ["邻田", released ? (c.choice === "home" ? 1 : 3) : 0]];
    $("gauge-caption").textContent = plot ? "试水双尺 · 已拓 " + c.marks.length + "/2" : "灭家村 · 田头水线";
    figure.querySelectorAll(".field-channel").forEach((node, i) => {
      const [name, level] = rows[i];
      node.toggleAttribute("data-wet", level > 0);
      node.style.setProperty("--water", level ? (12 + level * 15) + "%" : "0%");
      node.firstElementChild.textContent = name;
      node.lastElementChild.textContent = plot ? (level ? "涨三寸" : "未涨") : (level === 3 ? "水过田埂" : level ? "刚漫脚背" : "沟底见干");
    });
    if (plot) $("place-lore").textContent = World.depot.outlets[c.gate].reading;
  }
  function renderAtlas() {
    renderTips();
    for (const mount of $("atlas-view").querySelectorAll("[data-hero-art]")) mountHero(mount, true);
    if (state.inventory.gatePrint || state.inventory.loftSlip) {
      loadArt("chart-art");
      loadArt("archive-art");
    }
    const here = selected === state.place;
    const scene = here ? localScenes[selected] : null;
    const inScene = Boolean(scene && sceneOpen);
    const point = inScene && scene.points[scenePoint];
    const place = World.places[selected];
    const preview = here ? state : structuredClone(state);
    if (!here) World.travel(preview, selected);
    if (localScenes[selected]) loadArt(selected + "-art");
    if (selected === "village" && ["ready", "meeting"].includes(FirstRain.stage(preview))) loadArt("shelter-art");
    if (inScene && selected === "canal" && scenePoint === "arena") {
      for (const source of ["art/locations/sluice-trial-ground.webp", "art/locations/thor-inspection.webp", heroImage("stern"), heroImage("laugh")]) warmArt(source);
    }
    const visitDay = preview.day;
    const visitors = Object.entries(World.people).filter(([id]) => World.locationOf(id, visitDay, preview) === selected);
    $("day").textContent = `第 ${state.day} 日`;
    $("map-position").textContent = `灭霸在${World.places[state.place].name}`;
    const quest = Quests.tracked(Quests.list(state), state.trackedQuest);
    const target = quest?.step;
    $("well-current").hidden = !inScene || selected !== "ferry" || World.ferry.stage(state) !== "done";
    $("atlas-map").hidden = inScene;
    $("atlas-title").textContent = inScene ? place.name : "青瓦郡山河图";
    for (const id of Object.keys(localScenes)) {
      const visible = inScene && selected === id;
      $(id + "-scene").hidden = !visible;
      if (!visible) continue;
      const guidedPoint = target?.place === id && pointForAction(id, target.action);
      $(id + "-points").querySelectorAll("button").forEach(button => {
        const available = scene.points[button.dataset.point].available;
        button.hidden = Boolean(available && !available(state));
        button.toggleAttribute("data-quest", button.dataset.point === guidedPoint);
        button.setAttribute("aria-pressed", String(button.dataset.point === scenePoint));
      });
    }
    const origin = World.places[state.place];
    layoutTrail();
    $("traveler").style.left = origin.x + "%";
    $("traveler").style.top = origin.y + "%";
    const route = $("route-note");
    route.hidden = here;
    route.style.left = place.x + "%";
    route.style.top = place.y + "%";
    route.textContent = FirstRain.ferry(state, selected) ? "乘索 · 当日抵达" : `赶路 1 日 · 第 ${visitDay} 日抵达`;
    $("hud-realm").textContent = World.realm(state);
    const heroStats = Encounters.attributes(state);
    const nextRealm = World.breakthrough(state);
    $("hud-cultivation").textContent = `修为 ${state.xp}${nextRealm ? " / " + nextRealm.xp : ""}　灵石 ${state.stones}`;
    $("hud-gear").textContent = `装备 · ${Object.values(state.equipped).filter(Boolean).length} / 6`;
    $("hud-vitals").textContent = `体力上限 ${heroStats.maxHealth.toLocaleString("zh-CN")}　灵力上限 ${heroStats.maxSpirit}`;
    $("travel-hint").textContent = inScene ? "点场景标记查看行动" : FirstRain.ferry(state, "village") ? "点灭家村 · 乘索当日回村" : "点地名探路 · 赶路耗一日";
    document.querySelectorAll("[data-place]").forEach(pin => {
      const id = pin.dataset.place;
      pin.hidden = !World.placeAvailable(state, id);
      pin.toggleAttribute("data-quest", quest?.step?.place === id);
      pin.dataset.current = String(id === state.place);
      pin.setAttribute("aria-pressed", String(id === selected));
      pin.setAttribute("aria-label", `${World.places[id].name}${id === state.place ? "，灭霸当前所在" : "，查看行程"}`);
    });
    const [label, desc] = World.deeds[state.deed];
    $("world-premise").textContent = state.deed === "pending" ? "天门闭了三十年。仙盟重划灵脉，灭家的田要在第五日交割。" : "天门闭了三十年。学宫收着全郡的地册，青瓦河养着两岸的人家。";
    $("deed-state").textContent = state.deed === "pending" ? `距交割 ${World.boundary - state.day} 日` : label;
    $("deed-copy").textContent = desc;
    renderWaterCase(here);
    $("dispatch-text").textContent = quest?.title ?? "已结清 · 查看纪事";
    $("quest-deadline").textContent = quest?.deadline || "";
    const locate = $("quest-locate");
    locate.hidden = !quest;
    locate.disabled = !quest?.step;
    locate.textContent = quest?.step ? "定位 · " + Quests.describe(quest.step, state) : quest?.note || "";
    $("place-context").textContent = here ? "灭霸所在" : `行程预览 · 第 ${visitDay} 日抵达`;
    $("place-name").textContent = point?.name || place.name;
    $("place-vignette").hidden = inScene;
    $("place-vignette").dataset.site = selected;
    $("place-tag").textContent = point ? place.name : place.tag;
    const marketPoint = point && selected === "town" && scenePoint !== "loft" ? scenePoint : null;
    $("local-sheet").toggleAttribute("data-stall", Boolean(marketPoint));
    $("stall-close").hidden = !marketPoint;
    $("place-lore").hidden = Boolean(marketPoint);
    $("place-lore").textContent = selected === "ferry" && scenePoint === "well" && World.ferry.stage(state) === "done"
      ? World.ferry.ending : point?.lore || World.describe(preview, selected);
    renderFieldGauges(inScene);
    if (inScene && selected === "depot" && scenePoint === "wheel" && state.depot?.stage === "survey") {
      $("place-lore").textContent = "闸签指着" + World.depot.outlets[state.depot.gate].name + "。每拨一格，下游两把水尺就换一道水线。";
    }
    const weighing = inScene && selected === "northBank" && scenePoint === "scale" && state.northCase && !state.northCase.verdict;
    $("weighing-bench").hidden = !weighing;
    if (weighing) {
      const jin = World.north.reading(state.northCase);
      $("scale-reading").textContent = (jin === 60 ? "空盘　" : "秤星　") + jin + " 斤";
      $("weighing-bench").style.setProperty("--angle", (jin - 60) * 1.5 - 15 + "deg");
      $("scale-weights").replaceChildren(...World.north.weights.map(w => {
        const lifted = state.northCase.lifted.includes(w.id);
        const button = el("button", lifted ? "已取下" : w.jin + "斤", "scale-weight");
        button.type = "button"; button.dataset.action = w.id;
        button.disabled = lifted;
        button.setAttribute("aria-label", (lifted ? "已取下" : "取下") + w.jin + "斤" + w.name);
        button.prepend(el("span", w.name));
        return button;
      }));
    }
    if (inScene && selected === "northBank" && point) {
      if (!state.northCase && scenePoint !== "notice") $("place-lore").textContent += "先去公示栏看看那张寄到灭家的黄单。";
      if (state.northCase?.verdict && scenePoint === "scale") $("place-lore").textContent = "砝码已收入架中，空盘停在零星。柜员给老秤贴上了一张复验条。";
      if (state.inventory.northRoster && scenePoint === "counter") $("place-lore").textContent = World.north.ending;
    }
    const book = $("dispatch-book");
    book.hidden = !(inScene && selected === "northBank" && scenePoint === "counter" && state.northCase?.verdict);
    if (!book.hidden) {
      const turned = Boolean(state.inventory.northRoster);
      book.classList.toggle("turned", turned);
      $("dispatch-folio").textContent = turned ? "渡务底册　卷七 · 次页" : "渡务底册　卷七 · 首页";
      $("dispatch-heading").textContent = turned ? "同乡续单" : "半丁滞留费";
      $("dispatch-entries").textContent = turned ? "灭建国　南田九号　半丁\n喻桂枝　东田三号　半丁\n陆阿满　西埂六号　半丁" : "脚印　已登北岸\n行李　仍在河中\n应催　灭家村半丁";
      $("dispatch-seal").textContent = turned ? "交割　北干渠总栈" : "撤催　原单截回";
      book.querySelector("button").hidden = turned;
    }
    $("visitors").textContent = `${here ? "今日在场" : "抵达时在场"}　${visitors.map(([,p]) => p.name).join("、") || "暂无熟人"}`;
    const [latest, previous] = state.journal;
    const dispatch = previous?.kind === "water" && previous.day === latest.day ? " " + previous.text : "";
    $("latest").textContent = here ? latest.text + dispatch : "";
    const travelNotes = [FirstRain.ferry(state, selected) ? "乘渡索回村，当日抵达。" : `赶路 1 日，第 ${visitDay} 日抵达。`];
    if (preview.deed !== state.deed) travelNotes.push("抵达时灵田将完成交割。");
    if (preview.waterCase?.outcome !== state.waterCase?.outcome) travelNotes.push("抵达时水案已落印，火箭将按茬收水票。");
    let actions = here ? World.orders(state) : [
      { id: "travel", name: `动身去${place.name}`, desc: travelNotes.join("") },
      { id: "cancel", name: "留在原地", desc: `回到${World.places[state.place].name}，不耗时。` },
    ];
    if (here && selected === "village" && FirstRain.stage(state) === "meeting") {
      actions = [{ id: "readRain", name: "回祠堂檐下商议", desc: "和钢铁侠、灭建国决定先去哪边救急。" },
        ...actions.filter(order => !isRainChoice(order))];
    }
    if (here && selected === "academy" && CanalChart.stage(state) === "choose") {
      actions = [{ id: "readChart", name: "决定旧图去向", desc: "在西厢展开校合图，选择交图复勘或留拓片追查。" },
        ...actions.filter(a => a.id !== "fileChart" && a.id !== "copyChart")];
    }
    actions = renderMarket(marketPoint, actions);
    if (here && selected === "academy" && state.alchemyStage === "learned") {
      actions.unshift({ id: "openStove", name: state.brew ? "回备用小炉续炼" : "去备用小炉炼丹", desc: "回气丸丹方 · 每炉一株引气草。" });
    }
    if (point) {
      actions = actions.filter(action => pointForAction(selected, action.id) === scenePoint || action.id === "wait");
      actions.push({ id: "clearScenePoint", name: `查看${place.name}全部行动` });
    } else if (scene && !inScene) {
      actions.unshift({ id: "openLocalScene", name: `进入${place.name}场景`, desc: scene.intro });
    }
    const guided = target?.place === selected && (here && target.day === state.day
      ? actions.find(a => a.id === target.action && !a.disabled) : !here && actions.find(a => a.id === "travel"));
    const first = guided || actions.find(a => !a.disabled);
    if (guided) actions = [guided, ...actions.filter(a => a !== guided)];
    if (weighing) actions = actions.filter(a => !World.north.weights.some(w => w.id === a.id));
    if (!book.hidden) actions = actions.filter(a => a.id !== "turnRoster");
    const controls = actions.map(a => actionButton(a, a === first));
    $("local-actions").replaceChildren(...controls);
    if (here && fieldReceipt && !$("market-panel").querySelector(".field-receipt")) {
      const receipt = fieldReceiptNode();
      const action = controls.find(button => button.dataset.action === fieldReceipt.action);
      if (action) action.after(receipt);
      else $("local-actions").prepend(receipt);
    }
    $("identity").textContent = `灭霸　·　${World.realm(state)}　·　${state.stones} 灵石`;
    $("save-status").textContent = saveMessage;
  }
  function meter(stat, value, max) {
    $(stat + "-value").textContent = value.toLocaleString("zh-CN");
    $(stat + "-max").textContent = max.toLocaleString("zh-CN");
    $(stat + "-meter").firstElementChild.style.width = (100 * value / max) + "%";
  }
  function renderBattle() {
    renderTips();
    mountHero($("arena-art").querySelector(".hero-stage"));
    const b = state.battle, foe = Encounters.foes[b.id], info = Encounters.roundReport(b);
    const known = state.foeIntel?.includes(b.id);
    $("battle-intel").hidden = !known;
    $("battle-intel").textContent = b.newIntel ? "敌方情报已录入 · 查看" : "查看敌方情报";
    const won = b.outcome === "victory", lost = b.outcome === "defeat";
    $("battle-save-note").hidden = !!b.outcome;
    $("case-title").textContent = foe.caseTitle; $("case-premise").textContent = foe.intro;
    $("battle-realm").textContent = World.realm(state);
    $("arena-art").setAttribute("aria-label", `左侧是灭霸，右侧是${foe.title}。`);
    const arena = $("arena-art");
    arena.dataset.foe = b.id;
    arena.dataset.outcome = b.outcome || "";
    arena.toggleAttribute("data-charging", !b.outcome && !!info.charging);
    arena.toggleAttribute("data-resting", b.id === "thor" && !b.outcome && b.effect === "cool" && !info.charging);
    const mood = won || b.effect === "interrupt" ? "smug" : lost || b.effect === "penalty" ? "hurt" : "steady";
    $("arena-art").dataset.mood = mood;
    const remark = won ? "这回谁签字？我手腾不开。" : lost ? "先歇一会儿。别写我旷课。" :
      b.counterReady ? "打我盖上了。现在轮到我还盖。" :
      b.effect === "interrupt" ? "这一步先免了。你接着念。" :
      b.health <= b.maxHealth * .4 ? "等会儿，我领子都被你打歪了。" : "";
    $("battle-reply").textContent = remark ? `灭霸：「${remark}」` : "";
    $("enemy-name").textContent = foe.title;
    const returnTo = sceneOpen ? localScenes[state.place]?.points[scenePoint]?.name || World.places[state.place].name : "山河图";
    $("leave-battle").textContent = "← 回" + returnTo;
    $("enemy-meter-label").textContent = Encounters.meterName(b.id);
    $("furnace-art").hidden = b.id !== "furnace"; $("round-number").textContent = `第 ${b.round} 回合`;
    meter("armor", b.armor, foe.armor); meter("health", b.health, b.maxHealth);
    $("spirit-value").textContent = b.spirit; $("spirit-max").textContent = b.maxSpirit;
    $("announcement").dataset.tone = b.outcome || "neutral";
    $("announcement-label").textContent = won ? "胜利" : lost ? "战败" : info.label;
    $("announcement-title").textContent = won ? foe.victory : lost ? "灭霸先躺为敬" : info.title;
    $("announcement-description").textContent = won ? World.victoryReport(b.id, b.thorReward) : lost ? "可立即重试，或回到地图继续游历。" : info.hint;
    $("duel-details").hidden = !b.duel;
    if (b.duel) {
      const hero = Encounters.attributes(state);
      $("duel-attributes").textContent = `灭霸　攻击 ${hero.attack} · 防御 ${hero.defense} · 身法 ${hero.speed}\n` +
        (known ? `${foe.title}　攻击 ${foe.attack} · 防御 ${foe.defense} · 身法 ${foe.speed}` : "敌方属性待交手后收录。");
    }
    const latest = b.turns[0];
    $("duel-result").hidden = !b.duel || !latest.round;
    $("duel-result").textContent = b.duel && latest.round ? `第 ${latest.round} 回合　${latest.text}` : "";
    let options = Encounters.commands(b, state);
    if (lost) options = [{ id: "retry", name: "重试战斗", desc: "体力与灵力恢复，重新读招。" }];
    if (b.outcome) {
      let desc = "回去可在背包换装，再次挑战。";
      if (won && (foe.prize || b.thorReward)) desc = "掉落已收入背包，返回后可装备。";
      if (won && b.id === "scaleBeast") desc = "信袋还在柜前，去翻看催缴底册。";
      if (won && b.id === "riverWarden") desc = state.depot.stage === "won" ? "总栈开始放水，回灭家村验水结案。" : "交闸演练结束，回分水闸歇脚。";
      options.push({ id: "leave", name: "回到" + returnTo, desc });
    }
    $("commands").replaceChildren(...options.map((a,i) => {
      const button = actionButton(a, i === 0);
      if (a.priority !== undefined) button.prepend(el("span", `优先度 ${a.priority > 0 ? "+" : ""}${a.priority}`, "move-priority"));
      return button;
    }));
    $("history-list").replaceChildren(...b.turns.map(x => {
      const li = el("li"); li.append(el("strong", x.round ? `第 ${x.round} 回合` : "开战"), el("p", x.text)); return li;
    }));
  }
  function render() {
    cancelCrossing();
    stopPlayback();
    const sceneView = chartOpen || stoveOpen || legacyOpen || Boolean(story);
    $("game-binding").hidden = !activeSlot || sceneView;
    $("battle-view").hidden = !activeSlot || !state.battle;
    $("atlas-view").hidden = !activeSlot || !!state.battle || sceneView;
    $("legacy-view").hidden = !activeSlot || !legacyOpen;
    $("chart-view").hidden = !activeSlot || !chartOpen;
    $("stove-view").hidden = !activeSlot || !stoveOpen;
    $("story-view").hidden = !activeSlot || !story;
    if (!activeSlot || legacyOpen) return;
    if (stoveOpen) stove.render();
    else if (chartOpen) renderChart();
    else if (story) renderStory();
    else if (state.battle) renderBattle();
    else renderAtlas();
  }
  function cancelCrossing() {
    if (!crossing) return;
    crossing.cancel();
    crossing = null;
    document.body.removeAttribute("data-crossing");
  }
  // The action is saved before its visual transition. Loading another tab's
  // save cancels the animation and renders the authoritative state immediately.
  function transition(node, frames, duration, finish) {
    if (reducedMotion.matches || !node.getClientRects().length) { finish(); return; }
    const anim = node.animate(frames, { duration, easing: "ease-in-out", fill: "both" });
    crossing = anim;
    document.body.setAttribute("data-crossing", "");
    anim.onfinish = () => {
      if (crossing !== anim) return;
      cancelCrossing();
      if (!checkForNewerSave()) finish();
    };
  }
  function enterScene(node) {
    if (!reducedMotion.matches) node.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 170 });
  }
  function cutScene(swap, artwork, anchor) {
    if (reducedMotion.matches) { swap(); return; }
    const shade = $("scene-shade");
    for (const animation of shade.getAnimations()) animation.cancel();
    if (artwork) {
      const rect = artwork.getBoundingClientRect();
      const marker = anchor?.getBoundingClientRect();
      const origin = marker?.width ? `${marker.x + marker.width / 2 - rect.x}px ${marker.y + marker.height / 2 - rect.y}px` : "center";
      artwork.animate([{ scale: 1, transformOrigin: origin }, { scale: 1.085, transformOrigin: origin }], { duration: 175, easing: "ease-in" });
    }
    transition(shade, [{ opacity: 0 }, { opacity: 1 }], 175, () => {
      swap();
      if (!reducedMotion.matches) shade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 190, easing: "ease-out" });
    });
  }
  function rememberAtlas(action) {
    atlasReturn = { action, scroll: window.scrollY, sheet: $("local-sheet").scrollTop };
  }
  function restoreAtlas(action) {
    const previous = atlasReturn;
    atlasReturn = null;
    if (previous) {
      window.scrollTo(0, previous.scroll);
      $("local-sheet").scrollTop = previous.sheet;
    }
    focusAction("local-sheet", action || previous?.action, "place-name");
  }
  function focusAction(container, id, fallback) {
    const btn = [...$(container).querySelectorAll("button")].find(b => b.dataset.action === id && !b.disabled && b.getClientRects().length);
    (btn || $(fallback)).focus({ preventScroll: true });
  }
  const chartView = $("chart-view");
  const stove = StoveView.create(() => state, action => {
    if (!stoveOpen || crossing || checkForNewerSave() || !World.tendStove(state, action)) return false;
    save();
    return true;
  });
  function closeStove() {
    if (!stoveOpen || crossing || checkForNewerSave()) return;
    stove.leave();
    cutScene(() => { stoveOpen = false; render(); restoreAtlas("openStove"); });
  }
  $("stove-back").addEventListener("click", closeStove);
  const atlasMap = $("atlas-map");
  document.addEventListener("click", event => {
    if (!activeSlot || crossing || state.inventory.legacyMask || event.button !== 0 ||
        !atlasMap.contains(event.target) || event.target.closest("button") ||
        !atlasMap.getClientRects().length || document.querySelector("dialog[open]")) {
      wallTaps = 0;
      return;
    }
    const wall = $("atlas-inscription").getBoundingClientRect();
    if (event.clientX < wall.left || event.clientX > wall.right ||
        event.clientY < wall.top || event.clientY > wall.bottom) { wallTaps = 0; return; }
    if (++wallTaps < 5) return;
    wallTaps = 0;
    if (checkForNewerSave() || !World.receiveLegacy(state)) return;
    save();
    rememberAtlas();
    loadArt("legacy-art");
    cutScene(() => {
      legacyOpen = true;
      render();
      window.scrollTo(0, 0);
      $("legacy-title").focus({ preventScroll: true });
    }, atlasMap);
  }, true);
  function closeLegacy() {
    if (!legacyOpen || crossing || checkForNewerSave()) return;
    cutScene(() => {
      legacyOpen = false;
      render();
      restoreAtlas();
    });
  }
  $("legacy-close").addEventListener("click", closeLegacy);
  function openChart(action) {
    rememberAtlas(action);
    cutScene(() => {
      chartOpen = true;
      render();
      window.scrollTo(0, 0);
      $("chart-title").focus({ preventScroll: true });
    }, $("atlas-map"), $("atlas-map").querySelector('[data-place="academy"]'));
  }
  function closeChart() {
    if (!chartOpen || crossing || checkForNewerSave()) return;
    cutScene(() => {
      chartOpen = false;
      render();
      const stage = CanalChart.stage(state);
      restoreAtlas(stage === "archive" ? "alignChart" : stage === "choose" ? "readChart" : null);
    });
  }
  function renderChart() {
    const stage = CanalChart.stage(state);
    const searching = stage === "archive";
    const clue = state.inventory.gatePrint ? "gatePrint" : "loftSlip";
    const item = stage === "filed" ? "reviewReceipt" : stage === "copied" ? "borderCopy" : clue;
    $("chart-evidence").textContent = World.items[item][0];
    $("chart-clue").textContent = World.items[item][1];
    $("chart-feedback").textContent = searching ? "照凭证上的水势，在图里点出七号渡口。" :
      stage === "choose" ? CanalChart.finding : state.journal[0].text;
    for (const marker of chartView.querySelectorAll("[data-landmark]")) {
      const found = !searching && marker.dataset.landmark === "ford";
      marker.toggleAttribute("data-found", found);
      marker.hidden = !searching && !found;
      marker.disabled = !searching;
      if (marker.dataset.landmark === "ford") marker.firstElementChild.textContent = found ? "七号 · 雁回渡" : "沙洲浅滩";
    }
    const choices = stage === "choose" ? World.orders(state).filter(a => a.id === "fileChart" || a.id === "copyChart") : [];
    $("chart-choices").replaceChildren(...choices.map(a => actionButton(a)));
  }
  chartView.addEventListener("click", e => {
    const button = e.target.closest("button");
    if (!button || !chartOpen || crossing || checkForNewerSave()) return;
    if (button.id === "chart-close") { closeChart(); return; }
    const mark = button.dataset.landmark;
    if (mark && mark !== "ford") {
      $("chart-feedback").textContent = mark === "weir" ? "木闸横拦整条河。再往河岔找，看看哪里能踩石头过水。" : "桥东的船是从拱洞下穿过去的。夹在卷里的渡口没有桥，行人得自己试水深。";
      return;
    }
    if (!World.act(state, mark === "ford" ? "alignChart" : button.dataset.action)) return;
    save(); renderChart();
    $("chart-feedback").focus({ preventScroll: false });
  });
  const storyPortraits = {
    stark: "art/characters/stark-mj.webp",
    elder: "art/characters/elder-mj.webp",
  };
  const isRainChoice = order => order.id === "chooseLock" || order.id === "chooseSeed";
  function renderStory() {
    const line = story.lines[story.index];
    const hero = line.speaker === "thanos";
    const decision = story.index === story.lines.length - 1;
    const face = line.smile ? "laugh" : "stern";
    mountHero($("story-hero-photo"));
    $("story-hero-photo").dataset.mood = face === "laugh" ? "smug" : "steady";
    $("story-partner-photo").src = storyPortraits[line.partner];
    $("story-hero").dataset.speaking = String(hero);
    $("story-partner").dataset.speaking = String(!hero);
    $("story-partner-name").textContent = World.people[line.partner].name;
    $("story-speaker").textContent = hero ? "灭霸" : World.people[line.speaker].name;
    $("story-text").textContent = line.text;
    $("story-prev").hidden = story.index === 0;
    $("story-next").hidden = decision;
    $("story-choices").hidden = !decision;
  }
  function openShelter() {
    const preview = structuredClone(state);
    if (FirstRain.stage(preview) === "ready" && !World.act(preview, "readRain")) return;
    const choices = World.orders(preview).filter(isRainChoice);
    if (!choices.length) return;
    rememberAtlas("readRain");
    fieldReceipt = null;
    loadArt("shelter-art");
    warmArt(heroImage("stern"));
    for (const image of Object.values(storyPortraits)) warmArt(image);
    cutScene(() => {
      story = { lines: FirstRain.shelterLines(preview), index: 0 };
      $("story-choices").replaceChildren(...choices.map(choice => actionButton(choice)));
      render();
      window.scrollTo(0, 0);
      $("story-title").focus({ preventScroll: true });
    }, $("atlas-map"), $("atlas-map").querySelector('[data-place="village"]'));
  }
  function closeShelter() {
    if (!story || crossing || checkForNewerSave()) return;
    cutScene(() => {
      story = null;
      render();
      restoreAtlas();
      if (fieldReceipt) announce(fieldReceipt.text);
    });
  }
  $("story-next").addEventListener("click", () => {
    if (!story || crossing || story.index >= story.lines.length - 1) return;
    story.index++;
    renderStory();
    if (!$("story-choices").hidden) $("story-choices").firstElementChild.focus();
  });
  $("story-prev").addEventListener("click", () => {
    if (!story || crossing || story.index === 0) return;
    story.index--;
    renderStory();
    if ($("story-prev").hidden) $("story-next").focus();
  });
  $("story-close").addEventListener("click", closeShelter);
  $("story-choices").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || !story || crossing || $("story-choices").hidden || checkForNewerSave()) return;
    const next = structuredClone(state);
    if (FirstRain.stage(next) === "ready" && !World.act(next, "readRain")) return;
    if (!World.act(next, button.dataset.action)) return;
    const before = fieldSnapshot("readRain");
    state = next;
    save();
    recordFieldReceipt(before);
    closeShelter();
  });
  function selectPlace(id, questId = null) {
    if (crossing || !World.placeAvailable(state, id)) return;
    if (id !== selected) fieldReceipt = null;
    routeQuest = questId;
    selected = id; renderAtlas();
    $("local-sheet").scrollTop = 0;
    if (!reducedMotion.matches) $("local-sheet").animate([{ opacity: .72 }, { opacity: 1 }], { duration: 150 });
    if (matchMedia("(max-width: 48rem)").matches) {
      $("place-name").focus({ preventScroll: true });
      if ($("local-sheet").hasAttribute("data-stall")) $("town-scene").scrollIntoView({ block: "start" });
      else $("local-sheet").scrollIntoView({ block: "start" });
    }
    announce(`${World.places[id].name}。${$("place-context").textContent}。${$("visitors").textContent}`);
  }
  function showLocalScene(point = null) {
    const place = state.place;
    if (crossing || selected !== place || !localScenes[place]) return;
    const openingScene = $(place + "-scene").hidden;
    const wasStall = $("local-sheet").hasAttribute("data-stall");
    if (point !== scenePoint) fieldReceipt = null;
    sceneOpen = true;
    scenePoint = point;
    renderAtlas();
    $("local-sheet").scrollTop = 0;
    const stall = compactStalls.matches && $("local-sheet").hasAttribute("data-stall");
    if (openingScene) revealLocalScene();
    else if (stall && !wasStall && !reducedMotion.matches) {
      $("local-sheet").animate([{ opacity: .7, transform: "translateY(1.1rem)" }, { opacity: 1, transform: "none" }], { duration: 155, easing: "ease-out" });
    } else if (point) enterScene($("market-panel").hidden ? $("local-actions") : $("market-panel"));
    if (point && !fullAtlas.matches) {
      $("place-name").focus({ preventScroll: true });
      if (!stall) $("local-sheet").scrollIntoView({ block: "start" });
    }
    announce(point ? localScenes[place].points[point].name : `进入${World.places[place].name}。`);
  }
  function closeStall() {
    if (crossing || checkForNewerSave() || !$("local-sheet").hasAttribute("data-stall")) return;
    const marker = $("town-points").querySelector(`[data-point="${scenePoint}"]`);
    showLocalScene();
    marker?.focus({ preventScroll: true });
  }
  $("stall-close").addEventListener("click", closeStall);
  function revealLocalScene() {
    const place = state.place;
    const scene = $(place + "-scene");
    enterScene(scene);
    $(place + "-points").focus({ preventScroll: true });
    if (!fullAtlas.matches) scene.scrollIntoView({ block: "start" });
  }
  function placeMarker(board, key, id, name, emblem, x, y) {
    const pin = el("button", undefined, "pin");
    const icon = el("span", undefined, "pin-emblem");
    icon.setAttribute("aria-hidden", "true");
    pin.type = "button";
    pin.dataset[key] = id;
    pin.dataset.emblem = emblem;
    pin.style.left = x + "%";
    pin.style.top = y + "%";
    pin.append(icon, el("span", name, "pin-label"));
    $(board).append(pin);
    return pin;
  }
  for (const [id, place] of Object.entries(World.places)) {
    const pin = placeMarker("atlas-map", "place", id, place.name, id, place.x, place.y);
    pin.hidden = !World.placeAvailable(state, id);
    pin.addEventListener("click", () => selectPlace(id));
  }
  for (const [place, scene] of Object.entries(localScenes)) {
    for (const [id, point] of Object.entries(scene.points)) {
      const pin = placeMarker(place + "-points", "point", id, point.name, point.emblem, point.x, point.y);
      pin.addEventListener("click", () => { if (!checkForNewerSave()) showLocalScene(id); });
    }
    $(place + "-scene").querySelector(".scene-back").addEventListener("click", () => {
      if (crossing || checkForNewerSave()) return;
      sceneOpen = false;
      scenePoint = null;
      fieldReceipt = null;
      renderAtlas();
      $("local-sheet").scrollTop = 0;
      enterScene($("atlas-map"));
      $("atlas-map").querySelector(`[data-place="${place}"]`).focus({ preventScroll: true });
      announce("回到青瓦郡山河图。");
    });
  }
  const signed = value => value > 0 ? "+" + value : value < 0 ? "−" + Math.abs(value) : "0";
  function fieldSnapshot(action) {
    return { action, inventory: { ...state.inventory }, stones: state.stones, quests: Quests.list(state) };
  }
  function recordFieldReceipt(before) {
    const changes = [];
    const stones = state.stones - before.stones;
    if (stones) changes.push("灵石 " + signed(stones));
    for (const id of new Set([...Object.keys(before.inventory), ...Object.keys(state.inventory)])) {
      const count = (state.inventory[id] || 0) - (before.inventory[id] || 0);
      if (count) changes.push(World.items[id][0] + " " + signed(count));
    }
    const quests = Quests.list(state);
    const complete = quests.find(task => task.result && before.quests.some(old => old.id === task.id && !old.result));
    const matched = before.quests.find(task => !task.result &&
      (task.step?.action === before.action || task.alternatives?.some(step => step.action === before.action)));
    const next = matched && quests.find(task => task.id === matched.id)?.step;
    if (complete) changes.push(complete.title + "已完成");
    else if (next && (next.action !== matched.step?.action || next.place !== matched.step?.place)) {
      changes.push(`下一步 · ${World.places[next.place].name} · ${next.name}`);
    }
    fieldReceipt = changes.length ? { action: before.action, text: changes.join(" · ") } : null;
  }
  function fieldReceiptNode() {
    const receipt = el("p", fieldReceipt.text, "field-receipt");
    receipt.id = "field-receipt";
    receipt.tabIndex = -1;
    return receipt;
  }
  // Positions are percentages of the portrait, aligned to the seated figure.
  const trialPoints = [[50.5, 63], [50.5, 42], [50, 17.5], [43, 73]];
  const realmMilestones = [
    { id: "middle", point: [36, 9] },
    { id: "late", point: [60, 6] },
  ];
  const litRealmIndex = () => realmMilestones.findIndex(star => star.id === Encounters.realmId(state));
  function positionChartItem(node, [x, y]) {
    node.style.left = `${x}%`;
    node.style.top = `${y}%`;
  }
  function chartLine(from, to, lit) {
    const line = el("span", undefined, "chart-line");
    const dx = to[0] - from[0];
    const dy = (to[1] - from[1]) * 1.5;
    positionChartItem(line, from);
    line.style.width = `${Math.hypot(dx, dy)}%`;
    line.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    line.toggleAttribute("data-lit", lit);
    line.setAttribute("aria-hidden", "true");
    return line;
  }
  function realmStars(newRealm) {
    const unlocked = litRealmIndex();
    const stars = $("trial-stars");
    stars.replaceChildren();
    realmMilestones.forEach(({ id, point }, index) => {
      if (index > 0) stars.append(chartLine(realmMilestones[index - 1].point, point, index <= unlocked));
      const star = el("div", undefined, "trial-star");
      star.setAttribute("role", "listitem");
      star.setAttribute("aria-label", World.realmNames[id] + (index <= unlocked ? "，已点亮" : "，待点亮"));
      star.dataset.realm = id;
      star.toggleAttribute("data-lit", index <= unlocked);
      star.toggleAttribute("data-new", id === newRealm);
      positionChartItem(star, point);
      star.append(el("span", World.realmNames[id]));
      stars.append(star);
    });
  }
  function renderTrialRoute(attempt = trial, showCurrent = true) {
    const route = $("trial-route");
    const path = $("trial-path");
    const { gates } = attempt.route;
    path.replaceChildren();
    for (let index = 1; index < gates.length; index++) {
      path.append(chartLine(trialPoints[index - 1], trialPoints[index], index < attempt.index));
    }
    route.replaceChildren(...gates.map((gate, index) => {
      const current = showCurrent && index === attempt.index;
      const passed = index < attempt.index;
      const failed = current && attempt.outcome === "failed";
      const node = el("li", undefined, "trial-gate");
      if (current) node.setAttribute("aria-current", "step");
      node.toggleAttribute("data-passed", passed);
      node.toggleAttribute("data-failed", failed);
      node.append(el("strong", gate.name), el("span", signed(gate.wave)), el("small", `安全 ${gate.low}–${gate.high}`));
      const point = el("div", undefined, "trial-point");
      point.toggleAttribute("data-lit", passed);
      point.toggleAttribute("data-active", current);
      point.toggleAttribute("data-failed", failed);
      point.style.setProperty("--point-delay", `${index * 140}ms`);
      positionChartItem(point, trialPoints[index]);
      point.append(el("span", gate.name));
      path.append(point);
      return node;
    }));
  }
  function renderTrial() {
    const failed = trial.outcome === "failed";
    const gate = trial.route.gates[trial.index];
    const [x, y] = trialPoints[trial.index];
    trialDialog.dataset.phase = failed ? "failed" : "play";
    renderTrialRoute();
    $("trial-canvas").style.setProperty("--point-x", `${x}%`);
    $("trial-canvas").style.setProperty("--point-y", `${y}%`);
    $("trial-wave").replaceChildren(
      el("span", `${gate.name} · 气息 ${signed(gate.wave)}`),
      el("span", `安全 ${gate.low}–${gate.high}`)
    );
    $("trial-qi").textContent = `灵气 ${trial.qi}`;
    const meter = $("trial-meter").style;
    meter.setProperty("--qi", `${Math.max(0, Math.min(10, trial.qi)) * 10}%`);
    meter.setProperty("--low", `${gate.low * 10}%`);
    meter.setProperty("--span", `${(gate.high - gate.low) * 10}%`);
    $("trial-status").textContent = failed
      ? `灵气 ${trial.qi} 超出 ${gate.low}–${gate.high}，本次不扣材料。`
      : `第 ${trial.index + 1} / ${trial.route.gates.length} 关`;
    $("trial-retry").hidden = !failed;
    $("trial-actions").hidden = failed;
    $("trial-fan-link").hidden = failed;
    for (const button of $("trial-actions").children) {
      const id = button.dataset.technique;
      const remaining = trial.remaining[id];
      button.disabled = remaining === 0;
      button.lastElementChild.textContent = signed(CultivationTrial.techniques[id].change)
        + (remaining === undefined ? "" : remaining ? " · 剩 1 次" : " · 已用完");
    }
  }
  function canStartTrial() {
    return World.orders(state).some(order => order.id === "advance" && !order.disabled);
  }
  function showTrialDialog() {
    trialDialog.toggleAttribute("data-masked", wearsLegacyMask());
    if (!trialDialog.open) trialDialog.showModal();
    trialDialog.scrollTop = 0;
    $("trial-title").focus({ preventScroll: true });
  }
  function stopTrialMotion() {
    trialMotion?.cancel();
    trialMotion = null;
  }
  function openCultivationOverview() {
    stopTrialMotion();
    trial = null;
    const next = World.breakthrough(state);
    const ready = canStartTrial();
    const herbs = state.inventory.herb || 0;
    const preview = CultivationTrial.start(next?.target ?? "late");
    if (!next) preview.index = preview.route.gates.length;
    trialDialog.dataset.phase = "overview";
    $("trial-title").textContent = "修为星图";
    $("trial-close").textContent = "返回人物";
    $("trial-current-realm").textContent = World.realm(state);
    const progress = [["修为", next ? `${state.xp} / ${next.xp}` : state.xp]];
    if (next) progress.push(["引气草", `${herbs} / ${next.herbs}`]);
    $("trial-progress").replaceChildren(...progress.map(([label, value]) => {
      const pair = el("div");
      pair.append(el("dt", label), el("dd", value));
      return pair;
    }));
    let note = "已达本版最高境界。";
    if (next) {
      if (state.battle) note = `下一境界为${next.name}，回到山河图后可尝试突破。`;
      else if (ready) note = `可冲击${next.name}。通关后扣除修为和引气草。`;
      else note = `攒齐上方的修为和引气草后，可冲击${next.name}。`;
    }
    $("trial-overview-note").textContent = note;
    $("trial-enter").hidden = !ready;
    $("trial-overview").hidden = false;
    $("trial-play").hidden = true;
    $("trial-after").hidden = true;
    $("trial-reading").hidden = true;
    $("trial-actions").hidden = true;
    $("trial-fan-link").hidden = true;
    realmStars();
    renderTrialRoute(preview, false);
    showTrialDialog();
  }
  function openTrial() {
    const next = World.breakthrough(state);
    if (!next || !canStartTrial()) return;
    stopTrialMotion();
    trial = CultivationTrial.start(next.target);
    $("trial-title").textContent = `冲击${next.name}`;
    $("trial-close").textContent = "退出修炼";
    $("trial-rules").textContent = "气息和招式都计入当前灵气。点穴位旁的招式，将灵气调进安全范围。"
      + (trial.route.limited ? "聚气和散气各能用一次，平息不限。" : "");
    $("trial-overview").hidden = true;
    $("trial-play").hidden = false;
    $("trial-reading").hidden = false;
    $("trial-after").hidden = true;
    realmStars();
    renderTrial();
    showTrialDialog();
  }
  function revealTrialResult() {
    if (!trialDialog.open || trialDialog.dataset.phase !== "reveal") return;
    stopTrialMotion();
    trialDialog.dataset.phase = "result";
    $("trial-title").textContent = "突破成功";
    realmStars(Encounters.realmId(state));
    $("trial-reveal").hidden = true;
    $("trial-result").hidden = false;
    $("trial-finish").textContent = $("ledger").open ? "返回人物" : "返回山河图";
    $("trial-realm").focus();
  }
  function settleTrial() {
    const before = Encounters.attributes(state);
    if (!World.act(state, "advance")) { trialDialog.close(); return; }
    selected = state.place;
    save();
    render();
    const after = Encounters.attributes(state);
    const name = World.realm(state);
    $("trial-realm").textContent = name;
    $("trial-gains").replaceChildren(...[["maxHealth", "体力上限"], ["maxSpirit", "灵力上限"], ["attack", "攻击"]].map(([key, label]) => {
      const pair = el("div");
      pair.append(el("dt", label), el("dd", `${before[key].toLocaleString("zh-CN")} → ${after[key].toLocaleString("zh-CN")}`));
      return pair;
    }));
    announce(state.journal[0].text);
    renderTrialRoute();
    $("trial-play").hidden = true;
    $("trial-reading").hidden = true;
    $("trial-actions").hidden = true;
    $("trial-fan-link").hidden = true;
    $("trial-after").hidden = false;
    $("trial-reveal").hidden = false;
    $("trial-result").hidden = true;
    $("trial-finish").textContent = "跳过动画";
    trialDialog.dataset.phase = "reveal";
    if (reducedMotion.matches) { revealTrialResult(); return; }
    $("trial-finish").focus({ preventScroll: true });
    const target = realmMilestones.find(star => star.id === Encounters.realmId(state));
    const route = [...trialPoints.slice(0, trial.route.gates.length), trialPoints[0], target.point];
    trialMotion = $("trial-spark").animate(route.map(([x, y], index) => ({
      left: `${x}%`,
      top: `${y}%`,
      transform: `translate(-50%, -50%) scale(${index === route.length - 1 ? 2.2 : 1})`,
    })), { duration: 1560, easing: "ease-in-out" });
    trialMotion.onfinish = revealTrialResult;
  }
  $("trial-actions").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || !trialDialog.open || !trial || checkForNewerSave() || !CultivationTrial.step(trial, button.dataset.technique)) return;
    if (trial.outcome === "passed") { settleTrial(); return; }
    renderTrial();
    if (trial.outcome === "failed") $("trial-retry").focus();
    else if (button.disabled) $("trial-actions").querySelector('[data-technique="steady"]').focus({ preventScroll: true });
  });
  $("trial-enter").addEventListener("click", () => {
    if (trialDialog.open && trialDialog.dataset.phase === "overview" && !checkForNewerSave()) openTrial();
  });
  $("trial-retry").addEventListener("click", () => { if (!checkForNewerSave()) openTrial(); });
  $("trial-close").addEventListener("click", () => trialDialog.close());
  trialDialog.addEventListener("keydown", event => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || !["1", "2", "3"].includes(event.key)) return;
    if (!$("trial-actions").hidden) {
      event.preventDefault();
      $("trial-actions").children[Number(event.key) - 1].click();
    }
  });
  $("trial-finish").addEventListener("click", () => {
    if (trialDialog.dataset.phase === "reveal") revealTrialResult();
    else trialDialog.close();
  });
  trialDialog.addEventListener("close", () => {
    if (trialDialog.open) return;
    stopTrialMotion();
    if (trial?.outcome === "passed" && activeSlot) {
      if ($("ledger").open) {
        renderLedger();
        $("dossier-cultivation")?.focus({ preventScroll: true });
      } else $("latest").focus({ preventScroll: true });
    }
    trial = null;
    delete trialDialog.dataset.phase;
  });
  $("local-sheet").addEventListener("click", e => {
    const button = e.target.closest("button[data-action]");
    if (!button || button.disabled || crossing || checkForNewerSave()) return;
    const id = button.dataset.action;
    if (id === "readRain") { openShelter(); return; }
    if (id === "openStove") {
      rememberAtlas(id);
      cutScene(() => { stoveOpen = true; render(); window.scrollTo(0, 0); $("stove-title").focus(); });
      return;
    }
    if (id === "alignChart" || id === "readChart") { openChart(id); return; }
    if (id === "advance") { openTrial(); return; }
    if (id === "cancel") { selectPlace(state.place); return; }
    if (id === "openLocalScene" || id === "clearScenePoint") {
      showLocalScene();
      if (id === "clearScenePoint") {
        if (state.place === "town" && !fullAtlas.matches) revealLocalScene();
        else $("place-name").focus({ preventScroll: true });
      }
      return;
    }
    if (id === "marketBag") { openLedger("bag", "gear", "body"); return; }
    const before = state.deed;
    const origin = World.places[state.place];
    const previous = id === "travel" ? null : fieldSnapshot(id);
    if (!(id === "travel" ? World.travel(state, selected) : World.act(state, id))) return;
    fieldReceipt = null;
    if (previous && !state.battle) recordFieldReceipt(previous);
    if (state.battle) rememberAtlas(id);
    selected = state.place; save();
    function arrive() {
      let arrivalStep;
      if (id === "travel") {
        sceneOpen = Object.hasOwn(localScenes, state.place);
        if (routeQuest) {
          const task = Quests.tracked(Quests.list(state), state.trackedQuest);
          if (task?.id === routeQuest && task.step?.place === state.place) arrivalStep = task.step;
        }
        scenePoint = arrivalStep ? pointForAction(state.place, arrivalStep.action) : null;
        routeQuest = null;
      }
      render();
      if (state.battle) {
        window.scrollTo(0, 0);
        $("battle-history").open = false;
        $("case-title").focus({ preventScroll: true });
        announce($("case-premise").textContent);
        return;
      }
      if (before === "pending" && state.deed === "taken") $("latest").textContent += " 第五天已交割，买家接管了灭家的田。";
      if (id === "travel") $("local-sheet").scrollTop = 0;
      announce(fieldReceipt?.text || $("latest").textContent);
      if (arrivalStep) {
        const action = arrivalStep.day > state.day ? "wait" : arrivalStep.action;
        if (compactStalls.matches && $("local-sheet").hasAttribute("data-stall")) $("town-scene").scrollIntoView({ block: "start" });
        focusAction("local-sheet", action, "place-name");
        document.activeElement.scrollIntoView({ block: "nearest" });
        announce(`抵达${World.places[state.place].name}。${Quests.describe(arrivalStep, state)}。`);
        return;
      }
      if (id === "travel" && sceneOpen) { revealLocalScene(); return; }
      enterScene($("latest"));
      if (!$("weighing-bench").hidden && World.north.weights.some(w => w.id === id)) {
        ($("scale-weights").querySelector("button:not(:disabled)") || $("latest")).focus({ preventScroll: true });
        return;
      }
      focusAction("local-sheet", id === "buyJacket" && scenePoint === "rocket" ? "marketBag" : id, fieldReceipt ? "field-receipt" : "latest");
    }
    if (id === "travel") {
      const marker = $("traveler"), dest = World.places[selected];
      const map = $("atlas-map");
      const x = (dest.x - origin.x) * map.clientWidth / 100, y = (dest.y - origin.y) * map.clientHeight / 100;
      transition(marker, [{ translate: "0px 0px" }, { translate: `${x}px ${y}px` }], 320, arrive);
    } else if (state.battle) {
      const artwork = $("atlas-view").querySelector(".atlas-figure");
      const point = pointForAction(state.place, id);
      const anchor = sceneOpen && point ? $(state.place + "-points").querySelector(`[data-point="${point}"]`) : $("atlas-map").querySelector(`[data-place="${state.place}"]`);
      cutScene(arrive, artwork, anchor);
    }
    else arrive();
  });
  function clearMotion() {
    const arena = $("arena-art");
    delete arena.dataset.gesture;
    delete arena.dataset.impact;
    $("battle-impact").textContent = "";
  }
  function stopPlayback() {
    if (!playback) return;
    clearTimeout(playback.timer);
    playback = null;
    $("battle").removeAttribute("data-playing");
    $("skip-battle").hidden = true;
    clearMotion();
  }
  function finishBattleAction(id) {
    const active = document.activeElement;
    const restoreFocus = !document.querySelector("dialog[open]")
      && (!playback || active === document.body || active === $("skip-battle") || $("commands").contains(active));
    render();
    if (state.battle) {
      announce(`${state.battle.turns[0].text} ${$("announcement-title").textContent}。`);
      const choice = $("commands").querySelector("button:not(:disabled)");
      const same = [...$("commands").children].find(b => b.dataset.action === id && !b.disabled);
      if (restoreFocus) (same || choice)?.focus({ preventScroll: true });
    } else { restoreAtlas(); announce(state.journal[0].text); }
  }
  function finishPlayback() {
    if (playback && !checkForNewerSave()) finishBattleAction(playback.id);
  }
  function playRound(id, motions) {
    const arena = $("arena-art");
    const b = state.battle;
    let next = 0;
    playback = { id, timer: null };
    $("battle").setAttribute("data-playing", "");
    $("skip-battle").hidden = false;
    for (const button of $("commands").children) button.setAttribute("aria-disabled", "true");
    $("announcement-label").textContent = "交手中";
    $("announcement").dataset.tone = "neutral";

    function step() {
      clearMotion();
      const motion = motions[next++];
      if (!motion) { finishPlayback(); return; }
      const { side, cue, text, impact } = motion;
      // Reset the CSS animation even when consecutive steps use the same cue.
      void arena.offsetWidth;
      arena.dataset.gesture = cue;
      if (cue === "charge") arena.setAttribute("data-charging", "");
      if (["thunder", "flood", "blocked", "interrupted", "cool"].includes(cue)) arena.removeAttribute("data-charging");
      if (side === "foe") arena.toggleAttribute("data-resting", cue === "cool");
      $("announcement-title").textContent = side === "hero" ? "灭霸行动" : `${Encounters.foes[b.id].title}行动`;
      $("announcement-description").textContent = text;
      playback.timer = setTimeout(() => {
        if (cue === "tide" || cue === "pill") $("spirit-value").textContent = b.spirit;
        BattleAudio.play(BattleAudio.cueOf(motion));
        if (impact) {
          meter(impact.stat, impact.value, impact.stat === "health" ? b.maxHealth : Encounters.foes[b.id].armor);
          arena.dataset.impact = impact.amount ? impact.stat : "blocked";
          $("battle-impact").textContent = impact.amount ? `−${impact.amount.toLocaleString("zh-CN")}` : "挡住";
        } else if (cue === "blocked") {
          arena.dataset.impact = "blocked";
          $("battle-impact").textContent = "格挡";
        }
        const hold = b.id === "thor" && ["charge", "thunder", "cool"].includes(cue) ? 345 : 215;
        playback.timer = setTimeout(step, hold);
      }, 105);
    }
    step();
  }
  function battleAction(id) {
    if (crossing || checkForNewerSave() || (playback && id !== "leave")) return;
    const motions = [];
    if (!World.fight(state, id, motions)) return;
    save();
    if (id === "leave") {
      stopPlayback();
      cutScene(() => finishBattleAction(id), $("arena-art"));
    } else {
      if (motions.length) {
        BattleAudio.unlock();
        if (!reducedMotion.matches) { playRound(id, motions); return; }
        const cue = motions.map(BattleAudio.cueOf).filter(Boolean).at(-1);
        BattleAudio.play(cue);
      }
      finishBattleAction(id);
    }
  }
  function updateSoundToggles() {
    for (const button of document.querySelectorAll(".sound-toggle")) {
      button.setAttribute("aria-pressed", String(BattleAudio.enabled));
      button.textContent = BattleAudio.enabled ? "音效 开" : "音效 关";
    }
  }
  for (const button of document.querySelectorAll(".sound-toggle")) {
    button.addEventListener("click", () => { BattleAudio.toggle(); updateSoundToggles(); });
  }
  updateSoundToggles();
  $("commands").addEventListener("click", e => { const btn = e.target.closest("button"); if (btn) battleAction(btn.dataset.action); });
  $("leave-battle").addEventListener("click", () => battleAction("leave"));
  $("skip-battle").addEventListener("click", finishPlayback);
  reducedMotion.addEventListener("change", event => {
    if (event.matches) { crossing?.finish(); finishPlayback(); revealTrialResult(); }
  });

  function entry(title, note) {
    const li = el("li"); li.append(el("strong", title), el("small", note)); return li;
  }
  function ledgerButton(id, name, className = "text-button") {
    const button = el("button", name, className);
    button.type = "button";
    button.id = id;
    return button;
  }
  const bagCategories = {
    gear: { name: "装备", ids: Object.keys(Encounters.gear) },
    material: { name: "材料", ids: ["herb"] },
    consumable: { name: "丹药", ids: ["pill"] },
    evidence: { name: "凭证", ids: ["witness", "record", ...Object.keys(WaterCase.items), ...Object.keys(CanalChart.items), ...Object.keys(World.north.items), "ferryLog", "ferryGauge", "returnSlip", "pillRecipe"] },
  };
  const panelTitles = { character: "人物", bag: "背包", journal: "郡中纪事", intel: "敌方情报" };
  const artifactName = id => id ? World.items[id][0] : "未装备";
  // Cells are in reading order in the 3 × 3 equipment atlas.
  const equipmentArt = ["shoes", "jacket", "trousers", "cap", "tallyBand", "buckle", "reedBell", "lid", "seal"];
  const canalEquipmentArt = ["sluiceLeggings", "waterBracelet"];
  const gearStats = [["maxHealth", "体力上限"], ["attack", "攻击"], ["defense", "防御"], ["speed", "身法"]];
  function qualityMark(id) {
    const { quality } = Encounters.gear[id];
    const mark = el("span", Encounters.qualities[quality], "equipment-quality");
    mark.dataset.quality = quality;
    return mark;
  }
  function itemArt(id) {
    const art = el("span", undefined, "item-art");
    const cell = equipmentArt.indexOf(id);
    const canalCell = canalEquipmentArt.indexOf(id);
    art.setAttribute("aria-hidden", "true");
    if (id === "legacyMask") art.dataset.sheet = "mask";
    else if (id === "dutyTag") art.dataset.sheet = "duty-tag";
    else if (canalCell !== -1) {
      art.dataset.sheet = "canal";
      art.style.backgroundPosition = `${canalCell * 100}% 0`;
    } else if (cell === -1) art.classList.add("item-art-empty");
    else art.style.backgroundPosition = `${cell % 3 * 50}% ${Math.floor(cell / 3) * 50}%`;
    if (id) art.dataset.quality = Encounters.gear[id].quality;
    return art;
  }
  const ownedItems = category => bagCategories[category].ids.filter(id => state.inventory[id] > 0);

  function effectList(effects) {
    const list = el("ul", undefined, "ledger-list technique-list");
    for (const { name, desc } of effects) list.append(entry(name, desc));
    return list;
  }
  function progressRow(label, count, goal, buttonId) {
    const row = buttonId
      ? ledgerButton(buttonId, undefined, "cultivation-row cultivation-link")
      : el("div", undefined, "cultivation-row");
    if (buttonId) {
      row.setAttribute("aria-haspopup", "dialog");
      row.setAttribute("aria-controls", "trial-dialog");
      row.title = "查看修为星图";
    }
    const caption = el("span", undefined, "cultivation-caption");
    caption.append(el("span", label), el("strong", goal ? `${count} / ${goal}` : count));
    row.append(caption);
    if (goal) {
      const progress = el("progress");
      progress.max = goal;
      progress.value = Math.min(count, goal);
      progress.setAttribute("aria-label", label);
      row.append(progress);
    }
    return row;
  }
  function renderCharacter(body) {
    const { maxHealth, maxSpirit, attack, defense, speed, technique } = Encounters.attributes(state);
    const battle = state.battle;
    const profile = el("section", undefined, "hero-dossier");
    const portrait = el("div", undefined, "dossier-portrait");
    portrait.setAttribute("aria-hidden", "true");
    mountHero(portrait);
    const identity = el("div", undefined, "dossier-name");
    identity.append(el("h3", "灭霸"), el("p", World.realm(state)));
    const stats = el("dl", undefined, "character-stats");
    const values = [
      [battle ? "体力" : "体力上限", battle ? `${battle.health} / ${battle.maxHealth}` : maxHealth],
      [battle ? "灵力" : "灵力上限", battle ? `${battle.spirit} / ${battle.maxSpirit}` : maxSpirit],
      ["攻击", attack], ["防御", defense], ["身法", speed], ["术法威力", technique],
    ];
    if (state.inventory.legacyMask) values.push(["豪意值", "???/999"]);
    for (const [label, value] of values) {
      const stat = el("div");
      stat.append(el("dt", label), el("dd", value));
      stats.append(stat);
    }
    const cultivation = el("div", undefined, "cultivation");
    const next = World.breakthrough(state);
    const herbCount = state.inventory.herb || 0;
    if (next) cultivation.append(el("h4", "突破至" + next.name));
    cultivation.append(progressRow("修为", state.xp, next?.xp, "dossier-cultivation"));
    if (next) cultivation.append(progressRow("引气草", herbCount, next.herbs));
    else cultivation.append(el("p", "已达本版最高境界。", "ledger-note"));
    const stars = el("ul", undefined, "realm-star-ledger");
    stars.setAttribute("aria-label", "境界星");
    const unlocked = litRealmIndex();
    realmMilestones.forEach(({ id }, index) => {
      const item = el("li");
      const mark = el("span", undefined, "realm-star-mark");
      mark.setAttribute("aria-hidden", "true");
      item.toggleAttribute("data-lit", index <= unlocked);
      item.append(mark, el("span", World.realmNames[id] + (index <= unlocked ? " · 已亮" : " · 待亮")));
      stars.append(item);
    });
    cultivation.append(stars);
    profile.append(el("p", "学宫档案", "field-label"), portrait, identity, stats, cultivation);

    const training = el("section", undefined, "character-techniques");
    const equipment = el("div", undefined, "dossier-equipment");
    const rack = el("div", undefined, "slot-rack");
    for (const [slot, name] of Object.entries(Encounters.slots)) {
      const btn = ledgerButton("slot-" + slot, undefined, "slot-entry");
      const worn = state.equipped[slot];
      btn.dataset.slot = slot;
      btn.toggleAttribute("data-worn", !!worn);
      const caption = el("span");
      caption.append(el("small", name), el("strong", worn ? artifactName(worn) : "空槽"));
      if (worn) caption.append(qualityMark(worn));
      btn.append(itemArt(worn), caption);
      rack.append(btn);
    }
    equipment.append(el("h3", "随身装备"), rack);
    const { name, cooldown } = Encounters.snap;
    training.append(equipment, el("h3", "战斗招式"), effectList([
      { name: "普通攻击", desc: `攻击 + 招式威力 − 对手防御，保底为攻击的 5%。普攻威力 +0，抓到破绽再加 ${technique}。` },
      { name, desc: `可打断符咒或蓄雷。免费，出手后冷却 ${cooldown} 回合。` },
      ...(state.equipped.weapon === "lid" ? [] : [Encounters.stance]),
      ...Encounters.artifactEffects(state.equipped.weapon, state),
    ]));
    const layout = el("div", undefined, "character-layout");
    layout.append(profile, training);
    body.append(layout);
  }
  function gearColumn(label, id, loadout) {
    const column = el("div", undefined, "gear-column");
    const heading = el("div", undefined, "gear-heading");
    const caption = el("div");
    caption.append(el("p", label, "field-label"), el("strong", artifactName(id), "gear-name"));
    if (id) caption.append(qualityMark(id));
    heading.append(itemArt(id), caption);
    const stats = Encounters.attributes(state, loadout);
    const current = Encounters.attributes(state);
    const details = el("dl", undefined, "gear-stats");
    for (const [key, title] of gearStats) {
      const delta = stats[key] - current[key];
      const value = el("dd", stats[key].toLocaleString("zh-CN"));
      if (delta) caption.append(el("small", `${title} ${delta > 0 ? "+" : "−"}${Math.abs(delta).toLocaleString("zh-CN")}`, delta > 0 ? "gear-increase" : "gear-decrease"));
      details.append(el("dt", title), value);
    }
    column.append(heading, details);
    const effects = Encounters.artifactEffects(id, state);
    if (effects.length) column.append(effectList(effects));
    return column;
  }
  function marketButton(id, text, enabled, label = text) {
    const button = el("button", text, "market-button");
    button.type = "button";
    button.dataset.action = id;
    button.disabled = !enabled;
    button.setAttribute("aria-label", label);
    return button;
  }
  function marketGearComparison(worn) {
    const current = Encounters.attributes(state);
    const next = worn === "jacket" ? null : Encounters.attributes(state, { ...state.equipped, body: "jacket" });
    const table = el("table", undefined, "market-compare");
    const heading = table.createTHead().insertRow();
    for (const label of next ? ["属性", "当前", "换上校服"] : ["属性", "当前"]) {
      const cell = el("th", label);
      cell.scope = "col";
      heading.append(cell);
    }
    const body = table.createTBody();
    for (const [key, title] of gearStats) {
      const row = body.insertRow();
      const label = el("th", title);
      label.scope = "row";
      row.append(label);
      row.insertCell().textContent = current[key].toLocaleString("zh-CN");
      if (next) {
        const value = row.insertCell();
        const delta = next[key] - current[key];
        value.textContent = next[key].toLocaleString("zh-CN");
        if (delta) value.append(el("small", signed(delta), delta > 0 ? "gear-increase" : "gear-decrease"));
      }
    }
    return table;
  }
  function renderMarket(point, actions) {
    const panel = $("market-panel");
    const compareWasOpen = Boolean($("market-jacket")?.open);
    panel.hidden = !point;
    panel.replaceChildren();
    if (!point) return actions;
    const count = id => state.inventory[id] || 0;
    const prices = World.marketPrices;
    const order = id => actions.find(a => a.id === id);

    if (point === "tea") {
      const today = World.places[World.locationOf("stark", state.day, state)].name;
      const tomorrow = World.places[World.locationOf("stark", state.day + 1, state)].name;
      const lead = tomorrow === today ? `钢铁侠今明两日都在${today}。` : `钢铁侠今日在${today}，明日去${tomorrow}。`;
      panel.append(el("h3", "今日茶讯"), el("p", lead, "market-note"));
      if (state.discoveries.includes("bridgeTea")) {
        panel.append(el("p", "那壶送错的茶已经送回渡口。", "market-note"));
      } else if (!order("bridgeTea")) {
        panel.append(el("p", `茶摊逢偶数日出摊，下次是第 ${state.day + 1} 日。`, "market-note"));
      }
      return actions;
    }

    const stock = el("dl", undefined, "market-stock");
    const balances = [["灵石", state.stones]];
    if (point === "pharmacy") balances.push(["引气草", count("herb")], ["回气丸", count("pill")]);
    for (const [name, amount] of balances) {
      const item = el("div");
      item.append(el("dt", name), el("dd", amount.toLocaleString("zh-CN")));
      stock.append(item);
    }
    panel.append(stock);

    if (point === "pharmacy") {
      for (const [id, item, name, label, price, unavailable] of [
        ["sell", "herb", "卖 1 株", "卖 1 株引气草", `得 ${prices.herb} 灵石 / 株`, "背包里没有引气草"],
        ["buyPill", "pill", "买 1 枚", "买 1 枚回气丸", `付 ${prices.pill} 灵石 / 枚`, "灵石不足"],
      ]) {
        const row = el("div", undefined, "market-row");
        const goods = el("div");
        goods.append(el("strong", World.items[item][0]), el("small", price));
        const trade = order(id);
        if (trade?.disabled) goods.append(el("small", unavailable, "market-unavailable"));
        else if (item === "pill") goods.append(el("small", `战斗中恢复 ${Encounters.pill.recovery} 灵力`));
        row.append(goods, marketButton(id, name, trade && !trade.disabled, label));
        if (fieldReceipt?.action === id) row.append(fieldReceiptNode());
        panel.append(row);
      }
      return actions.filter(a => a.id !== "sell" && a.id !== "buyPill");
    }

    const stall = World.rocketStall(state);
    const where = World.places[stall.where].name;
    const schedule = stall.open ? "火箭今日出摊。"
      : stall.day ? `火箭今日在${where}，预计第 ${stall.day} 日再出摊。`
      : `火箭在${where}帮忙，等那边的事办完再来看摊。`;
    panel.append(el("p", schedule, "market-note"));

    const owned = count("jacket") > 0;
    const worn = state.equipped.body;
    const jacket = el("details", undefined, "market-item");
    jacket.id = "market-jacket";
    jacket.open = compareWasOpen;
    const summary = el("summary");
    const item = el("span", undefined, "market-item-caption");
    item.append(el("strong", World.items.jacket[0]), qualityMark("jacket"),
      el("small", worn === "jacket" ? "已穿戴" : "查看换装对比"));
    const price = el("span", owned ? "已购入" : `${prices.jacket} 灵石`, "market-item-price");
    summary.append(itemArt("jacket"), item, price);
    jacket.append(summary, el("p", `当前身体装备 · ${artifactName(worn)}`, "market-note"), marketGearComparison(worn));
    panel.append(jacket);

    const footer = el("div", undefined, "market-item-footer");
    if (owned) {
      if (worn !== "jacket") footer.append(marketButton("marketBag", "去背包装备校服", true));
    } else {
      const buy = order("buyJacket");
      if (buy?.disabled) footer.append(el("small", "灵石不足", "market-unavailable"));
      if (!stall.open) footer.append(el("small", "摊主不在", "market-unavailable"));
      footer.append(marketButton("buyJacket", "购入校服", buy && !buy.disabled));
    }
    if (footer.childElementCount) panel.append(footer);
    if (fieldReceipt?.action === "buyJacket") panel.append(fieldReceiptNode());
    return actions.filter(a => a.id !== "buyJacket");
  }
  function itemNote(id) {
    if (id === "herb" && !World.breakthrough(state)) return `在青瓦镇可换 ${World.marketPrices.herb} 灵石，也能用来还火箭的人情。`;
    if (id === "witness" || id === "record") {
      const active = state.deed === "pending" || state.deed === "taken";
      const next = active ? "带齐水脚收条和地册拓片，可到学宫处理田契。" : "田契争端已办结。";
      return World.items[id][1] + next;
    }
    if (state.waterCase?.outcome && Object.hasOwn(WaterCase.items, id)) return "水案已落印，留作凭证。";
    return World.items[id][1];
  }
  function renderBag(body) {
    const summary = el("div", undefined, "pack-summary");
    summary.append(el("p", `已穿戴 ${Object.values(state.equipped).filter(Boolean).length} / 6 件`), el("strong", `${state.stones} 灵石`));
    const categories = el("div", undefined, "pack-categories");
    categories.setAttribute("role", "group");
    categories.setAttribute("aria-label", "物品类别");
    for (const [id, { name }] of Object.entries(bagCategories)) {
      const button = ledgerButton(`pack-category-${id}`, undefined, "pack-category");
      button.dataset.category = id;
      button.setAttribute("aria-pressed", String(bagCategory === id));
      button.append(el("span", name), el("span", ownedItems(id).length, "pack-count"));
      categories.append(button);
    }
    body.append(summary, categories);

    let ids = ownedItems(bagCategory);
    if (bagCategory === "gear") {
      const filters = el("div", undefined, "slot-filter");
      for (const [slot, name] of Object.entries({ "": "全部", ...Encounters.slots })) {
        const btn = ledgerButton("filter-" + (slot || "all"), name, "slot-choice");
        btn.dataset.filter = slot;
        btn.setAttribute("aria-pressed", String(bagSlot === slot));
        filters.append(btn);
      }
      body.append(filters);
      if (bagSlot) ids = ids.filter(id => Encounters.gear[id].slot === bagSlot);
    }
    if (!ids.includes(bagItem)) bagItem = ids[0] ?? null;
    if (!bagItem) {
      const empty = { gear: "暂无随身装备。可找灭建国帮忙修田埂。", material: "暂无材料。可去废渠采引气草。", consumable: "暂无丹药。可去青瓦镇药摊买回气丸。", evidence: "暂无凭证。游历取得的凭证会收在这里。" };
      body.append(el("p", bagCategory === "gear" && bagSlot ? "尚未取得" + Encounters.slots[bagSlot] + "装备。" : empty[bagCategory], "pack-empty ledger-note"));
      return;
    }
    const list = el("ul", undefined, "pack-items");
    for (const id of ids) {
      const li = el("li");
      const button = ledgerButton(`pack-item-${id}`, undefined, "pack-item");
      button.dataset.item = id;
      button.setAttribute("aria-pressed", String(id === bagItem));
      button.setAttribute("aria-controls", "pack-detail");
      const label = el("div", undefined, "pack-item-label");
      label.append(el("strong", World.items[id][0]));
      if (bagCategory === "gear") label.append(qualityMark(id));
      if (Object.values(state.equipped).includes(id)) label.append(el("small", "已穿戴"));
      button.toggleAttribute("data-gear", bagCategory === "gear");
      if (bagCategory === "gear") button.append(itemArt(id));
      button.append(label, el("span", `×${state.inventory[id]}`, "pack-quantity"));
      li.append(button);
      list.append(li);
    }
    const detail = el("section", undefined, "pack-detail");
    detail.id = "pack-detail";
    const title = el("h3", World.items[bagItem][0]);
    title.id = "pack-item-title";
    title.tabIndex = -1;
    detail.setAttribute("aria-labelledby", title.id);
    const unit = { herb: "株", pill: "枚", returnSlip: "张" }[bagItem] || "件";
    detail.append(title, el("p", `持有 ${state.inventory[bagItem]} ${unit}`, "ledger-note"));
    if (bagCategory === "gear") {
      const slot = Encounters.gear[bagItem].slot;
      const worn = state.equipped[slot];
      const equipped = bagItem === worn;
      const preview = el("div", undefined, "gear-preview");
      detail.append(el("p", Encounters.slots[slot] + " · " + itemNote(bagItem), "pack-usage"));
      if (!equipped) preview.append(gearColumn(worn ? "待替换 · " + Encounters.slots[slot] : "当前" + Encounters.slots[slot], worn, state.equipped));
      preview.append(gearColumn(equipped ? "已穿戴" : "换装后", bagItem, { ...state.equipped, [slot]: bagItem }));
      const action = ledgerButton("pack-equip", equipped ? "卸下" : worn ? "换上" : "装备", "pack-equip");
      action.disabled = !!state.battle;
      detail.append(preview, action);
      if (state.battle) detail.append(el("p", "回到山河图后可换装。", "ledger-note"));
    } else detail.append(el("p", itemNote(bagItem), "pack-usage"));
    const layout = el("div", undefined, "pack-layout");
    layout.append(list, detail);
    body.append(layout);
  }
  function renderIntel(body) {
    const ids = [...(state.foeIntel || [])].reverse();
    const current = state.battle?.id;
    if (ids.includes(current)) ids.unshift(...ids.splice(ids.indexOf(current), 1));
    body.append(ledgerButton("intel-back", "‹ 郡中纪事"));
    if (!ids.length) body.append(el("p", "完成一场交手后，即可在这里查看对手的招式、属性与破绽。胜负均可收录。"));
    for (const id of ids) {
      const foe = Encounters.foes[id];
      const page = el("details", undefined, "foe-entry");
      page.open = id === ids[0];
      page.dataset.foe = id;
      const heading = el("summary");
      heading.append(el("strong", foe.title), el("small", foe.place));
      const moves = el("ul");
      for (const skill of Encounters.techniques(id)) {
        const row = el("li");
        row.append(el("small", skill.type), el("span", skill.name));
        moves.append(row);
      }
      page.append(heading, el("div", undefined, "foe-portrait"),
        el("p", `${Encounters.meterName(id)} ${foe.armor} · 攻击 ${foe.attack} · 防御 ${foe.defense} · 身法 ${foe.speed}`),
        el("p", foe.intel), moves);
      body.append(page);
    }
  }
  function renderJournal(body) {
    body.append(ledgerButton("journal-intel", `敌方情报 · 已录 ${state.foeIntel?.length || 0} 位 ›`));
    body.append(el("p", `第 ${state.day} 日 · ${World.deeds[state.deed][0]} · ${World.places[state.place].name}`, "ledger-stats"),
      el("p", World.deeds[state.deed][1], "ledger-note"));
    const tasks = Quests.list(state);
    const tracked = Quests.tracked(tasks, state.trackedQuest);
    body.append(el("h3", "待办任务"));
    if (!tracked) body.append(el("p", "本郡事务均已办结。", "ledger-note"));
    for (const task of tasks.filter(t => !t.result)) {
      const card = el("section", undefined, "quest-entry");
      const active = task === tracked;
      card.append(el("strong", task.title + (active ? " · 追踪中" : "")));
      if (task.deadline) card.append(el("small", task.deadline));
      if (task.step) card.append(el("p", Quests.describe(task.step, state)));
      card.append(el("p", task.note, "ledger-note"));
      for (const option of task.alternatives || []) card.append(el("p", "也可：" + Quests.describe(option, state), "ledger-note"));
      if (!active) {
        const btn = ledgerButton("track-" + task.id, "追踪此事");
        btn.dataset.track = task.id;
        card.append(btn);
      }
      if (task.step && !state.battle) {
        const btn = ledgerButton("locate-" + task.id, "在地图定位");
        btn.dataset.locate = task.id;
        card.append(btn);
      }
      body.append(card);
    }
    const resolved = tasks.filter(t => t.result);
    if (resolved.length) {
      const list = el("ul", undefined, "ledger-list");
      for (const task of resolved) list.append(entry(task.title, task.result));
      body.append(el("h3", "已办结"), list);
    }
    const note = WaterCase.notice(state);
    if (note) body.append(el("h3", WaterCase.title), el("p", `${note.status} · ${note.date}。${note.text}`, "ledger-note"));
    const rain = FirstRain.notice(state);
    if (rain) body.append(el("h3", FirstRain.title), el("p", `${rain.status}。${rain.text}`, "ledger-note"));
    const people = el("ul", undefined, "ledger-list");
    for (const [id, p] of Object.entries(World.people)) {
      const today = World.places[World.locationOf(id, state.day, state)].name;
      const tomorrow = World.places[World.locationOf(id, state.day + 1, state)].name;
      people.append(entry(`${p.name} · ${p.job}`, `${World.relation(state, id)}。今日在${today}，明日在${tomorrow}。`));
    }
    const list = el("ol", undefined, "ledger-list");
    for (const line of state.journal) {
      const li = el("li"); li.append(el("strong", `第 ${line.day} 日`, "log-day"), document.createTextNode(line.text)); list.append(li);
    }
    body.append(el("h3", "人物行踪"), people, el("h3", "游历记录"), list, el("p", saveMessage, "ledger-note"));
    body.append(ledgerButton("toggle-tips", state.hideTips ? "显示新手提示" : "关闭新手提示"), ledgerButton("ledger-menu", "选择存档"));
  }
  function renderLedger() {
    const body = $("ledger-content");
    const active = body.contains(document.activeElement) ? document.activeElement.id : "";
    body.replaceChildren();
    $("ledger-title").textContent = panelTitles[panel];
    $("ledger").dataset.panel = panel;
    if (panel === "character") renderCharacter(body);
    else if (panel === "bag") renderBag(body);
    else if (panel === "intel") renderIntel(body);
    else renderJournal(body);
    if (active) {
      const replacement = $(active);
      (replacement && !replacement.disabled ? replacement : $("close-ledger")).focus({ preventScroll: true });
    }
  }
  function openLedger(kind, category, slot = "") {
    if (crossing || checkForNewerSave()) return;
    panel = kind;
    if (kind === "bag") {
      bagSlot = slot;
      bagCategory = category || Object.keys(bagCategories).find(id => ownedItems(id).length) || "gear";
      bagItem = state.equipped[bagSlot] || null;
    }
    $("ledger-feedback").textContent = "";
    renderLedger();
    const ledger = $("ledger");
    if (!ledger.open) ledger.showModal();
    ledger.scrollTop = 0;
    $("ledger-title").focus({ preventScroll: true });
  }
  $("ledger-content").addEventListener("click", e => {
    const btn = e.target.closest("button"); if (!btn) return;
    if (checkForNewerSave()) { renderLedger(); return; }
    if (btn.id === "journal-intel") { openLedger("intel"); return; }
    if (btn.id === "intel-back") { openLedger("journal"); return; }
    if (btn.id === "dossier-cultivation") { openCultivationOverview(); return; }
    if (btn.id === "toggle-tips") {
      state.hideTips = !state.hideTips;
      save(); renderTips(); renderLedger();
      $("save-status").textContent = saveMessage;
      return;
    }
    if (btn.id === "ledger-menu") { showMenu("slots"); return; }
    if (btn.dataset.slot) { openLedger("bag", "gear", btn.dataset.slot); return; }
    if (btn.dataset.track || btn.dataset.locate) {
      const task = Quests.list(state).find(t => t.id === (btn.dataset.track || btn.dataset.locate) && !t.result);
      if (!task) return;
      state.trackedQuest = task.id;
      save();
      if (!state.battle) renderAtlas();
      if (btn.dataset.locate && task.step && !state.battle) {
        $("ledger").close();
        locateTask(task);
      } else renderLedger();
      return;
    }
    if (btn.hasAttribute("data-filter")) {
      bagSlot = btn.dataset.filter; bagItem = state.equipped[bagSlot] || null; renderLedger(); return;
    }
    if (btn.dataset.category) {
      bagSlot = "";
      bagCategory = btn.dataset.category;
      bagItem = state.equipped[bagSlot] || null;
      renderLedger();
    } else if (btn.dataset.item) {
      bagItem = btn.dataset.item;
      renderLedger();
      if (matchMedia("(max-width: 38rem)").matches) {
        const title = $("pack-item-title");
        title.focus({ preventScroll: true });
        title.scrollIntoView({ block: "start" });
      }
    } else if (btn.id === "pack-equip" && World.equip(state, bagItem)) {
      save(); render(); renderLedger();
      $("ledger-feedback").textContent = state.journal[0].text;
    }
  });
  $("nav-character").addEventListener("click", () => openLedger("character"));
  $("explorer-card").addEventListener("click", () => openLedger("character"));
  function locateTask(task) {
    if (crossing) return;
    if (task.step.place === state.place && localScenes[state.place]) {
      sceneOpen = true;
      scenePoint = pointForAction(state.place, task.step.action) || null;
    }
    selectPlace(task.step.place, task.step.place !== state.place ? task.id : null);
    const id = selected !== state.place ? "travel" : task.step.day > state.day ? "wait" : task.step.action;
    focusAction("local-sheet", id, "place-name");
    $("local-sheet").querySelector(`[data-action="${id}"]`)?.scrollIntoView({ block: "nearest" });
  }
  $("quest-locate").addEventListener("click", () => {
    if (crossing || checkForNewerSave()) return;
    const task = Quests.tracked(Quests.list(state), state.trackedQuest);
    if (task?.step) locateTask(task);
  });
  $("atlas-dispatch").addEventListener("click", () => openLedger("journal"));
  $("nav-bag").addEventListener("click", () => openLedger("bag"));
  $("nav-journal").addEventListener("click", () => openLedger("journal"));
  $("battle-intel").addEventListener("click", () => openLedger("intel"));
  $("close-ledger").addEventListener("click", () => $("ledger").close());

  const prologue = [
    {
      title: "天门闭了三十年",
      art: "art/locations/qingwa-atlas.webp",
      copy: "人界东部的爱慕杰大陆上，青瓦郡的灵气照旧往低处流。仙盟派人来丈量灵田，说从今往后，每一畦地、每一股水，都要在册子上对得上号。",
    },
    {
      title: "村口贴了新告示",
      art: "art/locations/village-notice.webp",
      notice: true,
      copy: "灭霸穿着校服回村，在告示上看见「无主灵田一亩，第五日交割」。田号分明是自家的。田里，灭建国正弯腰拔草，褪色的草帽一晃一晃。",
    },
  ];

  function closeDialog(id) {
    if ($(id).open) $(id).close();
  }
  function readSlot(id) {
    const entry = slots.read(id);
    return { id, ...entry, data: parseSave(entry.raw) };
  }
  function saveSummary(data) {
    return `第 ${data.day} 日 · ${World.places[data.place].name} · ${World.realm(data)}`;
  }
  function makeSlotRow(entry) {
    const { id, raw, data, persistent } = entry;
    const row = el("li", undefined, "save-row");
    const info = el("div", undefined, "save-slot-info");
    let details = data ? saveSummary(data) : raw === null ? "空槽" : "存档无法读取";
    if (data?.battle && !data.battle.outcome) details += " · 续玩从战前开始";
    if (raw !== null && !persistent) details += " · 临时存档";
    info.append(el("strong", `槽位 ${id}`), el("small", details));
    const actions = el("div", undefined, "save-slot-actions");
    if (raw === null || data) {
      const label = data ? "继续" : "新开";
      const button = ledgerButton(`slot-open-${id}`, label, data ? "start-primary" : "");
      button.dataset.openSlot = id;
      button.setAttribute("aria-label", `${label}槽位 ${id}`);
      actions.append(button);
    }
    if (raw !== null) {
      const button = ledgerButton(`slot-clear-${id}`, "清除", "slot-delete");
      button.dataset.clearSlot = id;
      button.setAttribute("aria-label", `清除槽位 ${id}的存档`);
      actions.append(button);
    }
    row.append(info, actions);
    return row;
  }
  function renderMenu(message = "") {
    const entries = SaveSlots.ids.map(readSlot);
    const last = slots.lastPlayed();
    const candidate = entries.find(entry => entry.id === last && entry.data) || entries.find(entry => entry.data);
    continueSlot = candidate?.id ?? null;
    $("start-continue").hidden = !candidate;
    if (candidate) $("start-continue").textContent = `继续游历 · 槽位 ${candidate.id}`;
    $("start-home").hidden = menuPage !== "home";
    $("start-saves").hidden = menuPage !== "slots";
    if (menuPage === "slots") {
      const focus = $("save-list").contains(document.activeElement) ? document.activeElement.id : "";
      $("save-list").replaceChildren(...entries.map(makeSlotRow));
      if (focus) ($(focus) || $("save-list-title")).focus({ preventScroll: true });
    }
    const temporary = entries.every(entry => !entry.persistent);
    $("start-feedback").textContent = message || (temporary ? "浏览器存储不可用。临时进度会随此标签页关闭或刷新而消失。" : "");
  }
  function showMenu(page = "home", message = "", focus = true) {
    activeSlot = null;
    opening = null;
    chartOpen = false;
    stove.leave();
    stoveOpen = false;
    legacyOpen = false;
    wallTaps = 0;
    story = null;
    fieldReceipt = null;
    atlasReturn = null;
    menuPage = page;
    for (const id of ["trial-dialog", "ledger", "reset-dialog"]) closeDialog(id);
    $("prologue-view").hidden = true;
    $("start-view").hidden = false;
    render();
    renderMenu(message);
    window.scrollTo(0, 0);
    if (focus) $(page === "home" ? "start-title" : "save-list-title").focus({ preventScroll: true });
  }
  function beginPlay(entry) {
    const { id, data } = entry;
    const atCheckpoint = data?.battle && !data.battle.outcome;
    activeSlot = id;
    opening = null;
    load(data, entry);
    if (!data || atCheckpoint) save();
    slots.choose(id);
    $("start-view").hidden = true;
    $("prologue-view").hidden = true;
    $("water-voices").open = false;
    $("duel-details").open = false;
    $("local-sheet").scrollTop = 0;
    $("battle-history").open = false;
    render();
    window.scrollTo(0, 0);
    $(state.battle ? "case-title" : "place-name").focus({ preventScroll: true });
    if (atCheckpoint) announce("已从开战前的地点续玩。");
  }
  function continuePlay(id) {
    if (!id) return;
    const entry = readSlot(id);
    if (entry.data) beginPlay(entry);
    else showMenu("slots", "所选存档已变动，请选择一个可用的槽位。");
  }
  function renderPrologue() {
    const scene = prologue[opening.page];
    $("prologue-art").src = scene.art;
    $("prologue-page").textContent = `序章 · ${opening.page + 1} / ${prologue.length}`;
    $("prologue-notice").hidden = !scene.notice;
    $("prologue-title").textContent = scene.title;
    $("prologue-copy").textContent = scene.copy;
    $("prologue-back").textContent = opening.page ? "上一幕" : "返回";
    $("prologue-next").textContent = opening.page === prologue.length - 1 ? "进入青瓦郡" : "下一幕";
    $("prologue-title").focus({ preventScroll: true });
  }
  function beginPrologue(id) {
    if (slots.read(id).raw !== null) {
      showMenu("slots", "这个槽位已有记录，请选择一个空槽。");
      return;
    }
    opening = { id, page: 0, from: menuPage };
    $("start-view").hidden = true;
    $("prologue-view").hidden = false;
    window.scrollTo(0, 0);
    renderPrologue();
  }
  function finishPrologue() {
    if (!opening) return;
    const entry = readSlot(opening.id);
    if (entry.raw !== null) showMenu("slots", "序章期间，另一页已使用这个槽位。请选择一个空槽。");
    else beginPlay(entry);
  }
  $("start-continue").addEventListener("click", () => continuePlay(continueSlot));
  $("start-new").addEventListener("click", () => {
    const empty = SaveSlots.ids.find(id => slots.read(id).raw === null);
    if (empty) beginPrologue(empty);
    else showMenu("slots", "三个槽位都有记录。要另开游历，可以先清除一个槽位。");
  });
  $("start-slots").addEventListener("click", () => showMenu("slots"));
  $("start-back").addEventListener("click", () => showMenu());
  $("nav-menu").addEventListener("click", () => {
    if (!crossing) showMenu();
  });
  $("save-list").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button?.dataset.clearSlot) openReset(Number(button.dataset.clearSlot));
    if (button?.dataset.openSlot) {
      const id = Number(button.dataset.openSlot);
      if (slots.read(id).raw === null) beginPrologue(id);
      else continuePlay(id);
    }
  });
  $("prologue-back").addEventListener("click", () => {
    if (!opening) return;
    if (opening.page === 0) showMenu(opening.from);
    else { opening.page--; renderPrologue(); }
  });
  $("prologue-skip").addEventListener("click", finishPrologue);
  $("prologue-next").addEventListener("click", () => {
    if (!opening) return;
    if (opening.page === prologue.length - 1) finishPrologue();
    else { opening.page++; renderPrologue(); }
  });

  const resetDialog = $("reset-dialog");
  function openReset(id) {
    if (!id || crossing || resetDialog.open) return;
    if (id === activeSlot && checkForNewerSave()) return;
    const entry = readSlot(id);
    if (entry.raw === null) return;
    resetTarget = entry;
    $("reset-title").textContent = `清除槽位 ${id}？`;
    const where = entry.data ? saveSummary(entry.data) : "无法读取的存档";
    $("reset-warning").textContent = entry.persistent
      ? `${where}。确认后将删除此槽位的游历记录，包括物品、人物关系和剧情进度。此操作无法撤销。`
      : `${where}。确认后将删除此标签页里的临时进度。`;
    $("reset-error").hidden = true;
    resetDialog.showModal();
    $("reset-cancel").focus();
  }
  $("nav-clear").addEventListener("click", () => openReset(activeSlot));
  document.addEventListener("keydown", event => {
    if (!activeSlot || trialDialog.open) return;
    if (stoveOpen) {
      if (event.key === "Escape" && !event.repeat) { event.preventDefault(); closeStove(); }
      return;
    }
    if (legacyOpen) {
      if (event.key === "Escape" && !event.repeat) { event.preventDefault(); closeLegacy(); }
      return;
    }
    if (chartOpen) {
      if (event.key === "Escape" && !event.repeat) { event.preventDefault(); closeChart(); }
      return;
    }
    if (story) {
      if (event.key === "Escape" && !event.repeat) { event.preventDefault(); closeShelter(); }
      return;
    }
    if (event.key === "Escape" && !event.repeat && compactStalls.matches &&
      $("local-sheet").hasAttribute("data-stall") && !document.querySelector("dialog[open]") && !state.battle) {
      event.preventDefault();
      closeStall();
      return;
    }
    const shortcuts = { b: "bag", j: "journal" };
    const tab = shortcuts[event.key.toLowerCase()];
    if (tab && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey && !event.repeat && !event.isComposing
      && !event.defaultPrevented && !event.target.isContentEditable && !event.target.closest?.("input, textarea, select")
      && !resetDialog.open && !crossing) {
      event.preventDefault();
      if ($("ledger").open && panel === tab) $("ledger").close();
      else openLedger(tab);
      return;
    }
    if (event.key !== "Delete" || !event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.isComposing || event.defaultPrevented) return;
    if (document.querySelector("dialog[open]") || event.target.isContentEditable || event.target.closest?.("input, textarea, select")) return;
    event.preventDefault();
    openReset(activeSlot);
  });
  $("reset-cancel").addEventListener("click", () => resetDialog.close());
  $("reset-confirm").addEventListener("click", () => {
    if (!resetDialog.open) return;
    const { id, raw, persistent } = resetTarget;
    const current = slots.read(id);
    if (current.raw !== raw || current.persistent !== persistent) {
      closeDialog("reset-dialog");
      if (activeSlot) checkForNewerSave();
      else renderMenu("这个槽位已在另一页更新，请重新确认。");
      return;
    }
    try { slots.clear(id); }
    catch {
      $("reset-error").textContent = "浏览器未能清除存档。请重试或选择保留存档。";
      $("reset-error").hidden = false;
      return;
    }
    showMenu("slots", `已清除槽位 ${id}的${persistent ? "" : "临时"}存档。`);
  });
  $("start-version").textContent = $("game-version").textContent;
  showMenu("home", "", false);
})();
