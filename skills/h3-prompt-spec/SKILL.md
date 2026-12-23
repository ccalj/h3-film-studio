---
name: "h3-prompt-spec"
description: "H3 提示词规范百科与校对器：双模式运行——校对模式对已有 H3 提示词逐项报错并给修法（可配 Python lint 查机械项），改写模式把模糊需求改写成规范提示词。内置官方规范精炼版与 36 条实测避坑清单。当用户要求检查/校对/修 H3 提示词、解释 H3 格式规则、改写提示词，或编译产物需要质检时使用。"
---

# H3 规范与校对（h3-prompt-spec）

> 工作台的最后一道门。任何 H3 提示词在提交生成前必须过本 skill。

## 两种模式

### 校对模式（用户贴入提示词 / 检查 compiler 产物）

1. **机械项**：运行 `scripts/h3_lint.py <提示词文件>`（Python 3，无依赖）——字数、切点递增、首行指令、字段序、标签一致、台词预算、否定词扫描等
2. **语义项**：按 `references/checklist.md` 逐项人工检查（叠加/beat/物理死锁/声音三线…）
3. 输出报告：每项 PASS / FAIL / WARN + 证据行 + **修法（给改后文字，不给空建议）**
4. FAIL 全部清零才放行

### 改写模式（用户给模糊需求）

1. 先按 h3-shot-compiler 的模式路由判形态
2. 需求缺口用"9 项默认值"补齐并一次性声明（时长/风格锚/镜头数/前 2 秒放什么/三层声音/台词/素材分工/画幅/段缝——ye4wzp 决策补齐法）
3. 产出规范提示词 + 自检报告

## 规范速查（校对时的判定依据）

### 结构规范 → 加载 `references/spec-structure.md`
- 三字段/六段式字段序与首行指令句式
- 切点 `[Shot N] At 00:XX.XXX` 规则、切镜动词白名单
- 运镜三维度、说话人/台词/voiceover 句式、屏幕文字引号
- Ref2VA 四类标签 + 8 种关系标记 + summary 任务前缀

### 中文边界 → 加载 `references/cn-boundary.md`
- 必须英文的骨架 token 清单 / 可全中文的内容清单
- 官方 API 端 vs 本地链路差异

### 避坑清单 → 加载 `references/pitfalls.md`
- 36 条实测避坑（FAIL 16 / WARN 20），每条含：症状→根因→修法
- 覆盖：否定激活、同义叠加、beat 密度、台词偷帧、零记忆、词根敏感、物理死锁、音频四件套、字数、并行度

## lint 脚本用法

```bash
# 校验单个提示词文件
python3 .trae/skills/h3-prompt-spec/scripts/h3_lint.py 段S1-01.txt

# 校验整目录（每段一个 .txt）
python3 .trae/skills/h3-prompt-spec/scripts/h3_lint.py 提示词目录/

# 输出：逐项 PASS/FAIL/WARN + 证据行；exit code: 0=全过, 1=有 FAIL
```

机械项覆盖（脚本负责，语义项仍需 checklist）：字符总数、六段/三字段字段序、首行指令句式匹配模式、`[Shot N]` 编号连续、切点毫秒严格递增、两位小数、`<Subject N>`/`<Picture N>` 标签编号合法（从 1 起、引用前已定义）、`<d>` 配对与语言标签、台词字数÷时长 ≤2.5、正文否定词扫描（contains only 白名单）、`lips remain` 伴随 voiceover、retention 关系标记合法值、summary 任务前缀合法值。

## 输出报告格式

```markdown
## lint 报告：段S1-01（Ref2VA）
| 项 | 结果 | 证据 | 修法 |
|---|---|---|---|
| 字符数 | PASS | 486/7000 | — |
| 切点递增 | FAIL | L12: At 00:05.000 → L18: At 00:03.200 | 改 00:08.200 |
| 否定词 | WARN | L22 "no third hand" | 改"画面中只有这一位人物，contains only one character" |
结论：FAIL 1 / WARN 1 → 修后复检
```

## 与其他 skill 的关系

- h3-drama-writer / asset-bible / storyboard / compiler 的产物最终在此汇合质检
- 剧本层合规检查在 h3-drama-writer（compliance.md）；本 skill 只管提示词文本层
- 官方 `h3-prompt-writing` skill 若已安装，规范判定以其 base-en/ref-en 原文为最终权威；本 skill 的精炼版与其一致并叠加社区实测项

## 方法论出处

官方 base-en.txt / ref-en.txt（全部格式规范）、forest-laoli H1–H42（词根清洗/物理死锁/字幕锁）、phileiny PSNR 实验（beat/偷帧）、swan7 46 镜判据（回指/景别锁/否定效力）、THEETTE 交付闸 18 项、Tiktok-skill 27 铁律+官方对齐审计 11 项、OnlyShot 17 失败模式、h3-fight 检查规则、ye4wzp 决策补齐。
