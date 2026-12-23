# 场景与道具资产提示词（scene.md）

> 出处：shuohao-skills novel-art（场景+道具圣经）、forest-laoli-h3（空间锚点卡/门窗状态锁）、cinema-dna（色彩有来源）、OnlyShot（古建筑 ref 拟物难）

## 一、场景五宫格

一张场景资产图内放 5 个机位视图（或 5 张单图），P0 场景必备：

| 格 | 视图 | 用途 |
|---|---|---|
| 1 | 全景（俯视布局） | 空间结构总览，动线依据 |
| 2 | 主机位（剧情主用机位） | 90% 镜头的构图参考 |
| 3 | 入口机位（从门内拍） | 人物进出场镜头 |
| 4 | 关键道具位（柜台/桌特写） | 道具互动镜头 |
| 5 | 光线参考（无人物空镜） | 跨镜光向一致性 |

生图提示词模板：

```
Environment reference sheet of S02 面馆内景: five panels [bird's-eye layout | counter-side master shot | entrance view | prop close-up of the drawer | empty-frame lighting reference], consistent space across all five panels.

空间：约 20 平米市井面馆，6 张木桌、开放式灶台在画面左侧、推拉门入口在画面右侧（门=木框玻璃，常态关闭），柜台后挂手写价目牌。
光线：黄昏暖光，主光自入口右侧斜入，灶台蒸汽逆光。
质感：油渍木纹、斑驳墙皮、蒸汽痕迹——"烟火气"来自使用痕迹而非滤镜。
负面（结构排他式）：contains only the interior space, no people, no text, no watermark。
```

要点：

- **色彩有来源**：写"暖光来自右侧门口斜入的夕照 + 灶台火光"，禁"温暖色调"类滤镜词（cinema-dna 规则）
- 空间锚点写进提示词：灶台=左、入口=右——跨镜左右方位的硬约束
- 门窗必须写"常态状态"（开/关），穿门情节需要状态变化时在分镜层显式处理
- 古建筑/拟物 ref 注意：训练偏"人物穿戴"，纯建筑空镜可加"architectural visualization"类锚定词

## 二、光线/时间变体

同一场景多时间状态 → 独立变体 tag：

```
@S02_day  黄昏暖光版（主用）
@S02_night 夜版：顶灯白光+灶台火光，门口全黑
```

变体之间共享空间锚点（结构不变，只换光）——描述中写"同一空间，仅光线不同"。

## 三、道具单实例锁（P0 道具）

**一张图 + 一段定义，全剧复用，禁止每次重写**：

```
P01 欠条：
a crumpled handwritten IOU on rough paper, edges worn and folded,
red fingerprint seal at the bottom right, two lines of dense handwriting.
状态：P01a 完整 → P01b 撕角（第30集） → P01c 烧毁（第62集）
```

规则：

1. 道具状态变化 = 新 tag（P01b/P01c），原实例不改
2. 道具图内禁出现文字内容（手写字会乱码）→ 写"两行密集手写痕迹"，实际文字后期贴片
3. 小屏显/纸面文字禁指定数字（必出乱码，Tiktok-skill 实证）
4. 道具与角色的互动写"接触面锁定"：哪个面被谁的手压着（防穿模）

## 四、跨场景一致性

- 同一场景在多集出现 → 全部引用同一 `<Picture N>` 与同一锚点卡
- 场景内景深度（廊道纵深/街道延展）写"参照物链"：门→柜台→灶台→后厨帘（近→远排列），供视差镜头使用
- 群像场景：写"五六位街坊、年龄衣着各异、动作分散"（模糊化）而非点名（点名=一致性风险）

## 五、自检

- [ ] P0 场景五宫格齐全且同一空间
- [ ] 空间锚点五项记录在案（门窗/依托物/左右屏位/动线/光位）
- [ ] 色彩有物理来源，无滤镜式形容词
- [ ] 道具单实例锁，状态变化走 tag
- [ ] 道具图无具体文字/数字
- [ ] 场景图 contains only 排他，无人物混入
