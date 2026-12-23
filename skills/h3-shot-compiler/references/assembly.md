# 装配示例与台词编译（assembly.md）

> 接 h3-storyboard 的面馆戏演示：分镜表 → 成品提示词。格式规则全部对齐官方 base-en.txt/ref-en.txt。

## 一、示例 1：I2VA 三字段（段 S2 · 12s · 小满独白转折）

分镜输入：S2-01 移焦（欠条虚→小满实）/ S2-02 台词 8 字 / S2-03 推门亮相。素材：图 3（C01 卡/S02 场景/P01 欠条）+ 首帧。

```text
For the target video, at 0.00 seconds into the target video, <Picture 4> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] Live-action, cinematic, the scene opens on the crumpled IOU in <Subject 4>, sharp in the foreground while <Subject 1> stands soft-focus behind it, exactly as framed in <Picture 4>. The rack focus then shifts from the IOU to <Subject 1>: the paper drifts out of focus and she comes into crisp clarity, chin lifted, eyes steady. <Subject 1> (S1) says in the warm, slightly husky voice referenced from <Audio 1>, quietly but firmly: <d>[Chinese] 好。那就按规矩来。</d> The camera cuts to the doorway at the back of the shop at 00:08.000 as the door slides open and <Subject 2> steps in, snow dusting his work jacket, his badge catching the lamplight for half a second.

overall_soundscape: Low kitchen ambience continues with boiling water and soft bowl clatter. Rain patters faintly on the doorway awning, and the sliding door rattles once as it opens.

non_diegetic_music: N/A
```

要点核对：首行指令一字不改 / 首镜无时间戳、切点 00:08.000 递增 / Subject 回指不复述长相 / 台词 8 字 < 12s×2.5 / 音色句式四件套之台词件 / 声音三线分离。

## 二、示例 2：Ref2VA 六段式（段 S1 · 15s · 双人对话）

```text
subject_definitions:
<Subject 1> 是林小满，一位 26 岁的中国女性；她的面部特征、发型与整套服装身份来自 <Picture 1>——肩长黑发发尾微卷，左眉一颗小痣，右手无名指一枚细银戒；本段服装状态为 @C01a：米色风衣、白衬衫、深色直筒裤。
<Subject 2> 是王主管，一位 45 岁的中国男性；他的身份来自 <Picture 5>——花白寸头、金丝眼镜、深灰色夹克。
<Subject 3> 是面馆内景（@S02_day），空间形制、材质与光位氛围参照 <Picture 2>——灶台在画面左侧、推拉门入口在右侧、黄昏暖光自右斜入。
<Subject 4> 是欠条（@P01a），一张皱巴巴的手写欠条，右下角红色指印，来自 <Picture 3>。
<Audio 1> 是 <Subject 1> (S1) 的音色参考：a warm, slightly husky young female voice, medium pace, Mandarin。

summary:
[reference generation + audio reference] 本段 15 秒：面馆内，<Subject 1> 向 <Subject 2> 求缓账期，<Subject 2> 以一张 <Subject 4> 施压并放话；过肩机位与桌面特写交替，以 <Subject 1> 抬眼收尾。画面中自始至终只有这两位人物，contains only these two characters。

retention_analysis:
<Subject 1>（出现于 [Shot 1], [Shot 3], [Shot 4]）：fully_preserved - 面部、发型、服装与细银戒全程保留。
<Subject 2>（出现于 [Shot 3]）：fully_preserved - 身份与服装全程保留。
<Subject 3>（出现于 [Shot 1] 全段）：weak_reference - 只保留空间形制、材质与光位氛围；构图与机位一律以本提示词为准。
<Subject 4>（出现于 [Shot 2], [Shot 3]）：fully_preserved - 形态与红色指印保留。
<Audio 1>: reference - its vocal timbre guides the dialogue delivery of <Subject 1> without copying the original signal.

detailed_description:
成片使用真人实拍质感短剧风格，黄昏暖光。
[Shot 1] 中景，柜台侧主机位。<Subject 1> 把最后一碗面推过柜台，蒸汽漫过镜头下缘；她双手在围裙上擦了擦，指节收紧。
[Shot 2] At 00:04.000，镜头切至桌面特写：<Subject 4> 被拍在柜台上，纸角弹了一下。机位以慢速向欠条推近（Push In · small · slow）。画面中只有 <Subject 2> 的手压住欠条一角。
[Shot 3] At 00:07.000，切至过肩机位——机位在 <Subject 1> 的肩后、看向 <Subject 2>，<Subject 1> 的肩头虚化位于近景左下。<Subject 2> 慢条斯理地擦了擦嘴，俯身压低声音，说： <d>[Chinese] 规矩，就是用来换人的。</d> 此时不表现 <Subject 1> 的面部反应。
[Shot 4] At 00:12.000，切至 <Subject 1> 面部特写：她闭眼一瞬，睁眼时眼神已从恳求转为平静，右手指节捏紧又松开。画面在此收束。
除台词与呼吸外，无其他同步声源。

overall_soundscape:
安静的市井面馆底噪贯穿：灶台沸水、碗碟轻碰、门缝透进的雨声。<Subject 2> 拍欠条时桌面发出一声闷响，其后纸张边缘的轻颤可闻。

non_diegetic_music:
N/A
```

## 三、台词编译细则

| 场景 | 句式 |
|---|---|
| 常规台词 | `<Subject 1> (S1) says quietly, <d>[Chinese] ...</d>`（语气描述在 `<d>` 外） |
| 画外音 | `<Subject 1> (S1) says in an off-screen voiceover: <d>[Chinese] ...</d> while his lips remain completely closed.` |
| 多人齐声 | `The two children (S1,S2) shout together, <d>[Chinese] ...</d>` |
| 跨切镜台词 | 连接点写 `<scenetrans>` + `the line continues seamlessly across the cut` |
| 结尾截断 | `<d>[Chinese] 你给我站住——</d><cutoff>`（截断标记在 `</d>` 后） |
| 音色引用 | 台词句固定加 `in the ... voice referenced from <Audio 1>` |
| 无台词反应镜 | `紧抿双唇，无台词` / `her lips press into a thin line; she says nothing` |

标点纪律：`<d>` 内保留原词原标点；听不清写 `[unclear]`；禁 emoji/波浪号。

## 四、段间装配模板

段 N 结尾（提示词内）：`... she freezes in place, staring toward the doorway.`（末镜定格动作明确）

段 N+1 开头（新提示词）：

```text
For the target video, at 0.00 seconds into the target video, <Picture 4> (from [Shot 1]) is fully referenced.
（<Picture 4> = 段 N 的末帧导出图）

integrated_multimodal_description: [Shot 1] Live-action, cinematic, <Subject 1> 保持其来自 <Picture 1> 的完整身份：shoulder-length black hair curling at the ends, a small mole on her left eyebrow, a thin silver ring on her right hand；她站在与上一镜相同的柜台位置，从冻结的姿态里继续动作——…
```

- 维持句 = 锚点卡 EN lock 逐字复制
- 台词跨段：新段台词句加 `carries over from the previous shot` + `<scenetrans>`
- 配乐跨段：`non_diegetic_music: A restrained solo-piano score continues uninterrupted from the previous segment.`
- 环境声跨段：soundscape 写同底噪延续

## 五、编译后自检清单（输出前跑一遍）

- [ ] 首行指令与模式匹配且句式未改
- [ ] 字段序正确（六段/三字段）
- [ ] 切点严格递增、首镜无时间戳
- [ ] `<Subject N>` 全部在定义文件中且回指（无重新描述长相）
- [ ] 台词预算对账（字数 ≤ 秒数×2.5）
- [ ] 声音三线分离（无串线）
- [ ] 无否定词（contains only 除外）、无同义叠加
- [ ] 字符总数 ≤7000
- [ ] LoRA 标注行（需要时）在提示词块外
