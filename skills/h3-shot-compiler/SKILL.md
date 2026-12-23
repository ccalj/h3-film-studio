---
name: "h3-shot-compiler"
description: "H3 提示词编译器：把分镜表逐段编译成可直接复制使用的 MiniMax H3 提示词（三字段/六段式，含 <Subject N> 引用、台词对齐、运镜套用与 LoRA 标注），内置 46 镜实测运镜模板库。当用户要求生成 H3 提示词/投喂稿、把分镜转成提示词、写某段视频的 prompt 时使用。"
---

# H3 编译器（h3-shot-compiler）

> 输入：分镜表（h3-storyboard）+ subject-definitions（h3-asset-bible）。输出：每段一段完整、可复制、可过 lint 的 H3 提示词。

## 何时使用

- 分镜表完成，要出"视频提示词/投喂稿"
- 用户直接给一段剧情描述，要求写 H3 提示词（无分镜时先内联做最小拆段，再编译）
- 用户问"这段该用哪个模式/怎么写六段式"
- 套用运镜模板（第一人称/环绕/子弹时间/过肩推近…）

## 编译工作流（六步）

### 第 1 步：模式路由 → 加载 `references/mode-routing.md`

按分镜表每段的"段模式"确定提示词形态：三字段（T2VA/I2VA/FL2VA/L2VA）或六段式（Ref2VA）。无分镜输入时按决策树自判。

### 第 2 步：骨架装配（每段）

**固定顺序，不得调换**：

1. 首行指令（仅 I2VA/FL2VA/L2VA；句式一字不改，见 spec）
2. 六段或三字段主体
3. `subject_definitions` 从资产库**逐字复制**对应条目（禁缩写禁改词）
4. 风格行：段首 1–2 句（`Live-action, cinematic, ...`，全剧统一风格总表）
5. `detailed_description`：`[Shot N] At 00:XX.XXX` 时间轴 + `<Subject N>` 回指 + 台词 `<d>` 排布 + 运镜句
6. 两个声音字段收尾

### 第 3 步：运镜套用 → 加载 `references/camera-templates.md`（46 镜库）

- 按分镜表运镜列匹配模板：机位契约句（summary）+ 时间锚点对（description）+ LoRA 标注
- LoRA 需求（lockstab/dolly_zm/orbit caption）在提示词头部标注 `【LoRA】` 行，提醒用户挂载

### 第 4 步：台词编译

- `<d>[Chinese] 逐字台词</d>`；说话句式 `(S1)` + 语气描述在 `<d>` 外
- voiceover：`says in an off-screen voiceover: ... while his lips remain completely closed`
- 台词跨段：`<scenetrans>` + 延续声明；被截断：`<cutoff>`
- 音色引用四件套（subject_definitions/台词句/summary 前缀/retention 标注）一次配齐

### 第 5 步：段间装配

- 交接帧写法：`<Picture N>` = 上段末帧 → 本段首行 I2VA 指令
- 维持句：段首复述锚点卡（零记忆补偿）
- 音乐跨段连续：`non_diegetic_music` 写 `continues uninterrupted from the previous segment`
- 环境声跨段：soundscape 延续句

### 第 6 步：交付前自检 → 交给 h3-prompt-spec lint

- 输出前先自查：字段序/切点递增/标签一致/字数 ≤7000/台词预算
- lint 通过才输出；FAIL 回改

## 产物格式

`视频提示词-第N集.md`：

```markdown
## 段 S1-01（15s · Ref2VA · 素材：图4 音1）【LoRA：无】

（完整提示词代码块，可直接复制）

— 检查：字数 486/7000 ✅ | 切点 ✅ | 标签 ✅ | 台词 26字/15s ✅
```

每段一个代码块 + 一行检查摘要。全段完成后附"素材清单"（本集需要准备的全部图片/音频，对应槽位表）。

## 编译纪律（铁律）

1. subject_definitions **逐字复制**，一个字都不改（一致性之源）
2. 正文描述中文/英文皆可，骨架 token 永远英文（见 spec 的中文边界表）
3. `<Subject N>` 定义过就回指编号，绝不重新描述长相
4. 运镜写自然句式不堆标签；一镜一主动运镜
5. 否定词只在 contains only 结构排他中出现
6. 特殊需求显式化：无字幕底片声明（含 `<d>` 段）、NPC 排他（contains only）、声音三线分离
7. 每段提示词长度：Ref2VA 生成任务 350–500 英文词当量；总字符 ≤7000

## 边界

- 不改分镜设计；分镜表 ❌ 项先回退给 h3-storyboard
- 不调 API 不生成视频；LoRA/工作流挂载由用户执行
- 官方 API 端用户可要求"自然语言模式"：只输出中文自然语言描述（依赖 Context-IR），本 skill 默认输出结构化模式

## 方法论出处

官方 base-en.txt/ref-en.txt（全部格式规则）、46 镜运镜实测库（camera-templates）、LiuYi-hermes 8 要素（风格行/约束收尾）、forest-laoli 编译纪律（H13 词根清洗/H41 无字幕声明）、swan7（回指铁律/句子顺序=演绎顺序）、h3-prompt-journal（跨段 hand-off）、benjiyaya（槽位接线）。
