"use strict";

const CanalChart = (() => {
  const title = "雨后旧渠图";
  const items = {
    gatePrint: ["闸石拓印", "石纹里岔出两股水，在一排踏脚石前合流。角上有个倒刻的「七」字。"],
    loftSlip: ["晒谷簿夹页", "纸上记着七号渡口的脚钱。末行小字写着「浅时踩石过河，水深才雇船」。"],
    alignedChart: ["校合的旧渠图", "旧图上的七号渡口叫雁回渡。青瓦郡的界线画到这里，水脉还往北走。"],
    reviewReceipt: ["复勘回执", "西厢收下旧图。新界桩暂缓入土，灭家村也领到一份可以签注的复勘告示。"],
    borderCopy: ["雁回渡拓片", "图角留着郡界七号桩的走法。北岸有鉴河宗的勘井，你把这条路带在了身上。"],
  };
  const endings = {
    filed: "学宫收图立案，暂缓钉设新界桩。复勘告示贴到了灭家村，回执在背包里。",
    copied: "你留下雁回渡拓片，把北岸勘井的走法记在背面。废渠岸边多了一个朝北的石记。",
  };
  const finding = "雁回渡的位置对上了。灭霸把地册压在渠图上，两条田界严丝合缝，唯独水脉穿过郡界还往北走。图角的收件印属于北岸鉴河宗，日期比仙盟重划灵田早了十二年。";
  function stage(s) {
    if (!s.waterCase?.outcome || !["ferry", "granary"].includes(s.firstRain)) return null;
    const inv = s.inventory;
    if (inv.reviewReceipt) return "filed";
    if (inv.borderCopy) return "copied";
    if (inv.alignedChart) return "choose";
    if (inv.gatePrint || inv.loftSlip) return "archive";
    return s.firstRain === "ferry" ? "gate" : "loft";
  }
  function valid(s) {
    const inv = s.inventory;
    const held = Object.keys(items).filter(id => inv[id]);
    if (!held.length) return true;
    const clue = s.firstRain === "ferry" ? "gatePrint" : "loftSlip";
    const other = clue === "gatePrint" ? "loftSlip" : "gatePrint";
    return Boolean(stage(s) && inv[clue] && !inv[other]
      && held.every(id => inv[id] === 1)
      && [inv.alignedChart, inv.reviewReceipt, inv.borderCopy].filter(Boolean).length <= 1);
  }
  function scene(s, place) {
    const current = stage(s);
    if (current === "filed" && place === "village") return "田头贴出一张复勘告示。灭建国在「旧界所在」一栏摁了泥手印，旁边三家也把自己的田埂画了上去。";
    if (current === "copied" && place === "canal") return "灭霸照拓片在渠岸叠了三块石头。顺着最尖的那块望去，山缝间隐约露出雁回渡的北坡。";
    return "";
  }
  function orders(s, add, log) {
    const current = stage(s);
    if (current === "gate" && s.place === "canal") {
      add("traceGate", "拓下闸石背纹", "回到挂渡索的闸口，看看绳头磨亮了什么。", () => {
        s.inventory.gatePrint = 1;
        log(s, "渡索蹭掉一块青苔，露出倒刻的「七」。灭霸拿纸捶出两道水岔和一排踏脚石。钢铁侠当年画的旧渠图上，这一角恰好缺了。带拓印去学宫西厢对图。", "chart");
      });
    } else if (current === "loft" && s.place === "town") {
      add("unfoldLoft", "揭开晒谷簿夹页", "回到镇桥阁楼，把垫过湿谷袋的账簿翻过来。", () => {
        s.inventory.loftSlip = 1;
        log(s, "谷壳掉进书脊，卡开了两张粘在一起的纸。夹页上记着七号渡口的船钱，下头还有一行退账：「今日水浅，全员踩石过河。船夫亦然。」页脚的学宫卷号还在，去西厢找原图。", "chart");
      });
    } else if (current === "archive" && s.place === "academy") {
      add("alignChart", "到西厢核对旧渠图", "把随身凭证与旧图上的三处水工遗迹对照。", () => {
        s.inventory.alignedChart = 1;
        log(s, finding, "chart");
      });
    } else if (current === "choose" && s.place === "academy") {
      add("fileChart", "交图请学宫复勘", "交出校合图，领取回执，让村里人也能在告示上标出旧田界。", () => {
        delete s.inventory.alignedChart;
        s.inventory.reviewReceipt = 1;
        log(s, "西厢书吏把新界桩从明日的工单里划掉，开了张复勘回执。灭霸要了两张告示。「一张贴村里，一张给鸭子。它们比你们先知道水往哪走。」", "chart");
      });
      add("copyChart", "留拓片自行追查", "将原图放回卷架，带走雁回渡拓片，在废渠岸边记下北行方向。", () => {
        delete s.inventory.alignedChart;
        s.inventory.borderCopy = 1;
        log(s, "灭霸把图角拓在纸背。北岸那口勘井边，鉴河宗连盖了三个收件印。他把原卷插回去，夹页仍露出一线。下回找图的人也能把它翻出来。", "chart");
      });
    }
  }
  return { title, items, endings, finding, stage, valid, scene, orders };
})();
if (typeof module !== "undefined" && module.exports) module.exports = CanalChart;
