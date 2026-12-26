"""剪辑工作台后端：拼接 / 裁剪 / 字幕 / 配乐，一条 ffmpeg 命令合成。

产物统一落 outputs/videos/phedit_*.mp4 —— 生成历史自动扫到，
「剪辑 → 历史 → 画布」就闭环了。同一时间只跑一个剪辑任务，
进度从 ffmpeg 的 time= 输出实时解析，不编假百分比。
"""

import pathlib
import re
import subprocess
import threading
import time
import typing

from fastapi import APIRouter, Body, HTTPException

from .. import media
from ..paths import DATA, VIDEOS, from_portable, media_url, to_portable
from .pipe_api import _safe_source

router = APIRouter()

TASKS_FILE = DATA / "edit-tasks.json"
TMP_DIR = DATA / ".edittmp"

_IMG_EXT = (".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif")

_tasks: dict[str, dict[str, typing.Any]] = {}
_proc: subprocess.Popen | None = None
_order: list[str] = []          # 任务 id 按提交顺序，历史最多留 30 条
_lock = threading.Lock()


# ---------------- 工具 ----------------
def _t(value: typing.Any) -> str:
    """秒数 → ffmpeg 认的时间串，3 位小数。"""
    try:
        n = float(value)
    except (TypeError, ValueError):
        return ""
    return f"{n:.3f}" if n >= 0 else ""


def _probe_one(path: str) -> dict[str, typing.Any]:
    info = media.probe(path)
    if not info.get("ok"):
        raise HTTPException(400, f"探测失败：{pathlib.Path(path).name} —— {info.get('error', '未知原因')}")
    return info


def _seg_duration(path: str, start: float, end: float, info: dict[str, typing.Any]) -> float:
    """这一段实际要出多少秒：start/end 都缺就整条。"""
    total = float(info.get("duration") or 0)
    s = start if start and start > 0 else 0.0
    e = end if end and end > 0 else 0.0
    if e <= s:
        return max(total - s, 0.1)
    if total and e > total + 0.5:
        e = total
    return max(e - s, 0.1)


def _escape_filter_path(p: str) -> str:
    """Windows 盘符与反斜杠在 filter 字符串里要转义，否则 subtitles 直接报错。"""
    return p.replace("\\", "/").replace(":", r"\:").replace("'", r"\'")


def _ass_color(hexcolor: str) -> str:
    """#RRGGBB → ASS 的 &HBBGGRR&。"""
    m = re.fullmatch(r"#?([0-9a-fA-F]{6})", hexcolor or "")
    if not m:
        return "&HFFFFFF"
    r, g, b = m.group(1)[0:2], m.group(1)[2:4], m.group(1)[4:6]
    return "&H" + b + g + r


def _build_command(clips: list, out_path: pathlib.Path, target: str,
                   sub_path: str, music: str, music_volume: float,
                   music_mode: str, quality: str) -> tuple[list[str], float]:
    """拼一条 filter_complex 命令。返回 (argv, 总时长秒)。"""
    argv: list[str] = ["-y", "-hide_banner"]
    sources: list[dict[str, typing.Any]] = []
    segs: list[dict[str, typing.Any]] = []
    total = 0.0

    for c in clips:
        path = str(_safe_source(str(c.get("path", ""))))
        suffix = pathlib.Path(path).suffix.lower()
        info = _probe_one(path)
        start = float(c.get("start") or 0) or 0.0
        end = float(c.get("end") or 0) or 0.0
        if suffix in _IMG_EXT:                      # 图片当 3 秒定帧片段，可另配 dur
            dur = float(c.get("img_dur") or 3) or 3.0
            argv += ["-loop", "1", "-t", _t(dur), "-i", path]
            sources.append({"type": "img", "has_audio": False})
            segs.append({"v": len(sources) - 1, "a": None, "dur": dur})
            total += dur
            continue
        dur = _seg_duration(path, start, end, info)
        argv += ["-i", path]
        v_idx = len(sources)
        sources.append({"type": "file", "has_audio": bool(info.get("has_audio"))})
        seg = {"v": v_idx, "a": None, "dur": dur, "start": start, "end": end}
        if not info.get("has_audio"):
            argv += ["-f", "lavfi", "-t", _t(dur), "-i", "anullsrc=r=44100:cl=stereo"]
            seg["a"] = len(sources)
            sources.append({"type": "anull"})
        segs.append(seg)
        total += dur

    if music:
        mpath = str(_safe_source(str(music)))
        argv += ["-i", mpath]
        music_idx = len(sources)
        sources.append({"type": "music"})
    else:
        music_idx = -1

    size = (1080, 1920)
    if target == "first" and segs:
        info = _probe_one(str(_safe_source(str(clips[0].get("path", "")))))
        if info.get("width") and info.get("height"):
            size = (int(info["width"]), int(info["height"]))
    elif isinstance(target, str) and "x" in target:
        w, _, h = target.partition("x")
        if w.isdigit() and h.isdigit():
            size = (int(w), int(h))
    w, h = size

    crf = "18" if quality == "high" else "23"
    fps = 30
    fparts: list[str] = []
    join_labels = ""
    for i, seg in enumerate(segs):
        chain = [f"scale={w}:{h}:force_original_aspect_ratio=decrease",
                 f"pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=black",
                 "setsar=1", f"fps={fps}"]
        if seg.get("start"):
            chain.insert(0, f"trim=start={_t(seg['start'])}")
        elif seg.get("end"):
            chain.insert(0, f"trim=start=0:end={_t(seg['end'])}")
        if chain[0].startswith("trim"):
            chain.insert(1, "setpts=PTS-STARTPTS")
        fparts.append(f"[{seg['v']}:v]" + ",".join(chain) + f"[v{i}]")
        a_label = f"[a{i}]"
        if seg.get("a") is not None:
            ach = ["aformat=sample_rates=44100:channel_layouts=stereo"]
            if seg.get("start") or seg.get("end"):
                s = _t(seg.get("start") or 0)
                e = _t(seg.get("end") or 0)
                ach.insert(0, f"atrim=start={s}:end={e}".replace("::", ":") if e else f"atrim=start={s}")
                ach.insert(1, "asetpts=PTS-STARTPTS")
            fparts.append(f"[{seg['a']}:a]" + ",".join(ach) + a_label)
        elif seg.get("a") is None and seg.get("v") is not None:
            src = sources[seg["v"]]
            if src.get("has_audio"):
                ach = ["aformat=sample_rates=44100:channel_layouts=stereo"]
                if seg.get("start") or seg.get("end"):
                    s = _t(seg.get("start") or 0)
                    e = _t(seg.get("end") or 0)
                    ach.insert(0, f"atrim=start={s}:end={e}".replace("::", ":") if e else f"atrim=start={s}")
                    ach.insert(1, "asetpts=PTS-STARTPTS")
                fparts.append(f"[{seg['v']}:a]" + ",".join(ach) + a_label)
            else:
                fparts.append(f"anullsrc=r=44100:cl=stereo,atrim=duration={_t(seg['dur'])}" + a_label)
        join_labels += f"[v{i}][a{i}]"

    n = len(segs)
    fparts.append(join_labels + f"concat=n={n}:v=1:a=1[vcat][acat]")
    video_out, audio_out = "[vcat]", "[acat]"

    if sub_path:
        style = ("FontSize=20,Outline=1,Shadow=0,MarginV=40,"
                 "PrimaryColour=" + _ass_color("#FFFFFF") + ",OutlineColour=" + _ass_color("#000000"))
        fparts.append(f"{video_out}subtitles=filename='{_escape_filter_path(sub_path)}'"
                      f":force_style='{style}'[vsub]")
        video_out = "[vsub]"

    if music_idx >= 0:
        vol = max(0.0, min(3.0, float(music_volume if music_volume is not None else 1.0)))
        fparts.append(f"[{music_idx}:a]volume={vol:.2f}[mus]")
        if music_mode == "mix":
            fparts.append("[acat][mus]amix=inputs=2:duration=first:dropout_transition=0,"
                          "aformat=sample_rates=44100:channel_layouts=stereo[amix]")
            audio_out = "[amix]"
        else:
            audio_out = "[mus]"

    out_args = ["-map", video_out, "-map", audio_out,
                "-c:v", "libx264", "-crf", crf, "-preset", "veryfast",
                "-pix_fmt", "yuv420p", "-r", str(fps),
                "-c:a", "aac", "-b:a", "192k",
                "-movflags", "+faststart", str(out_path)]
    return argv + ["-filter_complex", ";".join(fparts)] + out_args, total


_TIME_RE = re.compile(r"time=(\d+):(\d+):(\d+(?:\.\d+)?)")


def _watch_progress(proc: subprocess.Popen, task_id: str, total: float) -> None:
    """读 ffmpeg stderr 的 time= 算进度；最后几行留着给报错看。"""
    tail: list[str] = []
    proc_ref = _tasks.get(task_id)
    log = proc.stderr
    for raw in iter(log.readline, b""):
        line = raw.decode("utf-8", errors="replace").rstrip()
        tail.append(line)
        if len(tail) > 12:
            tail.pop(0)
        m = _TIME_RE.search(line)
        if m and proc_ref and total > 0:
            sec = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
            proc_ref["progress"] = min(round(sec / total * 100, 1), 99.5)
    proc.wait()
    if proc_ref:
        proc_ref["tail"] = tail


def _start_task(kind: str, argv_pre: list[str], filter_arg: list[str],
                out_path: pathlib.Path, total: float, title: str) -> dict[str, typing.Any]:
    global _proc
    ffmpeg = media.tool("ffmpeg")
    if not ffmpeg:
        raise HTTPException(400, "本机找不到 ffmpeg（体检页可自动修复）")
    with _lock:
        running = [t for t in _tasks.values() if t["state"] == "running"]
        if running:
            raise HTTPException(409, "上一个剪辑还没跑完，等它出片再排队下一个")
        task_id = "et" + time.strftime("%Y%m%d%H%M%S")
        task = {"id": task_id, "kind": kind, "title": title, "state": "running",
                "progress": 0.0, "out": to_portable(str(out_path)), "url": media_url(str(out_path)),
                "error": "", "started": time.time()}
        _tasks[task_id] = task
        _order.append(task_id)
        del _order[:-30]
        argv = [ffmpeg] + argv_pre + filter_arg
        try:
            proc = subprocess.Popen(argv, stdout=subprocess.DEVNULL,
                                    stderr=subprocess.PIPE,
                                    creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        except OSError as err:
            del _tasks[task_id]
            raise HTTPException(500, f"ffmpeg 启动失败：{err}")
        _proc = proc

    def worker() -> None:
        global _proc
        try:
            _watch_progress(proc, task_id, total)
            if proc.returncode == 0 and out_path.exists() and out_path.stat().st_size > 0:
                task["state"] = "done"
                task["progress"] = 100.0
            else:
                task["state"] = "error"
                task["error"] = "ffmpeg 报错退出（代码 %d）" % proc.returncode
                err_line = next((x for x in reversed(_watch_tail(task_id))
                                 if "error" in x.lower() or "invalid" in x.lower()), "")
                if err_line:
                    task["error"] = err_line[:400]
        except Exception as err:                      # 进程被外部杀掉等情况
            task["state"] = "error"
            task["error"] = str(err)[:400]
        finally:
            task["ended"] = time.time()
            with _lock:
                if _proc is proc:
                    _proc = None
            _save_history()

    threading.Thread(target=worker, daemon=True).start()
    _save_history()
    return {"ok": True, "task": dict(task)}


def _watch_tail(task_id: str) -> list[str]:
    return _tasks.get(task_id, {}).get("tail") or []


def _save_history() -> None:
    try:
        import json as _json
        rows = []
        for tid in reversed(_order):
            t = _tasks.get(tid)
            if t:
                rows.append({k: t.get(k) for k in
                             ("id", "kind", "title", "state", "progress", "out", "url",
                              "error", "started", "ended")})
        DATA.mkdir(parents=True, exist_ok=True)
        TASKS_FILE.write_text(_json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    except Exception:
        pass


# ---------------- 接口 ----------------
@router.get("/api/edit/probe")
def api_probe(path: str = "") -> dict[str, typing.Any]:
    target = str(_safe_source(path))
    info = _probe_one(target)
    info["url"] = media_url(target)
    info["path"] = to_portable(target)
    return info


@router.post("/api/edit/run")
def api_edit_run(payload: dict[str, typing.Any] = Body(default={})) -> dict[str, typing.Any]:
    """统一剪辑：clips 拼接（每段可 trim）+ 可选字幕 + 可选配乐。"""
    clips = payload.get("clips") or []
    if not isinstance(clips, list) or not clips:
        raise HTTPException(400, "时间轴上一段素材都没有")
    TMP_DIR.mkdir(parents=True, exist_ok=True)
    VIDEOS.mkdir(parents=True, exist_ok=True)

    sub_path = ""
    srt = str(payload.get("srt") or "").strip()
    if srt:
        sub_path = str(TMP_DIR / f"sub_{int(time.time())}.srt")
        sub_path = pathlib.Path(sub_path)
        sub_path.write_text(srt + ("\n" if not srt.endswith("\n") else ""), encoding="utf-8")
        sub_path = str(sub_path)

    out_name = "phedit_" + time.strftime("%Y%m%d_%H%M%S") + ".mp4"
    title = str(payload.get("title") or "拼接成片").strip() or "拼接成片"
    out_path = VIDEOS / out_name
    argv, total = _build_command(
        clips, out_path, str(payload.get("target") or "first"),
        sub_path, str(payload.get("music") or ""),
        float(payload.get("music_volume") or 1.0),
        str(payload.get("music_mode") or "mix"),
        str(payload.get("quality") or "fast"))
    res = _start_task("concat", argv[:1], argv[1:], out_path, total,
                      f"{title}（{len(clips)} 段）")
    if res.get("task"):
        res["task"]["tail"] = []
    return res


@router.post("/api/edit/trim")
def api_edit_trim(payload: dict[str, typing.Any] = Body(default={})) -> dict[str, typing.Any]:
    """单段精剪：起止秒 → outputs/videos 里的独立片段（也进生成历史）。"""
    src = str(_safe_source(str(payload.get("path", ""))))
    info = _probe_one(src)
    start = float(payload.get("start") or 0) or 0.0
    end = float(payload.get("end") or 0) or 0.0
    if end <= start:
        raise HTTPException(400, "结束时间要大于开始时间")
    dur = _seg_duration(src, start, end, info)
    out_path = VIDEOS / ("phedit_cut_" + time.strftime("%Y%m%d_%H%M%S") + ".mp4")
    ffmpeg = media.tool("ffmpeg")
    if not ffmpeg:
        raise HTTPException(400, "本机找不到 ffmpeg（体检页可自动修复）")
    with _lock:
        running = [t for t in _tasks.values() if t["state"] == "running"]
        if running:
            raise HTTPException(409, "上一个剪辑还没跑完")
        task_id = "et" + time.strftime("%Y%m%d%H%M%S")
        task = {"id": task_id, "kind": "trim", "title": f"裁剪 {pathlib.Path(src).name}",
                "state": "running", "progress": 0.0, "out": to_portable(str(out_path)),
                "url": media_url(str(out_path)), "error": "", "started": time.time(),
                "tail": []}
        _tasks[task_id] = task
        _order.append(task_id)
        del _order[:-30]
        argv = [ffmpeg, "-y", "-hide_banner", "-ss", _t(start), "-i", src,
                "-t", _t(dur), "-c:v", "libx264", "-crf", "20", "-preset", "veryfast",
                "-c:a", "aac", "-movflags", "+faststart", str(out_path)]
        try:
            proc = subprocess.Popen(argv, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                    creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        except OSError as err:
            del _tasks[task_id]
            raise HTTPException(500, f"ffmpeg 启动失败：{err}")

    def worker() -> None:
        proc.wait()
        if proc.returncode == 0 and out_path.exists():
            task["state"], task["progress"] = "done", 100.0
        else:
            task["state"], task["error"] = "error", "ffmpeg 报错退出（代码 %d）" % proc.returncode
        task["ended"] = time.time()
        _save_history()

    threading.Thread(target=worker, daemon=True).start()
    _save_history()
    return {"ok": True, "task": dict(task)}


@router.get("/api/edit/status")
def api_edit_status() -> dict[str, typing.Any]:
    with _lock:
        for t in _tasks.values():
            if t["state"] == "running":
                return {"ok": True, "task": {k: t.get(k) for k in
                                             ("id", "kind", "title", "state", "progress",
                                              "url", "error", "started")}}
    # 没在跑就回最近一条
    if _order:
        t = _tasks.get(_order[-1])
        if t:
            return {"ok": True, "task": {k: t.get(k) for k in
                                         ("id", "kind", "title", "state", "progress",
                                          "url", "error", "started", "ended")}}
    return {"ok": True, "task": None}


@router.get("/api/edit/tasks")
def api_edit_tasks() -> dict[str, typing.Any]:
    rows = []
    for tid in reversed(_order):
        t = _tasks.get(tid)
        if t:
            rows.append({k: t.get(k) for k in
                         ("id", "kind", "title", "state", "progress", "out", "url",
                          "error", "started", "ended")})
    return {"ok": True, "tasks": rows}


@router.get("/api/edit/check")
def api_edit_check() -> dict[str, typing.Any]:
    return {"ok": True, "ffmpeg": bool(media.tool("ffmpeg")),
            "ffmpeg_path": media.tool("ffmpeg")}
