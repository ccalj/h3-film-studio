# 模式路由决策（mode-routing.md）

## 一、决策树

```
这段画面有参考素材吗？
├─ 无任何参考（纯文字）
│   └─ 有主体动作吗？
│       ├─ 有 → T2VA（三字段）
│       └─ 纯氛围空镜 → T2VA（更简短，声音字段为主）
├─ 有首帧图
│   └─ 有尾帧/关键帧图吗？
│       ├─ 无 → I2VA（首行 I2VA 指令 + 三字段）
│       └─ 有 → FL2VA（首行双图对齐 + 三字段；单镜插值）
├─ 只有尾帧图 → L2VA（首行尾帧对齐 + 三字段）
└─ 有全套参考（人物卡+场景+道具/音色/源视频）
    └─ Ref2VA（六段式）
        ├─ 是编辑已有视频吗 → summary 前缀含 video editing，<Video N>
        ├─ 是续写/延长吗 → video continuation
        └─ 纯生成引用 → reference generation（+audio reference/reference 按 <Audio N> 角色定）
```

## 二、短剧段落的标准路由（经验默认）

| 段类型 | 模式 | 首行 | 素材需求 |
|---|---|---|---|
| 常规剧情镜（单主角） | I2VA | 首行 I2VA | 角色卡+场景图+首帧 |
| 对话戏（多人+音色） | Ref2VA | 无首行 | 角色卡×n+场景+音色 ref |
| 转场/大幅构图变化 | FL2VA | 首行双图 | 首帧+末帧 |
| 定格结尾/展示物收尾 | L2VA | 首行尾帧 | 尾帧图 |
| 空镜氛围/城市大景 | T2VA | 无首行 | 可无素材 |
| 换人/续写已有片段 | Ref2VA(v2v/r2v) | 无首行 | 源视频 <Video 1> |
| 打戏 | I2VA（关键帧幅度略大） | 首行 I2VA | 起手姿态图 |

## 三、summary 任务前缀组合速查（Ref2VA）

| 情形 | 前缀 |
|---|---|
| 图+音频风格引用生成 | `[reference generation + audio reference]` |
| 图作首帧 | `[keyframe completion]` |
| 续写源视频+图作末帧 | `[video continuation + keyframe completion]` |
| 编辑源视频且保留原声 | `[video editing + audio reuse]` |
| 只引用视频的运镜节奏 | `[reference generation]`（视频素材归 reference generation） |

## 四、路由判例

- "小满在面馆递面 15s，有角色卡和场景图，无台词" → I2VA
- "小满与王主管对话 12s，需要小满音色" → Ref2VA（audio reference）
- "欠条特写推到小满抬眼，构图要精确" → FL2VA（首帧=欠条特写，末帧=抬眼构图）
- "雨夜街道空镜 10s" → T2VA
- "上一段小满说完话，续写她转身离开" → Ref2VA，`[video continuation + keyframe completion]`，<Video 1>=上段
