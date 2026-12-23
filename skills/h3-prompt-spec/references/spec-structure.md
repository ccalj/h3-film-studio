# H3 提示词结构规范（spec-structure.md）

> 精炼自官方 base-en.txt / ref-en.txt。校对时的判定依据；与官方原文一致。

## 一、两种形态的字段序

**三字段（T2VA/I2VA/FL2VA/L2VA）**：

```
（首行指令：仅 I2VA/FL2VA/L2VA）
integrated_multimodal_description: ...
overall_soundscape: ...
non_diegetic_music: ...
```

**六段式（Ref2VA）**：

```
subject_definitions:
summary:
retention_analysis:
detailed_description:
overall_soundscape:
non_diegetic_music:
```

字段名拼写固定、顺序固定；字段后接冒号。summary 内含 `[任务前缀]` 开头。

## 二、首行指令（一字不改）

| 模式 | 句式 |
|---|---|
| I2VA | `For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.` |
| FL2VA | `How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot N) aligns with the S.SS-second mark of the target video.` |
| L2VA | `How the reference pictures align with the target video — <Picture 1> (from [Shot N]) aligns with the S.SS-second mark of the target video.` |

- N = 实际末镜编号；S.SS = 有效时长两位小数
- 首行后空一行再进字段
- T2VA 无首行，直接进三字段

## 三、镜头与切点

- `[Shot 1]` 开场无时间戳；后续 `[Shot 2] At 00:03.500` 毫秒两位小数、严格递增、落在时长内
- 切镜动词白名单：`the camera cuts to / the shot cuts to / the shot transitions to / the shot changes to / the shot switches to`；cross-dissolve/fade/wipe 仅明确要求时
- 切镜必须引入新信息；只改距离用运镜

## 四、运镜

- 写镜头内自然英文句；三维度（类型 12 种 / 幅度 with small|large amplitude / 速度 at slow|fast speed）
- 中等幅度与正常速度省略
- 12 类型：Zoom In/Out, Push In/Pull Out, Pan L/R, Truck L/R, Tilt Up/Down, Pedestal Up/Down, Arc Shot, Tracking Shot, Static Shot, Shake Slightly/Strongly, POV, Roll CW/CCW

## 五、说话人与台词

- ID：`(S1)`/`(S2)`；齐声 `(S1,S2)`；跨镜同 ID；无声角色无 ID
- 识别短语+ID+动作+语气在 `<d>` 外；`<d>` 内只有 `<语言标签>` + 逐字内容
- 画外音：`says in an off-screen voiceover` + 紧随 `while his/her lips remain completely closed`
- 跨切镜：`<scenetrans>` + 延续声明（continues seamlessly across the cut / carries over from the previous shot）
- 截断：`<cutoff>`
- Ref2VA 说话：`<Subject 2> (S1) turns toward ... says, <d>[English] ...</d>`（双标签同现）
- BGM 内歌词不是独立声源 → 用 `<Audio N>` 不造 `(Sx)`

## 六、屏幕文字

可见的招牌/横幅/字幕/霓虹字 → 英文双引号包裹、逐字保留：`A red neon sign reading "营业中" glows above the doorway.`

## 七、两个声音字段

- `overall_soundscape`：1–4 句，全片环境音/物理音/非语言人声；台词歌声剧情音乐不重复于此；全片静音才 `N/A`
- `non_diegetic_music`：1–3 句，观众可闻配乐，写乐器/速度/节奏/动态；**禁抽象情绪词**；无配乐 `N/A`

## 八、Ref2VA 标签与标记

四类标签：`<Subject N>`（可复用内容单元）/ `<Picture N>`（具体帧锚点）/ `<Video N>`（整片关系）/ `<Audio N>`（音频资产）。Video 与 Audio 独立编号。

retention 视觉标记：`fully_preserved / partially_preserved / attribute_transfer / weak_reference`
retention 音频标记：`fully_copy / partially_copy / reference / weak_reference`

summary 任务前缀：`keyframe completion / reference generation / video editing / video continuation / audio reuse / audio reference`（多关系 ` + ` 组合）。

条目格式：`<Subject 1> (appears in [Shot 1], [Shot 3]): fully_preserved - ...`；retention_analysis 内**不写** `(Sx)`。

## 九、参数硬边界

- 单段 4–15s；提示词 ≤7000 字符；Ref2VA 生成任务 350–500 英文词当量（对话密集优先台词）
- 素材：图 ≤9 / 视频 ≤3 / 音频 ≤3 / 总 ≤12
- 台词 ≈2 词/秒（社区校准 ≤2.5）
- 正文英文（官方端）；中文边界见 cn-boundary.md
