"use strict";

const Encounters = (() => {
  const foes = {
    riverWarden: {
      intel: "近身用水尺，提闸蓄洪后才会泄洪。响指、引水诀能截洪，炉盖能接洪。双手关闸是抢攻或反震的机会。",
      title: "三日代班河伯", place: "北干渠分水闸", caseTitle: "三日交闸考",
      intro: "河伯把冷茶搁在闸桩上：「接班只考两样。洪头来时别撒手，关闸时别把我也关里头。」",
      armor: 36_000, attack: 4700, defense: 1700, speed: 380, hit: "抢步压闸", victory: "河伯交出闸链",
    },
    scaleBeast: {
      speed: 345, intel: "举砣时腹下的归零扣会松开。落砣能打断，扫尾可用沉肩还手。当你的体力降到一半，它会趁机追击。",
      title: "镇秤铜兽", place: "北岸渡务柜台", caseTitle: "半丁滞留费",
      intro: "铜兽咬住信袋，尾巴卡进秤杆的刻齿里。柜员把自己那杯茶挪远了些。",
      armor: 26_000, attack: 4400, defense: 1500, challenge: "质疑镇秤铜兽", hit: "敲秤梁", victory: "铜秤归零，催缴撤回",
      moves: [
        { title: "翘尾提砣" },
        { title: "半丁压秤", power: 4600, heavy: true },
        { title: "俯身校星", exposed: true },
        { title: "拨盘扫尾", power: 1300, physical: true },
      ],
    },
    wellLion: {
      speed: 305, intel: "举牌后用重印压人。低头找印泥时石壳露缝。它会趁人虚弱用班牌追打。",
      title: "七号井的值班石狮", caseTitle: "七号井 · 值班石狮", place: "北岸勘井",
      intro: "石狮把班牌翻到「第一日」。「封闸三日。今天还是第一日，我自然还在岗。」",
      armor: 21_000, attack: 4200, defense: 1400, challenge: "和七号井石狮交手",
      hit: "敲石牌", victory: "石狮总算交班", prize: "旧班牌",
      moves: [
        { title: "举牌查岗" },
        { title: "到场盖章", power: 3400, heavy: true },
        { title: "低头找印泥", exposed: true },
      ],
    },
    thor: {
      intel: "短柄和横锤擅长近身，可沉肩还手。举锤聚雷后才会落雷，打断落雷容易招来横扫。收锤换气时可抢攻。",
      title: "雷神托尔", place: "废渠试锤台", caseTitle: "废渠试锤台",
      intro: "托尔把验收牌翻到背面：「切磋记这里。上回把胜负盖在了报销栏。」",
      armor: 18_000, attack: 3500, defense: 1000, speed: 300, challenge: "陪雷神验闸", hit: "抢步出拳", victory: "托尔收锤认输",
      // A saved encounter from before the duel update finishes its original sequence.
      moves: [
        { title: "蓄雷重锤", power: 4000, charged: true, heavy: true },
        { title: "扶正验收牌" },
        { title: "拔锤出泥", exposed: true },
      ],
    },
    furnace: {
      speed: 240, intel: "开场常喷扣分符。响指能截符，开盖散热时炉壳松动。硬挡喷符后要防炉沿撞肩。",
      title: "考勤丹炉", place: "炼丹房", caseTitle: "你的筑基申请被丹炉驳回了",
      intro: "丹炉把灭霸的请假单烤成了灰，随即判定他没有请过假。", armor: 12_000, attack: 4200, defense: 1000,
      challenge: "进炼丹房应考", hit: "拍炉盖", victory: "丹炉散架了", prize: "裂纹炉盖",
      moves: [
        { title: "喷扣分符", power: 3600, heavy: true },
        { title: "复核考勤" },
        { title: "开盖散热", exposed: true },
      ],
    },
    sluice: {
      speed: 260, intel: "拨算盘时表壳露出空隙。催缴铜钱能打断，贴身撞击能用沉肩还手化解。",
      title: "功德水表", place: "废渠闸口", caseTitle: "功德水表只收现钱",
      intro: "水表说河水免费，流动另计。身后的稻田已经裂了三寸。", armor: 16_000, attack: 3000, defense: 1000,
      challenge: "找功德水表算账", hit: "掀算盘", victory: "闸门开了", prize: "分水令",
      moves: [
        { title: "拨珠算账", exposed: true },
        { title: "催缴水费", power: 4200, heavy: true },
        { title: "抄表歇脚" },
      ],
    },
  };
  const sweep = { title: "贴地横锤", power: 2000, physical: true, priority: 0 };
  const snap = { name: "打响指", cooldown: 2 };
  const tide = { name: "引水诀", cost: 1 };
  const brace = { name: "架盖", desc: "架住重击，接住后的下一回合可以反震。" };
  const counter = { name: "反震" };
  const stance = { name: "沉肩还手", desc: "架住近身招式，按自身术法威力减伤，并回敬一次普攻。" };
  const pill = { name: "回气丸", recovery: 1 };
  const slots = { head: "头部", body: "身体", legs: "裤子", feet: "鞋子", accessory: "配饰", weapon: "武器" };
  const qualities = { common: "凡品", fine: "良品", superior: "极品", immortal: "仙品", legendary: "传说", secret: "隐秘" };
  const gear = {
    legacyMask: { slot: "head", quality: "secret", stats: { defense: 1 } },
    cap: { slot: "head", quality: "common", stats: { defense: 200 } },
    tallyBand: { slot: "head", quality: "fine", stats: { defense: 100, maxHealth: 900 } },
    jacket: { slot: "body", quality: "fine", stats: { defense: 600 } },
    trousers: { slot: "legs", quality: "common", stats: { maxHealth: 1200 } },
    sluiceLeggings: { slot: "legs", quality: "common", stats: { maxHealth: 600, defense: 100 } },
    shoes: { slot: "feet", quality: "common", stats: { speed: 120 } },
    buckle: { slot: "accessory", quality: "superior", stats: { attack: 700 } },
    reedBell: { slot: "accessory", quality: "fine", stats: { maxHealth: 700, speed: 60 } },
    waterBracelet: { slot: "accessory", quality: "fine", stats: { defense: 300 } },
    dutyTag: { slot: "accessory", quality: "fine", stats: { defense: 200, speed: 80 } },
    lid: { slot: "weapon", quality: "superior", stats: {} },
    seal: { slot: "weapon", quality: "superior", stats: {} },
  };
  function loadout(legacyItem = null) {
    const result = Object.fromEntries(Object.keys(slots).map(slot => [slot, null]));
    if (legacyItem) result[gear[legacyItem].slot] = legacyItem;
    return result;
  }
  const duelMoves = {
    jab: { title: "短柄试探", power: 0, physical: true, priority: 0 },
    sweep,
    gather: { title: "举锤聚雷", priority: 0 },
    slam: { title: "蓄雷重锤", power: 4000, charged: true, heavy: true, priority: -1 },
    recover: { title: "收锤换气", exposed: true, priority: 0 },
  };
  const wardenMoves = {
    jab: { title: "横推水尺", power: 900, physical: true, priority: 0 },
    gather: { title: "提闸蓄洪", priority: 0 },
    slam: { title: "开闸泄洪", power: 6800, heavy: true, charged: true, priority: -1 },
    recover: { title: "双手关闸", exposed: true, priority: 0 },
  };
  const duels = { thor: duelMoves, riverWarden: wardenMoves };
  const guards = {
    furnace: { strike: "炉沿撞肩", order: ["slam", "rest", "recover"] },
    sluice: { strike: "算盘撞肘", order: ["recover", "slam", "rest"] },
    wellLion: { strike: "班牌横拍", order: ["gather", "slam", "recover"] },
    scaleBeast: { order: ["gather", "slam", "recover", "jab"] },
  };
  for (const [id, guard] of Object.entries(guards)) {
    const moves = {};
    guard.order.forEach((name, i) => {
      moves[name] = { ...foes[id].moves[i], priority: name === "slam" ? -1 : 0 };
    });
    if (guard.strike) moves.jab = { title: guard.strike, physical: true, power: 0, priority: 0 };
    duels[id] = moves;
  }
  function nextGuardMove(b, blocked, interrupted) {
    const plan = b.duel;
    if (b.id === "furnace" || b.id === "sluice") {
      if (plan.move === "slam") {
        // Press an opponent who blocked or comfortably survived the last heavy hit.
        if (blocked || (!interrupted && b.health > b.maxHealth / 2 && roll(plan) < .5)) return "jab";
        return "rest";
      }
      return plan.move === "recover" ? "slam" : "recover";
    }
    if (plan.move === "gather") return "slam";
    if (plan.move === "slam") return "recover";
    if (plan.move === "recover" && (b.health <= b.maxHealth / 2 || (b.id === "scaleBeast" && roll(plan) < .65))) return "jab";
    return "gather";
  }
  function techniques(id) {
    return Object.entries(duels[id]).map(([key, move]) => ({
      name: move.title, type: move.heavy ? "重招" : move.physical ? "近身" : move.exposed ? "破绽" : key === "gather" ? "蓄力" : "休整",
    }));
  }
  const meterName = id => id === "thor" || id === "riverWarden" ? "架势" : "外壳";
  function nextWardenMove(plan) {
    if (plan.move === "gather") return "slam";
    if (plan.move === "slam") return "recover";
    if (plan.move === "jab") return "gather";
    return roll(plan) < .55 ? "jab" : "gather";
  }
  const priorities = { hit: 0, snap: 1, tide: 0, brace: 2, counter: 0, stance: 2, pill: 0 };

  // Commit a move before the player chooses. Reloading also restores the random stream.
  function roll(plan) {
    plan.seed = (Math.imul(plan.seed, 1664525) + 1013904223) >>> 0;
    return plan.seed / 0x100000000;
  }
  function planNext(plan, interrupted) {
    switch (plan.move) {
      case "gather": return "slam";
      case "slam":
        if (interrupted && roll(plan) < .7) return "sweep";
        return roll(plan) < .6 ? "recover" : "jab";
      case "sweep":
      case "jab": return roll(plan) < .6 ? "gather" : "recover";
      default: return roll(plan) < .65 ? "gather" : "jab";
    }
  }
  function validPlan(battle) {
    if (battle.duel === undefined) return battle.id !== "riverWarden";
    const plan = battle.duel;
    return Object.hasOwn(duels, battle.id) && !!plan && typeof plan.move === "string" && Object.hasOwn(duels[battle.id], plan.move)
      && Number.isInteger(plan.seed) && plan.seed >= 0 && plan.seed <= 0xffffffff;
  }
  const realms = {
    early: { maxHealth: 10_000, maxSpirit: 2, attack: 3000, defense: 1200, speed: 200, technique: 2000 },
    middle: { maxHealth: 24_000, maxSpirit: 3, attack: 6000, defense: 2400, speed: 400, technique: 4000 },
    late: { maxHealth: 32_000, maxSpirit: 4, attack: 7800, defense: 3000, speed: 480, technique: 5000 },
  };
  function realmId(world) {
    return world.realm ?? (world.trained ? "middle" : "early");
  }
  function attributes(world, equipped = world.equipped) {
    const base = realms[realmId(world)];
    const stats = { ...base };
    // A single item previews replacing its own slot; the other five stay in effect.
    const current = typeof world.equipped === "object" ? world.equipped : {};
    const worn = typeof equipped === "string" ? { ...current, [gear[equipped].slot]: equipped } : equipped;
    for (const item of Object.values(worn || {})) {
      if (item) for (const [stat, bonus] of Object.entries(gear[item].stats)) stats[stat] += bonus;
    }
    return stats;
  }
  function damage(attack, power, defense) {
    return Math.max(Math.ceil(attack * .05), attack + power - defense);
  }
  function shieldReduction(maxHealth) { return Math.floor(maxHealth * .4); }
  function artifactEffects(id, world) {
    const { technique, maxHealth } = attributes(world);
    if (id === "seal") return [
      { name: tide.name, desc: `耗 ${tide.cost} 灵力，附加一倍术法威力（+${technique}），可打断术法重招。` },
    ];
    if (id === "lid") return [
      brace,
      { name: counter.name, desc: `附加两倍术法威力（+${technique * 2}），接住重击后的下一回合可用。` },
      { name: "首次减伤", desc: `每场首次受击最多抵消体力上限的四成（${shieldReduction(maxHealth)} 点）。` },
    ];
    return [];
  }
  function start(id, world) {
    const { maxHealth, maxSpirit } = attributes(world);
    const battle = { id, round: 1, health: maxHealth, maxHealth, spirit: maxSpirit, maxSpirit,
      armor: foes[id].armor, shield: world.equipped.weapon === "lid", outcome: null,
      snapReadyAt: 1, counterReady: false, sweepNext: false,
      effect: "", turns: [{ round: 0, text: foes[id].intro }] };
    if (Object.hasOwn(duels, id)) {
      battle.duel = { seed: Math.floor(Math.random() * 0x100000000), move: guards[id]?.order[0] || "gather" };
      if (!guards[id] && roll(battle.duel) < .35) battle.duel.move = "jab";
    }
    return battle;
  }
  function intent(battle) {
    if (battle.duel) return duels[battle.id][battle.duel.move];
    if (battle.id === "thor" && battle.sweepNext) return sweep;
    const moves = foes[battle.id].moves;
    return moves[(battle.round - 1) % moves.length];
  }
  function roundReport(battle) {
    const last = battle.turns[0];
    if (!last.round) return { label: "交手", title: "选择招式", hint: "优先度相同时，身法高的一方先动。" };
    return { label: "上一回合", title: last.foeMove || "回合已结算",
      hint: last.summary || last.text, charging: last.charging === true };
  }
  function commands(battle, world) {
    if (battle.outcome) return [];
    const foe = foes[battle.id], hero = attributes(world);
    const cooldown = Math.max(0, (battle.snapReadyAt ?? 1) - battle.round);
    const hit = damage(hero.attack, 0, foe.defense);
    const hitDesc = `基础伤害 ${hit}。抓住破绽时额外 +${hero.technique}。`;
    const options = [
      { id: "hit", name: foe.hit, desc: hitDesc },
      { id: "snap", name: snap.name, desc: cooldown ? `冷却中，还需 ${cooldown} 回合。` : `可打断术法重招。免费，随后冷却 ${snap.cooldown} 回合。`, disabled: cooldown > 0 },
    ];
    if (battle.duel && world.equipped.weapon !== "lid") options.push({ id: "stance", ...stance });
    if (world.equipped.weapon === "seal") options.push({ id: "tide", name: tide.name, desc: `耗 ${tide.cost} 灵力，伤害 ${damage(hero.attack, hero.technique, foe.defense)}。可打断术法重招。`, disabled: battle.spirit < tide.cost });
    if (world.equipped.weapon === "lid") {
      options.push({ id: "brace", ...brace });
      if (battle.counterReady) options.push({ id: "counter", name: counter.name, desc: `仅本回合可用，伤害 ${damage(hero.attack, 2 * hero.technique, foe.defense)}。` });
    }
    if (world.inventory?.pill > 0) options.push({
      id: "pill", name: `服${pill.name}`,
      desc: battle.spirit === battle.maxSpirit ? `灵力已满。剩余 ${world.inventory.pill} 枚。`
        : `恢复 ${pill.recovery} 点灵力，占用本回合。剩余 ${world.inventory.pill} 枚。`,
      disabled: battle.spirit >= battle.maxSpirit,
    });
    if (battle.duel) for (const option of options) option.priority = priorities[option.id];
    return options;
  }

  function initiative(plan, playerPriority, foePriority, hero, foe) {
    if (playerPriority !== foePriority) return { playerFirst: playerPriority > foePriority, reason: "招式优先度较高" };
    if (hero.speed !== foe.speed) return { playerFirst: hero.speed > foe.speed, reason: "同优先度下身法较高" };
    return { playerFirst: roll(plan) < .5, reason: "同速争先" };
  }
  function turn(battle, world, id, motions) {
    const command = commands(battle, world).find(option => option.id === id && !option.disabled);
    if (!command) return false;
    const move = intent(battle), foe = foes[battle.id], hero = attributes(world);
    const order = battle.duel ? initiative(battle.duel, command.priority, move.priority, hero, foe) : { playerFirst: true };
    const interrupted = order.playerFirst && (id === "snap" || id === "tide") && move.power !== undefined && !move.physical;
    const blocked = order.playerFirst && id === "brace" && move.heavy;
    const parried = order.playerFirst && id === "stance" && move.physical;
    const lines = [];
    const hp = battle.health, armor = battle.armor;
    let acted = false;
    if (battle.duel) lines.push(`${order.playerFirst ? "灭霸" : foe.title}先手（${order.reason}）。`);
    battle.counterReady = false;
    battle.sweepNext = !battle.duel && interrupted && !!move.charged;
    battle.effect = move.exposed ? "cool" : "review";

    function show(side, cue, text, impact) {
      lines.push(text);
      motions?.push({ side, cue, text, impact });
    }
    function strike(name, power, opening = 0, cue = id) {
      const amount = Math.min(battle.armor, damage(hero.attack, power, foe.defense) + opening);
      battle.armor -= amount;
      const text = `灭霸使出${name}，${opening ? "抓到破绽，" : ""}打掉 ${amount} 点${meterName(battle.id)}。`;
      show("hero", cue, text, { stat: "armor", value: battle.armor, amount });
    }
    function playerAction() {
      switch (id) {
        case "hit": strike(command.name, 0, move.exposed ? hero.technique : 0); break;
        case "counter": strike(counter.name, 2 * hero.technique); break;
        case "tide": battle.spirit -= tide.cost; strike(tide.name, hero.technique); break;
        case "pill":
          world.inventory.pill--;
          battle.spirit += pill.recovery;
          show("hero", "pill", `灭霸服下${pill.name}，灵力 +${pill.recovery}。`);
          break;
        case "brace": show("hero", "guard", "灭霸架起炉盖。"); break;
        case "stance": show("hero", "guard", "灭霸沉肩，等对手近身。"); break;
        case "snap":
          battle.snapReadyAt = battle.round + snap.cooldown + 1;
          show("hero", "snap", interrupted ? "灭霸打了个响指，来招当场卡住。" : "灭霸打了个响指，山谷回了一声。");
          break;
      }
    }
    function foeAction() {
      acted = true;
      if (interrupted) {
        battle.effect = "interrupt";
        show("foe", "interrupted", battle.id === "scaleBeast" ? "归零扣咔哒一跳，悬砣滑回槽内。半丁压秤被打断。" : `${move.title}被打断。`);
      } else if (blocked) {
        battle.counterReady = true;
        show("foe", "blocked", `${move.title}撞上炉盖。下一回合可反震。`);
      } else if (move.power !== undefined) {
        const incoming = damage(foe.attack, move.power, hero.defense);
        const guard = parried ? hero.technique : 0;
        const absorbed = battle.shield ? Math.min(shieldReduction(battle.maxHealth), incoming) : 0;
        const shieldText = battle.shield ? `裂纹炉盖挡下 ${absorbed} 点伤害。` : "";
        battle.shield = false;
        const amount = Math.min(battle.health, Math.max(0, incoming - guard - absorbed));
        battle.health -= amount;
        if (amount) battle.effect = "penalty";
        const resisted = Math.max(0, foe.attack + move.power - incoming);
        const text = `${shieldText}${foe.title}使出${move.title}，防御抵去 ${resisted} 点${parried ? `，沉肩再挡 ${Math.min(guard, incoming)} 点` : ""}，体力 −${amount}。`;
        show("foe", move.charged ? (battle.id === "riverWarden" ? "flood" : "thunder") : "attack", text, { stat: "health", value: battle.health, amount });
        if (parried && battle.health) strike("沉肩还手", 0, 0, "counter");
      } else if (battle.duel?.move === "gather") {
        show("foe", "charge", `${foe.title}使出${move.title}。`);
      } else show("foe", move.exposed ? "cool" : "review", `${foe.title}忙着${move.title}。`);
    }
    if (order.playerFirst) {
      playerAction();
      if (battle.armor) foeAction();
    } else {
      foeAction();
      if (battle.health) playerAction();
    }
    if (battle.armor === 0) {
      battle.outcome = "victory";
      battle.effect = "victory";
      lines.push(foe.prize ? `${foe.victory}，获得${foe.prize}。` : foe.victory + "。");
    } else if (!battle.health) battle.outcome = "defeat";
    const result = interrupted ? " · 已打断" : blocked ? " · 已格挡" : "";
    battle.turns.unshift({ round: battle.round, text: lines.join(""),
      foeMove: acted ? move.title + result : "对手未及出招",
      charging: acted && battle.duel?.move === "gather",
      summary: `体力 −${hp - battle.health}　对手${meterName(battle.id)} −${armor - battle.armor}`,
    });
    battle.turns.length = Math.min(12, battle.turns.length);
    if (!battle.outcome) {
      battle.round++;
      if (battle.duel) {
        if (guards[battle.id]) battle.duel.move = nextGuardMove(battle, blocked, interrupted);
        else battle.duel.move = battle.id === "riverWarden" ? nextWardenMove(battle.duel) : planNext(battle.duel, interrupted);
      }
    }
    return true;
  }
  return { foes, snap, stance, slots, qualities, gear, loadout, pill, realmId, attributes, artifactEffects, validPlan, start, intent, roundReport, techniques, meterName, commands, turn };
})();

if (typeof module !== "undefined" && module.exports) module.exports = Encounters;
