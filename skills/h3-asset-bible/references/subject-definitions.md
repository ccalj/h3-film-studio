# Subject 语义定义与锚点卡（subject-definitions.md）

> 出处：AI-KSK（Subject=语义身份证）、zenstory-ai/drama-skills（连戏锁/锁定词）、swan7-py（<Subject N> 回指铁律）、官方 ref-en.txt 标签体系

## 一、`<Subject N>` 语义身份证

**核心规则**：`<Subject N>` 定义的是"将在目标视频里实际使用的内容单元"，不是源文件；同一人的多张图归入同一 Subject。

全剧共用定义文件格式（`subject-definitions.md`，h3-shot-compiler 编译时逐字引用）：

```text
subject_definitions:
<Subject 1> 是林小满，一位 26 岁的中国女性；她的面部特征、发型与整套服装身份来自 <Picture 1>——肩长黑发发尾微卷，左眉一颗小痣，右手无名指一枚细银戒；本段服装状态为 @C01a：米色风衣、白衬衫、深色直筒裤。
<Subject 2> 是王主管，一位 45 岁的中国男性；他的身份来自 <Picture 5>——花白寸头、金丝眼镜、深灰色夹克。
<Subject 3> 是面馆内景（@S02_day），空间形制、材质与光位氛围参照 <Picture 2>——灶台在画面左侧、推拉门入口在右侧、黄昏暖光自右斜入。
<Subject 4> 是欠条（@P01a），一张皱巴巴的手写欠条，右下角红色指印，来自 <Picture 3>。
<Audio 1> 是 <Subject 1> (S1) 的音色参考：a warm, slightly husky young female voice, medium pace, Mandarin。
```

规则：

1. **一行一主体**；来源图显式标注（来自 <Picture N>）
2. 同一人三张图 = 同一 Subject：`她的身份来自 <Picture 1>, <Picture 2> 与 <Picture 3>`
3. 编号全剧稳定：C01 永远是 `<Subject 1>`，跨段跨集不换号
4. 说话人映射：`<Subject 1> (S1)`；无台词角色不分配 (Sx)
5. 状态变体写在定义内（@tag），不新建 Subject
6. 环境也是 Subject（含空间锚点摘要）
7. **凡定义过的一律回指编号**（swan7 铁律）——detailed_description 里写 `<Subject 1>`，不再重新描述长相

## 二、锚点卡（连戏锁）

每个资产一张卡，**短语可直接贴回任何提示词**。中英双行（英文行是贴入英文提示词用的锁定词）：

```markdown
## C01 林小满 · 锚点卡
- 中文锁定：肩长黑发发尾微卷 / 左眉小痣 / 右手无名指细银戒 / 米色风衣白衬衫
- EN lock: shoulder-length black hair curling at the ends, a small mole on her left eyebrow, a thin silver ring on her right hand, beige trench coat over white shirt
- 音色锚：warm husky young female voice (S1)
- 禁改提示：此行文字逐字复用；改外观=新建状态变体 @tag，不改本卡
```

```markdown
## S02 面馆 · 锚点卡
- 空间锁定：灶台=画面左 / 推拉门入口=画面右 / 柜台后手写价目牌 / 黄昏暖光自右斜入
- EN lock: open kitchen counter on frame-left, sliding door entrance on frame-right, dusk warm light from the right
- 依托物：柜台（扶手合法性）/ 木桌×6
- 动线：入口(右)→柜台(中)→后厨帘(左后)
```

## 三、参考图职责表（每张图一行）

| 图 | must_lock（必须锁） | must_not_lock（不得锁） | used_by |
|---|---|---|---|
| <Picture 1> C01 四格卡 | 面部/发型/服装身份 | 机位、动作、构图 | 全部 C01 段 |
| <Picture 2> S02 主机位 | 空间形制/材质/光位氛围 | 人物站位、构图、机位 | S02 场景段 |
| <Picture 3> P01 欠条 | 道具形态/材质 | 手部动作、构图 | 道具互动段 |
| <Picture 4> 首帧图 | 起始构图/站位 | 整段运动过程（运动交给提示词） | 本段 |

原则（Phantomlau workbench）：人物身份图不锁机位动作；场景图不约束构图（summary 里显式写"<Picture 2> 不约束构图与机位，镜头不因它而调整取景"）；首帧只锁起始构图不锁整段运动。

## 四、声音四件套（对话角色跨段一致性）

一段带音色引用的提示词必须同时出现（缺一即退化为平台默认音）：

1. `subject_definitions` 中：`<Audio 1> 是 <Subject 1> (S1) 的音色参考：...`
2. `detailed_description` 台词句：`<Subject 1> (S1) says in the warm husky voice referenced from <Audio 1>, <d>[Chinese] ...</d>`
3. `summary` 任务前缀含 `audio reference`
4. `retention_analysis`：`<Audio 1>: reference - its vocal timbre guides the dialogue delivery of <Subject 1> without copying the original signal.`

## 五、交付与消费关系

本 skill 产出的 `subject-definitions.md` 与 `锚点卡.md` 是下游硬依赖：

- h3-storyboard：分镜表里每镜标注出场 Subject 编号
- h3-shot-compiler：编译时逐字复制 subject_definitions 进六段式，锚点卡按需贴入 detailed_description
- h3-prompt-spec：lint 时校验"提示词里出现的每个 `<Subject N>` 都在定义文件中、编号未漂移"
