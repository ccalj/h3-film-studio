# 中文写提示词边界（cn-boundary.md）

> 依据：46 镜中文实测（《H3 运镜最佳实践梳理》）+ 官方指南要求。

## 一、结论

**"骨架英文 + 内容中文"** 两端通用最稳。

- 官方 API/即梦端：官方要求全英文正文；中文自然语言依赖 Context-IR 自动结构化也可用
- 本地 ComfyUI（特定基线工作流）：中文六段式 46 镜实测可用
- 拿不准 → 先跑 1 条 10s 验证再批量

## 二、必须保留英文的骨架 token（校对时逐项查）

| # | 类别 | 合法值 |
|---|---|---|
| 1 | 六段字段名 | subject_definitions / summary / retention_analysis / detailed_description / overall_soundscape / non_diegetic_music（含冒号） |
| 2 | 三字段名 | integrated_multimodal_description / overall_soundscape / non_diegetic_music |
| 3 | 引用标签 | `<Subject N>` `<Picture N>` `<Video N>` `<Audio N>`（N 从 1 起） |
| 4 | 镜头与切点 | `[Shot 1]`、`At 00:00.000`（毫秒两位小数） |
| 5 | retention 标记 | fully_preserved / partially_preserved / attribute_transfer / weak_reference / fully_copy / partially_copy / reference |
| 6 | summary 前缀 | [keyframe completion] / [reference generation] / [video editing] / [video continuation] / [audio reuse] / [audio reference] 及 ` + ` 组合 |
| 7 | 台词包裹 | `<d>[Chinese] ...</d>` / `<d>[English] ...</d>`（标签+原文） |
| 8 | 场景标记 | `<scenetrans>` / `<cutoff>` / `[unclear]` |
| 9 | LoRA 触发词/caption | lockstab / dolly_zm / orbit caption（原文英文，勿翻译） |
| 10 | 排他结构 | `contains only ...` |

## 三、可全中文的内容

- summary 正文（前缀后）
- subject_definitions 的主体描述
- detailed_description 全部画面/动作/运镜/状态描述
- overall_soundscape / non_diegetic_music 全文
- 对白原文（本来就该是原语言）

## 四、中文描述的词根纪律（ forest-laoli H13 五遍清洗）

中文描述里同样要清：

1. 否定根：删"不/无/没"式描述（改正向）——"他不看镜头"→"视线斜落桌面"
2. 元描述：删"这段视频展示了/画面中呈现"类元语言
3. 镜头术语硬塞：运镜用自然句不是术语堆砌（"推拉摇移跟"组合成一个动作句）
4. 情绪结论：删"愤怒地/悲伤地"→落四区肌肉（眉/眼/口/颌）可拍动作
5. 声音硬根：BGM 别写"悲伤的音乐"→写乐器/速度/动态（"稀疏的钢琴单音，慢速，音量渐弱"）

## 五、常见混写错误对照

| 错误写法 | 修正 |
|---|---|
| `Subject 1 是...`（标签丢尖括号） | `<Subject 1> 是...` |
| `[镜头1] At 00:03.5` | `[Shot 2] At 00:03.500` |
| `完全保留（fully kept）` | `fully_preserved`（用官方固定值） |
| `<d>台词</d>`（丢语言标签） | `<d>[Chinese] 台词</d>` |
| `【reference generation】`（中文括号） | `[reference generation]`（半角方括号） |
