# 角色资产提示词（character.md）

> 出处：shuohao-skills character-refs（锚点图法）、manga-script-master（视觉锚点+英文标签组）、OnlyShot 失败模式、film-studio-skills（状态 tag）、Tiktok-skill（去蜡人化/固定痣）

## 一、四格身份卡（1×4 横排，P0 角色必备）

**用途**：一张图同时给出正面全身 + 侧 + 背 + 特写，作为全剧身份唯一来源。

生图提示词模板（骨架英文+内容中文/英文均可，遵循 h3-prompt-spec 骨架）：

```
Character identity sheet of C01 林小满: four views in a single row [front full-body | left profile full-body | back full-body | head-and-shoulders close-up], same character in all four views, consistent identity across views.

主体：26 岁中国女性，肩长黑发发尾微卷、左眉有一颗小痣、身形瘦削挺直、右手无名指戴一枚细银戒（标志物）。
服装：米色风衣内搭白衬衫、深色直筒裤、白色帆布鞋（全视图一致）。
画风：真人实拍质感、柔和影棚光、浅灰无缝背景、全身完整入画留白。
负面（结构排他式）：画面中只包含这一位人物，contains only one character, no other people, no text, no watermark。
```

要点：

- **四格必须 1×4 横排**（竖排/两行易被切分算多角色）
- 正面全身 = 锚点视图，其余视图的生成只做"同一人的另一角度"
- 标志物 ≥1 件（戒指/疤痕/耳钉/发饰）——跨镜身份再确认的视觉抓手
- "contains only" 结构排他是唯一允许的否定式；**禁** no third hand 类否定（会激活）
- 生成后人工检查四格是否同一人；不同 → 重生成，不将就

## 二、英文视觉标签组（全剧复用的 descriptor）

每个角色写一段**固定英文 descriptor**，之后所有提示词逐字复制、绝不缩短：

```
C01 林小满 / <Subject 1>:
a 26-year-old Chinese woman with shoulder-length black hair curling at the ends,
a small mole on her left eyebrow, a slim upright figure,
wearing a beige trench coat over a white shirt, dark straight trousers, white canvas shoes,
and a thin silver ring on her right hand.
```

规则：

1. 五个维度齐全：发型 / 五官标志（痣/疤）/ 体型 / 服装 / 标志物
2. 服装按"状态变体"分别成段：C01a 日常 / C01b 雨夜（wet hair, soaked trench coat）/ C01c 伤后（adhesive bandage on left eyebrow）
3. 写"稳定静态特征"2–3 个就够（服饰/发型/外观），不要写气质形容词（"温柔的"不可拍且易漂移）
4. 状态变体 = 新 tag（`@C01_wet`），不是在原描述上改词

## 三、配角速建（P1）

只出"四格卡简化版"：正面全身单图 + 三行 descriptor（发型/服装/标志物）。路人（P2）不建库，crowd 用"五六位街坊、姿势各异"式模糊描述（禁逐个点名）。

## 四、音色定义（对话角色必备）

供 Ref2VA 声音四件套引用，每角色一行：

```
C01 林小满：a warm, slightly husky young female voice, medium pace, Mandarin。
C02 王主管：a calm middle-aged male voice with a patronizing drawl, Mandarin。
```

## 五、一致性自检

- [ ] 四格卡四视图为同一人（发型/痣/戒指逐格核对）
- [ ] descriptor 与身份卡完全对应（写卡时同步写 descriptor）
- [ ] 状态变体独立成 tag，原 descriptor 未被修改
- [ ] 全部提示词使用 contains only 式结构排他，无散落否定词
- [ ] 无 neutral/flat 类视觉指纹词（会中和分镜光效）
- [ ] 对话角色有音色行
