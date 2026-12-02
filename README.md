# 扎啤修仙传

一款以爱慕杰宇宙校园篇的灭霸为主角的网页修仙沙盒。故事从爱慕杰大陆的青瓦郡开始，爱慕杰大陆位于人界东部。玩家可以走不同的修炼路线，干预各地争端，也可以先去别处游历。战斗使用指令回合制。

## 开始游历

[浏览器在线试玩](https://x1ehy.github.io/mj-game/)

## 游戏版本

版本号显示在开始菜单和山河图郡历下方。`v0.6.1` 更名为《扎啤修仙传》，调整战斗首屏、场景转场和手机摊位交互。交易和任务会在操作旁显示变化，战斗音效可在开始菜单或战斗中关闭。

`v0.6.2` 将考勤丹炉的攻击提高至 4,200，功德水表的架势提高至 16,000。

`v0.7.0` 开放雁回渡，两种旧渠图结局都能接续，北岸有一场可选战斗。突破炼气中期增加归元一关。

`v0.8.0` 开放学宫一笔画炼丹与北岸渡务所主线「人在北岸，户口还在河里」。丹阵与收丹规则见 [alchemy.js](alchemy.js)，砝码、催缴单与两条翻案路径见 [north-bank.js](north-bank.js)。

`v0.9.0` 开放北干渠总栈。拿到催缴册夹页后可到夜班账房决定本轮放水，沿分水闸与试水田核账，再挑战三日代班河伯。回灭家村验水结案，两种选择各有田况、对白与纪事。六场战斗统一为暗中选招，按优先度与身法判先手，首次胜负结算后可在郡中纪事查看敌方情报。章节规则和水位线索见 [canal-depot.js](canal-depot.js)，跨路线回归见 [总栈测试](tests/canal-depot.test.js)。

- 修复问题、小幅调整画面或数值时升补丁号，例如 `v0.1.1`。
- 新玩法、地图或剧情章节随次版本发布，例如 `v0.2.0`。
- 准备发布时，在 PR 更新山河图上的版本号。PR 合入 `main` 且 GitHub Pages 部署成功后，给部署对应的提交打同名 Git 标签，并在 GitHub Release 记下更新内容。存档格式独立编号。

## 人工开发指南

### 按改动目标找文件

| 想改什么 | 从哪里改 | 到哪里核对 |
| --- | --- | --- |
| 怪物强度、招式与先手 | [encounters.js](encounters.js) 的 `foes` 管属性和战法，`duels` 汇总招式。玩家各境界的基础属性在 `realms`。 | `turn` 结算并预选后续招式，`roundReport` 只读取已结束的回合。伤害看 `damage`，先手看 `initiative`。[常规遭遇测试](tests/world.test.js) · [敌情测试](tests/enemy-intel.test.js) |
| 修为、突破与调息 | [world.js](world.js) 的 `breakthroughs` 定义目标境界、所需修为和引气草，`dailyOrders` 处理吐纳与晋级扣费。[cultivation-trial.js](cultivation-trial.js) 的 `routes` 和 `techniques` 定义穴位、气息范围和调息幅度。 | 新增境界时同步检查 `realmNames`、战斗的 `realms` 和 [game.js](game.js) 的星图 `realmMilestones`。[突破测试](tests/cultivation-trial.test.js) |
| 物品、装备与掉落 | [world.js](world.js) 的 `items` 汇集物品名称和用途，`marketPrices` 管价格，`canalOrders` 管废渠探索掉率，`fight` 处理胜利掉落。[encounters.js](encounters.js) 的 `gear` 管装备槽位、品质和加成。 | [game.js](game.js) 的 `bagCategories` 管背包分类，`itemArt` 选图，装备图放在 [art/items](art/items)。[装备测试](tests/tasks-and-slots.test.js) · [探索测试](tests/exploration.test.js) |
| 田契、地图行动与人物行程 | [world.js](world.js) 的 `places` 定义地点，`people` 定义日常行程，`locationOf` 结合剧情算出人物实际所在。各地的行动由 `orders` 汇总，`passDay` 推进日期和到期事件。 | 改交割日、行动耗时或人物去向后，检查提前办结、错过期限和事后补救三条路径。[世界规则测试](tests/world.test.js) |
| 章节剧情与对白 | [water-case.js](water-case.js) 管水案听证日程、证词和裁决。[first-rain.js](first-rain.js) 管祠堂对白 `shelterLines`、抢修或保种分支。[canal-chart.js](canal-chart.js) 管旧渠图线索、凭证和结局。开场两幕的文字与配图在 [game.js](game.js) 的 `prologue`。 | [水案测试](tests/water-case.test.js) · [大雨测试](tests/first-rain.test.js) · [旧渠图测试](tests/canal-chart.test.js) |
| 任务追踪与地点定位 | [quests.js](quests.js) 的 `list` 根据当前存档生成任务和下一步，`tracked` 选择追踪项。[game.js](game.js) 的 `localScenes` 把行动放到镇内或废渠的具体交互点。 | 从纪事点「定位」，按指引抵达，确认目标行动可选，做完后指引会更新。[任务测试](tests/tasks-and-slots.test.js) |
| 界面与读档 | [index.html](index.html) 定义页面结构和脚本加载顺序，[game.js](game.js) 连接按钮、场景与存档校验。[save-slots.js](save-slots.js) 读写三个槽位，[world.js](world.js) 的 `fresh`、`upgradeSave`、`resumeSave` 分别处理新档、旧档迁移和恢复游历。 | 人物布局看 [character.css](character.css)，装备图标与品质色看 [exploration.css](exploration.css)，场景切换看 [scene-views.css](scene-views.css)。[存档槽测试](tests/save-slots.test.js) |

### 常见修改怎么落地

- **调一次怪物伤害。** 例如在 `encounters.js` 中搜索「考勤丹炉」，即可找到 `foes` 下的 `furnace` 条目。当前丹炉攻击为 4,200，「喷扣分符」威力为 3,600。对炼气初期、空装、防御 1,200 的灭霸，一次未打断的命中应扣 6,600 体力。改完各打一场，分别验证硬吃伤害和响指打断，并检查血条、上一回合摘要与战斗记录。
- **加一件普通装备。** 以 `sluiceLeggings`（渠工绑腿）为例，全仓搜索这个 ID，就能串起名称、槽位、加成、图标和获得方式。新物品沿用同一个新 ID 串起上述入口。装备会从 `gear` 自动进入背包分类，材料和丹药需要检查各自的分类列表。若设计为一次性掉落，分别试未命中、首次命中和持有后再次探索，再穿上、换下并读档核对属性。
- **改一段剧情。** 只改台词可直接找对应章节的对白。若新增选项，在该章节的 `orders` 写出现条件、行动 ID 和结果，再用同一行动 ID 接任务指引及内景交互点。沿每条可选路线走到下一步，在选择前后各读档一次，检查奖励次数、日期和后续对白。可选见闻或隐藏内容按设计决定是否进入任务列表。
- **保住旧存档。** 物品、境界和章节阶段的内部 ID 会写入存档。只改显示名称时保留 ID。确实要替换 ID 或新增必填字段时，同时检查 `game.js` 的 `validSave` 和对应章节的 `valid`。读取顺序是先校验再迁移，先让旧格式通过校验，再在 `upgradeSave` 中转换。用改动前创建的档案实际续玩，战斗中途刷新应回到开战前。

### 本地验证和提交

在仓库根目录直接打开 `index.html` 即可试玩，自动化测试使用 Node.js 自带的测试运行器。只验证本次改动时可指定测试文件，提交前运行全套。

```sh
node --test tests/world.test.js tests/exploration.test.js
node --test
git diff --check
```

手动试玩可选一个空槽，保留旧档做兼容检查。涉及画面、装备或对白时，从玩家实际使用的按钮走一遍，在 PC 和手机横屏检查点击区域、返回路径和文字遮挡。提交到开发分支，向 `main` 发起 PR，说明改了哪些规则、用什么存档或路线验证过。合并后的版本与发布步骤见上方「游戏版本」。

## 游历操作

双击 [index.html](index.html) 打开开始菜单。点「继续游历」回到最近玩的有效存档，或去「选择存档」挑选三个槽位之一。旧版单档沿用原来的存储位置，显示为槽位 1。用同一浏览器从同一地址打开即可续玩。新开游历时可读两幕图文序章，也可跳过，随后从灭家村第 1 日开始。

游戏可以离线运行。地图行动会自动保存。战斗打到一半刷新、回菜单再选档或关闭网页后重新进入，都会回到开战前，战中消耗的丹药随之恢复。胜负结算、首次掉落和主动撤退会保存结果。旧版战中档的丹药按它保留的回合记录补回。

在 PC 山河图上，点左下角的灭霸可查看详细属性。右侧行动随所选地点变化。按 `B` 打开背包，按 `J` 查看纪事，按 `Esc` 合上面板。系统开启「减少动态效果」时，赶路和场景切换会即时完成。

地图的「追踪任务」显示下一步动作、地点和日期。点「定位」可查看路线或找到本地行动，确认动身才会赶路。在郡中纪事可切换要追踪的事，或查看已办结的结果。第五日错过田契交割后仍可申诉。水案会按剩余天数、人物行踪和手中凭据推算还能递交的方案。

抵达废渠后可在内景点击闸口、渠边药圃和试锤台，分别查看查闸、采药和切磋等行动。任务定位会标出对应地点。点「回山河图」可以继续去别处。切换地图和查看地点都不耗日。

抵达青瓦镇后可在药摊按每株 2 灵石出售引气草，按每枚 2 灵石购买回气丸，成交后余额立即更新。点火箭摊位里的校服可与当前身体装备对比，再花 5 灵石购买。火箭外出时摊位显示去向及预计出摊日。桥头茶棚每天会报钢铁侠的行踪，偶数日可帮茶摊寻找送错的茶。手机点摊位后，交易面板在场景下方展开，点「收起摊位」回到集市图。

在地图或战斗中，点击「菜单」可返回开始画面。点击「清除存档」或按 `Shift + Delete` 可打开当前槽位的警告框，也可从选档列表清除指定档位。按 `Esc` 或选「保留存档」可取消。确认清除后回到选档列表。

点地图上的地名先看行程，再选「动身」才会过一天。「人物」里能查境界、属性、招式和突破条件。「背包」可查看随身物品、比较法器，或在地图上换装。「郡中纪事」里能查熟人今明两日的行踪。赶路、歇脚、吐纳、采草、清理闸脚和收谷各耗一日，问话、递状和战斗不推进郡历。

| 废渠探索装备 | 获得方式 | 属性 |
| --- | --- | --- |
| 渠工绑腿（凡品，裤子） | 到渠边药圃采引气草，每次有 20% 概率额外拾得。 | 体力上限 +600，防御 +100 |
| 水纹护腕（良品，配饰） | 重开废渠后清理闸脚，每次得 1 灵石，有 15% 概率额外拾得。 | 防御 +300 |

两件装备在同一存档各可拾得一次。

| 想试的玩法 | 开局可以怎么走 |
| --- | --- |
| 保住田契 | 在灭家村向灭建国要水脚收条，到学宫翻旧档，当堂对证。再去找灭建国，他愿意引荐钢铁侠传授行气心得。 |
| 谈笔买卖 | 第一日动身去青瓦镇，次日火箭在茶棚。付钱或欠他一株引气草能留耕。买家以后会参与分成。 |
| 先修炼或战斗 | 去废渠采引气草，积攒 4 修为可突破炼气中期。打赢功德水表能拿分水令，次日到灭家村参加水费听证。 |
| 看世界自行变化 | 花四天游历或歇脚。若此前无人干预，第五日管事就来收田。之后仍可签佃约，或补齐证据和 2 灵石申诉。 |

新手提示会在开局、领到草鞋和开始切磋时出现，可以在郡中纪事关闭或恢复。带「见闻」的地点行动会随日子和当地事务变化，完成后奖励自动入包。炼气中期后可继续修炼，累积 12 修为和 3 株引气草可尝试突破至炼气后期。人物页可查看进度。

在人物页点「修为」可随时查看修为星图、境界和突破进度。备齐材料后可从星图开始突破，或在地图点「冲击炼气中期」或「冲击炼气后期」。调息招式随当前穴位展开，也可用 `1`、`2`、`3` 出招。每关把该关气息和所选调息招式计入当前灵气，落在安全范围内即过关。中期和后期都是四关，后期聚气和散气各限一次。失败可重试。通关才扣材料并保存境界，晋级动画沿穴位行进，然后点亮新境界对应的星。

<details>
<summary>打坐场景配图</summary>

突破场景使用用户提供的[灭霸打坐全身图](art/locations/cultivation-night.webp)。穴位按坐姿定位，境界星显示在人物上方的夜空中。

</details>

<details>
<summary>序章配图（内置 ImageGen）</summary>

序章第一幕沿用青瓦郡山河图，第二幕使用[村口告示](art/locations/village-notice.webp)。

> A wide landscape 16:9 storybook illustration for an original Chinese cultivation RPG, view from the roadside of a historic village at early morning. In the foreground to the right, an old unpainted wooden notice board anchored on two timber posts and a few layers of rice paper pinned to it, the largest fresh sheet turned slightly toward the viewer, restrained seal-colored blot at a corner. No writing or pseudo-writing of any kind on the paper. To the left a narrow muddy footpath leads toward rice terraces, low gray roof cottages and low meadow walls, broken straw by an irrigation ditch. Distant jade green hills soft with mist. A detailed Chinese antique woodblock print in fine engraved charcoal contours, tight cross-hatching, muted mineral jade and ochre, worn cream paper. Letterbox composition, very clear foreground timber board silhouetted against the pale dawn, simple readable shapes at small scale. Earnest rural atmosphere with a humble slightly crooked notice board. No people, characters, weapons, modern equipment, logos, text or UI.

</details>

### 青瓦郡的第二件事 · 水表拆了，谁来交水费？

在废渠打赢功德水表后，推进一天即可在灭家村田头见到三人。拆表后的第二天，钢铁侠去废渠查齿，火箭去青瓦镇估价，灭建国留村。第三天三人回村。第五天清晨落印，最后可以递案的是拆表后的第四天。山河图和郡中纪事会写出具体日期。旧版存档若已拆表，学宫从载入时的游戏日期起公示，玩家有完整的四天听证期。

<details>
<summary>四种水案结局与后续玩法（含剧透）</summary>

| 方案 | 资格和走法 | 结案后 |
| --- | --- | --- |
| 三户轮灌 | 向灭建国取量斗，到废渠试水，再回村交斗立约。 | 全村免水票，废渠每次能采两株引气草。 |
| 灭家免票 | 先欠下火箭那株引气草，听证时为他的包闸约作保。 | 草债勾销，灭家免票，其余农户仍缴费。既有地租照付。 |
| 学宫保修 | 曾受钢铁侠指点，找他验分水令，带签过字的验单回村。 | 学宫承担修闸费。废渠开放引流吐纳，一日得 2 修为、1 株草。 |
| 全村按茬收费 | 一直游历或修炼，到期前没有递案。 | 火箭接手水闸。灭家每次收谷扣 1 灵石水费，与地租分别结算。 |

随身量斗、验单、结案条款和已有田契都随存档保留。结案后，三人恢复平日行程。
</details>

### 青瓦郡的第一场大雨

水案落印后，回灭家村选「去祠堂檐下避雨」。檐下对话会显示双方人像，读到最后可直接决定跟钢铁侠查闸，或帮灭建国抢谷种。合上对话便回到山河图，选定路线后自动存档。四种旧判决决定谁带得来绳、绳从哪儿来。见到钢铁侠时还能打听当年是谁下令封闸。汛情告示会指明下一处地点，途中可以离开、切磋或读档再来。

开闸之后，从废渠动身回村可乘渡索，当日抵达。保住谷种后，村中公仓会雇人翻晒，一日工钱 2 灵石，失去田契也能做。郡中纪事保留水案判决、汛情进度和钢铁侠与你的这段交情。章节规则在 [first-rain.js](first-rain.js)。

祠堂对话里的钢铁侠和灭建国人像取自灭咩m的同一集，分别裁自约 4:32 和 4:44 的画面。灭霸沿用项目作者提供的蓝白校服截图。[《火箭和钢铁侠准备给灭霸一个生日惊喜》](https://www.bilibili.com/video/BV1oQsE62E1y/)

<details>
<summary>祠堂雨景背景（内置 ImageGen）</summary>

[祠堂檐下](art/locations/village-shelter.webp) 用于大雨剧情的对话场景。

> Use case: stylized-concept. Wide 3:2 full-bleed scene for a Chinese cultivation role-playing game. View standing under the covered eaves of a humble historic ancestral hall in a riverside Jiangnan village during steady afternoon rain, looking outward past timber posts toward wet stone courtyard and terraced gray tile roofs. Dark wooden beams at top and side, pale desaturated daylight and rainy foothills in upper center. A warm paper lantern hangs under one eave, and some sacks and plain wooden benches are tucked discretely far to the side. Show glistening wet flagstones and fine rain beyond the shelter. Leave the lower half open and quieter behind where the game's dialogue and existing character portraits will go. Detailed rural antique Chinese woodblock watercolor, realistic architectural proportions and material textures, delicate hatched graphite, dark moss greens, water-blurred blue gray, muted warm tan, strong depth. No people, figures, animals, signage, characters, writing, watermark, border or interface.

</details>

<details>
<summary>田边听证桌场景图（内置 ImageGen）</summary>

[田边听证桌](art/locations/water-hearing.webp)

> Wide Chinese woodblock narrative illustration for an absurd cultivation game's rural water hearing. An outdoor battered clerk’s table set on a rice-field embankment, a brass gear from a broken irrigation meter, an abacus, a wooden water measure with a chipped rim, red greasy thumbprints on a blank claim paper. Low side-on three-quarter view, all key props clustered at center, distant teal sluice and curving rice terraces, a little black duck standing importantly on the clerk’s stool like a witness. Carved charcoal line work, muted clay vermilion and mineral green on buff paper, closely observed tactile objects, clear silhouettes, rustic comedy. Wide horizontal panoramic composition, atmospheric mid-morning, suitable as a compact illustrated chapter banner. No typography, no people, no borders, logos, or interface.

</details>

### 雨后旧渠图

完成「青瓦郡的第一场大雨」后，在郡中纪事追踪「雨后旧渠图」。恢复渡索的玩家去废渠闸口，保住公仓的玩家去青瓦镇桥头阁楼。两种结局的已有存档均可直接接续。点任务定位再动身，抵达时会展开对应地点和行动。

带上凭证去学宫西厢，根据石纹或渡钱账辨认七号渡口。可以合卷离开，已经核对的线索会存档。最后自行决定是否把图交给学宫，回村或重访废渠可看到选择带来的变化。

旧渠图在学宫西厢的案头展开。按 `Esc` 或点「合卷回学宫」回到开始验图的位置。

<details>
<summary>西厢旧渠图配图（内置 ImageGen）</summary>

[西厢案头的水工图](art/locations/old-canal-chart.webp) 上有木闸、踏石和镇桥三处遗迹。交互标记由游戏叠加。

> A single flat antique Chinese county waterworks survey map, historical landscape woodblock print on warm aged pale paper. Landscape 3:2 ratio, straight-on flat full sheet without any surrounding desk or border. Sparse carefully engraved terrain, pale malachite river and ink-black banks. A single river visibly flows from upper left to middle right then lower right. Exactly three unmistakable candidate landmarks, widely spaced. Left around (22%,32%) a straight timber sluice weir with posts crossing the river. Near center (54%,54%) the river splits around a little long gravel islet and rejoins at a clear shallow ford with a row of stepping stones that lead across the water. Lower right around (80%,77%) a substantial single-arched masonry bridge near tiled village roofs. Restrained woodcut-style cartography, hand-tinted washes, fold lines and small weathered corner creases. High legibility from a distance. Plenty of pale paper between landmarks. No writing, numbers, symbols, stamps, compass roses, labels, interface, border, hands, characters, props or text.

</details>

<details>
<summary>学宫西厢背景（内置 ImageGen）</summary>

[学宫西厢](art/locations/academy-archive.webp) 用作验图场景背景。

> Wide 3:2 environmental background illustration for a Chinese cultivation browser RPG, the west archive study of a modest rural academy. Immersive first-person eye-level view seated at an old broad wood writing desk, with a deep open darker center and spacious wide desk running all the way across the lower half, intended for a separate interactive parchment game asset to be overlaid. The bare desk is absolutely empty in the center. Add only an inkstone near far left edge, stacked old paper volumes far right near the edge, a tiny bronze lamp on a side table. In the background high latticed window left with cool muted daylight and distant impression of mountain pines, shelves of scrolls and an unlettered wooden rack on right. Rich antique Chinese woodblock watercolor illustration in delicate graphite and etched contours, natural old wood, subdued tea brown, dusty sage jade, deep green grey shadows, warm parchment highlights. Layered hand-drawn environmental art, authentic modest archive, darker and quieter than an exterior map. No people, no figures, no maps, no large paper or scroll at center, no readable writing, no symbols, no text, no labels, no interface, no border or frame.

</details>

### 雁回渡 · 今日照常停航

决定旧图去向后，回灭家村和灭建国去田边量水。地图随后开放雁回渡。拿回执可去码头找船工，拿拓片可从踏脚石过河。北岸勘井可出示沿途取得的凭证，也可和守井石狮交手。首次胜利掉落良品配饰「旧班牌」，防御 +200、身法 +80。剧情规则在 [yanhui-ferry.js](yanhui-ferry.js)，石狮的招式和数值沿用 [encounters.js](encounters.js) 的回合制战斗。

### 北岸渡务所 · 人在北岸，户口还在河里

探查雁回渡七号井后，山河图开放北岸渡务所。到公示栏揭下黄单后，可去旧秤棚按任意顺序取下三枚砝码，带空秤验单到柜台翻案。也可在柜台直接挑战镇秤铜兽。撤退或战败后仍可回去验秤。截回催缴单后，亲手翻到下一页取得催缴册夹页。郡历照常推进，信船会等玩家办完此案。

### 学宫东厢 · 回气丸丹方

抵达学宫后选「去东厢看看焦丹」，查明炉温铜尺倒装，领取丹方和首炉材料。每炉消耗一株引气草。归元阵有六脉，成丹一枚；三花聚气阵有九脉，成丹两枚。从双环阵眼起笔，按住鼠标或用手指沿刻线连续描过所有药脉。阵眼可以重复经过，每条线只能走一次。提前松手可用同一炉药重画，也可以切换「逐点连线」或用 Tab 和回车选点。每到一个阵眼便保存进度，读档后从笔尖所在的双环续画。全阵点亮后选「开炉收丹」。成丹进入背包，战斗中服用一枚恢复一点灵力。

## 沙盒方向草案

天门多年未开，各地宗门都缺灵气。仙盟开始凭名册重划灵脉，把人间学宫当成核验户籍和修为的地方。名单公布那天，灭霸发现灭建国耕了多年的灵田被登记成了无主地。乡里的争端会牵出各地宗门争夺灵脉的事，也给灭霸离开学宫、去别处修行的理由。

沙盒部分参考《鬼谷八荒》的跨地区探索、修炼路线和会自主行动的人物。[《鬼谷八荒》Steam 介绍](https://store.steampowered.com/app/1468810/_Tale_of_Immortal/?l=schinese)

### 玩家怎样度过一天

- **探索和修炼。** 去镇上交易、去废渠采集、闭关练功，或拜师进宗门。赶路和修炼推动日期。散修和宗门弟子可从不同渠道获得功法与突破材料。
- **和人物打交道。** 人物有去处、想做的事和自己信得过的人。火箭浣熊可能先把线索卖给别人，钢铁侠也会按日程离开学宫。帮过谁、欠过谁的人情，会影响后续能请动谁。
- **决定如何插手。** 可以谈条件、查证据、切磋或完全绕开一件事。事件到期后由在场人物继续推进。局势变化要体现在下次见面、地图资源或可用选项上。
- **打完拿东西。** 功法和法器改变回合指令，掉落能装配、交易或作为剧情凭证。用战利品突破境界后，可以去更远的地方。

### 第一块区域

地图先做灭家村、青瓦镇、学宫和废渠。首个争端是「第五天交割灵田」。玩家从第一天起就可以在村里修炼、去废渠采集、四处打听，或直接去见掌握名册的人。

| 玩家选择 | 世界变化 |
| --- | --- |
| 查旧档，找到能对证的地契 | 学宫撤销登记，灭建国保住灵田，也愿意介绍自己的故交。 |
| 找火箭牵线，跟买家谈条件 | 可以花灵石或欠一个人情换回使用权，但买家保留部分收益。 |
| 到废渠迎战占据水源的人 | 打赢后能重开灌渠，获得一件可装备的法器。地契争端依旧可以再去交涉。 |
| 闭关或游历，错过交割 | 买家接管灵田，回村时会看到新的管事和租用条件，之后仍能交涉。 |

### 开发顺序


1. 做能自由进出的四处地点和世界日期。走路、修炼或休息能过日，人物按日程移动，到了交割日就结算。
2. 加入可带走的证据、能交换的灵石和人情，以及能打完拿掉落的废渠遭遇。让同一个争端对不同做法给出可见的结果。
3. 加入境界突破、关系和存档。试玩要能证明玩家可以先修炼再处理争端，走不同途径后回村会看到不同结果，错过争端也能继续探索。

### 角色美术参考

灭霸穿蓝白校服，形象来自项目作者提供并确认可公开使用的两张校园篇截图。地图和听证对白使用原图缩制的小头像，人物档案和战斗使用压缩后的完整画幅。点选目的地查看路线时会提前加载当地场景。[板脸截图](art/characters/thanos-campus-stern.png) · [大笑截图](art/characters/thanos-campus-laugh.png)

战场上，灭霸在左侧迎敌，双方血条在上方，招式排列在场地下方。出手时的前倾姿势和肩臂轮廓参考了校园篇的画面。[《灭霸开大了》](https://www.bilibili.com/video/BV1vFnb6tEs7) · [《灭霸上课太不老实了》](https://www.bilibili.com/video/BV1ZqxN6kETy)

## 当前可选遭遇

到废渠选「上试锤台单挑托尔」即可切磋。水案落印后，入口叫「陪雷神验闸」。切磋不耗郡历，首次胜利掉落雷纹铁扣，可回地图换装再战。托尔先暗中选招，玩家再选招。双方按招式优先度出手，同档比较身法，同速随机。先手打倒对方即可结束本回合。

战斗开启后可在战场旁直接选招。详细数值和交手经过收在「战斗记录」里。结算或撤退后会回到开战前选中的地点和操作位置。

托尔花一回合举锤聚雷，下一回合必须落锤，落锤优先度为 −1。响指可抢先打断，引水诀可一边攻击一边打断，架盖接住重击后可以反震。普通锤招和换气在出手时揭晓。空手或佩戴分水令时，沉肩还手能减轻近身锤招并回击。

| 角色 | 体力或架势 | 攻击 | 防御 | 身法 |
| --- | ---: | ---: | ---: | ---: |
| 灭霸 · 炼气初期 | 10,000 | 3,000 | 1,200 | 200 |
| 灭霸 · 炼气中期 | 24,000 | 6,000 | 2,400 | 400 |
| 托尔 | 18,000 | 3,500 | 1,000 | 300 |

基础伤害取「攻击 + 招式威力 − 对方防御」，保底为攻击的 5%，向上取整。炼气初、中、后期的术法威力分别为 2,000、4,000、5,000。引水诀附加一倍术法威力，反震附加两倍。普攻抓到破绽可额外附加一倍术法威力。裂纹炉盖在每场首次受击时，最多抵消自身体力上限的四成。忽略装备加成与破绽，三个境界普攻托尔分别打 2,000、5,000、6,800 点。

六场交手均由对手先暗中定招，双方按优先度、身法判先手。选招时只展示上一回合的实际动作与损失。胜利或战败后，可以从结算页或「郡中纪事 → 敌方情报」查看该对手的战法、属性与招式。情报按槽位保存。旧档凭战果、专属掉落和留存的败绩补录。中途撤退和读档回到战前都不会解锁。

战斗动画按实际出手顺序播放。命中时会浮出伤害数字，血条随之回落。托尔举锤聚雷后，锤头会亮起。点「跳过动画」可立即进入下一次选招，开启系统的减少动态效果时会直接显示结算。在水案听证中，灭霸会根据手里的凭据或欠下的人情接一句话。

### 装备与丹药

人物页有头部、身体、裤子、鞋子、配饰、武器六个部位。点一个部位可打开对应的背包筛选。不同部位的加成同时生效，换装只替换同部位，出战期间锁定穿戴。裂纹炉盖与分水令同属手持武器，分别提供架盖反震和引水诀。旧存档会将原来穿戴的物品迁入对应部位。

装备品质从低到高为凡品（白）、良品（蓝）、极品（紫）、仙品（金）、传说（红）、隐秘（彩）。青瓦郡的常规装备最高为极品。

| 物品 | 品质 | 获取与用途 |
| --- | --- | --- |
| 丹房护头帽 | 凡品 | 打赢考勤丹炉后在学宫库房领取。防御 +200。 |
| 渡口下田裤 | 凡品 | 修好田埂后在灭家村渡口领取。体力上限 +1,200。 |
| 踩泥草鞋 | 凡品 | 在灭家村帮灭建国修田埂，耗时 1 日。身法 +120。 |
| 点名簿护额 | 良品 | 丹炉停摆后，查看学宫窗台上的点名簿。体力上限 +900，防御 +100。 |
| 补过三回的校服 | 良品 | 火箭在青瓦镇时花 5 灵石购买。防御 +600。 |
| 渡口铜铃坠 | 良品 | 灵田有着落后，去灭家村渡口翻竹篮。体力上限 +700，身法 +60。 |
| 裂纹炉盖 | 极品 | 打赢考勤丹炉获得，可挡伤和反震。 |
| 分水令 | 极品 | 打赢功德水表获得，提供引水诀。 |
| 雷纹铁扣 | 极品 | 废渠首次赢下托尔时掉落。攻击 +700。 |

打赢考勤丹炉后，可找钢铁侠开丹房退货单，交给镇上的火箭换 4 灵石，或在学宫库房换 2 枚回气丸。青瓦镇药摊也卖回气丸，每枚 2 灵石。服药占一回合，恢复 1 点灵力，优先度为 0。若先被打倒，药丸留在背包里。

<details>
<summary>试锤台背景和九件装备插图（内置 ImageGen）</summary>

[试锤台空场](art/locations/sluice-trial-ground.webp) 用作托尔战的背景。角色和锤臂沿用旧版 [试锤台插画](art/locations/thor-inspection.webp) 中的画面，通过两层裁切显示。地点侧栏从山河图取景。[装备图集](art/items/equipment-atlas.webp) 按三行三列排布，CSS 显示对应格子。

试锤台背景提示词

> Wide panoramic landscape background for a Chinese cultivation browser game battle at a historic rural sluice and small inspection platform. No characters, people, humanoids, weapons, signs, lettering, writing or UI. Landscape 16:9. Visually consistent with a Chinese antique woodblock print in charcoal contour and fine hatch, warm toned ivory paper, muted blue jade river, warm ochre stone, red muted clouds under evening light. Broad continuous level worn stone slab foreground all across the bottom 42 percent where the two characters will later stand, simple and quiet. Across mid distance center: stone embankment with a compact wooden sluice and river spilling through it. A distant stone arched bridge, village rooftops and layered mountains under a pale sky. Keep both left and right thirds visually uncluttered for character silhouettes. Crisp etched antique architecture, weathered flagstone lines, restrained color. The occupied stage area should be even, no large objects in front and no figure silhouettes in the background.

装备图集提示词

> Create ONE game inventory texture atlas for an original Chinese cultivation web RPG. Square image, exact regular 3-by-3 invisible grid, nine unique equipment items, each centered exactly in its own square cell, generous blank margins around each object, nothing crossing into the next cell. Entire image on a continuous flat pale warm ivory paper (#efe4cb). No grid lines, frames, shadows spilling into another cell, text, numbers, marks, letters, watermark, labels, people or hands. Read order is strict. Row 1 left to right: worn woven rice-straw shoes (one pair), blue-and-white Chinese school track jacket neatly folded, dark indigo thick work trousers folded. Row 2: soft worn russet felt workshop cap, slim tan leather forehead band reinforced with parchment strips, a rust-patinated metal rectangular belt buckle with a simple engraved lightning bolt. Row 3: small bronze ferry bell on a knotted red cord, heavy circular cracked dark bronze cauldron lid with a knob, a flat jade-green rectangular water-control talisman engraved with lines resembling flowing water (no writing). In each cell make a single clearly separated readable silhouette at 40 pixels, cover about 70 percent of cell width or height. Antique Chinese woodblock ink and muted mineral pigments, precise observed material textures, realistic objects treated as restrained vintage book illustrations. Equal cell sizes, all nine objects fully visible, no additional objects.

</details>

<details>
<summary>本版地图与闸口原画（内置 ImageGen）</summary>

[青瓦郡地图](art/locations/qingwa-atlas.webp) 上的地点标记由网页叠加。[功德水表](art/locations/sluice.webp) 在废渠战斗时出场。

<details>
<summary>青瓦镇集市底图（内置 ImageGen）</summary>

[青瓦镇集市](art/locations/town-market.webp) 上的药摊、旧衣摊和桥头茶棚分别与场景里的三处交互标记对齐。

> Use case: stylized-concept. Wide 3:2 landscape for a clickable local map of Qingwa Town, an original Chinese cultivation browser RPG. A gently elevated full scene of a small historic market by a single arched stone bridge, complete with antique roof tiles, narrow canal, ancient Jiangnan shopfronts, and a wider worn stone market lane. Place three legible landmarks well apart in this one continuous scene, reserved for game markers. At x about 21%, y about 61% on the left, an open pharmacy stall with a green-gray awning and baskets of herbs set out on the stone. At x about 50%, y about 54% in the middle, a standalone secondhand fabric stall with an ochre awning and a folded blue and white piece of clothing on the table. At x about 79%, y about 63% on the right side near the stone bridge, a tea shelter with a muted rust-colored awning, wooden stools and a small teapot. Make the goods and awnings distinct and give all three landmarks breathing room in the same clear wide image. Restrained antique Chinese woodblock watercolor panorama, fine hatched dark graphite contours, natural architecture and materials, muted river greens, slate roof tiles, moss on stone, aged ivory tones, calm late-morning light. Mountain slopes are visible beyond the river behind the town. No people, animals, writing, symbols, signs, frames, borders, watermark, floating icons or interface.

</details>

<details>
<summary>废渠内景和渠工装备图（内置 ImageGen）</summary>

[废渠内景](art/locations/canal-interior.webp) 用于放置闸口、药圃和试锤台三个标记。[渠工装备图](art/items/canal-gear.webp) 左格为渠工绑腿，右格为水纹护腕。

> Create one continuous landscape illustration for an original Chinese cultivation browser game location, composed as a playable clickable map. Wide 3:2 aspect ratio. Antique realistic Chinese woodblock panorama with fine etched lines, aged parchment, muted mineral green river, warmer rocky ground, carefully observed rural architecture. A wide gently elevated viewpoint, all three focal spots placed clearly in their distinct parts of the same scene. At x about 54%, y about 46% of the image, show an abandoned wooden sluice wheel and stone gates over the river, visible curved timber detail. At x about 24%, y about 69%, put a clearly recognizable small wild herb patch, five leafy mulberry-like clusters beside a narrow footpath on the left bank, a little raised stone border. At x about 81%, y about 67%, put a broad empty rectangular stone sparring dais on the right bank, with two weathered upright posts and a low rust-red rope. Show each whole landmark in the same continuous clear wide shot, leave clear water and daylight between them. Slate mountains, low remote pines and river bend in background, foreground details usable as a visual map. Balanced open composition, mild sunlight, rich but restrained hand-drawn texture. No people, figures, weapons, signs, text, borders, icons, markup, arrows, dividers, or UI.

> Create one landscape 2-to-1 inventory art texture for an original Chinese cultivation web game. Two equal square invisible cells side by side. Each cell has an individual isolated still-life equipment icon centered and wholly contained in its own cell with generous ivory margins. Left cell: one pair of rugged folded dark indigo cotton ankle bindings from a rural sluice worker, stacked in two recognizable cloth loops with pale stitched ends. Right cell: a single jade-green and worn bronze wrist cuff engraved with an elegant line like a flowing ripple, small narrow band without a jewel, seen three-quarter view. Two clearly distinct silhouettes easy to read at 44 pixels. Continuous matte warm ivory paper across the image, no lines between cells or outlines around cells. Detailed historical Chinese woodblock style with precise realistic material texture, muted mineral pigments, finely etched graphite contours and soft shadows wholly within each cell. No hands, people, words, labels, watermark, separator or added props.

</details>

地图生成提示词

> Stylized-concept. Full-bleed landscape 3:2, a beautiful playable regional atlas base map for an original Chinese cultivation browser game. Very legible oblique aerial view, antique Chinese woodblock topography, delicate graphite black contours, mineral verdigris blue-green river on warm ivory paper, ochre rice terraces, slate mountains, tiny vermilion accents. Four prominent places laid out on one connected landscape: lower left around (24%,68%) a tiny farming village with walled terraced paddy plots; upper left around (30%,34%) a roofed riverside market town and small bridge; upper right around (74%,28%) a mountain academy compound with courtyards; lower right around (70%,70%) an old ruined canal lock with a wooden wheel. A sinuous wide blue-green river crosses from top center toward bottom center, walkable trails thread between the settlements, densely etched mountains near outer edges, a few pines. Entire frame is richly drawn land like a surviving field survey print. No sky, absolutely no text or lettering, no border, no seals, no icons, no labels, no interface or person. The web game will add interactive markers separately.

闸口生成提示词

> Stylized-concept, a full-bleed wide 3:2 illustrated encounter background for a Chinese fantasy comedy videogame. At an abandoned stone irrigation lock, an absurd mechanical toll collector is blocking the flow: an ancient turquoise bronze coin donation box on two chunky stone feet, red temple cords, a clattering abacus across its chest, one bent brass ladle raised like a little fist, a few square-holed copper coins. This contraption is the specific enemy. Compose it clearly on the RIGHT third of frame, filling about 55% of picture height. Leave LEFT foreground entirely empty, dark enough for a player cutout overlay. Pale stone spillway, mossy aqueduct, gray-green hills, muddy teal water and russet ropes; low-angle side-on stage. Strong dark ink lines, restrained mineral colors, aged cheap Chinese woodblock-comic print with distinctive etched hatching, readable silhouettes. No actual words, letters, characters, labels, UI, watermark or frame. No people in painting.

</details>

## 学宫丹炉事件草案

**《你的筑基申请被丹炉驳回了》**

火箭浣熊把丹炉接上宗门考勤系统，丹炉错判灭霸旷课，开始喷扣分符。开打前，玩家可以直接去炼丹房，也可以先找钢铁侠补签请假条。拿到请假条后，仍可以选择怎么结束战斗。

### 初版首战草案（历史数值）

首版数值用于试玩。灭霸有 5 点体力、2 点灵力，丹炉有 6 层外壳。每回合先显示丹炉下一招，玩家选指令并结算，战斗继续时再结算丹炉行动。丹炉按「喷扣分符 → 复核考勤 → 开盖散热」循环，喷符扣 3 点体力。

| 指令 | 效果 |
| --- | --- |
| 拍炉盖 | 打掉 1 层外壳。丹炉准备开盖散热时打掉 2 层。 |
| 打响指 | 免费打断本回合的扣分符，用后两个回合冷却。 |
| 出示请假条 | 持有已补签的请假条，并且丹炉准备复核时可用。丹炉撤销处分，战斗结束。 |

- **拆掉丹炉**会获得裂纹炉盖，可在下场战斗挡一次重击。查寝时，炼丹房会来追问赔偿。
- **撤销处分**会获得盖章回执，查寝时可以用它抵一次扣分。
- **打输了**可以从开战前重试，补签结果保留，本场体力和灵力恢复。

### 事件完成条件

- [x] 直接开打能靠观察丹炉招式拆炉，拿到裂纹炉盖。
- [ ] 先补签、等到复核时亮出请假条，能结束战斗并拿到盖章回执。
- [ ] 两种结局都能接到查寝，奖励会影响查寝结果。
- [ ] 失败能重试。完成首章后刷新，保留结局与奖励，也能主动开新局。

### 丹炉事件美术

丹炉、道具和炼丹房沿用二维校园漫画的画法。用粗墨线、平涂色块和少量旧印刷颗粒，配色以暖米白、墨黑、铜绿为主，朱红留给警示、扣分和印章。画面用古式法器和日常校务用品的组合来表现反差。

- 首章准备灭霸与钢铁侠的半身像、考勤丹炉立绘、炼丹房背景，以及炉盖和回执两枚图标。火箭浣熊可以先从对话里出场。补签和查寝先用同一套纸面对白样式。
- 对话与战斗共用立绘。战斗中的喷符、复核、散热用回合记录和符纸、印章、蒸汽动效区分，战斗结果由程序结算。
- 新图沿用 [考勤丹炉样稿](art/concepts/attendance-furnace.png) 的线条、配色和纹理。先确认缩到手机上的实际尺寸后仍能读懂轮廓，再上细节。

<details>
<summary>考勤丹炉生成提示词（内置 ImageGen）</summary>

原创网页回合制游戏敌方立绘，《修仙宗门的考勤丹炉》。单个完整物件，方形画布，透明背景，无地面；略带三分之四角度的正视。圆肚三足青铜丹炉，厚重独立感强的炉盖，侧面用绳子绑着学校考勤打卡机；机身只有暗红色警示灯和吐出一角空白符纸的窄缝。看起来像一件一本正经管纪律的古董。画成廉价校园漫画贴纸，粗墨线、平涂块面、少量旧印刷颗粒，墨黑、铜绿、暖米白，朱红少量点缀。轮廓夸张，缩小到手机屏幕约 140 像素仍一眼能认出丹炉和打卡机。四周留足透明留白，完整不裁切，无字、无标志、无水印。

</details>

<details>
<summary>炼丹房背景生成提示词（内置 ImageGen）</summary>

Wide landscape background art only for an original Chinese cultivation school browser game, stylized-concept, 3:2 composition that can crop near the center. A quiet, slightly absurd academy alchemy room after classes, viewed low and straight-on with balanced near symmetry. Empty open floor and empty central foreground for a game enemy sprite added later; at center back, a tall lattice window with faint dusty warm light. Against the far left and right walls, old wooden cabinets, a few medicine jars, a humble table, blank hanging slips and a subtly incongruous attendance punch clock. Thick dark ink contours, flat color shapes and restrained aged print texture like a low-budget hand-illustrated Chinese campus comic. Deep muted charcoal and teal-green interior, subtle dusty cream window light, sparing rusty red rope details, no bright highlights in front. Legible large shapes, edges soft in value, richly observed details along sides, intentionally quiet in middle. No people, creatures, cauldrons, characters, text, signs bearing script, logos, UI, borders, or watermark. The result must be an opaque raster backdrop, not a mockup.

</details>
