# H3 影视短剧 Skill 工作台 · 安装与使用说明

> 5 个 MiniMax H3（海螺）影视短剧制作 Agent Skill，覆盖 **剧本 → 资产 → 分镜 → 提示词编译 → 质检** 全流程。
> 遵循开放 Agent Skills 标准（SKILL.md + references/），兼容 Trae、Claude Code、Codex CLI 等主流智能体。

---

## 一、包内容

```
h3-film-studio/
├── README.md                  ← 本文件
├── skills/                    ← 5 个 skill（复制到目标平台即可用）
│   ├── h3-drama-writer/       剧本创作与优化（7 文件）
│   ├── h3-asset-bible/        视觉资产一致性设定（6 文件）
│   ├── h3-storyboard/         分镜拆解与镜头设计（5 文件）
│   ├── h3-shot-compiler/      分镜→H3提示词编译（5 文件）
│   └── h3-prompt-spec/        规范校对+lint脚本（5 文件）
└── docs/                      ← 配套知识库（给智能体喂知识 / 你自己阅读）
    ├── MiniMax-H3提示词整合指南.md       官方规范全文精炼+社区实测方法论
    ├── AI影视提示词资源全景报告.md       250+ 仓库调研全景
    └── resources/
        ├── H3运镜模板库速查.md           46 镜运镜实测速查
        └── H3运镜最佳实践梳理.html       46 镜完整提示词原文（浏览器打开）
```

## 二、五个 skill 是什么

| Skill | 干什么 | 触发方式（对智能体说） |
|---|---|---|
| h3-drama-writer | 一句话/小说 → 可拍的分集短剧剧本（钩子、节奏、付费卡点、合规审、H3 拍摄预算标注） | "帮我写一部短剧，方向是…" / "把这本小说改成短剧" / "优化这段剧本" |
| h3-asset-bible | 角色/场景/道具一致性资产库（三视图提示词、`<Subject N>` 定义、锚点卡） | "把第 1 集的资产库做出来" / "出角色三视图提示词" |
| h3-storyboard | 剧本 → 三层分镜表（段/镜/关键帧），每镜带景别机位运镜与可拍性预检 | "拆第 1 集分镜" / "这个场面怎么运镜" |
| h3-shot-compiler | 分镜 → 可直接复制的 H3 提示词（内置 46 镜实测运镜库 + LoRA 标注） | "编译第 1 集提示词" / "给'雨夜对峙'写一段 H3 提示词" |
| h3-prompt-spec | 提示词校对/改写 + Python lint 脚本（14 项机械检查 + 36 条避坑清单） | "检查这段提示词为什么脸是僵的" / "按 H3 规范改写这段话" |

## 三、安装到各平台

### 1. Trae（本地版）

把 `skills/` 下的 5 个目录复制到你项目的 `.trae/skills/`（项目级）或 Trae 全局 skills 目录：

```bash
# 项目级（在目标项目根目录执行）
mkdir -p .trae/skills
cp -r h3-film-studio/skills/* .trae/skills/
```

重启 Trae / 新开会话即可生效。

### 2. Claude Code（Anthropic）

Claude Code 使用相同标准。复制到全局（所有项目可用）或项目级：

```bash
# 全局
mkdir -p ~/.claude/skills
cp -r h3-film-studio/skills/* ~/.claude/skills/

# 或项目级
mkdir -p your-project/.claude/skills
cp -r h3-film-studio/skills/* your-project/.claude/skills/
```

### 3. Codex CLI / 其他支持 Agent Skills 的智能体

**方式 A：skills CLI（推荐，vercel-labs 开源安装器）**

```bash
npx skills add h3-film-studio/skills/h3-drama-writer
npx skills add h3-film-studio/skills/h3-asset-bible
# …依次装 5 个；或用交互式选择
npx skills add h3-film-studio/skills
```

**方式 B：直接拷贝**——任何识别 `SKILL.md` 的智能体，把 skill 目录放进它的 skills 目录（常见位置：`~/.codex/skills/`、`~/.agents/skills/`，以该工具文档为准）。

### 4. 网页对话型智能体（豆包/DeepSeek/ChatGPT 等，无文件系统）

两个办法：

- **项目文件/知识库法（推荐）**：把某个 skill 的 `SKILL.md` 全文（需要时加 references 文件）上传到对话工具的"项目文件/知识库/自定义指令"，然后正常对话即可
- **系统提示法**：把 `SKILL.md` 内容粘进自定义系统提示（自定义 bot / GPTs 指令栏）

按需喂：写剧本喂 `h3-drama-writer/SKILL.md` + `references/hooks.md` + `references/structure.md`；写提示词喂 `h3-shot-compiler/SKILL.md` + `references/camera-templates.md` + `h3-prompt-spec/references/spec-structure.md`。全部 5 个一起喂会太长，按环节拆开。

## 四、安装验证

装好后对智能体说一句：

```
你有哪些 H3 相关的 skill？分别什么场景用？
```

能列出 5 个 skill 并说明触发条件 = 安装成功。

再实测（可选，校对模式）：

```bash
# lint 脚本需要 python3（无第三方依赖）
python3 skills/h3-prompt-spec/scripts/h3_lint.py skills/h3-prompt-spec/SKILL.md
# 能输出 lint 报告即脚本可用（对 SKILL.md 本身跑，报 FAIL 属正常，它不是提示词）
```

## 五、快速上手：全流程怎么走

对装好 skill 的智能体按顺序说（也可以只走某几步）：

```
第 1 步："帮我写一部 80 集短剧，方向：面馆老板娘欠债逆袭，平台红果"
   → 产出：项目锁 / 钩子表 / 结构表 / 剧本-第1集（每场带 [H3] 预算行）
第 2 步："把第 1 集的资产库做出来"
   → 产出：资产清单 / 图槽分配 / 生图提示词 / subject-definitions / 锚点卡
第 3 步："拆第 1 集分镜"
   → 产出：分镜表（段/镜/关键帧，每镜带可拍性预检标记）
第 4 步："编译第 1 集提示词"
   → 产出：视频提示词（逐段可复制，运镜套 46 镜库，LoRA 标注）
第 5 步："检查一下这些提示词"
   → 产出：lint 报告，FAIL 清零后即可拿去即梦/ComfyUI 生成
```

最后一步由你在即梦/ComfyUI 执行：按素材清单出关键帧图 → 挂 LoRA → 逐段粘贴提示词生成。**工作台只产文字，不调 API 不花钱。**

### 产物接力关系（为什么顺序不能乱）

```
剧本的 [H3] 预算行 ──→ 分镜的拆段依据
subject-definitions ──→ 分镜表引用编号 ──→ 提示词逐字复制 ──→ lint 校验编号一致
锚点卡 ──→ 提示词段首维持句（跨段零记忆补偿）
```

跳步会导致：剧本没预算行→分镜拍脑袋拆段；没有资产库→提示词每次重述外观→跨镜穿帮。

## 六、常见问题

**Q1：智能体没有自动触发 skill？**
把触发词说得更明确（"用 h3-drama-writer 帮我写剧本"），或在对话里直接点名字。SKILL.md 的 description 就是触发条件，说中关键词即可。

**Q2：lint 脚本报 `python: command not found`？**
安装 Python 3（`python3 --version` 验证）。Windows 用 `python` 代替 `python3`。无第三方依赖，不需要 pip install。

**Q3：生成的提示词模型"不认识"？**
确认你的生成端是 MiniMax H3（海螺 3）/ Hailuo 系。本工作台的规范专对 H3 五模式（T2VA/I2VA/FL2VA/L2VA/Ref2VA）；Seedance/Kling/Veo 用同一套方法论但字段不同。

**Q4：中文提示词可以吗？**
可以——"骨架英文 + 内容中文"（字段名/标签/切点英文，描述中文）是 46 镜实测验证过的写法。详见 `docs/MiniMax-H3提示词整合指南.md` 第 1.4 节与 `h3-prompt-spec/references/cn-boundary.md`。

**Q5：本地 ComfyUI 跑和官方 API/即梦有区别吗？**
规范一致。本地端需要完整结构化提示词（你就是 Context-IR）；官方端写中文自然语言也能被自动结构化。运镜 LoRA（lockstab/dolly_zm/orbit caption）只对本地工作流生效。

**Q6：docs 里的资料要喂给智能体吗？**
可选但推荐：把 `docs/MiniMax-H3提示词整合指南.md` 上传到知识库，skill 的方法论出处都在里面，智能体答"为什么这么写"会更准。

**Q7：想改 skill 行为？**
直接编辑对应 `SKILL.md`（主流程）或 `references/*.md`（具体规则）。全部是纯文本 Markdown。

## 七、版本与出处

- 制作时间：2026-12；方法论来源：官方 `MiniMax-AI/MiniMax-H3` 两份提示词指南全文精读 + GitHub 20+ 高星仓库实测经验（forest-laoli-h3、phileiny、h3-fight、shuohao-skills、OnlyShot、short-drama-factory 等），完整出处见各 SKILL.md 尾部与 docs/ 两份报告。
- 许可：自用随意； redistribution 请保留各方法论出处标注。
