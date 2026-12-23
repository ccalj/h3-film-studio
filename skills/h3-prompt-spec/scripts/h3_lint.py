#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
h3_lint.py — MiniMax H3 提示词机械项校验器（无第三方依赖）

用法:
    python3 h3_lint.py <提示词文件|目录> [--duration 15] [--strict]

- 文件为 .txt / .md（每文件 = 一段提示词）
- 目录则校验其中全部 .txt/.md
- exit code: 0 = 全部通过(允许 WARN), 1 = 存在 FAIL

覆盖机械项: 字符数 / 形态与字段序 / 首行指令 / Shot 编号 / 切点递增 /
标签定义与引用 / <d> 配对与语言标签 / 台词预算 / 否定词 / voiceover 口型 /
retention 标记 / summary 任务前缀 / retention 内 (Sx)。
语义项(叠加/beat密度/物理死锁等)见 references/pitfalls.md，需人工按清单检查。
"""
import re
import sys
import argparse
from pathlib import Path

FAIL, WARN, PASS = "FAIL", "WARN", "PASS"

SIX = ["subject_definitions", "summary", "retention_analysis",
       "detailed_description", "overall_soundscape", "non_diegetic_music"]
THREE = ["integrated_multimodal_description", "overall_soundscape", "non_diegetic_music"]

RETENTION_VISUAL = {"fully_preserved", "partially_preserved", "attribute_transfer", "weak_reference"}
RETENTION_AUDIO = {"fully_copy", "partially_copy", "reference", "weak_reference"}
TASK_TYPES = {"keyframe completion", "reference generation", "video editing",
              "video continuation", "audio reuse", "audio reference"}

I2VA_HEAD = r"For the target video, at 0\.00 seconds into the target video, <Picture 1> \(from \[Shot 1\]\) is fully referenced\."
FL2VA_HEAD = r"How the reference pictures align with the target video — Picture 1 \(from Shot 1\) aligns with the 0\.00-second mark"
L2VA_HEAD = r"How the reference pictures align with the target video — <Picture 1> \(from \[Shot"

NEGATIVE_EN = re.compile(r"\bno\s+(?!subtitle|watermark|text\b)[a-z]+", re.I)
NEGATIVE_ZH = re.compile(r"(?<!声明)不要|不许|不能出现|禁止出现")
WHITELIST_ZH = ("无字幕", "无水印", "无画面文字", "不含文字", "without subtitles", "no subtitles", "no watermark")
CONTAINS_ONLY = re.compile(r"contains only", re.I)

SECTION_RE = {s: re.compile(rf"^[ \t]*{re.escape(s)}[ \t]*:", re.M) for s in set(SIX + THREE)}
SHOT_RE = re.compile(r"\[Shot (\d+)\]")
CUT_RE = re.compile(r"At (\d{2}):(\d{2})\.(\d{3})")
LABEL_RE = re.compile(r"<(Subject|Picture|Video|Audio) (\d+)>")
D_OPEN = re.compile(r"<d>\s*\[([A-Za-z\-]+)\]")
D_CLOSE = "</d>"


def section_span(text, name):
    m = SECTION_RE[name].search(text)
    if not m:
        return None
    start = m.end()
    ends = []
    for other in set(SIX + THREE):
        if other == name:
            continue
        o = SECTION_RE[other].search(text, start)
        if o:
            ends.append(o.start())
    end = min(ends) if ends else len(text)
    return (m.start(), start, end)


class Report:
    def __init__(self, name):
        self.name = name
        self.rows = []

    def add(self, level, check, evidence="", fix=""):
        self.rows.append((level, check, evidence, fix))

    def render(self):
        w = max(max(len(r[1]) for r in self.rows), 12)
        lines = [f"== lint: {self.name} =="]
        for level, check, ev, fix in self.rows:
            mark = {"FAIL": "✗", "WARN": "⚠", "PASS": "✓"}[level]
            line = f" {mark} {level:<5} {check:<{w}}"
            if ev:
                line += f"  | {ev}"
            if level in (FAIL, WARN) and fix:
                line += f"  修法: {fix}"
            lines.append(line)
        n_fail = sum(1 for r in self.rows if r[0] == FAIL)
        n_warn = sum(1 for r in self.rows if r[0] == WARN)
        lines.append(f" 结论: FAIL {n_fail} / WARN {n_warn}")
        return "\n".join(lines), n_fail, n_warn


def lint_text(text, duration):
    rep = Report(text.splitlines()[0][:40] if text.strip() else "(空文件)")
    body = text

    # 1. 字符数
    n = len(text)
    if n > 7000:
        rep.add(FAIL, "字符数", f"{n}/7000", "砍风格堆砌/重复 descriptor/压缩 summary")
    else:
        rep.add(PASS, "字符数", f"{n}/7000")

    # 2. 形态判断
    is_six = bool(SECTION_RE["subject_definitions"].search(text))
    is_three = bool(SECTION_RE["integrated_multimodal_description"].search(text))
    if is_six:
        mode = "Ref2VA(六段)"
        order = SIX
    elif is_three:
        mode = "Base(三字段)"
        order = THREE
    else:
        mode = None
        rep.add(FAIL, "形态识别", "未找到三字段或六段式字段", "检查字段名拼写与冒号")
        order = None
    if mode:
        rep.add(PASS, "形态", mode)
        # 字段序
        pos = [(SECTION_RE[s].search(text), s) for s in order]
        found = [(m.start(), s) for m, s in pos if m]
        missing = [s for m, s in pos if not m]
        if missing:
            rep.add(FAIL, "字段缺失", ",".join(missing), "补齐字段")
        seq = [s for _, s in sorted(found)]
        if seq != [s for s in order if s in seq]:
            rep.add(FAIL, "字段序", " -> ".join(seq), f"重排为 {' -> '.join(order)}")
        else:
            rep.add(PASS, "字段序", " -> ".join(seq))

    # 3. 首行指令
    head = text.splitlines()[0] if text.strip() else ""
    has_i2 = re.search(I2VA_HEAD, text)
    has_fl = re.search(FL2VA_HEAD, text)
    has_l2 = re.search(L2VA_HEAD, text)
    if has_i2 or has_fl or has_l2:
        which = "I2VA" if has_i2 else ("FL2VA" if has_fl else "L2VA")
        if text.index(has_i2.group(0) if has_i2 else (has_fl.group(0) if has_fl else has_l2.group(0))) > 200:
            rep.add(FAIL, "首行位置", "指令不在提示词开头", "首行指令必须位于第一行")
        else:
            rep.add(PASS, "首行指令", which)
        if has_i2 and is_six:
            rep.add(WARN, "首行×形态", "I2VA 首行配六段式", "Ref2VA 用 summary 声明关系；确认是否误用")

    # 4-5. Shot 编号与切点：只在叙述段（detailed_description / integrated_multimodal_description）内检查
    narr_span = section_span(text, "detailed_description") if is_six else \
        (section_span(text, "integrated_multimodal_description") or (0, 0, len(text)))
    if narr_span is None:
        narr_span = (0, 0, len(text))
    narr = text[narr_span[1]:narr_span[2]]

    shots = [int(m) for m in SHOT_RE.findall(narr)]
    if shots:
        if shots[0] != 1:
            rep.add(FAIL, "Shot起始", f"首个 [Shot {shots[0]}]", "首镜必须 [Shot 1]")
        uniq = sorted(set(shots))
        if uniq != list(range(1, len(uniq) + 1)):
            rep.add(FAIL, "Shot连续", str(shots), "编号从 1 连续递增")
        else:
            rep.add(PASS, "Shot编号", f"1..{max(uniq)}")

    cuts = [(m.group(1) + m.group(2) + m.group(3)) for m in CUT_RE.finditer(narr)]
    if cuts:
        vals = [int(c) for c in cuts]
        raw = [m.group(0) for m in CUT_RE.finditer(narr)]
        if any(not re.fullmatch(r"\d{2}:\d{2}\.\d{3}", r[3:]) for r in raw):
            rep.add(WARN, "切点格式", "存在非 MM:SS.mmm 三位小数写法", "统一 00:03.500 格式")
        if vals != sorted(vals):
            bad = next((i for i in range(1, len(vals)) if vals[i] <= vals[i - 1]), None)
            rep.add(FAIL, "切点递增", f"{cuts[bad-1]} -> {cuts[bad]}", "严格递增重排")
        else:
            rep.add(PASS, "切点递增", f"{len(cuts)} 个切点")
        dur = vals[-1] / 1000.0
    else:
        dur = float(duration)
        rep.add(PASS, "切点", "无切点（单镜）")

    # 6. 标签定义与引用
    labels = LABEL_RE.findall(text)
    defined = set()
    if is_six:
        sp = section_span(text, "subject_definitions")
        if sp:
            defined = {(t, int(i)) for t, i in LABEL_RE.findall(text[sp[1]:sp[2]])}
    refs = {(t, int(i)) for t, i in labels}
    undef = refs - defined if is_six else set()
    if is_six and undef:
        rep.add(FAIL, "标签未定义", ", ".join(f"<{t} {i}>" for t, i in sorted(undef)),
                "在 subject_definitions 中先定义")
    else:
        rep.add(PASS, "标签定义", f"{len(defined)} 个定义 / {len(refs)} 处引用")
    # 编号从 1 起
    for t in ("Subject", "Picture", "Video", "Audio"):
        ids = sorted({int(i) for tt, i in labels if tt == t})
        if ids and ids[0] != 1:
            rep.add(FAIL, f"{t}编号起点", f"从 {ids[0]} 开始", "编号必须从 1 起")

    # 7. <d> 配对与语言标签
    opens = D_OPEN.findall(text)
    closes = text.count(D_CLOSE)
    if len(opens) != closes:
        rep.add(FAIL, "<d>配对", f"开 {len(opens)} / 闭 {closes}", "补齐 <d>...</d>")
    else:
        rep.add(PASS, "<d>配对", f"{len(opens)} 段台词")

    # 8. 台词预算
    dialogue_chars = 0
    for m in re.finditer(r"<d>\s*\[[A-Za-z\-]+\]\s*(.*?)</d>", text, re.S):
        seg = m.group(1)
        dialogue_chars += len(re.findall(r"[\u4e00-\u9fff]", seg)) or len(seg.split())
    if dialogue_chars:
        budget = dur * 2.5
        if dialogue_chars > budget:
            rep.add(FAIL, "台词预算", f"{dialogue_chars}字 / {dur:.1f}s×2.5={budget:.0f}",
                    "删词/拆段/移台词")
        else:
            rep.add(PASS, "台词预算", f"{dialogue_chars}字 / {dur:.1f}s")

    # 9. 否定词扫描（排除 <d> 内 / contains only 行 / 声明行）
    lines_no_d = re.sub(r"<d>.*?</d>", "", text, flags=re.S)
    for i, line in enumerate(lines_no_d.splitlines(), 1):
        if CONTAINS_ONLY.search(line):
            continue
        if any(w.lower() in line.lower() for w in WHITELIST_ZH):
            continue
        m = NEGATIVE_EN.search(line)
        if m:
            rep.add(FAIL, "否定词(EN)", f"L{i}: {m.group(0)}", "改正向描述或 contains only 排他")
        m = NEGATIVE_ZH.search(line)
        if m:
            rep.add(WARN, "否定词(ZH)", f"L{i}: {m.group(0)}", "改正向描述；声明类(无字幕/无水印)已白名单")

    # 10. voiceover 口型
    if re.search(r"off-screen voiceover", text) and not re.search(r"lips remain", text):
        rep.add(FAIL, "voiceover口型", "off-screen voiceover 缺 lips remain 句",
                "追加 'while his/her lips remain completely closed'")
    else:
        rep.add(PASS, "voiceover", "OK" if re.search(r"off-screen voiceover", text) else "无画外音")

    # 11-13. 六段式专项
    if is_six:
        sp = section_span(text, "retention_analysis")
        if sp:
            seg = text[sp[1]:sp[2]]
            marks = set(re.findall(r"(\w+_\w+)", seg)) & (RETENTION_VISUAL | RETENTION_AUDIO)
            bad = re.findall(r"fully kept|完全保留\s*[-—]", seg)
            if bad:
                rep.add(FAIL, "retention标记", f"自创写法 {bad[:2]}", "用官方固定英文值")
            if "(S" in seg or "（S" in seg:
                rep.add(FAIL, "retention内(Sx)", "retention_analysis 中出现说话人 ID", "删除 (Sx)")
            if not marks:
                rep.add(WARN, "retention标记", "未检出合法关系标记", "补 fully_preserved/reference 等")
            else:
                rep.add(PASS, "retention标记", ",".join(sorted(marks)))
        sp = section_span(text, "summary")
        if sp:
            seg = text[sp[1]:sp[2]].strip()
            m = re.match(r"^\[([^\]]+)\]", seg)
            if not m:
                rep.add(FAIL, "summary前缀", "缺 [任务类型] 前缀", "补 [reference generation] 等")
            else:
                parts = [p.strip() for p in m.group(1).split("+")]
                bad = [p for p in parts if p not in TASK_TYPES]
                if bad:
                    rep.add(FAIL, "summary前缀", f"非法任务类型 {bad}", "用 6 个合法值或 + 组合")
                else:
                    rep.add(PASS, "summary前缀", m.group(1))
    return rep


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("path")
    ap.add_argument("--duration", type=float, default=10.0, help="无切点时的默认时长(秒)")
    args = ap.parse_args()
    p = Path(args.path)
    files = sorted([q for q in p.iterdir() if q.suffix in (".txt", ".md") and q.is_file()]) if p.is_dir() else [p]
    if not files:
        print("未找到 .txt/.md 文件")
        return 1
    total_fail = 0
    for f in files:
        text = f.read_text(encoding="utf-8")
        rep = lint_text(text, args.duration)
        out, nf, _ = rep.render()
        print(out)
        print()
        total_fail += nf
    return 1 if total_fail else 0


if __name__ == "__main__":
    sys.exit(main())
