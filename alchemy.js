"use strict";

const Alchemy = (() => {
  const title = "丹炉说你火候不端正";
  const patterns = {
    simple: {
      name: "归元阵", pills: 1,
      points: [[78, 211], [78, 131], [150, 66], [222, 131], [222, 211]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [1, 3]],
    },
    double: {
      name: "三花聚气阵", pills: 2,
      points: [[150, 52], [235, 101], [235, 199], [150, 248], [65, 199], [65, 101]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 2], [2, 4], [4, 0]],
    },
  };
  function canStart(pattern, node) {
    const odd = pattern.points.map((_, i) => pattern.edges.filter(edge => edge.includes(i)).length % 2);
    return !odd.includes(1) || odd[node] === 1;
  }
  function edgeId(pattern, a, b) {
    return a === b ? -1 : pattern.edges.findIndex(edge => edge.includes(a) && edge.includes(b));
  }
  function validPath(pattern, path) {
    if (!Array.isArray(path) || path.length > pattern.edges.length + 1) return false;
    const used = new Set();
    for (const [i, node] of path.entries()) {
      if (!Number.isInteger(node) || !pattern.points[node]) return false;
      if (i === 0) {
        if (!canStart(pattern, node)) return false;
      } else {
        const edge = edgeId(pattern, path[i - 1], node);
        if (edge < 0 || used.has(edge)) return false;
        used.add(edge);
      }
    }
    return true;
  }
  function legacy(b) {
    return b && b.pattern === undefined && b.path === undefined &&
      Number.isInteger(b.round) && b.round >= 0 && b.round <= 2 &&
      Number.isInteger(b.heat) && b.heat >= 2 && b.heat <= 8 && [-1, 0, 1].includes(b.wind);
  }
  function resume(s) {
    if (legacy(s.brew)) {
      // Two old rounds already earned the right to collect a pill.
      const paths = [[], [1, 0, 4], [1, 0, 4, 3, 2, 1, 3]];
      s.brew = { pattern: "simple", path: paths[s.brew.round] };
    }
  }
  function valid(s) {
    if (s.alchemyStage !== undefined && !["inspect", "learned"].includes(s.alchemyStage)) return false;
    if ((s.alchemyStage === "learned") !== (s.inventory.pillRecipe === 1) || (s.inventory.pillRecipe ?? 0) > 1) return false;
    const b = s.brew;
    return b === undefined || Boolean(s.alchemyStage === "learned" && b &&
      (legacy(b) || (Object.hasOwn(patterns, b.pattern) && validPath(patterns[b.pattern], b.path))));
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
  function fire(s, action, log) {
    if (s.place !== "academy" || s.battle || s.alchemyStage !== "learned") return false;
    const b = s.brew;
    if ((action === "light" || action === "lightDouble") && !b && s.inventory.herb > 0) {
      s.inventory.herb--;
      s.brew = { pattern: action === "light" ? "simple" : "double", path: [] };
      return true;
    }
    if (!b) return false;
    const pattern = patterns[b.pattern];
    if (b.path.length === pattern.edges.length + 1) {
      if (action !== "collect") return false;
      s.inventory.pill = (s.inventory.pill || 0) + pattern.pills;
      log(s, `开炉收得回气丸 ×${pattern.pills}，已收入背包。`);
      delete s.brew;
      return true;
    }
    if (action === "reset" && b.path.length) { b.path = []; return true; }
    if (!Number.isInteger(action) || !validPath(pattern, [...b.path, action])) return false;
    b.path.push(action);
    return true;
  }
  return { title, patterns, canStart, edgeId, valid, resume, orders, fire };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Alchemy;
