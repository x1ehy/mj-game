"use strict";

const Alchemy = (() => {
  const title = "丹炉说你火候不端正";
  const controls = { stoke: 2, hold: 0, vent: -2 };
  const winds = [-1, 0, 1];
  const nextWind = random => winds[Math.min(2, Math.floor(random() * winds.length))];
  function valid(s) {
    if (s.alchemyStage !== undefined && !["inspect", "learned"].includes(s.alchemyStage)) return false;
    if ((s.alchemyStage === "learned") !== (s.inventory.pillRecipe === 1) || (s.inventory.pillRecipe ?? 0) > 1) return false;
    const b = s.brew;
    return b === undefined || (s.alchemyStage === "learned" && b && Number.isInteger(b.round) && b.round >= 0 && b.round <= 2 &&
      Number.isInteger(b.heat) && b.heat >= 2 && b.heat <= 8 && winds.includes(b.wind));
  }
  function orders(s, add, log) {
    if (s.place !== "academy") return;
    if (!s.alchemyStage) add("inspectPills", "去东厢看看焦丹", "药童正拿小锉刀给回气丸刮锅巴。", () => {
      s.alchemyStage = "inspect";
      log(s, "药童递来一枚焦丹。炉上的铜尺指着「文火」，底下的砖却烤裂了。钢铁侠留下字条：「替我看看铜尺背面的箭头。」");
    });
    if (s.alchemyStage === "inspect") add("correctScale", "翻看炉温铜尺，校正刻度", "箭头朝下，最烫的一端却写着文火。", () => {
      s.alchemyStage = "learned";
      s.inventory.pillRecipe = 1;
      s.inventory.herb = (s.inventory.herb || 0) + 1;
      log(s, "灭霸把倒装的铜尺翻正。药童松了口气：「原来回气丸不用削皮。」他递来回气丸丹方和一株引气草，把备用小炉让给你。");
    });
  }
  function fire(s, action, log, random = Math.random) {
    if (s.place !== "academy" || s.battle || s.alchemyStage !== "learned") return false;
    const b = s.brew;
    if (action === "light" && !b && s.inventory.herb > 0) {
      s.inventory.herb--;
      s.brew = { heat: 4, round: 0, wind: nextWind(random) };
      return true;
    }
    if (!b) return false;
    let pills = 0;
    if (action === "collect" && b.round === 2) pills = 1;
    else if (Object.hasOwn(controls, action)) {
      b.heat += controls[action] + b.wind;
      if (b.heat >= 2 && b.heat <= 8) {
        if (++b.round < 3) { b.wind = nextWind(random); return true; }
        pills = b.heat >= 4 && b.heat <= 6 ? 2 : 1;
      }
    } else return false;
    if (pills) s.inventory.pill = (s.inventory.pill || 0) + pills;
    log(s, pills ? `开炉收得回气丸 ×${pills}，已收入背包。` :
      b.heat < 2 ? "炉火熄了，药泥没能成丸。这炉引气草已用尽。" : "炉底冒出焦烟，药泥结了锅巴。这炉引气草已用尽。");
    delete s.brew;
    return true;
  }
  return { title, controls, valid, orders, fire };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Alchemy;
