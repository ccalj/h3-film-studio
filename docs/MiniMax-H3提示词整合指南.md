# MiniMax H3 提示词整合指南（电影/短剧向）

> 调研时间：2026-12-24 ｜ 资料来源：官方仓库 `MiniMax-AI/MiniMax-H3` 两份提示词指南原文精读（base-en.txt / ref-en.txt）+ GitHub 全站 83 个 H3 专属仓库筛查 + 20 个高价值 H3 仓库深读 + 上一轮《AI 影视提示词资源全景报告》77 仓方法论映射
> 本指南只服务一件事：**用 MiniMax H3（海螺）做出电影感和短剧**。

---

## 目录

1. [H3 快速认识：五模式与硬边界](#一h3-快速认识)
2. [官方提示词规范：Base 模式三字段（精读原文）](#二官方-base-模式)
3. [官方提示词规范：Ref2VA 六段式（精读原文）](#三官方-ref2va-六段式)
4. [官方 Skills 仓库：1+8 个可安装技能](#四官方-skills)
5. [H3 提示词库与案例库地图](#五资源地图)
6. [H3 专属 Skill 全景（社区生态）](#六skill-全景)
7. [社区在官方之上的硬核增量（实测数据）](#七社区硬核增量)
8. [电影/短剧工作流整合（从剧本到成片）](#八工作流整合)
9. [方法论映射：把通用经验翻译成 H3 写法](#九方法论映射)
10. [H3 避坑清单（大合集）](#十避坑清单)
11. [即用模板](#十一即用模板)
12. [参考链接](#十二参考链接)

---

## 一、H3 快速认识

### 1.1 五种生成模式

| 模式 | 输入 | 用途 | 提示词格式 |
|---|---|---|---|
| **T2VA** | 纯文本 | 从文本构建完整视听时间轴 | 三字段（无首行指令） |
| **I2VA** | 首帧图 | 从首帧向前发展 | 首行 I2VA 指令 + 三字段 |
| **FL2VA** | 首帧+尾帧图 | 描述两帧之间的连续路径 | 首行 FL2VA 指令 + 三字段（偏好单镜头） |
| **L2VA** | 尾帧图 | 推断合理前情，收敛到尾帧 | 首行 L2VA 指令 + 三字段 |
| **Ref2VA** | 多模态全套参考 | 人物/场景/动作/风格/音频全引用 | **六段式** |
| （v2v / r2v / rv2v） | 源视频 | 编辑/续写/换人 | Ref2VA 六段式（`<Video N>` 体系） |

### 1.2 硬边界速查

| 项目 | 数值 | 出处 |
|---|---|---|
| 单段时长 | **4–15 秒**（长内容拆段） | 官方参数 |
| 提示词长度 | **≤7000 字符**；Ref2VA 生成任务 350–500 英文词（对话密集优先台词时间轴） | 官方 + 社区实测 |
| 正文语言 | **英文**（仅 `<d>` 内对白/歌词、画面内可见文字保留原文） | ref-en.txt |
| 素材上限 | 图 ≤9 / 视频 ≤3 / 音频 ≤3 / 总文件 ≤12 | 社区同步官方 |
| 台词速度 | 每秒约 2 词（社区校准：词数 ≤ 秒数 × 2.5） | 官方 + Tiktok-skill |
| 画幅 | 7 种可选；画幅参数只进载荷禁 auto（forest-laoli H14） | 官方 + 社区 |
| 记忆 | **每段零记忆**——跨段一致性全靠图槽+首帧交接+锚点复述 | 多仓实测共识 |

### 1.3 架构认知（影响你写什么格式）

H3 生成链是三段式：**Context-IR（提示词预处理）→ Base 768p → Regenerate-2K**（ye4wzp 考证）。

- **官方端/API/即梦有 Context-IR** → 写中文自然语言即可，系统会自动结构化；手工写完整结构反而可能"打架"
- **本地 ComfyUI 无 Context-IR** → 提示词需要自带结构。语言上**中英皆可**：46 镜实测证明"骨架英文 + 内容中文"的中文六段式在本地链路完全可用（见 1.4 节与 `resources/H3运镜模板库速查.md`）；最稳妥的写法是结构性 token 保留英文、描述内容用中文
- 这也是为什么所有社区 Skill 都强调结构化：本地端你就是 Context-IR

### 1.4 中文提示词边界（46 镜实测结论）

实测来源：《H3 运镜测试 · 最佳实践梳理》（46 镜全部用中文提示词出片成功，本地 ComfyUI 基线链路）。

**必须保留英文的骨架**（结构性 token）：

| 类别 | 保留英文的内容 |
|---|---|
| 六段字段名 | `subject_definitions:` / `summary:` / `retention_analysis:` / `detailed_description:` / `overall_soundscape:` / `non_diegetic_music:` |
| 引用标签与镜头 | `<Subject N>` `<Picture N>` `<Video N>` `<Audio N>`、`[Shot 1]`、`At 00:00.000` |
| retention 关系标记 | `fully_preserved` / `partially_preserved` / `attribute_transfer` / `weak_reference` / `fully_copy` / `partially_copy` / `reference` |
| summary 任务前缀 | `[reference generation]` / `[video editing + audio reuse]` 等 |
| LoRA 触发词/特殊 caption | `lockstab` / `dolly_zm` / 534 字 orbit caption（置于提示词最前） |
| 台词包裹 | `<d>[Chinese] 那正好，这笔账今晚就跟他们算清楚。</d>`（标签英文、对白原文） |

**可以全中文的内容**：summary 正文、subject_definitions 主体描述、detailed_description 全部画面/动作/运镜描述、两个声音字段。

一句话策略：**骨架英文 + 内容中文，两端通用、最稳**；官方 API 端仍可全英文。

---

## 二、官方 Base 模式（T2VA/I2VA/FL2VA/L2VA）

> 来源：官方 `skills/h3-prompt-writing/references/base-en.txt` 全文精读

### 2.1 最终提示词结构 = 首行指令 + 三核心字段

```
（首行指令：仅 I2VA/FL2VA/L2VA 需要，T2VA 直接从三字段开始）

integrated_multimodal_description: [Shot 1] ...（主体：画面/动作/镜头/说话人/对白/歌声/剧情内声音）

overall_soundscape: ...（全片环境音+物理音效+非语言人声，1–4 句连续段落）

non_diegetic_music: ...（角色听不到、只有观众听得到的配乐，1–3 句）
```

**首行指令固定句式**（不得改动）：

- I2VA：`For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.`
- FL2VA：`How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot N) aligns with the S.SS-second mark of the target video.`
- L2VA：`How the reference pictures align with the target video — <Picture 1> (from [Shot N]) aligns with the S.SS-second mark of the target video.`

`N` = 实际最后一个镜头编号，`S.SS` = 有效时长（严格两位小数）。指令必须是第一行，后接一个空行。

### 2.2 关键帧融入三法（推荐叙事结构）

| 模式 | 结构 | 要点 |
|---|---|---|
| I2VA | **首帧锚点 → 动作启动 → 连续发展 → 结果或反应** | `<Picture 1>` 就是 0.00s 的实际首帧；先确立图中风格/主体/构图/场景锚点，再写下一个动作；人物身份/服装/颜色/关键物件/空间关系保持一致 |
| FL2VA | **首帧状态 → 可观察的中间变化 → 差异逐步收窄 → 尾帧状态** | 重点写主体怎么动、姿态怎么变、物件怎么被操作、构图怎么演化；**偏好单镜头**让模型连续插值；尾帧必须在最后 `[Shot N]` 结束时到达 |
| L2VA | **合理前情 → 明确动作与过渡路径 → 末镜渐近 → 尾帧落地** | `<Picture 1>` 是终帧不属于 Shot 1；先推断合理的前置状态再收敛 |

### 2.3 镜头与切点规则

- `[Shot 1]` 开场**不加时间戳**；后续镜头 `[Shot 2] At 00:03.500, the camera cuts to ...`，切点**严格递增**且落在时长内
- 普通切镜动词白名单：`the camera cuts to / the shot cuts to / the shot transitions to / the shot changes to / the shot switches to`；仅在用户明确要求时可用 cross-dissolve / fade / wipe
- **切镜必须引入新信息**（主体/空间/状态/视点/时间的变化）；只改距离或轻微角度→改用运镜而非切镜

### 2.4 运镜三维度（官方 12 类 × 幅度 × 速度）

运镜写成镜头内的自然英文动作句，**不要在句尾堆标签**：

| 维度 | 表达 | 含义 |
|---|---|---|
| 运镜类型 | `Zoom In / Zoom Out` | 焦距变化、机身不动 |
| | `Push In / Pull Out` | 机位前进/后退 |
| | `Pan Left / Pan Right` | 原地水平摇镜 |
| | `Truck Left / Truck Right` | 水平平移 |
| | `Tilt Up / Tilt Down` | 原地垂直摇镜 |
| | `Pedestal Up / Pedestal Down` | 整机升降 |
| | `Arc Shot` | 弧形环绕主体 |
| | `Tracking Shot` | 跟拍运动主体 |
| | `Static Shot` | 机位焦距全静止 |
| | `Shake Slightly / Shake Strongly` | 轻/强抖动 |
| | `POV` | 主体视点 |
| | `Roll Clockwise / Roll Counterclockwise` | 绕镜头轴滚转 |
| 幅度 | `with small amplitude` / `with large amplitude` | 中等幅度通常省略 |
| 速度 | `at slow speed` / `at fast speed` | 正常速度省略 |

官方示例句式：

```text
The camera pushes in with small amplitude at slow speed toward the folded letter in her hands.
The camera pans right with large amplitude at fast speed, revealing the open doorway.
The camera holds a static shot as the runner exits the frame.
```

### 2.5 说话人、台词与歌声

- 发声主体用稳定 ID：`(S1)`、`(S2)`；多人齐声 `(S1,S2)`；说话人跨镜保持同一 ID；从不发声的角色**不分配 ID**
- 说话人首次出现要给足身份信息（类型/年龄/性别/是否在画面内/音高/音色/语速/口音）
- 识别短语、ID、动作、语气放在 `<d>` **外面**；`<d>` 内只有语言标签+逐字台词：

```text
The young woman with a quiet, breathy voice (S1) says: <d>[English] I get off at the next station.</d>
The two children (S1,S2) shout together, <d>[English] Wait for us!</d>
```

- 画外音固定句式 `says in an off-screen voiceover`，且紧随其后写明口型闭合：

```text
The man (S1) says in an off-screen voiceover: <d>[English] I still remember that road.</d> while his lips remain completely closed.
```

- 台词跨切镜：两部分连接点用 `<scenetrans>` 并显式声明音频延续（`continues seamlessly across the cut / carries over from the previous shot` 等）
- 台词被视频结尾截断：`<cutoff>`
- **逐字保留**原词与标点，不翻译不改写

### 2.6 画面内文字

实际可见的招牌/横幅/标签/字幕/霓虹字 → 英文双引号包裹、逐字保留：

```text
A red neon sign reading "营业中" glows above the doorway.
```

### 2.7 两个声音字段写法

- `overall_soundscape`：1–4 句总结全片环境音/物理动作音/非语言人声（风雨/交通/脚步/布料/碰撞/呼吸/笑声）。**台词歌声与剧情内音乐不重复写在这里**。全片静音才写 `N/A`
- `non_diegetic_music`：1–3 句只写观众可闻的配乐，聚焦**乐器/速度/节奏/动态变化**，禁抽象情绪词、禁解释音乐的情感功能。角色能听到的歌声/乐器/电台/手机音乐是剧情内事件，写进主体描述。无配乐写 `N/A`

```text
overall_soundscape: Steady rain taps against the café windows while low room ambience continues underneath. The entrance bell rings once, followed by wet footsteps and the soft scrape of a chair.

non_diegetic_music: Sparse piano notes at a slow tempo, joined by sustained low strings that gradually increase in volume before fading out.
```

### 2.8 官方四案例骨架（Case 精炼）

| 案例 | 关键动作 |
|---|---|
| T2VA（面包师） | Shot1 风格行 `Live-action, cinematic, a medium-wide shot frames...` + 推镜 + (S1) 台词；Shot2 `At 00:05.000` 切特写蒸汽，`final words carry over from the previous shot` |
| I2VA（车窗女人） | 首行指令 → 保留图中外观/服装/座位/车厢布局 → truck right 缓移 → 台词 → 折信 |
| FL2VA（雨中骑车开伞） | 首行双图对齐 → **单镜 8s** → 从 P1 姿态出发写连续动作链 → "settles into the pose, spacing, and composition established by Picture 2 at the end" |
| L2VA（玻璃杯坠地） | 首行单图对齐 6.00s → 从完好杯子起手 → 掉落碎裂 → "settle into the exact broken arrangement... established by <Picture 1>" |

---

## 三、官方 Ref2VA 六段式

> 来源：官方 `skills/h3-prompt-writing/references/ref-en.txt` 全文精读

### 3.1 六段固定顺序

| 段 | 用途 |
|---|---|
| `subject_definitions` | 定义引用内容与标签 |
| `summary` | 方括号任务类型前缀 + 目标视频与引用关系一段话 |
| `retention_analysis` | 每个引用项：出现在哪些镜、保留/转移/复用关系 |
| `detailed_description` | 按播放顺序逐镜描述画面/动作/声音/台词（主体正文） |
| `overall_soundscape` | 环境音总结 |
| `non_diegetic_music` | 观众可闻配乐 |

**全六段写英文**；仅 `<d>` 内对白歌词、画面内可见文字保留原文。

### 3.2 四类引用标签

| 标签 | 含义 | 关键规则 |
|---|---|---|
| `<Subject N>` | 可复用的可见内容：人/动物/物件/场景/服装/道具/界面/特效/**风格/动作/表情/姿势** | 是"将在目标视频里实际使用的内容单元"，不是源文件；同一主体可由多个素材定义（外观来自 `<Picture 1>`、动作来自 `<Video 1>`） |
| `<Picture N>` | 作为**具体帧锚点**的图：首帧/关键帧/尾帧/编辑帧/构图锚点/分镜规划参考 | 仅用于定义人物/场景/风格的图**不单独建 Picture 条目**，在 Subject 定义里引用来源 |
| `<Video N>` | 整片级关系：编辑源片/续写/参考运镜节奏剪辑结构 | 源视频里的可见内容复用仍归 `<Subject N>` |
| `<Audio N>` | 独立音频资产或参考视频的同步音轨：整段复制/配乐风格/音色语气/台词歌词/节拍 | 音轨与说话人对应时写 `<Audio N> is the voice-timbre reference for <Subject N> (S1)`；`<Video N>` 与 `<Audio N>` **独立编号** |

标签一旦分配，在六段中含义不变。

### 3.3 summary 的任务类型（方括号前缀）

`keyframe completion` / `reference generation` / `video editing` / `video continuation` / `audio reuse` / `audio reference`

- 多关系用 ` + ` 组合：`[video continuation + keyframe completion]`、`[video editing + audio reuse]`
- 有视频/音频素材≠自动产生对应任务类型：参考视频只提供运镜/节奏→属于 `reference generation`
- 编辑类开头固定：`The target video is an edited version of <Video 1>.`

### 3.4 retention_analysis 的 8 种关系标记（固定英文值）

视觉类（Subject/Picture/Video）：

| 标记 | 含义 |
|---|---|
| `fully_preserved` | 定义的角色完全保留 |
| `partially_preserved` | 仍在使用但部分特征改变 |
| `attribute_transfer` | 特征转移到另一可识别主体 |
| `weak_reference` | 仅保留风格/类别/构图/氛围层面的相似 |

音频类（Audio）：

| 标记 | 含义 |
|---|---|
| `fully_copy` | 完整音频 1:1 作最终音轨 |
| `partially_copy` | 复制部分时间轴/音层，或复制后有增删替换 |
| `reference` | 不复制信号，只引用音色/节奏/风格/台词/质感 |
| `weak_reference` | 仅类别氛围相似 |

条目格式：

```text
<Subject 1> (appears in [Shot 1], [Shot 3]): fully_preserved - the exposed brick wall ... are retained.
<Picture 2> ([Shot 1] first frame): fully_preserved - ...
<Audio 1>: reference - its vocal timbre guides the dialogue delivery of <Subject 3> without copying the original signal.
```

### 3.5 detailed_description 差异

| 维度 | T2VA | Ref2VA |
|---|---|---|
| 主字段 | `integrated_multimodal_description` | `detailed_description` |
| 风格行 | 写在 `[Shot 1]` 后 | **`[Shot 1]` 之前**用 1-2 句英文先确立 |
| 引用信息 | 无标签 | 标签在**首次出现处与生效处**插入 |
| 音频关系 | 描述目标视频自己的声音 | 在对应镜头引用 `<Audio N>` 并声明复制或引用 |

- 生成任务正文 350–500 英文词；对话密集优先台词时间轴；编辑任务按源片复杂度伸缩
- 帧锚自然句式：`the shot begins from <Picture 1>` / `the shot's keyframe corresponds to <Picture 2>` / `the shot ends on <Picture 3>`
- 说话时保留双标签：`<Subject 2> (S1) turns toward the woman and says, <d>[English] ...</d>`
- 被 BGM 直接复用的歌词不是独立声源→用 `<Audio N>` 不造 `(Sx)`；具体人物唱/说→分配 `(Sx)`
- 听不清写 `[unclear]`；标点标准化为 `, . ? !`，删除波浪号/emoji/装饰性标点

### 3.6 官方完整示例（萨摩耶咖啡店，精炼版）

```text
subject_definitions:
<Subject 1> is the coffee-shop environment in <Picture 1>, featuring an exposed brick wall, an orange tufted sofa ...
<Subject 2> is the fluffy white Samoyed in <Picture 2>, <Picture 3>, and <Picture 4> ...
<Subject 3> is the young blonde woman in <Video 1> ...
<Subject 4> is the young man in <Video 2> ...
<Audio 1> is the voice-timbre reference for <Subject 3> (S1), containing a spoken English vocal layer.

summary:
[reference generation + audio reference] The target video shows <Subject 3> eating a cookie in <Subject 1>. ... ends with a canned audience laugh.

retention_analysis:
<Subject 1> (appears in [Shot 1], [Shot 2], [Shot 3]): fully_preserved - ...
<Audio 1>: reference - its vocal timbre guides the dialogue delivery of <Subject 3> without copying the original signal.

detailed_description:
The target video uses a realistic multi-camera sitcom style with warm indoor lighting.
[Shot 1] A medium shot establishes <Subject 1>, ... <Subject 3> (S1), the young woman ..., sits on the sofa holding a chocolate-chip cookie. ... exclaims with light annoyance, <d>[English] Hey! Watch your dog!</d>
[Shot 2] At 00:03.000, the shot cuts to a close-up of <Subject 4> (S2), ...
[Shot 3] At 00:05.000, the shot cuts to a close-up of <Subject 3> (S1), ... A classic canned audience laugh begins immediately after the line ...

overall_soundscape:
Soft indoor coffee-shop room tone continues throughout the scene.

non_diegetic_music:
N/A
```

---

## 四、官方 Skills

官方仓库 `MiniMax-AI/MiniMax-H3` 内置 **1 个提示词技能 + 8 个风格技能**，全部可安装到任意 Agent（Claude Code/Codex/OpenClaw 等）：

```bash
# 列出全部
npx skills add https://github.com/MiniMax-AI/MiniMax-H3 --list
# 安装全部
npx skills add https://github.com/MiniMax-AI/MiniMax-H3 --skill '*'
# 只装提示词技能
npx skills add https://github.com/MiniMax-AI/MiniMax-H3 --skill h3-prompt-writing
```

| Skill | 内容 |
|---|---|
| `h3-prompt-writing` | 核心技能：五模式改写工作流，内置 base-en.txt / ref-en.txt 两份指南 |
| `minimalist-product-ad-generator` | 极简产品广告 |
| `brand-promo-video-generator` | 品牌宣传片 |
| `3d-animation-short-generator` | 3D 动画短片 |
| `co-op-game-intro-generator` | 联机游戏 intro |
| `handdrawn-live-video-generator` | 手绘实拍风 |
| `music-video-subtitle-generator` | 音乐视频字幕 |
| `paper-collage-explainer-generator` | 纸拼贴解说 |
| `papercraft-stop-motion-explainer` | 纸艺定格解说 |

8 个风格技能带中英双版（SKILL.md / SKILL.cn.md）；`h3-prompt-writing` 仅英文。

另：HuggingFace/ModelScope 模型页提供 `VIDEO_PROMPT_WRITING_GUIDE_base_en.md` 与 `_ref_en.md`（即上述两份指南）；MiniMax 官方还发布了独立提示词技能包（ModelScope「MiniMax H3 Skills」合集，含端到端叙事动画工作流技能）。

---

## 五、资源地图

### 5.1 提示词库/案例库对比

| 仓库 | ★ | 规模 | 特点 |
|---|---|---|---|
| [SkyNotSilent/awesome-MiniMax-H3-cases](https://github.com/SkyNotSilent/awesome-MiniMax-H3-cases) | 209 | 3171 可播放 / 782 条完整 Prompt / 26 教程 | **证据链纪律最强**：区分"完整逐字 Prompt"与"未公开"，绝不重构反推缺失 prompt；dispute/takedown 机制；CI 校验数字一致；附 3 个检索 Skill |
| [BeatAPI/awesome-minimax-h3-prompts](https://github.com/BeatAPI/awesome-minimax-h3-prompts) | 234 | 550 条 + WebM 实拍示例 | 单条元数据 schema 最规范：Model/Author(X原帖)/Category/Mode/Duration/Aspect/Ingredients/**Verification(source-verified·same-author-thread)** |
| [xianyu110/awesome-minimax-h3-prompts](https://github.com/xianyu110/awesome-minimax-h3-prompts) | 80 | 840 条聚合 | GitHub Actions 每日多仓合并去重署名；cases.json 结构化；适合当原始语料池 |
| [ZeroLu/awesome-minimax-h3](https://github.com/ZeroLu/awesome-minimax-h3) | 48 | 6 类 X 案例 | 教育类/卡点类时间轴分镜写法范本（对话时已深读） |
| [LoveRain1997/h3-prompt-journal](https://github.com/LoveRain1997/h3-prompt-journal) | 617 | 34 篇实测日志 + 518+ 舞蹈动链库 | 社区唯一"可复用原料库"：动作链十要素、时间窗理论、音乐驱动一切（详见第七节） |
| [songguoxs/awesome-video-prompts](https://github.com/songguoxs/awesome-video-prompts) | 609 | 50 例 | 含海螺的多模型双语库（JSON 结构树参考） |
| [sheengoa/minimax-prompt](https://github.com/sheengoa/minimax-prompt) | 0 | 官方指南同步 Skill | 11 个垂直模板 + 12 项自检 + 14 条症状诊断 |

### 5.2 运镜模板库（本地实测，46 镜）

**《H3 运镜测试 · 最佳实践梳理》**（2026-10-08 实测）：46 个运镜案例全部带最佳实践成片与完整中文六段式提示词，分为主角主导 5 镜 / 机器主导 22 镜 / 光学变化 3 镜 / 视角设定 4 镜 / 复合 6 镜 / 双人机位 6 镜。

- 速查表：`resources/H3运镜模板库速查.md`（46 镜表格 + LoRA 配置 + 写法范式）
- 完整版：`resources/H3运镜最佳实践梳理.html`（每镜完整提示词原文）

核心增量：

1. **运镜 LoRA 配置表**：POV（fpv_headbob）、斯坦尼康/跟拍（LOCKSTAB + `lockstab`）、360°环绕/子弹时间（flf2v + 534 字英文 caption 置于最前）、荷兰角（强度 2.0）、dolly zoom（`dolly_zm`）、Crash Zoom；drone LoRA 实测无效用原生
2. **运镜写法范式**：summary=机位契约（起手景别+运动+幅度+末帧状态+"参考图不约束构图"）；detailed_description=时间锚点对 + 长弧线插中间里程碑（120°/240°/翻滚四分位）；**近景视差参照物**区分推镜与变焦；环境声随运镜联动（声画同步）
3. **双人六机位标准件**：过肩/正反打（约第 5s 硬切）/同框/环绕 180°/横移/过肩推近

### 5.3 H3 短剧/长视频生产工具（ComfyUI 系）

| 仓库 | ★ | 一句话 |
|---|---|---|
| [huangserva/ComfyUI_MiniMaxH3_Director](https://github.com/huangserva/ComfyUI_MiniMaxH3_Director) | 1688 | AIMixer 导演台工作流副本（T2V/FL2V·I2V/R2V/V2V/RV2V 五模式全）；RV2V 换人"先 5 秒验收再扩展" |
| [nkxx188/ComfyUI-MiniMaxH3-Easy](https://github.com/nkxx188/ComfyUI-MiniMaxH3-Easy) | 957 | 一体化节点：`@` 引用插入参考媒体免手写标签；分段长视频每段独立 prompt+前段 AV 上下文 |
| [JGRFW/comfyui-AICG3D](https://github.com/JGRFW/comfyui-AICG3D) | 865 | 短剧工作台：整剧智能分段解析、固定六角色音色库 (S1)-(S6)/@角色 跨段沿用、无限分段长视频、二采修复链（音频原样保留） |
| [nihui/h3-ncnn-vulkan](https://github.com/nihui/h3-ncnn-vulkan) | 2915 | H3 本地 ncnn 实现（文本/关键帧/多模态参考→视频+立体声） |
| [Rimagination/h3lite](https://github.com/Rimagination/h3lite) | 552 | 本机生成有声视频的 Codex skill |
| [ComfyUI-H3-Continuum](https://github.com/ukr8b3g-cmyk/ComfyUI-H3-Continuum) | 342 | 无缝长视频：原生 AV latent 连续性+分块采样 |
| [ComfyUI-MiniMax-H3-LongMedia](https://github.com/vizart-vj/ComfyUI-MiniMax-H3-LongMedia) | 336 | 长视频/音频生成（流式 attention+压缩 KV） |
| [ComfyUI-MiniMaxH3-Director(seesee75)](https://github.com/seesee75-commits/ComfyUI-MiniMaxH3-Director) | 378 | ComfyUI 内时间线编辑器：分镜 prompt+首尾关键帧+参考 |
| [Pixelailabs/ComfyUI-H3-FaceFix-PixelAILabs](https://github.com/Pixelailabs/ComfyUI-H3-FaceFix-PixelAILabs) | 152 | 修复远景熔脸：不重渲染、保留原声 |
| [imbutus/ComfyUI-MiniMaxDirector](https://github.com/imbutus/ComfyUI-MiniMaxDirector) | 143 | 时间线导演：镜头/运镜/音频 cue 编译 |

---

## 六、Skill 全景（社区提示词生态）

### 6.1 提示词生成类

| 仓库 | ★ | 特色 |
|---|---|---|
| [T8mars/minimax-h3-prompt-skill-T8](https://github.com/T8mars/minimax-h3-prompt-skill-T8) | 389 | Creative DNA 案例库；官方 9 Skill 只存哈希索引；**以成片而非提示词承诺为准**的社区 skill 编译法 |
| [benjiyaya/Minimax-H3-Prompt-AgentSkill](https://github.com/benjiyaya/Minimax-H3-Prompt-AgentSkill) | 171 | 自动判模式→7 个电影维度增强；**ASSETS 顺序=物理接线槽位顺序** |
| [swan7-py/MiniMax-H3-Skills-Local](https://github.com/swan7-py/MiniMax-H3-Skills-Local) | 109 | 唯一超集 skill（18 份 references 含官方归档）+ 运镜库（每句标实测状态✅🟡❌）；46 镜 100 条成片对照判据 |
| [AI-KSK/aiksk-minimax-h3-local-prompt](https://github.com/AI-KSK/aiksk-minimax-h3-local-prompt) | 65 | v1.8.1 武打专项：七步动作编排、Fighter A/B 锁定、JOKER141 九组 LoRA 权重实验、官方语法交叉校对记录 |
| [ye4wzp/minimax-h3-prompt-skill](https://github.com/ye4wzp/minimax-h3-prompt-skill) | 14 | "决策补齐器"：9 项默认值一次声明（含**前 2 秒放什么**）；点破"决策需要失败的提示词" |
| [sjh00/minimax-h3-storyboard-prompt-skills](https://github.com/sjh00/minimax-h3-storyboard-prompt-skills) | 50 | 官方 8 风格 skill 中文化移植：中文分镜草稿+英文终稿+自检清单 |
| [ukr8b3g-cmyk/write-h3-motion-prompts-skills](https://github.com/ukr8b3g-cmyk/write-h3-motion-prompts-skills) | 2 | H3/H3 Max 运镜与动态图形提示词 |
| [THEETTE/H3-Take-Prompt](https://github.com/THEETTE/H3-Take-Prompt) | 1 | 单文件 2031 行、数百次真机实测：281 条词库+18 项交付闸 |

### 6.2 分镜/短剧/垂直题材类

| 仓库 | ★ | 特色 |
|---|---|---|
| [phileiny/h3-storyboard-skill](https://github.com/phileiny/h3-storyboard-skill) | 207 | 分镜拆解+表情导演；**PSNR 量化实验**（见第七节）；规则分级 verified/partly verified/inferred |
| [lixiaoxiao9888-create/forest-laoli-h3](https://github.com/lixiaoxiao9888-create/forest-laoli-h3) | 161 | 漫剧老李 H3 版 v3.3.1：六阶段门控+G0 六锁+**机检 H1–H42 可执行 lint**+D01–D50 症状码 |
| [huangserva/h3-fight](https://github.com/huangserva/h3-fight) | 251 | 打戏完整生产系统：493 镜头块库+五镜头写法+检查.py+实测显存时长数据 |
| [Ayanlin1688/Minimax-H3-Tiktok-skill](https://github.com/Ayanlin1688/Minimax-H3-Tiktok-skill) | 6 | TikTok 带货：27 铁律+36 自检+七层真实感模型，20 品类实测 |
| [xixihhhh/ai-short-drama-skill](https://github.com/xixihhhh/ai-short-drama-skill) | 159 | Dramake 多模型短剧包：**H3 定位=4-15s 高动作 hero inserts**；四独立验收门；幂等执行防重复扣费 |
| [gnipbao/minimax-h3-video-reverse-skill](https://github.com/gnipbao/minimax-h3-video-reverse-skill) | 369 | 视频反推：疑点驱动返图、误读对策表、声音继承三查 |
| [0xSero/storyboard-to-video-system](https://github.com/0xSero/storyboard-to-video-system) | 65 | 故事规格→一致性静帧→H3 首尾帧片段→拼接 |
| [Work-Fisher/fisher-storylens](https://github.com/Work-Fisher/fisher-storylens) | 59 | 短剧 skill：角色场景提示词+图片确认+15s 分镜+按需 A/B 机位 |
| [ChinaYouShen/ai-short-drama](https://github.com/ChinaYouShen/ai-short-drama) | 11 | 选题到分镜+H3 文戏武戏提示词 |
| [ZzzAloong/fight-scene-director](https://github.com/ZzzAloong/fight-scene-director) | 44 | 多画风打戏+轨迹图调度（H3/Seedance 双输出） |
| [senmanx/novel-to-manju](https://github.com/senmanx/novel-to-manju) | 98 | 小说→漫剧→H3 Ref2VA 六段式（每段 4–15s） |
| [suihe1/short-drama-production](https://github.com/suihe1/short-drama-production) | 193 | 短剧生产总控：h3-prompt-writing skill+官方 H3/CompShare 适配器+哈希审批 |
| [xiaoan13joy/realistic-video-prompts](https://github.com/xiaoan13joy/realistic-video-prompts) | 5 | 参考图真人写实（H3/Kling/Seedance 通吃） |

---

## 七、社区硬核增量（官方没写、实测得来）

### 7.1 phileiny 的 PSNR 控制实验——表情 beat 密度上限

同 seed 同参考图对照实验：

| 实验 | 设置 | 结果 |
|---|---|---|
| A | 单 7s 特写装 9 个表情 beat | PSNR 37–42dB → **脸冻结**（指令被静默丢弃） |
| B | 拆成 3 个 2–3s 镜头每镜 1 beat | 22–23dB → 全部落地 |
| C | B + 一句台词 | 19dB → 效果最好 |

且台词的机制不是"让脸动"，而是**重新分配镜头帧数**：带台词镜头 55→84 帧，相邻镜头 56→42 帧（背景人物消失、门退化成窗）。**推论：单镜表情 beat ≤2–3 个，多了必须拆镜。**

其他实测规则：禁写 "nothing changes"（停顿放剪辑层）；尺寸用关系不用数字（"two thirds as tall as the frame" 实测渲染 45–52%）；情感转折写"闭眼→变→睁眼"否则 A→B 交叉淡化成橡胶脸；竖构图"全主体"与"大"互斥；永不拍碰撞与液体体积；尾部 1.2–1.7s 有退化要留余量；用 PSNR 表验证而非肉眼。

### 7.2 forest-laoli-h3 的机检 H1–H42（可执行 lint）

六阶段门控 + G0 六项锁（模式/时长档/画风/资产形态/段缝/空间锚点卡——画风与锚点未钉不许动手）。代表性机检：

- **H13 词根清洗**（五遍）：否定根 / 元描述 / 镜头术语 / 情绪结论 / 声音硬根——H3 对词根极度敏感
- **H29 穿门 alpha 消融** FAIL：穿门必卡 → 改写"停在门内扶门"
- **H33 高危物理死锁** FAIL：全蹲、跪姿、薄物穿窄缝——**卡 76% 案例的根因**
- H31 门窗状态锁、H32 段内实体状态机（依托物唯一/左右屏位/坐站连续）
- H41 防硬烧字幕（含 `<d>` 须开场声明无字幕底片）
- H42 道具归属连续锁与递接防穿模
- H40 音 ≤3 / 视 ≤3 / 总 ≤12；H14 画幅只进载荷禁 auto

治病表三件套：抽象词=通用滤镜 → 情绪落成四区肌肉（眉/眼/口/颌）30 配方；零记忆 → 全片 9 图槽+锚点卡复述+维持句+末镜定格；段首氛围六件套。双 checkpoint 路由：FL2VA→三字段 / Ref2VA→六段式。导演前置四问：15 秒装得下吗？动作拍得出来吗？画幅怎么排人？给动作留多少台词？

### 7.3 swan7-py 的 46 镜对照判据

- **`<Subject N>` 回指铁律**：凡定义过的一律写回编号，不重新描述
- 技能展示四拍：起手→成形→放大→出招后果
- **句子顺序=模型演绎顺序**：一句一动作、锚点下标单调递增、禁令词会落成停格
- 景别锁实测：无锁相似度 0.549/0.404 → 加锁 0.9986
- turbo 权重=参考贴合度旋钮（0.8→0.9 消除段内自编镜头；Dutch Angle strength 2.0，1≈20°）
- 否定效力排序：**删除 ＞ 不保留改为 Y ＞ 没有 X**；载体比句式重要（待清除物编成 Subject 反而要求保留）
- 描述式环境段效果上限仅 2.4–3× 放大仍不够 → 正解改 I2VA 真实首帧
- 5s 单条约承载 **2 个动作节拍**

### 7.4 huangserva/h3-fight 的五镜头写法

旧 6 镜 15s 时间表作废（H3 实际只出 10 秒，6 镜被挤成每镜 1 秒）。新五镜头：

```
0s    交手 2–3 回合
2s    换打法
4.5s  剧情节拍
6.5s  全段唯一脸部特写（必须写成过肩/侧脸+视线，否则人对镜头说话）
7.5s  制胜 + 收尾留 2.5s
```

写法纪律：整句搬只换名词；一镜只拍一对人；结果写成看得见的样子（"刀断成两截翻着飞上天"而非"手腕一拧刀断了"）；招牌写法 ≥9 个；兵器数量写死在人物定义；幅度/地形/方向性动作靠关键帧图（关键帧幅度略大于目标，H3 会往小画）；不钉尾帧只钉首帧。检查.py 按 A 级好片全过/差片全不过校准门槛，能拦时间表错排、镜数超 5、特写里写动作、提示词写 LoRA 名（写 BUNNY 会长兔耳朵）。实测：4090 48GB 一段 10s 提交到下载 6–8 分钟；固定部件 turbo 0.7、Fight_Flow 0.65、euler 8 步、种子 1 每镜一条。

### 7.5 Tiktok-skill 的 27 铁律核心（真实感七层）

由五轮翻车视频逐帧逆向修出。核心认知：**"太干净也是假"**——先正向做"脏"（噪点/高光溢出/白平衡/灰尘指纹/5-8 件杂物，5 项至少 4 项；台词留卡壳/换气/句尾衰减；动作留打滑重抓），再反缺陷：

- **A 正向段零否定词**——写 no third hand 反会长第三只手
- 只手守恒 ≤2 接触点；接触面锁定写清哪个面压哪个面
- **触碰瞬间镜头必须 static**
- 小屏显必出乱码 → 禁指定数字
- 去蜡人化 + 随机人物池 A-F 治"固定痣"（同一张脸反复出现）
- 前三秒钩子 = 动作已到一半 + 可见阻力
- 官方对齐自动审计 11/11（三字段顺序、Shot 1 无时间戳、切镜 5 词白名单、台词词数 ≤ 秒数×2.5）

### 7.6 THEETTE 的三条核心纪律 + 词库

1. **同义叠加比矛盾更危险**：景深/磨皮/景别锁写两遍效果翻倍=硅胶脸
2. 否定式会激活被否定的东西（仅结构排他 contains only 可留）
3. 景别看脸不看档：看清五官的上限是中全景/膝上

§九词库 281 条（微表情与眼泪物理、9 情绪族 70 条语气、克制片、吻戏、水的物理）；§十一交付闸 18 项打勾单（错一项整条重跑）。声音参考四件套（定义挂人/台词句 voice timbre referenced from/summary 前缀/retention 标注）——**少一件就成平台默认音**。黑发+暗背景必糊但只许改头发句加边缘光。词数实测 743–840 词跑通但非标准。

### 7.7 h3-prompt-journal 的舞蹈/音乐动链体系

- **音乐时间轴驱动一切**：onset 时间戳同时是身体动作峰值与相机响应峰值（动作×运镜 1:1 同步六原则）
- **动作链十要素**：动作状态→受力来源→进入路径→逐拍动力变化→技术峰值→惯性延续→回收顺序→身体/服装物理→镜头几何→音乐触发（禁止退化成"动作名+形容词"）
- **时间窗容量表**：0.3–0.6s=短促重拍、0.6–1.2s=完整短链、1.2–2.5s=复合舞句；抱臂摇晃/原地抖动=窗口过载失败信号
- 双图分权（图1锁脸/图2锁全身）、CONTACT=CUT（脚触地=剪辑触发器）、切点检测阈值 ≤0.08、段内 local 时间从 0 起算+音乐连续 hand-off、旋转预算整舞 ≤2 次、静止必须明写否则模型匀速化

### 7.8 模式选择与跨段一致性共识

- 本地端（无 Context-IR）必须写完整英文结构化；官方端写中文自然语言即可
- **跨段零记忆**三件套：图槽复用 + 上一段末帧→下一段首帧交接 + 锚点卡复述维持句（forest-laoli/THEETTE/h3-fight 三仓独立验证）
- 导演台**无硬身份锁**：段间引导不能替代人物一致性检查（huangserva Director 官方说明）
- 环境类内容用清单式描述不如直接 I2VA 真实首帧
- 多模型协作时 H3 的定位：**4–15s 高动作 hero inserts、冲击峰值、选择性 2K、首尾帧桥接**——集中用于 hero moments 而非普通 coverage（Dramake）

---

## 八、工作流整合（电影/短剧从剧本到成片）

### 8.1 全流程与 H3 的位置

```
选题立项 → 剧本 → 视觉资产 → 分镜 → 首帧/关键帧图 → H3 分段生成 → 二采/修复 → 剪辑 → QC/合规
   │           │          │            │            │               │
 通用方法论   通用方法论   通用方法论    H3 分镜规则   I2VA/FL2VA 关键帧  拼接+FaceFix
（全景报告） （全景报告） （全景报告）   (phileiny)   路由决策          (ComfyUI 链)
```

每环节代表仓库与要点（通用环节详见《AI 影视提示词资源全景报告》，此处只列 H3 特化点）：

| 环节 | H3 特化要点 | 代表 |
|---|---|---|
| 剧本 | 导演前置四问（15s 装得下吗/动作拍得出来吗/画幅排人/台词预算） | forest-laoli-h3 |
| 资产 | 全片 9 图槽规划：人物三视图/场景锚点卡/关键帧；`<Subject N>` 语义身份证（同一人三图=同一 Subject） | AI-KSK、forest-laoli |
| 分镜 | 每镜表情 beat ≤2–3；5s 单镜约 2 个动作节拍；台词预算 ≤2.5 词/秒；拆镜优于塞镜（PSNR 证据） | phileiny、swan7 |
| 图→视频路由 | 见下方决策表 | 各仓共识 |
| 生成 | 段首氛围六件套；`<Subject N>` 回指；首行指令句式；At 00:XX.XXX 递增 | 官方指南 |
| 长视频 | 段间 hand-off（末帧→首帧）+ 音乐连续（h3-prompt-journal）/ AV latent 连续（Continuum）/ 整剧分段解析+AICG3D | 三条技术路线 |
| 修复 | 远景熔脸 FaceFix（不重渲染保原声）；二采链 SeedVR2/RTX VSR 逐颗接续回写 latent | Pixelailabs、AICG3D |

### 8.2 模式路由决策表

| 内容形态 | 推荐模式 | 理由 |
|---|---|---|
| 纯氛围空镜、无角色一致性要求 | T2VA | 三字段最简 |
| 有首帧图、往前演 | I2VA | 首帧=一致性锚点，短剧常规镜头首选 |
| 构图/动作幅度控制严格（打戏运镜、转场） | FL2VA | 首尾双锚+单镜插值；关键帧幅度略大于目标 |
| 已知结局画面（定格结尾、产物展示） | L2VA | 反推前情收敛到尾帧 |
| 人物+场景+音色全套锁定（对话戏、短剧正片） | Ref2VA 六段式 | subject_definitions+音色四件套 |
| 对已有视频换人/续写 | Ref2VA（`<Video N>`） | RV2V 换人流程：先 5 秒验收再扩展 |

### 8.3 短剧分段模板逻辑

1. **G0 开工锁**（forest-laoli）：模式/时长档（4-15s）/画风/资产形态/段缝（换机位硬切 or 尾帧定格）/空间锚点卡——未钉不动手
2. 每段独立六段式或三字段，段缝写衔接：上一段末镜定格 → 下一段 `the shot begins from <Picture N>`（该图为上段末帧）
3. 无台词反应镜写"紧抿双唇、无台词"防抢嘴复读；台词跨段用 `<scenetrans>` + 音乐/环境音连续声明
4. 机检 lint 跑完 FAIL 清零才提交（h3_lint.py / 检查.py / 36 自检 / 18 项交付闸，任选一套）
5. 先出第一段验收画风再批量；付费生成当次确认（suihe1 生产纪律）

---

## 九、方法论映射（通用经验 → H3 写法）

| 通用方法论（来自全景报告） | H3 落地写法 |
|---|---|
| 连戏锁 LOCK-XXX 固定短语 | `<Subject N>` 定义后**全段回指编号**（swan7 铁律）+ 锚点卡复述维持句 + 末镜定格 |
| 视觉锚点（发型/五官/体型/标志物） | 写进 `subject_definitions` 每个 Subject 的一行定义，特征逐字复用不缩短 |
| 参考图身份锁三件套（枚举继承/枚举不继承） | Ref2VA 的 `retention_analysis` 天然就是"枚举保留关系"：fully/partially/transfer/weak 四档 |
| 有参考图禁文字描述服装 | `<Subject N>` 定义与 `<Picture N>` 帧锚分工：定义管身份，帧锚管构图；正文只写动作状态 |
| 台词 ≤6 字/秒、4 秒 1-2 句 | H3 台词即指令：`<d>` 逐字 + 词数 ≤ 秒数×2.5 + 每段台词时间轴显式排布 |
| 单段 ≤15s / cut 2–5s | H3 一段=一次生成 4–15s；段内 `[Shot N]` 切点递增；表情 beat 密度决定拆镜 |
| 钩子 0-2s / 爆点秒表 | 前三秒钩子=动作已到一半+可见阻力（Tiktok-skill）；爆点配合 CONTACT=CUT |
| 去 AI 感正向锚点词 | THEETTE 词库 281 条（微表情/眼泪物理/克制表演）+ Tiktok 七层"脏"化 + 四区肌肉情绪配方 |
| 导演风格转译（YAML 参数） | `[Shot 1]` 后风格行：官方风格词 `Cinematic / live-action / 2D-animated / 3D CG / claymation / watercolor / vintage film`；Ref2VA 在 Shot1 前独立 1-2 句 |
| 8 要素公式 | 三字段内隐式承载：主体动作（description）/ 光影氛围（soundscape 承担声音）/ 风格画质（风格行）/ 约束（正向改写，禁否定词） |
| 音乐卡点 | `<Audio N>` 节拍引用 + onset 驱动动作×运镜 1:1（h3-prompt-journal）+ non_diegetic_music 分离 |
| 广告五段结构 | 揭晓→微距细节→变形→无剪切转场→英雄定格+logo（BeatAPI），每段一镜 + 首尾帧桥接 |
| 机检门禁 | H1–H42 lint / 检查.py / 36 自检 / 18 项交付闸——四套任选，FAIL 清零才提交 |

---

## 十、避坑清单（H3 大合集）

### 10.1 官方规则类（违反=格式失效）

1. 正文必须英文；`<d>` 内才可原文
2. `[Shot 1]` 无时间戳；切点 `At 00:XX.XXX` 严格递增、两位小数
3. 首行指令句式一字不改（I2VA/FL2VA/L2VA）
4. 切镜 5 词白名单；切镜必须带新信息
5. 台词语音识别短语、ID、语气放 `<d>` 外；`<d>` 内逐字逐标点
6. voiceover 必须紧跟 `lips remain completely closed`
7. 声音三线分离：台词歌声进主体描述 / 环境音进 soundscape / 配乐进 non_diegetic_music——**串线即事故**
8. non_diegetic_music 禁抽象情绪词（"悲伤的钢琴"→写乐器/速度/动态）
9. 标签只分配一次；`<Video N>`/`<Audio N>` 独立编号
10. retention 标记用官方固定英文值；不在 retention_analysis 写 `(Sx)`

### 10.2 模型行为类（实测踩坑）

11. **否定式会激活被否定对象**：no third hand 反会长手；正确做法=删除该元素/正向改写；效力排序"删除＞不保留改 Y＞没有 X"
12. **同义叠加=效果翻倍**：景深/磨皮/景别锁写两遍→硅胶脸
13. **单镜表情 beat ≤2–3**，多了静默丢弃（PSNR 证据）；拆镜+台词重排帧
14. 台词会偷帧：带台词镜 55→84 帧，相邻镜被压（背景人物消失）
15. 词根极度敏感：情绪结论词=通用滤镜→落四区肌肉；元描述/镜头术语/声音硬根五遍清洗
16. 高危物理死锁：全蹲/跪姿/薄物穿窄缝（76% 卡死根因）；穿门改"停在门内扶门"
17. 永不拍碰撞瞬间与液体体积；触碰瞬间镜头必须 static
18. 旋转预算：整舞 ≤2 次；静止必须明写否则匀速化
19. "nothing changes" 禁用——停顿放剪辑层
20. 尺寸用关系不用数字；竖构图"全主体"与"大"互斥
21. 黑发+暗背景必糊——只改头发句加边缘光
22. 小屏显必出乱码——禁指定数字/文字
23. 尾部 1.2–1.7s 有退化——编排时留余量
24. 提示词里写 LoRA 名会真的长出来（BUNNY→兔耳朵）；LoRA 是部件参数不进正文

### 10.3 音频类

25. 声音参考四件套缺一不可，少一件=平台默认音
26. ref_audio 驱动嘴型不驱动音色（音高会漂移）
27. 文字 prompt 不携带波形——铺回原声不会自动对口型；反推时声音继承三查
28. BGM 里的歌词不是独立声源——用 `<Audio N>` 不造 `(Sx)`

### 10.4 工程类

29. 跨段零记忆：图槽+首帧交接+锚点复述三件套；导演台无硬身份锁
30. 素材上限 9/3/3/12；ASSETS 顺序=物理接线槽位顺序
31. turbo=参考贴合度旋钮（勿降 turbo 去油）；构图/景别锁实测能到 0.99 相似度
32. 环境描述不如 I2VA 真实首帧；本地端必须完整英文结构化
33. 关键帧幅度略大于目标——H3 会往小画；不钉尾帧只钉首帧（打戏）
34. 时长实测参考：4090 48GB 一段 10s 约 6–8 分钟；批量串行/短 prompt ≤4 并发
35. 一次生成 3 条挑 1 条（带货实测工序）；先 5 秒验收再扩展（RV2V）
36. 每段一镜时段内 local 时间从 0 起算 + 音乐连续 hand-off

---

## 十一、即用模板

### 11.1 T2VA 三字段（短剧空镜/氛围段）

```text
integrated_multimodal_description: [Shot 1] Live-action, cinematic, a wide shot frames a rain-soaked alley at dusk, neon signs reflecting in the puddles. The camera pushes in with small amplitude at slow speed toward a flickering storefront as a bicycle rolls through frame left, its wheels hissing over wet asphalt.

overall_soundscape: Steady rain falls on metal awnings while distant traffic hums. Bicycle wheels hiss through shallow water, and a shop shutter rattles briefly.

non_diegetic_music: Sparse electric piano at a slow tempo, joined by a low synth pad that fades before the shot ends.
```

### 11.2 I2VA（短剧常规镜头，首帧图锁定人物）

```text
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] Live-action, cinematic, the young woman shown in <Picture 1> remains beside the rain-covered train window, preserving her appearance, clothing, seat position, and the carriage layout. The camera trucks right with small amplitude at slow speed as she lifts her gaze from the folded letter toward the passing city lights. Her reflection moves across the glass while the quiet, breathy young woman (S1) says: <d>[English] I get off at the next station.</d> She folds the letter along its existing crease.

overall_soundscape: The train wheels produce a steady metallic rhythm beneath a low ventilation hum. Rain ticks against the window while paper rustles softly in her hands.

non_diegetic_music: Sustained cello notes at a slow tempo with widely spaced piano tones, gradually decreasing in volume.
```

### 11.3 FL2VA（首尾帧桥接，转场/动作幅度控制）

```text
How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot 1) aligns with the 8.00-second mark of the target video.

integrated_multimodal_description: [Shot 1] Live-action, cinematic, ... begins in the position and framing established by Picture 1 ... The camera pulls out with small amplitude at slow speed as she [动作链] ... and settles into the pose, spacing, and composition established by Picture 2 at the end of the shot.

overall_soundscape: ...
non_diegetic_music: N/A
```

### 11.4 Ref2VA 六段式（短剧对话戏骨架）

```text
subject_definitions:
<Subject 1> is the young woman in <Picture 1>, with shoulder-length black hair, a beige trench coat, and a thin silver ring on her right hand.
<Subject 2> is the noodle-shop interior in <Picture 2>, with red lanterns, a wooden counter, and steam rising from the open kitchen.
<Audio 1> is the voice-timbre reference for <Subject 1> (S1), a warm low female voice.

summary:
[reference generation + audio reference] The target video shows <Subject 1> confronting the shop owner inside <Subject 2>. Two shots with dialogue in Mandarin.

retention_analysis:
<Subject 1> (appears in [Shot 1], [Shot 2]): fully_preserved - her hairstyle, trench coat, and silver ring are retained.
<Subject 2> (appears in [Shot 1], [Shot 2]): fully_preserved - the lanterns, counter, and steam are retained.
<Audio 1>: reference - its vocal timbre guides the dialogue delivery of <Subject 1> without copying the original signal.

detailed_description:
The target video uses a realistic live-action short-drama style with warm tungsten lighting.
[Shot 1] A medium shot establishes <Subject 2>, the noodle shop with red lanterns and the wooden counter. <Subject 1> (S1) stands at the counter, her right hand resting flat on the wood as she leans in and says in the clear low voice referenced from <Audio 1>, <d>[中文] 这碗面，你打算怎么解释？</d> Her jaw tightens and her eyes stay fixed on the owner while steam drifts past her shoulder.
[Shot 2] At 00:04.000, the shot cuts to a close-up over her shoulder of the shop owner's hands pausing above the counter. He sets down the ladle with a soft clack and keeps his eyes lowered, saying nothing.

overall_soundscape:
Low kitchen ambience continues with boiling water and soft clatter of bowls. Rain patters faintly on the doorway awning.

non_diegetic_music:
N/A
```

### 11.5 打戏五镜头（h3-fight 骨架）

```text
[Shot 1] 0s 交手两回合（整句搬库内写法只换名词）
[Shot 2] At 00:02.000 换打法（一镜只拍一对人）
[Shot 3] At 00:04.500 剧情节拍（结果写成看得见的样子）
[Shot 4] At 00:06.500 全段唯一脸部特写——过肩或侧脸+视线方向
[Shot 5] At 00:07.500 制胜 + 收尾留 2.5 秒（不钉尾帧只钉首帧）
```

配套：兵器数量写死在人物定义；幅度靠关键帧图；招牌写法 ≥9 个；提交前跑检查.py。

### 11.6 长内容拆段衔接

```
段 N 结尾：…… she freezes in place, staring toward the doorway.（末镜定格）
段 N+1 开头：For the target video, at 0.00 seconds into the target video, <Picture 3> (from [Shot 1]) is fully referenced.
（<Picture 3> = 段 N 的末帧导出图）+ 锚点卡复述：<Subject 1> 的定义逐字重复一遍
台词跨段：<scenetrans> + "the line carries over from the previous shot"
音乐跨段：non_diegetic_music 写 "continues uninterrupted from the previous segment"
```

---

## 十二、参考链接

**官方**
- 官方模型仓库（含 skills）：https://github.com/MiniMax-AI/MiniMax-H3
- Base 指南原文：https://github.com/MiniMax-AI/MiniMax-H3/blob/main/skills/h3-prompt-writing/references/base-en.txt
- Ref2VA 指南原文：https://github.com/MiniMax-AI/MiniMax-H3/blob/main/skills/h3-prompt-writing/references/ref-en.txt
- 模型页与指南下载：https://www.modelscope.ai/models/MiniMax/MiniMax-H3
- 官方手册中文解读（三段公式）：https://best.xiaohu.ai/article/minimax-h3-handbook/

**提示词库/案例库**
- https://github.com/SkyNotSilent/awesome-MiniMax-H3-cases （3171 案例）
- https://github.com/BeatAPI/awesome-minimax-h3-prompts （550 条）
- https://github.com/xianyu110/awesome-minimax-h3-prompts （840 条聚合）
- https://github.com/ZeroLu/awesome-minimax-h3
- https://github.com/LoveRain1997/h3-prompt-journal （动链库）
- 本地运镜实测库：`resources/H3运镜模板库速查.md` + `resources/H3运镜最佳实践梳理.html`（46 镜中文提示词实测）

**核心 Skill**
- https://github.com/lixiaoxiao9888-create/forest-laoli-h3 （H1–H42 机检）
- https://github.com/phileiny/h3-storyboard-skill （PSNR 实验）
- https://github.com/swan7-py/MiniMax-H3-Skills-Local （46 镜判据）
- https://github.com/huangserva/h3-fight （打戏系统）
- https://github.com/Ayanlin1688/Minimax-H3-Tiktok-skill （27 铁律）
- https://github.com/THEETTE/H3-Take-Prompt （281 词库+交付闸）
- https://github.com/ye4wzp/minimax-h3-prompt-skill （两端格式判断）
- https://github.com/sheengoa/minimax-prompt （官方指南同步）
- https://github.com/gnipbao/minimax-h3-video-reverse-skill （反推）
- https://github.com/xixihhhh/ai-short-drama-skill （多模型短剧路由）

**ComfyUI/工具**
- https://github.com/huangserva/ComfyUI_MiniMaxH3_Director （导演台五模式）
- https://github.com/nkxx188/ComfyUI-MiniMaxH3-Easy （一体化+@引用）
- https://github.com/JGRFW/comfyui-AICG3D （短剧工作台+无限分段）
- https://github.com/ukr8b3g-cmyk/ComfyUI-H3-Continuum （无缝长视频）
- https://github.com/nihui/h3-ncnn-vulkan （本地推理）
- https://github.com/Pixelailabs/ComfyUI-H3-FaceFix-PixelAILabs （熔脸修复）

**姊妹文档**
- 《AI 影视提示词资源全景报告》（250+ 仓全景，本指南的通用方法论来源）：`computer:///workspace/AI影视提示词资源全景报告.md`

---

*整合方法：官方两份指南逐节精读提炼；83 个 H3 专属仓库筛查后深读 20 个；通用方法论从 77 仓全景调研映射到 H3 写法体系。所有"实测"结论均标注来源仓库。*
