# 电影/短剧 AI 视频提示词资源全景报告

> 调研时间：2026-12-24 ｜ 调研范围：GitHub 全站搜索（约 30 组关键词、累计命中 250+ 仓库）+ 4 路并行深度精读（77 个仓库 README 与关键文件）+ 各模型官方指南交叉核对
> 本报告覆盖：提示词库、Agent Skill（技能包）、平台工具、提示词格式公式、方法论、注意事项/避坑清单

---

## 目录

1. [总览：两条技术路线与一张选型地图](#一总览)
2. [短剧/漫剧全流程 Skill 包（16 个精读）](#二短剧漫剧)
3. [电影/导演/镜头语言方法论（20 个精读）](#三电影导演)
4. [模型专属提示词库与速查表（23 个精读）](#四模型提示词库)
5. [广告/UGC 与综合指南（18 个精读）](#五广告ugc)
6. [提示词格式公式：跨仓库共识提炼](#六格式公式)
7. [一致性工程：跨镜不穿帮的全部手段](#七一致性工程)
8. [分镜与时长工程](#八分镜时长)
9. [导演风格转译](#九导演风格)
10. [去 AI 感技巧合集](#十去ai感)
11. [各模型官方提示词指南速览](#十一官方指南)
12. [短剧工业化全流程参考](#十二短剧全流程)
13. [注意事项与避坑清单（大合集）](#十三避坑清单)
14. [全部资源索引表](#十四索引表)
15. [参考资料（官方指南与行业文章）](#十五参考资料)

---

## 一、总览

### 1.1 两条技术路线

调研发现 GitHub 上的"电影/短剧提示词"生态明显分成两条路线：

| 路线 | 原理 | 代表 | 优点 | 缺点 |
|---|---|---|---|---|
| **A. 视频模型提示词工程** | 写提示词→喂给 Seedance/Kling/Veo/Sora/H3 等模型生成 | awesome-seedance 系列、漫剧老李、shuohao-skills | 真实影像质感、上手快 | 抽卡成本高、文字易乱码、跨镜一致性难 |
| **B. 代码即视频** | Agent 写 Canvas/Three.js/Remotion 代码逐帧渲染成片 | lemo-opuscar、video-shotcraft、explainer-video、opus5-5-videos | 零视频模型费、文字零幻觉、结果确定性 | 只有动效/讲解/图卡类风格，无真实影像 |

路线 A 内部又分两派：
- **分镜时间轴派**（国内主流）：逐秒/逐镜时间戳 + 台词对齐，代表：Seedance 官方、MiniMax H3、漫剧老李
- **结构化字段派**（海外主流）：段落描述 or JSON 字段树，代表：Veo 官方、songguoxs/awesome-video-prompts 的 JSON 结构

### 1.2 一张选型地图

| 你的场景 | 直接去用 |
|---|---|
| 想做抖音/红果短剧（国内合规） | short-drama-factory（编剧）+ 0xsline/short-drama（方法论）+ 漫剧老李（出片） |
| 小说改编短剧/漫剧 | zenstory-ai/drama-skills 或 shuohao-skills（工程化）；novel-to-manju（轻量） |
| 用即梦/Seedance 真金白银出片 | OnlyShot（17 条实测失败模式）+ seedance-prompts-skill（12 铁律） |
| MiniMax H3 用户 | sheengoa/minimax-prompt（官方指南同步）+ BeatAPI/awesome-minimax-h3-prompts + ZeroLu/awesome-minimax-h3 |
| 电影感短片/广告片 | jnMetaCode/ai-shortfilm-prompts（5 阶段结构）+ DirectorSKILL（导演 overlay） |
| 学导演风格/镜头语言 | tomatoparkdao/omniailab-ai-director、cinematic-director-frame、cinematography-cheatsheet |
| 产品宣传片（有真实 UI 截图） | Vincentwei1021/video-shotcraft（124 镜头配方卡） |
| 解说/科普频道量产 | doorlessai/explainer-video + stickman-video-director |
| UGC 带货广告 | flowith-ai/ai-ugc-ad-kit + cheercheung/ai-ads-for-dtc-prompts-library + seedance-tvc-director |
| 长线连载防人设崩坏 | mengxiujie/ManjuForge（22 项跨文件一致性检查） |
| 拆解别人的爆款视频学 | JuneYaooo/rea-video（逐镜逆向）+ PromptDirector（收藏蒸馏） |
| 给 Agent 装通用视频能力 | liyue-aigc/seedance-2-5-video-director + LuoJiangYong/muse-video-skill + Hao0321/ai-media-generator |

---

## 二、短剧/漫剧

### 2.1 zenstory-ai/drama-skills（★6174）—— 工程边界最干净的全链路

中文文档 + Python 脚本，12 个 Agent Skill，MIT。从点子/原著到分集剧本、视觉设定、分镜、图/视频提示词、确认后生产与剪辑成片的全链路；脱胎于漫剧工作室上千个项目、8 万行一体化工具被纯文本工作流取代后的经验提炼。

- **结构**：`short-drama`（总控）→ `novel-analyze`（原著快评）→ `develop`（改编分集）→ `write` → `assets`（视觉设定+连戏锁）→ `image-prompts` → `storyboard` → `video-prompts` → `produce`（整批预览→确认→投产，断点续跑）→ `edit`（剪辑成片）→ `breakdown`（成片反推剧本）→ `review`
- **核心方法论**：五份 Markdown 承载全部创作决定（`剧本.md`/`视觉设定.md`/`分镜.md`/`图片提示词.md`/`视频提示词.md`）
  - **连戏锁 LOCK-XXX + 锁定词**：可原样贴入提示词的固定英文短语（如 pine-green lapel service jacket）防跨镜穿帮，每镜首帧写明出场设定
  - 分镜写「运镜动机+起点+终点」，首帧提示词只画开场定格，视频提示词只写起点→终点的动作推进
  - 软门禁脚本只对 100% 确定性问题报 ERROR（跨文档 ID 悬空、分镜与视频提示词时长不一致），启发式只 WARNING
- **提示词骨架**：首帧 = `9:16 vertical + 景别/机位高度 + 人物（带入锁定词）+ 双手姿态/持物 + 道具位置 + no text, no logo`；视频 = 英文叙述式动作+运镜停止点
- 适合：认真控成本、防穿帮的编剧与工作室

### 2.2 eternityspring/shuohao-skills（★7949）—— 质量门工程化最高

7 个自包含 Skill + Node 零依赖脚本。主张「checklist 交给模型自觉是靠不住的」，全部质量门用代码实现。

- **流水线**：`novel-outline`（14 道门）→ `novel-characters`（档案/设计提示词/声线/三视图）+ `character-refs`（正面全身锚点图→其余视图只引用锚点）→ `novel-art`（场景+道具圣经）→ `novel-script`（冷开场钩子进前 3 拍）→ `novel-staging`（开场站位/朝向/锚点物）→ `novel-storyboard`（18 道门）
- **三层分镜结构**：段（一次生成调用 ≤15s）→ 分镜 cut（**2–5 秒硬门**，每切认领剧本节拍）→ 关键帧。前提：「镜头是生成出来的，多切一刀成本几乎为零、观众 3 秒一换」
- **H3 全能参考格式（Ref2VA）六段英文结构**：`subject_definitions / summary / retention_analysis / detailed_description / overall_soundscape / non_diegetic_music`，`<Subject N>` = 第 N 张设定图
- 「结构是推导出来的不是写出来的」：主体编号、出场镜头、`[Shot k] At 00:0X.XXX` 切点全由分镜推导，validate 逐字对账
- `.gates.jsonl` 累积失败统计——「哪道门最常响→该改规则措辞而非骂模型」
- **避坑**：提示词正文禁出现角色名（H3/Seedance 官方要求）；单分镜 ≤3 人；先出第一段整套 3–5 张分镜图确认画风再批量

### 2.3 lixiaoxiao9888-create/manju-laoli-skill（★4111）—— 规则密度最重的中文漫剧包

1 总控 + 10 子技能 + 55 规则库，理念「用户看到 5 个问题，AI 内部跑 100 条规则」。

- **开场锁**：三组 8 项 + D 段缝 = 9 项（模型版本三选一/画幅/段缝=换机位硬切或尾帧定格/角色板式/场景方案/黑白故事板/画风锁），写入 LOCK-LEDGER 台账跑 `check_locks.py`，FAIL 未清零禁止开工——「快捷套餐」因三次代填事故被废止
- **9 条烧钱 P0 硬红线**（全部代码级 FAIL）：
  1. 禁字幕括号【】（台词写 `台词：@角色（语气）："…"`）
  2. 硬切禁定格余量
  3. 全景逐个点名 @CHR，禁「众人/两翼」
  4. 打斗禁连续 ≥3 镜站桩
  5. 文武双轨时钟（30s 10–12 镜、开篇禁连切 2 空镜）
  6. >1.2s 镜台词 ≤6 字/秒
  7. 禁止项段只锁「禁字幕/水印/BGM/旁白」4 项
  8. 室外 16:9 / 室内 21:9
  9. 角色四格 1×4 横排
- **避坑**：防抢嘴复读（无台词反应镜写「紧抿双唇、无台词」）；高颜值角色禁正脸播音员化（写斜侧 45°，禁写「不看镜头」这类否定词）；编译指令 ≤6000 字零分支

### 2.4 UnderleveledBuilder/awesome-short-drama-skills（★3699）—— 全场"地图"

121 个 skill + 16 平台的人工核对目录，最大价值是**三轮 AI 盲评实测**：写剧本轮 zenstory、山音、jtydhr88、emma 三次全赢对照组；60 集全剧骨架轮前四为 hongguo-shortdrama-screenwriting（3–5 集一回合）、emma（证据阶梯、每次赢都付代价）、Chinese-WebNovel-Skill（大卡点钉在具体集数）、short-drama-factory。注意：多数 skill 稿子夹编号自检表，交给出片 AI 前要删。附四条推荐组合链（小说改编/原创爆款/Seedance 出片/漫剧长线）。

### 2.5 lixiaoxiao9888-create/short-drama-factory（★862）—— 合规对齐最快

只产剧本不碰出片；v6.0 对齐 2026-12 广电「微短剧专项治理八项举措」。

- 50 赛道分级：🔴 海外保留国内限流（战神龙王/万亿神豪/重生虐渣）、🟡 国内去套路改造、🟢 国内精品优先 + 8 条政策蓝海（人间烟火/职业写实/实用科普/中式科幻/银发等）
- **情绪契约单元链 × L1~L4 圈层升维**：内宅→行业→权贵→中枢，单矛盾硬帽 20–30 集闭环，绝不原地注水
- 第 1 集极速进场五步法（0~3s 视觉砸脸→前 5 句挑明算盘→半场亮首张反制牌）
- **七母型钩子库**（各分国内合规/海外保留变体）：生死绝境/现实羞辱/认知冲击底牌反转/物证背叛/反常理惊悚/萌系治愈/现实烟火职业突发（v6.0 新增，公式「一声脆响+一笔实账+一群街坊围观」）
- 黄金 3 秒禁令：禁起床拉窗帘、禁行车 >2 秒、禁大段旁白、禁咖啡厅闲聊、国内禁低俗擦边/炫富直升机/校园霸凌开场

### 2.6 0xsline/short-drama（★1780）—— 结构最清晰的编剧方法论

单 SKILL.md（520 行）+ 8 参考文档（2646 行），命令链 `/start→/plan→/characters→/outline→/episode→/review→/compliance→/export`。

- **四层反派体系**：小反派前 1/4 → 中反派前 2/3 → 大反派中后期 → 隐藏反派=身边最信任的人（后 1/3 揭露）
- **五种钩子占比**：情绪钩 30–40% / 悬念 20–30% / 危机与信息各 10–20% / 反转 5–15%
- 节奏曲线：起势 15% → 攀升 30% → 风暴 35% → 决战 20%；付费卡点占 10–15% 集数
- 五维评分（节奏/爽点/台词/格式/连贯性各 10 分，45+ 卓越、<25 重写）
- 剧本格式：国内 `△ 全景/中景/近景/特写：画面` + `♪ 配乐` + `**角色**：（动作）台词`；海外 `INT./EXT.` + `WIDE SHOT`
- **黄金 5 秒**：1s 画面冲击 / 3s 冲突或身份反差 / 5s 必须产生好奇心；6 种开场模板（直接打脸/身份反转/极端困境/倒叙悬念/高甜钩子/重生起始）；禁旁白铺垫、首场 ≤3 角色

### 2.7 zhanghao123vip/ai-manju-skills（★1194）—— 题材覆盖最广

21 个题材（玄幻/西幻/星际/宫斗/宅斗/权谋/武侠/种田/都市/甜宠/复仇/商战/年代/娱乐圈/校园/悬疑/民俗等）SKILL.md 模板，一句点子→企划案→资产库→分集剧本→分集导演手册→发布包。默认 30 集、每集约 4 分钟、9:16；视频提示词用 `{{Mixed N}}` 引用参考图；一剧一对话一模板防串设定。仅玄幻+6 题材实测过。

### 2.8 A-cat-with-carrots/OnlyShot（★468）—— 出片踩坑密度最高的实战包

一句话→剧本→分镜→分镜图→视频→自动初剪。核心差异是 **Phase 1.5 分镜图层**——先出分镜图当视频首帧（改图 3 积分 vs 改视频 55 积分 = 1/18 成本）。

- **红果必爆 7 招**（逐秒落地）：0–3s 对抗式开场、25–32s 爆破点+鼓点、55–65s 首爽点、85–95s 反转、115–125s 二爽点、145–160s 终极钩子、终结前 4–9s 红色倒计时
- 36 grid × 4–10s 变奏（4×11+5×14+6×5+7×3+8-10×3）防死板 5s 节奏
- 分镜 prompt 8 段 SOP：CHARACTER/BACKGROUND/ACTION/SCENE/CAMERA/LIGHT/TEXT/STYLE，300–500 字镜头级
- **17 条失败模式**（即梦 36 grid 实测尸检，详见本报告第十三节避坑清单）

### 2.9 VanGong1999/screen-creative-skills（★565）—— 31 个"判断"型 skill

偏策划评估：小说初筛、IP 评估、剧本三维度评估（思想性/艺术性/观赏性）、竖屏适配度、拉片分析。典型链路「小说→竖屏短剧」五步 = novel-summarizer→drama-evaluator→drama-planner（情绪曲线/黄金三秒/付费卡点）→drama-creator（情绪弹簧理论）→script-evaluator。适合影视公司 IP 采购与策划评审。

### 2.10 其余精选

- **Anil-matcha/Open-AI-Micro-Drama-Generator（★631）**：海外技术栈参考实现——Screenwriter→Character Extractor（静态+动态视觉特征）→Storyboard Artist（每场 3–5 镜：visual+motion+audio）→flux 角色参考图→首帧→kling 每镜 5s→moviepy 拼接。角色一致性靠「参考图注入每镜首帧」
- **XiakeMan777/xiakeman-ai-short-drama（★251）**：本地私有化 AI 视频工作台（PolyForm 非商业许可），数据不出本地
- **suihe1/short-drama-production（★193）**：最"制片工程化"——核心状态单源 `production.json`，制品哈希+依赖图，上游改动自动传播 stale、审批与哈希绑定（内容换了批准即失效）；「默认不花钱」：dry-run/预检/样片先行，付费动作当次确认
- **senmanx/novel-to-manju（★98）**：轻量 10 步流水线，「5.1 风格总表」为全片唯一基准（题材→美术风格→色调→光影→渲染后缀）
- **snailzsh/manga-script-master（★98）**：动态漫最精炼提示词规范——角色卡强制**视觉锚点**（发型/五官/体型/标志物）+英文 AI 标签组全分镜复用；图片提示词九段拼接＝质量标签+角色标签+表情+动作+环境+景别+光影+风格+宽高比；Seedance 视频分镜＝中文自然语言+`@图片N` 引用+时间戳分镜+台词标情绪+音效单独成行，单段 ≤15s 且 ≤2000 字，结尾必加「禁止：文字、字幕、LOGO、水印」
- **mengxiujie/ManjuForge（★41）**：长线连载「叙事记忆」独此一家——7 记忆文件+22 项跨文件一致性检查（报错同时给「哪两个文件矛盾+怎么修」），伏笔回收率实战验证 100%
- **yubowen123/AIYOU（★141）**：React Flow 节点式平台，作者自评「系统 30 分、提示词 50 分」，交互形态值得借鉴

---

## 三、电影/导演/镜头语言

### 3.1 lemomo-ai/lemo-opuscar（★32.5k）—— 99 种电影风格工具箱（代码路线）

每风格一个 `styles/<slug>/STYLE.md`，分 15 大类（Painting/Sketch/Film&Tape/3D&Miniature 等）；核心文件 `DIRECTOR.md`（导演法）+ `TECHNIQUE.md`（工程法）。

**DIRECTOR.md 导演法要点**（适用于任何 AI 做片场景）：
- 成片评审顺序：**声音→节奏→运镜→导演**（好画面只是起点）
- 流程：brief（默认 30-60s/1080p24）→ 先找 1-2 个 benchmark 作品写下「学什么/不学什么」→ 故事三原则（一个主角一个目标一个转折、前 3 秒钩子、媒介原生动作放情绪峰值）→ **动笔前先写 `TREATMENT.md`**（3 个候选结构、logline、逐镜 shot list 必须写「为什么这么拍」、秒级 beat sheet、cue map 音乐格网、声音设计表）→ styleframe 验证 → 声音三层（ambience/foley/music，转场前至少两处静默，J-cut/L-cut 各≥1 次）→ 节奏（字幕最短 1.8s、中文停留公式「字数÷4.5+1.5s」）→ 运镜（≥4 种运镜、1 个签名镜头）→ 交付前与 demo 对照六项至少四项不同
- MY-STYLES.md：自定义风格五步（每次一问→确认摘要→真实代码风格帧对照→15-30s demo→入库）

### 3.2 Vincentwei1021/video-shotcraft（★28.6k）—— 124 张镜头配方卡

真实页面截图 + Remotion 代码渲染的电影级产品宣传片。10 类配方卡：Opening&Brand 11、Camera 13、Transitions 19、Typography 25、UI Entrance 22、Interaction 13、Data 9、Light&Emphasis 23、Rhythm 8、Outro 7。

**SKILL.md 十条理念**（精选）：
1. 复刻必须用真实截图（2x 全页纹理+元素抠图+layout.json），手搓 UI 有质量硬门槛
2. 视觉语言必须从产品设计系统提取 tokens（字体/栅格/色板），模板只继承镜头结构、运动语法与节奏
3. 电影感 = 运镜+光影+节奏+声音配合，不来自炫技动画
4. 每镜只讲一个动效，关键信息落定后呼吸（字标 hold≥1s、批量动效收尾 0.5s 静止）
5. BGM 卡拍：librosa 网格拟合求真实 BPM，切点误差≤3f，全画面级节拍冲击全片≤3 处
6. 用镜头卡必须读 demo 源码——卡片给语义，demo 才是调校后的参数真相
7. 交付前派干净上下文的 subagent 独立终检（首检永远不给用户）
8. 确定性渲染禁 `Math.random()`，mulberry32 固定种子

### 3.3 JuneYaooo/rea-video（★21.4k）—— 视频逆向拆解事实标准

逐镜判断实拍/AI 生成/代码渲染，输出开源格式 VIDEO.md（L0 卡片 100-300 token → L1 总览 → L2 时间线每镜一行 `#01 0.0-7.0 | seen hand pours coffee | made~ filmed 92%` → L3 单镜证据 → L4 原始数据）。

**四步方法论**：Split（切镜+音频分轨）→ Gather evidence（测：帧节奏、传感器噪声、metadata AIGC 标记；看：手、文字、物理；听：BPM、调性）→ Decide（硬证据优先于「看起来像」）→ Plan remake（按目标模型能力批量）。实拍镜头给机位与布光（12 种 setup 含器材清单），AI 镜头给逆向 prompt+分批方案。准确率 99.6%。

### 3.4 dacnay816y62-hub/cinema-dna-21x9x3（★1.8k）—— 中文连续性协议最严谨

一句剧情→电影感静帧（约 2.39:1）→三联/九镜分镜→完整中文视频提示词，重点适配 Seedance 2.5。

- **九镜账本字段**：`镜号|来源事实|本镜功能|镜前→主要事件→镜后|关键实体|机位/拍向/轴侧|可见证据|依赖镜`
- **设计规则八条**：先有动作再有气氛、构图有理由（机位来自人物关系与观看立场）、视线有去处、每镜有信息变化、连续性有基准、色彩有来源（来自服装墙体实景灯而非滤镜）、质感服从媒介、结尾有余地
- **固定九栏提示词模板**：片段任务→素材绑定→场景与起始状态→分镜时间轴→摄影机与焦点→表演与物理反馈→光线与画风→声音与台词→结束状态与限制
- 单帧编译=共同事实+当前状态（不复用含旧状态的长提示词）；已认可镜头保留不重生成

### 3.5 tomatoparkdao/omniailab-ai-director（★463）—— 最重的全流程中文导演系统

P0→P6 串行确认门（剧本解析+情绪曲线 8-14 节点→全片风格锁定→角色/道具母板→场景色卡→分镜+站位→视频提示词→画布成片）。

- **20 位导演预设**，选一位=加载其处理空间/机位/光影/时间/潜文本的机制，每位写明「反例」——与相邻导演的机制差异（库布里克广角把人压进建筑 vs 芬奇长焦把人切成样本，背景要求相反）
- **五维机位坐标**：6 机型 × 11 镜头性格 × 6 焦段 × 3 景深 × 20 运动；33 套布光 × 5 色温；7 套美学配方
- **调度反查表**：16 作品类型 × 22 场景 × 16 人物 × 18 剧情节点直接出机位布光
- 提示词 16 段固定块序 + 十一条铁律（「否定即召唤」「几何绑画框不绑物件」「把难的东西放进静帧」）
- **「形容词翻译成参数」**：光比 3:1、中长焦压缩、平均镜头 6 秒

### 3.6 wuwangzhang1216/DirectorSKILL（★553）—— 风格参数化最佳工程实现

13 步 + 输出模式 A-J + 13 份 references（cinematic-language、blocking-and-staging、prompt-lexicon 中英术语表、failure-modes F1-F19 等）+ **20 导演风格文件**（斯皮尔伯格/希区柯克/库布里克/黑泽明/王家卫/张艺谋/朴赞郁等）。

- 六条导演式推理原则：shot 是 story decision（说不出观众多知道了什么就砍）、blocking 先于 framing、**keyframe 是控制点**（视频模型主要在重演静帧已决定的事，修静帧比重试视频便宜）、连续性是工程（identity strings 逐字重复）、失败要诊断不要重掷（F1-F19 失败码配机制+排因+成本阶梯+三振规则）、风格是透镜不是戏服
- **风格文件含可机器读的 YAML**：lens kit mm、允许/禁止运镜、motion budget、key ratio、palette、平均镜头长、sound policy、negative-prompt additions +「What this lens is NOT」反例节
- 连续性几何：轴线、30° 规则、屏幕方向、eyeline match——专门处理「AI 视频模型不知道上一镜把摄影机放哪」
- 四种 prompt 形态：S1 motion-only / S2 full-description / S3 keyframe-pair / S4 multi-shot timestamped

### 3.7 zhu930824/cinematic-director-frame（★133）—— 生图侧导演语法最小完备范例

24 位导演参考帧画廊（两组同题叙事情境横向对比）+ 七视觉轴（构图几何/色彩签名/镜头阶梯 18-180mm 17 焦段锚点/机位/动机光/美术设计/情绪行为）。支持导演语言强度 0-100 调节、双导演分工（如杨德昌管构图焦段、王家卫仅管夜景色彩）。输出四件套：画面+shot card+五段式生图 prompt+戏剧瞬间解读。中文版见 davidchen7119/cinematic-director-style。

### 3.8 其余精选

- **machina-exm/film-studio-skills（★210）**：「模型没有记忆，pipeline 就是记忆」——`setup→studio-init→film-breakdown→reference-board→asset-passport→stress-test→shot-prompt` 链式。shot card 22 字段×三 lane；asset-passport 灰底五视角参考表，状态拆独立 tag（`@cal`/`@cal_wet`/`@cal_blood`），descriptor 逐字复制进每个 prompt 绝不缩短；stress-test 测 10/10 复现率才 draft→locked；无 negative prompt（禁忌改写成画面内正向描述）
- **wassermanproductions/slate（★77）**：六段式 shot prompt「Subject·Composition·Lighting·Camera·Style·Mood」；编译到 18 个模型方言并按各模型真实限制预检；Sequence Chunks 把 3 分钟打斗切成 ~20s 块并写显式 continuity handoffs
- **wassermanproductions/scriptbreak（★74）**：剧本拆解→bible 从剧本首次出场描述做种子、注入每个 AI prompt 保一致性；starter shot list 包含作者明写的 CLOSE ON/INSERT/POV
- **CyberJ0605/cinematic-video-prompt-engineer-skill（★165）**：固定四步输出——剧情诊断→电影化改写策略→建议参考图（人物/场景/道具三张）→最终视频提示词（基础概括+逐秒分镜「镜头01（0-4s）：CU，50mm，玄关鞋柜…」+负面约束）；字符预算 15s→2000、30s→4000
- **kangarooking/director-skills（★402）**：7 个专项导演 skill 全部经真实案例验收；action-fight-prompt（2-3 秒时序拆段+动作因果链+环境反馈+参考图映射，防瞬移穿模）；emotion-performance-director（情绪/台词/潜台词→按说话前/中/后的可观察微表演）
- **MasterLeos/leos-six-department-directing-team-skill-v1（★234）**：六导演部门协作（总导演/表演指导/镜内执行/摄影指导/提示词导演/场记连续性监督）+「六角色×全部镜头」审稿覆盖矩阵
- **Jimmy-ai-studio/cinematic-image-prompt-skill（★17）**：改编自 50 万美金 AI 电影《Hell Grind》提示词系统，信条「提示词不是描述期望，是封堵失败」——空间用可测量物理关系（「站在树旁」→「靴子踩在树根圈内，右手扶在树干上」）、写可观测画面结果不写器材参数（85mm f/1.4→「29° 对角视场角、相机距 4-6 米」）、关键约束用 3-4 种不同说法堆叠、否定锁贴身放
- **wzy1222/mx-shell-cinematic-director-skill（★9）**：三层提示词结构——①基础设定（时间/地点/人物/参考资产/声音边界）②氛围画质（视觉核心/真实材质/色彩影调）③画面内容（场景阶段/动作因果/景别/构图/运镜/结束状态）；不把「电影感」当单一风格词，必须落到材质/光线/空间/动作/情绪
- **Phantomlau3674/ai-film-director-workbench（★28）**：参考图职责表——每张图声明 `must_lock`/`must_not_lock`/`used_by`（人物身份图不锁机位动作；首帧只锁起始构图不锁整段运动）；先做 5-15s proof_shot 再扩展
- **geslie1/kunka-screenwriting-master（★13）**：13 个中文编剧 skills；story-bible.md 分开记录「已确认设定」与「暂定方案」
- **allanfox210-hub/yy-fox-ai-video-prompting（★0）**：16 种转场词库（Graphic Match Cut/J-Cut/Sound Bridge/Pull-back Reveal）；去 AI 味四大痛点（眼部过演/面部肌肉抽搐/夸张对口型/塑料磨皮脸）配正向锚点词；模型语法速查（Seedance 30s 三段式防崩骨架、Kling `[Character A]` 锚定、Veo 8s 语速预算）

---

## 四、模型提示词库

### 4.1 Seedance/即梦系

- **ZeroLu/awesome-seedance（★2940）**：7 大类（电影风格/广告品牌/社媒病毒/UGC/动漫/短剧网剧/VFX 实验），多语言。公式：分段时间轴剧本 `Style 行 + Duration + [00-05s] Shot N:（景别+画面+动作）+ Dialogue Cue`；字段式 `[Film Style]/[Core Dialogue（核心台词做情绪锚）]/[Video Duration]/[Script 分镜]/[Technical Parameters]`
- **LearnPrompt/awesome-seedance（★2910）**：1187 案例、494 跨模型复测、27 模板、91 个可安装 Skill，每日同步。**三大承重结构**：①逐秒时间轴脚本（每段一种景别+一个主动作+独立音轨）②参考图身份锁（稳定 token 命名+枚举要继承项+**单独枚举不可继承项**，「不继承其他任何内容」子句是锁生效与否的分界）③分镜格两段法（图像模型先出编号面板→整页作参考喂视频模型，视频提示词只负责连接面板）。避坑：写实感靠描述相机缺陷而非画质词；动漫风格必须附「排除邻近风格列表」否则塌成通用 3D 脸；格斗要写生物力学+接触点+攻击链，形容词 "epic" 只会得到两人对空挥拳
- **YouMind-OpenLab/awesome-seedance-2-prompts（★2312）**：6732 条社区提示词+可播放网页画廊。一致性写法密度极高——"faces/clothing/hairstyles 全程不变形不漂移、呼吸与胸口起伏同步、对话停顿 200-400ms、唇动仅轻微"
- **liyue-aigc/seedance-2-5-video-director（★979）**：视频导演 Skill，覆盖续写/编辑/转场/人物锁定/对白声画同步。**共享装配顺序 8 层**：①输出声明（模式/时长/画幅）→②素材声明（控制什么+不贡献什么）→③一句话电影意图→④全局设定→⑤按时间顺序情节→⑥请求特定表演/物理因果/剪辑规则→⑦音频→⑧全局连续性与禁止变更。人物参考原则：默认锁完整人物（脸/发型/体型/可见服装），不继承背景/姿势/构图/裁切/文字光线
- **fujc683/seedance-2-5-flash-camera-movements（★434）**：12 种运镜可复制短语（Dolly/Orbit/Tracking/Crane/Handheld/Whip pan/Drone reveal/Rack focus 等）。避坑 4 条：一次只一个运镜（或拆两镜）；必须写主体在做什么；只写 "cinematic" 无用；先 4 秒试稿再拉长
- **shyman159/seedance-prompts-skill（★24）**：12 条生产铁律（时长分段计算、续接残影加固、无字幕规则、对白时间轴对齐、审核规避、TTS 配音避坑、动作可分性、双人手部锁定、声线锁定、视听语言优先、去 AI 感）+17 个模板；资产编号系统 C01-C99（角色）/S01-S99（场景）/P01-P99（道具）；同步火山引擎官方指南，references 蒸馏 4 个抖音创作者教程（一帆运镜光影、刺猬星球去 AI 感、张百川配方、啊布人物真实感关键词库）
- **LiuYi-hermes/seedance-prompt（★0，但体系最完整）**：**8 要素公式＝主体→动作→场景→光影→运镜→风格→画质→约束**；@引用系统 8 类语法（首帧/尾帧/人物/场景/运镜/动作/特效/音频）；运镜词典（基础推拉摇移跟+高级希区柯克/鱼眼/机械臂）；12 场景模板；情绪外化表（6 种情绪的动作替代方案，不写"悲伤"写动作）；TTS 先行（剧本→TTS→时长→视频参数）

### 4.2 MiniMax H3/海螺系

- **sheengoa/minimax-prompt（★0，官方指南同步度最高）**：依官方《Video Prompt Writing Guide》提炼——正文必须英文；叙事单位 `[Shot N]` + **毫秒级切镜**（`At 00:03.500` 严格递增）；台词即指令（说话人 `(S1)` + `<d>[English]…</d>` 逐字逐标点，每秒约 2 词）；四类引用标签 `<Subject>/<Picture>/<Video>/<Audio>` + `retention_analysis` 保真标记；**声音三线分离**（台词歌声进主描述/环境音/配乐分字段，串线即事故）；参数硬边界（4-15s、≤7000 字符）；11 个垂直模板；6 步流程含 12 项自检、14 条症状诊断
- **BeatAPI/awesome-minimax-h3-prompts（★234）**：550 条来源可查提示词+结构化元数据（模型/模式/时长/画幅/`source-verified` 验证状态）。五段广告结构：揭晓→微距细节→AI 变形→无剪切环境转场→英雄定格+logo
- **ZeroLu/awesome-minimax-h3**（用户已知）：教育/纪录/动作/情景喜剧/音乐卡点五类 X 案例，时间轴分镜写法范本

### 4.3 Sora 系

- **zhangchenchen/awesome_sora2_prompt（★223）**：**五支柱**（主体&角色/动作&运动/环境&设定/电影化取景/美学&风格）+ **世界模拟器范式**（给初始条件与物理定律、定义环境属性）；长度策略：<120 词适合创意探索，>200 词适合精确电影控制
- **SoraEase/sora-prompt-zh（★126）**：中文标签词典——摄影技术/设备（35/70mm 胶片）、视觉风格（电影感/老胶片颗粒/星轨长曝光/街头纪实）、拍摄技巧、技术效果、情绪表达五类，三渠道提示词中文对照
- **rangling/sora2-prompt-guide（★34）**：新手 6 要点（具体描述/视觉元素/动作分解成分镜步骤/风格指定/对白音效 4 秒约容 1-2 句短台词/多次迭代）；进阶模块化分段（Format&Look/Lens&Camera/Lighting&Atmosphere/Action/Sound）
- **wfs8bb/sora-2-pro-prompts-ru（★63）**：**5 槽公式** Subject（具体物体+材质）→Light（方向+质量）→Framing→Setting→Finish；**3 铁律**：写材质名词不写形容词、显式设光、钉死画幅与镜头；一次只改一个变量否则无法归因

### 4.4 Veo 系

- **songguoxs/awesome-video-prompts（★609）**：50 案例，中英双语，**JSON 结构树最全**：`shot{composition,lens,frame_rate,camera_movement}/subject{description,wardrobe,props}/scene{location,time_of_day,environment}/visual_details{action,special_effects,hair_clothing_motion}/cinematography{lighting,color_palette,tone}/audio{music,ambient,sound_effects,mix_level}/dialogue{character,line,subtitles}`；进阶版追加 `beats[{time,action,focus}]` 逐拍时间轴、`physics_rules`、`negative_prompt`、含十六进制色值的调色板
- **liu-kaining/Awesome-Veo3-Prompts（★78）**：31 条创意提示词，双格式（JSON 参数+纯文本叙事），品牌开箱变形/ASMR/第一人称冒险为主
- **jax-explorer/awesome-veo3-videos（★120）**：Veo3 特色是对白内嵌与音画同步（对白梗/说唱对决/"mouth sounds 驱动画面"广告）

### 4.5 其他模型

- **museaigen/awesome-muse-prompts（★1541）**：132 条+结构化 JSON 数据集，9 主题；Character 逐项锁定+"5 镜同一张脸"一致性+Storyboard 精确到 0.x 秒动作+剪切点卡音乐节拍
- **Li-Evan/awesome-opus-5.5-video-prompts（★72）**：3921 案例跨 70 模型、870 条可复制提示词，含**同一提示词多模型对比**区；区分像素生成模型与代码绘帧模型
- **HiAPIAI/awesome-opus-5-5-video-styles（★90）**：425 条按 12 画风分类；核心认知：Opus 写代码逐帧绘制，同一提示词每次输出风格会漂移，**必须点名风格**；每风格附可粘贴 style recipe
- **flaqai/awesome_wan-3-0-prompts / Evolink-AI 系列 / cliprise 系列 / gracech0322-cmd/seedance-2-prompt-library（★67）**：各模型同类提示词库，结构相似

### 4.6 速查表类

- **stanleyhomies93/cinematography-cheatsheet（★0）**：**10 大类 31 参数 199 个取值**参数化速查（焦距 10 值/镜头类型 6/景深 5/机位角度含 Dutch tilt/光位/调色/类型美学/导演风格/运动/动作/转场），每取值附一行效果说明（`28mm`=Kubrick 街拍经典、`split diopter`=De Palma 双焦平面）
- **yinxiaowai/awesome-ai-video-camera-movement-prompts（★4）**：25 个运镜案例（基础 6 镜+电影级进阶+导演风格 5 镜：斯皮尔伯格面部反应/王家卫慢速/韦斯·安德森对称/诺兰时空交叉/塔可夫斯基长镜漫游），每条含通用模板+双示例（剧情向/产品向）；15 秒内只用 1-2 种运镜；提示词保留「起点、终点、速度、情绪」四要素
- **the-beating-light-of-the-nail/ai-video-prompt-cheatsheet（★1）**：25 个运镜卡片墙+大白话教学，网页化速查
- **luandv92/video-prompt-formulas（★0）**：6 条实证公式——①Hook 0-2s 永不开静止帧，从动作中段开始，5 类钩子（peril-cute/transformation/sensory-ASMR/curiosity gap/contrast）②角色锚定 3 锚（不变外貌描述+一件道具服装+一句性格描述，逐镜逐字重复，性格锚稳住表情）③可循环镜头表 3-5 镜×5-8s，末镜与首镜视觉押韵④未解析占位符=构建失败（交付前 grep `[大写字母`）⑤先写无习语英文钩子再翻译⑥整批复用同一段风格块只换主体

---

## 五、广告/UGC 与综合指南

- **doorlessai/stickman-video-director（★13.3k）**：脚本→火柴人动画视频，20 个实测风格；双引擎——A「Model Engine」视频模型出连续镜头 / B「Code Engine」分层素材+代码动画合成（零视频模型消耗、一致性高）
- **yihui-dev/awesome-opus5-5-videos（★18.1k）**：703 条「代码即视频」提示词（Canvas/SVG+GSAP/GLSL/Three.js），418 条有复刻版；提示词内直接点名技术栈与视觉手法
- **doorlessai/explainer-video（★5.7k）**：复刻 100+ 爆款解说频道（Vox/Kurzgesagt/3Blue1Brown 等），132 个确定性模板。STYLE.md 规格五段式：单一视觉锚点+宿主参考帧时刻表→色彩表（hex 调色板×「用途+成因」）→Shot plan 分秒表（时间|动作与运镜|视觉验收标准三列）→原生构图（16:9/9:16 各自文字安全区坐标）→回放质检（种子固定、硬切两侧逐帧验收）
- **ai-boost/awesome-image-video-prompts（★3.7k）**：视频 1286 条+图像 1545 条，按模型分（Seedance 2.5 758、MiniMax H3 316、Kling 4.0 43、Wan 3.0 68 等），每条=逐字引用+产出预览+来源
- **cclank/lanshu-awesome-ai-video-kit（★493）**：604 条 prompt×24 模型、7 个 Claude Skill、21 篇方法论；每模型按其官方公式收录（Sora Shot List/Veo 8 元素/Kling 三套写法+Constraint Sandwich/Seedance 8 要素）；prompt-translator 跨模型字段映射转写；必读《02-进阶 8 要素》（导演级写作框架）；GitHub Action 每周一巡检 32 官方端点自动保鲜
- **jnMetaCode/ai-shortfilm-prompts（★634）**：《Zombie Scavenger》（13.4M 播放）13 万字实战材料蒸馏。**5 阶段结构（顺序重要）**：①Core theme（3-6 个风格标签用 `|` 分隔）②Character & scene③Atmosphere & quality④Camera rules⑤Storyboard（逐秒或逐镜）。三条反直觉规则：写真实机身镜头型号（"simulated IMAX + Panavision C 系 35mm f/4"——训练数据把这些字符串绑到真实电影美学）；写缺陷（战损漆面、毛孔、油污）才真实；结尾留白（无对白无爆炸，只留烟雾人影）
- **LuoJiangYong/muse-video-skill（★569）**：虚拟剧组引擎——38 标杆案例技法库×6 角色（导演/编剧/摄影/美术/特效/声音）×8+1 阶段管线；风格用案例名指代（"参考 Apple 1984" 比描述色调快 10 倍）；Phase 7.5 三层正交编译（通用 IR × 7 模型适配器 × 3 载体）
- **nutllwhy/seedance-tvc-director（★389）**：TVC 导演 Skill——六个互不绑定的生成配置一次性确认防偷换；30s 必须新增场景与信息而非拉长 15s；产品必须参与故事因果而非贴片；精确 logo/价格/CTA 留给后期获批资产；成片抽帧+逐秒+带时间码转写复盘，区分成功层/失败层只重试主修层
- **momozi1996/awesome-ai-persona-skills（★1.1k）**：100+ 人格 skill 总库；DirectorAgents 整合 31 位世界导演的风格思想/视觉语言，三种协作模式（顺序链/辩论投票/主席团混合）
- **Hao0321/ai-media-generator（★287）**：平台方言字典最细——Midjourney 吃逗号块+--style raw，Flux 吃 80-200 词自然段但导演名无效，Seedance 吃中文具体视觉名词+Constraints tail，Sora 2 吃格式锚点（bodycam/surveillance）+引号对白，仅 Veo 3.1 的 SFX 标签真出音频；每条必嵌 5-8 个高信号 token，禁 cinematic/8k/masterpiece；两轮 head-to-head 实测 95% vs 47%
- **LichAmnesia/awesome-ad-video-prompts（★86）**：52 条原创广告提示词 10 大格式；统一模板：时长+画幅+标签头→场景定场句→0-2s/2-4s/4-6s 分秒节拍（品牌露出固定在收尾 beat）→保真守卫（"label/shape/finish 恒定，no warping/drift"）→Implied sound 行
- **flowith-ai/ai-ugc-ad-kit（★17）**：200 虚构 AI 角色（三视图+半身+场景同套装）+1000 条 shot-ready 提示词（20 品类×10 钩子×5 机位），每条三件套=first_frame_prompt+video_prompt+台词；合规硬条款：必标 AI 生成、不冒充真实顾客、不模仿真人/未成年人
- **cheercheung/ai-ads-for-dtc-prompts-library（★7）**：109 条 DTC 广告提示词：20 UGC 概念+70 Hooks（Curiosity/Problem-Aware/Benefit&Offer/Storytelling 四型）+19 CTA
- **MegaTroll222/OMNI-UGC-AD-FACTORY（★20）**：Agent 不手写提示词——写结构化 JSON 经词表门禁校验（年龄正确皮肤生理、32 条微行为词表、6 类声音规格、调色词表）PASS 才自动装配；接缝技巧：clip1 末帧做 clip2 种子帧
- **wchao6891/PromptDirector（★341）**：Chrome 扩展「刷到就存」2000+ 案例，Composer 读库内案例蒸馏成 Skill 再生成逐镜提示词——「积累→蒸馏→复用」闭环
- **vasyl-pavlyuchok/Dominando-Veo-3（★0）**：《Mastering Veo 3》书摘信息图——金字塔三层（底座核心概念→主体方向风格→塔尖细节音频）；Anchor Prompt（先固定人物外观锚点）+镜头风格段+对白行+Audio 行+（no subtitles）

---

## 六、提示词格式公式：跨仓库共识

### 6.1 公式收敛：8 要素骨架

几乎所有高星库最终收敛到同一个骨架（各家叫法不同、顺序略有差异）：

```
主体（谁/什么，含稳定特征） → 动作（做什么） → 场景环境（在哪/何时/什么氛围）
→ 光影色调 → 镜头运镜 → 视觉风格 → 画质 → 约束条件（负面/限制）
```

官方对照：

| 模型 | 官方公式 | 来源 |
|---|---|---|
| Seedance 2.0（火山方舟） | 精准主体+动作细节+场景环境+光影色调+镜头运镜+视觉风格+画质+约束条件 | 火山方舟文档 |
| Seedance 2.5（小云雀） | 主体+动作或事件+场景与环境+视觉风格+运镜或切镜+声音（后三项可选） | 剪映小云雀教程 |
| Kling 4.0 | 主体/动作/场景/镜头与风格 四段式 + `[Overall Settings][Sequence of Events][Audio]` 时间轴模板 | Kling 官方 User Guide |
| Sora 2 | [Style and format]先写 → [Shot type+angle] of [subject] in [setting] → [Action 2-3 beats] → [One camera move] → [Lighting] → [palette] → Dialogue 独立块带说话人标签 → Sound 行 | OpenAI Sora 2 Guide |
| Veo 3.1 | 一次一个聚焦瞬间；镜头只命名一次、每 clip 只一个运镜；对白冒号行不引号；风格词要配具体选项 | Google 最佳实践 |
| MiniMax H3 | 三段公式「把提示词从描述画面改成给素材派活」；`[Shot N]` + 毫秒切点 + 引用标签派素材 | 官方 Prompt Writing Guide |

### 6.2 四大格式流派（按需选择）

**① 段落流**（简单单镜头）：散文式一段，Sora 2 <120 词探索模式。适合单镜头快速出片。

**② 时间轴分镜流**（多镜头叙事，国内主流）：

```
[风格与画质行] IMAX 70mm 质感 / 9:16
[00-03s] 镜头1：中景，固定机位——女人推门进入，雨水从伞沿滴落
[03-08s] 镜头2：近景，缓推——她抬头，瞳孔微缩，听到身后脚步声
台词 S1（3s 内 ≤6 字）："谁？"
音效：雨声持续，脚步由远及近
禁止：字幕、水印、BGM、旁白
```

要点：每段一个景别+一个主动作+独立音轨；台词长度匹配镜头时长；结尾补贯穿细节。

**③ JSON 结构流**（字段树，海外/工程化主流）：

```json
{
  "shot": {"composition": "low angle", "lens": "35mm", "camera_movement": "slow push-in"},
  "subject": {"description": "...", "wardrobe": "...", "props": "..."},
  "scene": {"location": "...", "time_of_day": "...", "environment": "..."},
  "visual_details": {"action": "...", "special_effects": "...", "hair_clothing_motion": "..."},
  "cinematography": {"lighting": "...", "color_palette": ["#0F1B2D", "#C9A66B"], "tone": "..."},
  "audio": {"music": "...", "ambient": "...", "sound_effects": "..."},
  "dialogue": {"character": "A", "line": "..."},
  "beats": [{"time": "0-2s", "action": "...", "focus": "..."}],
  "negative_prompt": "subtitles, watermark, warping"
}
```

要点：JSON 主要当**规划格式**用，接口不支持结构化输入时翻译成自然语言喂入；`beats` 逐拍时间轴是最有价值的扩展字段。

**④ 槽位引用流**（多模态素材，H3/Seedance/Kling）：

- H3：`<Subject 1>` = 第 1 张设定图；`<Picture>/<Video>/<Audio>` 四类标签；`@Image1 as the first frame`（Kling）
- Seedance/即梦：`@图片N`、`{{Mixed N}}`；「将图片1中的某某定义为主体」句式 + 2-3 个稳定静态特征
- Kling 4.0：`@Image2 defines ___; preserve its ___`

### 6.3 五个高价值通用模板（直接抄改）

1. **单镜广告模板**（LichAmnesia）：`时长+画幅+标签头 → 场景定场句 → 0-2s/2-4s/4-6s 分秒节拍（每段一个运镜+一个产品动作，品牌露出固定在收尾 beat）→ 保真守卫（label/shape/finish 恒定，no warping/drift/duplicated artifacts）→ Implied sound 行`
2. **九栏连续性模板**（cinema-dna）：片段任务→素材绑定→场景与起始状态→分镜时间轴→摄影机与焦点→表演与物理反馈→光线与画风→声音与台词→结束状态与限制
3. **8 层装配顺序**（seedance-2-5-video-director）：输出声明→素材声明（控制什么+不贡献什么）→一句话电影意图→全局设定→按时间顺序情节→特定表演/物理因果→音频→全局连续性与禁止变更
4. **5 阶段短片结构**（ai-shortfilm-prompts）：Core theme（3-6 风格标签|分隔）→Character & scene→Atmosphere & quality→Camera rules→Storyboard
5. **短剧故事公式**（RunningHub）：短剧类型+故事背景+核心角色+人物目标+核心冲突+剧情发展+结尾钩子+视觉风格+制作限制

---

## 七、一致性工程：跨镜不穿帮的全部手段

这是所有仓库投入最多注意力的地方，手段从轻到重：

| 手段 | 做法 | 出处 |
|---|---|---|
| **视觉锚点** | 角色卡强制写发型/五官/体型/标志物，全分镜复用 | snailzsh/manga-script-master |
| **连戏锁 LOCK-XXX** | 可原样贴入提示词的固定英文短语（pine-green lapel service jacket），每镜首帧重申 | zenstory-ai/drama-skills |
| **3 锚公式** | 不变外貌描述+一件道具服装+一句性格描述，逐镜逐字重复（性格锚稳住表情，最常被忽略的漂移源） | luandv92/video-prompt-formulas |
| **资产护照** | 灰底五视角参考表（front/three-quarter/profile/back/close），状态拆独立 tag（@cal/@cal_wet/@cal_blood），descriptor 逐字复制绝不缩短 | machina-exm/film-studio-skills |
| **参考图身份锁三件套** | 稳定 token 命名每个参考 + 枚举要继承项 + **单独枚举不可继承项**（"不继承其他任何内容"子句是锁生效与否的分界） | LearnPrompt/awesome-seedance |
| **参考图职责表** | 每张图声明 must_lock/must_not_lock/used_by：人物身份图不锁机位动作；首帧只锁起始构图不锁整段运动 | Phantomlau3674/ai-film-director-workbench |
| **参考图占位顺序** | 按「场景图→道具图→人物定妆图」顺序占位，有图才占槽位；**有参考图的人物禁止再用文字描写服装**，文字只写动作/表情/伤情 | 猫斯卡 AI 短剧指南 |
| **锚点图法** | 先出正面全身锚点图，其余视图只引用锚点不再重生成 | shuohao-skills character-refs |
| **bible 播种** | 角色/场景/道具 bible 从剧本首次出场描述做种子、注入每个 AI prompt | wassermanproductions/scriptbreak |
| **首帧控制点** | 视频模型主要在重演静帧已决定的事——先出分镜图当视频首帧，改图 3 积分 vs 改视频 55 积分 | OnlyShot / DirectorSKILL |
| **参考图上限** | >2 个主角 ref 一致性必崩（3+ <50%，改 silhouette+bokeh）；单分镜 ≤3 人 | OnlyShot / shuohao-skills |
| **审查矩阵** | 六导演部门×全部镜头逐镜过审（脚本校验覆盖率） | MasterLeos 六部门 skill |
| **跨文件一致性检查** | 22 项检查报错同时给「哪两个文件矛盾+怎么修」 | mengxiujie/ManjuForge |

**参考图数量硬边界**（LiuYi-hermes/seedance-prompt）：图 ≤9 / 视频 ≤3 / 音频 ≤3 / 总文件 ≤12。

---

## 八、分镜与时长工程

| 规则 | 数值 | 出处 |
|---|---|---|
| 单段生成时长上限 | ≤15s（H3 参数 4-15s） | shuohao / H3 官方 |
| 单分镜（cut）硬门 | 2–5 秒，每切认领剧本节拍 | shuohao novel-storyboard |
| 切分逻辑 | 「镜头是生成出来的，多切一刀成本几乎为零、观众 3 秒一换」 | shuohao |
| 长内容分块 | 3 分钟打斗切 ~20s 块 + 显式 continuity handoffs | slate |
| 台词密度 | ≤6 字/秒；4 秒约容 1-2 句短台词；每秒约 2 词（H3） | 漫剧老李 / sora2 guide / H3 官方 |
| 台词-镜头匹配 | 台词长短必须和镜头长短对得上，3 秒镜头塞长段话→口型对不上 | MiniMax H3 官方 |
| 文戏节奏 | 30s 10–12 镜；开篇禁连切 2 空镜 | 漫剧老李 |
| 变奏防死板 | 36 grid × 4–10s 混合（4×11+5×14+6×5+7×3+8-10×3） | OnlyShot |
| 字幕停留 | 最短 1.8s；中文公式「字数÷4.5+1.5s」 | lemo-opuscar |
| 平均镜头长 | 6 秒（电影感参数化） | omniailab |
| 广告时长升级 | 30s 必须新增场景与信息，不是拉长 15s | seedance-tvc-director |
| 字符预算 | Seedance 单段 ≤2000 字；15s→2000 / 24s→3200 / 30s→4000 | snailzsh / CyberJ0605 |
| 即梦硬上限 | prompt ≤1500 字符（超限报 InvalidNode） | OnlyShot |
| 循环镜头表 | 3-5 镜×5-8s，末镜与首镜视觉押韵 | luandv92 |

**节拍设计**（广告/爆款）：0-2s 钩子（永不开静止帧，从动作中段开始；5 类钩子：萌物险境/变形未揭底/ASMR/悬念缺口/反差同框）→ 中段单一核心主张 → 收尾 beat 固定品牌露出 + 英雄定格。

**短剧秒级骨架**（OnlyShot 红果 7 招）：0–3s 对抗式开场 → 25–32s 爆破点+鼓点 → 55–65s 首爽点 → 85–95s 反转 → 115–125s 二爽点 → 145–160s 终极钩子 → 终结前 4–9s 红色倒计时。

---

## 九、导演风格转译

三种可执行的转译方式：

1. **参数化 YAML**（DirectorSKILL）：每位导演 = `lens kit mm + 允许/禁止运镜 + motion budget + key ratio + palette + 平均镜头长 + sound policy + negative-prompt additions` +「What this lens is NOT」反例节。导演语言变成了可执行的配置。
2. **反例机制差异**（omniailab）：每位导演写明与相邻导演的差异（库布里克广角把人压进建筑 vs 芬奇长焦把人切成样本，背景要求相反）——风格靠对比定义而非罗列形容词。
3. **七视觉轴+焦段锚点**（cinematic-director-frame）：构图几何/色彩签名/17 个精确焦段锚点（18-180mm）/机位/动机光/美术设计/情绪行为；支持语言强度 0-100、双导演分工。

**配套词典资产**：
- 「形容词翻译成参数」表：光比 3:1、中长焦压缩、平均镜头 6 秒（omniailab）
- 10 大类 31 参数 199 取值速查（cinematography-cheatsheet）：`28mm`=Kubrick 街拍、`split diopter`=De Palma 双焦平面
- prompt-lexicon 中英术语表（DirectorSKILL）
- 25 运镜案例+导演风格 5 镜（yinxiaowai）
- 16 种转场词库：Graphic Match Cut / Match on Action / Invisible Cut / Sound Bridge / J-Cut / Pull-back Reveal（yy-fox）

---

## 十、去 AI 感技巧合集

**表演层**（yy-fox 去味铁律）：
- 四大痛点：眼部过演、面部肌肉抽搐、夸张对口型、塑料磨皮脸
- 正向锚点词：`relaxed eyelids`、`minimal jaw excursion`、`unretouched skin`
- 独立 Negative Prompt：`overacting, bulging eyes, plastic airbrushed skin`（避免在正向写 don't——粉红大象效应）
- 情绪必须具象为动作：不写「他很愤怒」，写动作（情绪外化表，6 种情绪的动作替代方案）
- 高颜值角色禁正脸播音员化：写斜侧 45°

**影像层**（多家共识）：
- 写真实机身镜头型号："simulated IMAX + Panavision C 系 35mm f/4"——训练数据把这些字符串绑到真实电影美学，比 "cinematic feel" 有效
- 写相机缺陷而非画质词：手持微晃、呼吸感、镜头眩光、战损漆面、毛孔、油污、噪点
- 弱词替换表（Jimmy-ai-studio）：封堵「滑向训练数据平均值」
- 空间用可测量物理关系：「站在树旁」→「靴子踩在树根圈内，右手扶在树干上」
- 光线写四要素：光源是什么/从哪来/相机在光哪侧/曝光按什么取向
- 结尾留白：无对白无爆炸，只留烟雾人影

**反派词降级**（OnlyShot 实测）：sinister/menacingly/dark intent/possessive 会整体拉黑氛围→改 moody/quiet/focused。

**空镜头保鲜**：固定镜头怕"呆"→加微动态：风吹发丝、蒸汽升腾、光影缓移。

---

## 十一、各模型官方提示词指南速览

### Veo 3 / 3.1（Google）
- 短视频每条提示词只写**一个聚焦瞬间**，串联多事件会导致混乱或不完整
- 镜头只命名一次，每 clip 只一个运镜（两个竞争性运镜指令→模型过度导演、画面乱晃）
- "cinematic" 只当情绪提示，必须配具体选项（close-up、dolly-in、光源、"shot on 35mm film"）
- 对白格式：`says in a calm, low voice:` 冒号行、不引号（避免被渲染成屏幕文字）；说话人+语气都要写
- 负面：Gemini 接口在正文写简单否定（No dialogue / No subtitles）；Cloud API 用 negative prompt 字段**列事物本身**（避免 "no"/"don't"）
- 8 秒上限迫使短片段化规划；提示词正文必须英文（仅对白可他语）

### Sora 2（OpenAI）
- 先写风格（"1970s 35 mm film"）框定后续所有选择
- 每镜一个运镜+一个主体动作（两个运镜四秒内通常两个都做不好）
- 动作写成有节拍的清单（最好带时间）
- 对白独立块、带说话人标签、长度匹配片长
- 模板：`[Style and format]. [Shot type and angle] of [subject] in [setting, time of day, weather]. [Action in 2-3 beats]. [One camera move]. [Lighting source and quality]. [3-5 palette colors]. Dialogue: - Speaker A: "..." Sound: [background], [one key effect].`

### Kling 4.0（快手）
- `@Image1 as the first frame` 指定首帧；`@Image2 defines ___; preserve its ___` 定义与保持
- 时间戳控制：角色 6 秒从门进入（而非结尾才出现）、天空 5 秒变暗 10 秒下雨、指定时刻从大远景切特写、状态 A→B 的中间阶段
- 模板：`[Overall Settings] 场景纹理/视觉风格/相机基调 → [Sequence of Events] 0-Xs 画面动作情绪 / X-Ys 运镜细节 / Ys-end 收尾镜头 → [Audio] 对白配音/环境音/音乐/音效`
- 多角色用 `[Character A]` 锚定防漂移

### Seedance 2.0/2.5（火山方舟/即梦/小云雀）
- 进阶公式：精准主体+动作细节+场景环境+光影色调+镜头运镜+视觉风格+画质+约束条件
- 模型内部建模是**空间和时间解耦**的——分镜时序要显式给出
- 支持反向描述：字幕、音频控制（「不要字幕」「不要 BGM」）
- 结尾补充贯穿始终的画面细节（机位/运镜/环境/声音/氛围）
- 基础公式（小云雀 2.5）：主体+动作或事件+场景与环境+视觉风格+运镜或切镜+声音；动作优先概括主要过程，只为关键动作写具体细节

### MiniMax H3 / Hailuo
- 官方发布 `VIDEO_PROMPT_WRITING_GUIDE_base_en.md` + `VIDEO_PROMPT_WRITING_GUIDE_ref_en.md`（HuggingFace/ModelScope 模型页），官方 skills 仓库：`github.com/MiniMax-AI/MiniMax-H3/tree/main/skills`
- 三段公式：把提示词从「描述画面」改成「给素材派活」
- 核心创意一句话锁定：主体+地点+事件+题材风格
- `[Shot N]` 叙事单位 + 毫秒级切点 `At 00:03.500` 严格递增
- 台词即指令：`(S1)` + `<d>...</d>` 逐字逐标点；**台词长短必须匹配镜头长短**
- 引用标签 `<Subject>/<Picture>/<Video>/<Audio>`；`retention_analysis` 保真标记
- 声音三线分离：台词歌声进主描述、环境音、配乐分字段
- 正文必须英文；4-15s、≤7000 字符
- 提示词正文禁出现角色名（用 Subject 编号）

---

## 十二、短剧工业化全流程参考

综合各仓库，一条完整的短剧/漫剧生产链及每环节提示词要点：

```
选题立项 → 剧本 → 视觉资产 → 分镜 → 首帧图 → 视频生成 → 剪辑 → QC/合规
```

| 环节 | 要点 | 代表仓库 |
|---|---|---|
| **选题立项** | 七母型钩子（生死绝境/现实羞辱/底牌反转/物证背叛/反常理惊悚/萌系治愈/现实烟火）；50 赛道合规分级；对标情报卡 | short-drama-factory、manju-laoli recon |
| **剧本** | 四层反派体系、五钩子占比、节奏曲线（15/30/35/20）、付费卡点 10-15%、黄金 3-5 秒开场、L1-L4 圈层升维 | 0xsline/short-drama、short-drama-factory |
| **视觉资产** | 角色三视图（正面锚点图→其余只引用锚点）、场景五宫格、道具单实例锁、风格总表唯一基准、资产编号 C/S/P | shuohao-skills、manju-laoli asset、novel-to-manju |
| **分镜** | 三层结构（段≤15s→cut 2-5s→关键帧）、每切认领剧本节拍、运镜写动机+起点+终点、单镜 ≤3 人 | shuohao、drama-skills |
| **首帧图** | 先分镜图后视频（成本 1/18）、构图 8 段 SOP（CHARACTER/BACKGROUND/ACTION/SCENE/CAMERA/LIGHT/TEXT/STYLE）、keyframe 是控制点 | OnlyShot、DirectorSKILL |
| **视频生成** | 4 模自动选（image2video 80% / frames2video 10% 关键爆点 / multiframe2video 5% / multimodal 5% 兜底）、时间轴分镜、台词对齐、连戏锁贴入 | OnlyShot、drama-skills |
| **剪辑** | 字幕对白+AI 角标、卡点、声音三层、字幕停留 1.8s+、对白字幕花字 | drama-skills edit、xianyu110 电商 skills |
| **QC/合规** | 机检 FAIL 优先于模型自觉、连续性台账、AI 生成标识必标、成年人/低俗/炫富红线、成片抽帧复盘 | 漫剧老利 qc、short-drama-factory E1-E43、nutllwhy |

**国内合规要点**（2026-12 广电微短剧专项治理）：低俗擦边、炫富（直升机/铺张）、校园霸凌开场均禁；「现实烟火职业突发」是政策蓝海钩子型；每集须标 AI 生成。

**角色一致性之「有参考图禁文字描述」原则**：有参考图的人物，禁止再用文字描写服装外观，文字只写动作、表情、伤情（猫斯卡）——文字与参考图冲突时以参考图为准但文字会污染生成。

---

## 十三、注意事项与避坑清单（大合集）

### 13.1 即梦实测 17 条失败模式（OnlyShot，最值钱的实战尸检）

1. prompt 超 **1500 字符硬上限** → InvalidNode（须脚本实测字数，别目测）
2. generation failed = 内容审核；无 url 返回 = 限流（三类 fail 根因不同，别混着排查）
3. 反派词 sinister/menacingly/dark intent/possessive → 改氛围词 moody/quiet/focused
4. **extreme close-up + 面部红晕词必触发审核**
5. >2 个主角 ref 一致性必崩（3+ <50%，改 silhouette+bokeh）
6. 文字重描 ref 身体 = 污染 ref（图像 70% 权重 vs 文字 30%）
7. 古建筑 ref 拟物难（训练偏「人物穿戴」）
8. ref 阶段视觉指纹 neutral/flat 词会中和分镜图 dramatic 光（`--no-fingerprint` 必加）
9. 每个主角 **NOT humans 子句必须单独写**
10. 长 prompt 串行、短 prompt ≤4 并发
11. 弹幕只描述 1 处 + scrolling motion
12. `--dry-run` 先看积分（一集 193 秒 ≈ 2230 积分 ≈ ¥160）
13. 每集必须加 AI 生成标识
14. 分镜图先行（改图 3 积分 vs 改视频 55 积分）
15. 4 模式按占比选：image2video 80% / frames2video 10% / multiframe2video 5% / multimodal 5%
16. 关键 grid 出首尾帧
17. 弹幕/字幕类文字场景是审核重灾区

### 13.2 漫剧老李 9 条 P0 红线（详见 2.3 节）

字幕括号【】、定格余量、点名禁概称、站桩禁 3 连、双轨时钟、台词 ≤6 字/秒、禁止项只锁 4 项、画幅随内外景、角色四格横排。

### 13.3 通用提示词禁忌

- **禁空洞赞美词**：cinematic / 8K / masterpiece / epic / best quality——只当情绪提示且必须配具体选项
- **禁否定式正向描述**：不写「不看镜头」（模型会看镜头）——改写正向（斜侧 45°）；Cloud 负面字段列事物本身
- **禁形容词汤**：形容词翻译成参数（光比、焦段、光比方向）
- **禁堆结尾负面清单**：否定锁贴身放在相关描述旁
- **禁一次改多个变量**：换主体保持结构不变，一次只改一个否则无法归因
- **禁文字描述已有参考图的内容**：服装外观交给 ref
- **禁角色名进正文**（H3/Seedance）：用 `<Subject N>` 编号
- **禁跨文档复制旧状态长提示词**：单帧编译=共同事实+当前状态
- **禁 3 秒镜头塞长台词**
- **禁用 BGM/旁白当情绪拐杖**：转场前至少两处静默
- **提示词里禁出现剪辑元词**（转场/淡入淡出留给剪辑环节）

### 13.4 平台方言差异速记（Hao0321 实测）

| 平台 | 吃什么 | 注意 |
|---|---|---|
| Midjourney | 逗号块 + `--style raw` | 参数尾巴有效 |
| Flux | 80-200 词自然段 | **导演名无效** |
| Seedance | 中文具体视觉名词 + Constraints tail（不抖动/不变形/不多肢/稳定地平线） | IP 名会被过滤；消费端锁 5/10s 预设 |
| Sora 2 | 格式锚点（bodycam/surveillance）+ 引号对白 | 已停服，转 Runway/Veo/Kling |
| Veo 3.1 | SFX 标签真出音频（独家） | 8s 上限 |
| Kling | `[Character A]` 锚定 + 时间戳 | P1-P4 对白防漂移 |
| H3 | 英文正文 + `<Subject>` 标签 + 毫秒切点 | 4-15s、≤7000 字符 |

### 13.5 成本与流程纪律

- 「写对一次 ≫ 快投十次」：错提示词 ≈ 10 分钟重生成（Hao0321 Meta Rule）
- 预览确认再花钱：先出第一段整套 3-5 张分镜图确认画风再批量；样片先行、付费动作当次确认（suihe1）
- 失败要诊断不要重掷：失败码+机制+排因+成本阶梯+三振规则（DirectorSKILL F1-F19）
- 区分成功层/失败层只重试主修层（seedance-tvc-director）
- `.gates.jsonl` 累积失败统计：哪道门最常响→改规则措辞而非骂模型（shuohao）
- stress-test 测 10/10 复现率才 locked（film-studio-skills）
- 机检 FAIL 优先于模型自觉：checklist 交给模型自觉是靠不住的（shuohao）

### 13.6 合规清单

- AI 生成内容必标（2026-09 起强制）
- 不冒充真实顾客、不写虚假评价、不模仿真人/未成年人（UGC）
- 国内：低俗擦边/炫富铺张/校园霸凌开场禁；台词/画面审核关键词（extreme close-up+红晕词）
- 精确 logo/小字/价格/CTA 留给后期获批资产，别指望模型画对
- 版权：参考只学语法不抄角色/旋律/字体（lemo-opuscar）；原创性防护（不生成知名演员/可识别场景）

---

## 十四、全部资源索引表

### 短剧/漫剧
| 仓库 | ★ | 一句话 |
|---|---|---|
| [zenstory-ai/drama-skills](https://github.com/zenstory-ai/drama-skills) | 6174 | 全链路 Skill 包，连戏锁+五文档 |
| [eternityspring/shuohao-skills](https://github.com/eternityspring/shuohao-skills) | 7949 | 7 skill 质量门工程化，H3 六段式 |
| [lixiaoxiao9888-create/manju-laoli-skill](https://github.com/lixiaoxiao9888-create/manju-laoli-skill) | 4111 | 工业化流水线 V9，9 条 P0 红线 |
| [UnderleveledBuilder/awesome-short-drama-skills](https://github.com/UnderleveledBuilder/awesome-short-drama-skills) | 3699 | 121 skill 精选+盲评实测 |
| [0xsline/short-drama](https://github.com/0xsline/short-drama) | 1780 | 编剧方法论库（反派/钩子/节奏公式） |
| [lixiaoxiao9888-create/short-drama-factory](https://github.com/lixiaoxiao9888-create/short-drama-factory) | 862 | 合规编剧系统，七母型钩子 |
| [zhanghao123vip/ai-manju-skills](https://github.com/zhanghao123vip/ai-manju-skills) | 1194 | 21 题材模板 |
| [A-cat-with-carrots/OnlyShot](https://github.com/A-cat-with-carrots/OnlyShot) | 468 | 即梦实战，17 失败模式 |
| [Anil-matcha/Open-AI-Micro-Drama-Generator](https://github.com/Anil-matcha/Open-AI-Micro-Drama-Generator) | 631 | 海外 multi-agent 参考实现 |
| [VanGong1999/screen-creative-skills](https://github.com/VanGong1999/screen-creative-skills) | 565 | 31 个策划评估 skill |
| [XiakeMan777/xiakeman-ai-short-drama](https://github.com/XiakeMan777/xiakeman-ai-short-drama) | 251 | 本地工作台 |
| [suihe1/short-drama-production](https://github.com/suihe1/short-drama-production) | 193 | 制片工程化，production.json |
| [senmanx/novel-to-manju](https://github.com/senmanx/novel-to-manju) | 98 | 轻量小说转漫剧 |
| [snailzsh/manga-script-master](https://github.com/snailzsh/manga-script-master) | 98 | 动态漫提示词规范 |
| [mengxiujie/ManjuForge](https://github.com/mengxiujie/ManjuForge) | 41 | 连载一致性引擎 |
| [HBAI-Ltd/Toonflow-app](https://github.com/HBAI-Ltd/Toonflow-app) | 25107 | 开源短剧/漫剧平台（画布+Agent+MCP） |
| [Forget-C/Jellyfish](https://github.com/Forget-C/Jellyfish) | 7760 | 开源 AI 短剧工作台 |
| [yi1108/printfilm](https://github.com/yi1108/printfilm) | 7071 | AI 短视频营销+短剧平台 |

### 电影/导演/镜头
| 仓库 | ★ | 一句话 |
|---|---|---|
| [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) | 32454 | 99 电影风格，DIRECTOR.md 导演法 |
| [Vincentwei1021/video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) | 28620 | 124 镜头配方卡（Remotion） |
| [JuneYaooo/rea-video](https://github.com/JuneYaooo/rea-video) | 21350 | 视频逆向拆解 VIDEO.md |
| [dacnay816y62-hub/cinema-dna-21x9x3](https://github.com/dacnay816y62-hub/cinema-dna-21x9x3) | 1780 | 九镜账本+九栏模板 |
| [wuwangzhang1216/DirectorSKILL](https://github.com/wuwangzhang1216/DirectorSKILL) | 553 | 20 导演 overlay+风格 YAML |
| [tomatoparkdao/omniailab-ai-director](https://github.com/tomatoparkdao/omniailab-ai-director) | 463 | 全流程导演系统 P0-P6 |
| [kangarooking/director-skills](https://github.com/kangarooking/director-skills) | 402 | 7 个专项导演 skill |
| [jnMetaCode/ai-shortfilm-prompts](https://github.com/jnMetaCode/ai-shortfilm-prompts) | 634 | 5 阶段短片提示词结构 |
| [CyberJ0605/cinematic-video-prompt-engineer-skill](https://github.com/CyberJ0605/cinematic-video-prompt-engineer-skill) | 165 | 诊断先行的逐秒分镜 |
| [machina-exm/film-studio-skills](https://github.com/machina-exm/film-studio-skills) | 210 | 7 skills 流水线+资产护照 |
| [MasterLeos/leos-six-department-directing-team-skill-v1](https://github.com/MasterLeos/leos-six-department-directing-team-skill-v1) | 234 | 六导演部门审稿矩阵 |
| [zhu930824/cinematic-director-frame](https://github.com/zhu930824/cinematic-director-frame) | 133 | 24 导演语法生图 |
| [wassermanproductions/slate](https://github.com/wassermanproductions/slate) | 77 | prompt studio 六段式 |
| [wassermanproductions/scriptbreak](https://github.com/wassermanproductions/scriptbreak) | 74 | 剧本拆解 prompt pack |
| [Jimmy-ai-studio/cinematic-image-prompt-skill](https://github.com/Jimmy-ai-studio/cinematic-image-prompt-skill) | 17 | 《Hell Grind》封堵失败系统 |
| [geslie1/kunka-screenwriting-master](https://github.com/geslie1/kunka-screenwriting-master) | 13 | 13 中文编剧 skills |
| [Phantomlau3674/ai-film-director-workbench](https://github.com/Phantomlau3674/ai-film-director-workbench) | 28 | 参考图职责表 |
| [wzy1222/mx-shell-cinematic-director-skill](https://github.com/wzy1222/mx-shell-cinematic-director-skill) | 9 | 三层提示词骨架 |
| [allanfox210-hub/yy-fox-ai-video-prompting](https://github.com/allanfox210-hub/yy-fox-ai-video-prompting) | 0 | 去 AI 味词库+模型语法 |
| [neopen/story-shot-agent](https://github.com/neopen/story-shot-agent) | 259 | LangGraph 剧本分镜智能体 |

### 模型提示词库
| 仓库 | ★ | 一句话 |
|---|---|---|
| [ZeroLu/awesome-seedance](https://github.com/ZeroLu/awesome-seedance) | 2940 | Seedance 7 大类 |
| [LearnPrompt/awesome-seedance](https://github.com/LearnPrompt/awesome-seedance) | 2910 | 1187 案例+27 模板+复测 |
| [YouMind-OpenLab/awesome-seedance-2-prompts](https://github.com/YouMind-OpenLab/awesome-seedance-2-prompts) | 2312 | 6732 条社区提示词 |
| [liyue-aigc/seedance-2-5-video-director](https://github.com/liyue-aigc/seedance-2-5-video-director) | 979 | 导演 Skill 8 层装配 |
| [songguoxs/awesome-video-prompts](https://github.com/songguoxs/awesome-video-prompts) | 609 | JSON 结构树最全 |
| [fujc683/seedance-2-5-flash-camera-movements](https://github.com/fujc683/seedance-2-5-flash-camera-movements) | 434 | 12 运镜短语 |
| [BeatAPI/awesome-minimax-h3-prompts](https://github.com/BeatAPI/awesome-minimax-h3-prompts) | 234 | 550 条 H3 已验证 |
| [ZeroLu/awesome-minimax-h3](https://github.com/ZeroLu/awesome-minimax-h3) | 48 | H3 时间轴分镜案例 |
| [zhangchenchen/awesome_sora2_prompt](https://github.com/zhangchenchen/awesome_sora2_prompt) | 223 | Sora2 五支柱 |
| [SoraEase/sora-prompt-zh](https://github.com/SoraEase/sora-prompt-zh) | 126 | Sora 中文标签词典 |
| [jax-explorer/awesome-veo3-videos](https://github.com/jax-explorer/awesome-veo3-videos) | 120 | Veo3 对白案例 |
| [liu-kaining/Awesome-Veo3-Prompts](https://github.com/liu-kaining/Awesome-Veo3-Prompts) | 78 | Veo3 JSON 范本 |
| [museaigen/awesome-muse-prompts](https://github.com/museaigen/awesome-muse-prompts) | 1541 | Muse 132 条 JSON |
| [Li-Evan/awesome-opus-5.5-video-prompts](https://github.com/Li-Evan/awesome-opus-5.5-video-prompts) | 72 | 3921 案例跨 70 模型对比 |
| [HiAPIAI/awesome-opus-5-5-video-styles](https://github.com/HiAPIAI/awesome-opus-5-5-video-styles) | 90 | 425 条 12 画风 |
| [sheengoa/minimax-prompt](https://github.com/sheengoa/minimax-prompt) | 0 | H3 官方指南同步 |
| [LiuYi-hermes/seedance-prompt](https://github.com/LiuYi-hermes/seedance-prompt) | 0 | 8 要素+运镜词典 |
| [shyman159/seedance-prompts-skill](https://github.com/shyman159/seedance-prompts-skill) | 24 | 12 铁律+17 模板 |
| [stanleyhomies93/cinematography-cheatsheet](https://github.com/stanleyhomies93/cinematography-cheatsheet) | 0 | 199 取值参数速查 |
| [yinxiaowai/awesome-ai-video-camera-movement-prompts](https://github.com/yinxiaowai/awesome-ai-video-camera-movement-prompts) | 4 | 25 运镜案例 |
| [luandv92/video-prompt-formulas](https://github.com/luandv92/video-prompt-formulas) | 0 | 6 条实证公式 |
| [geekjourneyx/awesome-ai-video-prompts](https://github.com/geekjourneyx/awesome-ai-video-prompts) | 94 | 官方指南索引 |

### 广告/UGC/综合
| 仓库 | ★ | 一句话 |
|---|---|---|
| [doorlessai/stickman-video-director](https://github.com/doorlessai/stickman-video-director) | 13344 | 火柴人视频 skill |
| [yihui-dev/awesome-opus5-5-videos](https://github.com/yihui-dev/awesome-opus5-5-videos) | 18114 | 703 条代码视频提示词 |
| [doorlessai/explainer-video](https://github.com/doorlessai/explainer-video) | 5733 | 100+ 解说频道风格复刻 |
| [ai-boost/awesome-image-video-prompts](https://github.com/ai-boost/awesome-image-video-prompts) | 3746 | 2831 条带来源 |
| [cclank/lanshu-awesome-ai-video-kit](https://github.com/cclank/lanshu-awesome-ai-video-kit) | 493 | 604 prompt+21 方法论+保鲜 |
| [LuoJiangYong/muse-video-skill](https://github.com/LuoJiangYong/muse-video-skill) | 569 | 虚拟剧组引擎 |
| [nutllwhy/seedance-tvc-director](https://github.com/nutllwhy/seedance-tvc-director) | 389 | TVC 导演方法论 |
| [wchao6891/PromptDirector](https://github.com/wchao6891/PromptDirector) | 341 | 案例收藏+蒸馏 |
| [Hao0321/ai-media-generator](https://github.com/Hao0321/ai-media-generator) | 287 | 平台方言字典 |
| [momozi1996/awesome-ai-persona-skills](https://github.com/momozi1996/awesome-ai-persona-skills) | 1145 | 导演人格 skill |
| [LichAmnesia/awesome-ad-video-prompts](https://github.com/LichAmnesia/awesome-ad-video-prompts) | 86 | 52 条广告提示词 |
| [flowith-ai/ai-ugc-ad-kit](https://github.com/flowith-ai/ai-ugc-ad-kit) | 17 | 200 角色+1000 提示词 |
| [cheercheung/ai-ads-for-dtc-prompts-library](https://github.com/cheercheung/ai-ads-for-dtc-prompts-library) | 7 | 109 条 DTC 广告 |
| [MegaTroll222/OMNI-UGC-AD-FACTORY](https://github.com/MegaTroll222/OMNI-UGC-AD-FACTORY) | 20 | 词表门禁生成 |
| [Vasyl/Dominando-Veo-3](https://github.com/vasyl-pavlyuchok/Dominando-Veo-3) | 0 | 《Mastering Veo 3》书摘 |
| [promptslab/Awesome-Prompt-Engineering](https://github.com/promptslab/Awesome-Prompt-Engineering) | 6498 | 通用提示词工程总库 |
| [zhuyansen/awesome-claude-video-skills](https://github.com/zhuyansen/awesome-claude-video-skills) | 4190 | 180 个视频 skill 索引 |

### 代码即视频路线
| 仓库 | ★ | 一句话 |
|---|---|---|
| [OpenMontageInc/OpenMontage](https://github.com/OpenMontageInc/OpenMontage) | 90626 | 开源视频生产系统 |
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | 112725 | AI 视频编辑器 |
| [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) | 32454 | 99 风格（见上） |
| [Vincentwei1021/video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) | 28620 | 见上 |
| [doorlessai/explainer-video](https://github.com/doorlessai/explainer-video) | 5733 | 见上 |
| [kajisho5/ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill) | 18593 | 41 FFmpeg 工具 |

---

## 十五、参考资料（官方指南与行业文章）

**官方指南**
- 火山方舟 Seedance 2.0 提示词指南：https://docs.volcengine.com/docs/ark/seedance-2-0-prompt-guide?lang=zh
- 火山方舟 Seedance 2.5 提示词指南：https://console.volcengine.com/ark/region:cn-beijing/docs/seedance-2-5-prompt-guide
- 小云雀（即梦）Seedance 2.5 提示词撰写指南：https://xyq.jianying.com/tutorials/seedance-2-5-prompt-guide
- Kling 4.0 官方 User Guide：https://kling.ai/quickstart/kling-4-model-user-guide
- MiniMax H3 官方手册（三段公式解读）：https://best.xiaohu.ai/article/minimax-h3-handbook/
- MiniMax H3 官方提示词指南与 skills：https://www.modelscope.ai/models/MiniMax/MiniMax-H3 及 https://github.com/MiniMax-AI/MiniMax-H3/tree/main/skills
- OpenAI Sora 2 提示词指南（中文译本）：https://opennana.com/pages/ai/sora2-prompting-guide-zh
- Veo 3.1 提示词最佳实践解读：https://www.screenweaver.ai/blog/prompting-veo-guide 、https://superprompt.com/blog/veo3-prompting-best-practices

**行业实战**
- AI 短剧从想法到成片完整流程（猫斯卡）：https://www.maosika.com/blog/ai-short-drama-complete-guide
- AI 短剧 5 次交接的提示词/参考图/废片判定实战（腾讯云）：https://cloud.tencent.com/developer/article/2754242
- AI 短剧 Prompt 稳定性公式（RunningHub）：https://www.runninghub.cn/blog/ai-applications/runninghub-rh-story-ai-short-drama-tutorial
- AI 短剧公司岗位分工报道（北京青年报）：http://epaper.ynet.com/images/2026-12/16/A08/bjbqb20261216A08.pdf
- 清华社《AI 短剧》章节 PDF：http://www.tup.tsinghua.edu.cn/upload/books/yz/117623-01.pdf

---

*报告完。调研方法：GitHub Search API 约 30 组关键词（video prompts / 模型名+prompts / cinematic / storyboard / 短剧 提示词 / 漫剧 / claude skill video / topic:filmmaking 等），去重后 250+ 仓库，按价值筛出 77 个精读；4 个并行研究代理各自独立抓取 README 与关键文件；官方指南经 WebSearch 交叉核对。*
