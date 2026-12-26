"""素材总线：生成历史 / 画布 / 剪辑工作台三边互相递素材。

原则：只传引用不复制文件 —— 每条素材记 {id, kind, name, path, url}，
path 用工程可搬迁写法（<OUT>/videos/xxx.mp4），拷盘换机都还能找到。
画布布局存 data/pipe_canvas.json，剪辑项目存 data/edit-project.json。
"""

import hashlib
import json
import pathlib
import time
import typing

from fastapi import APIRouter, Body, HTTPException

from .. import atomicio
from ..paths import DATA, INPUT, OUTPUTS, from_portable, media_url, to_portable

router = APIRouter()

CANVAS_FILE = DATA / "pipe_canvas.json"
PROJECT_FILE = DATA / "edit-project.json"

_IMG_EXT = (".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp")
_AUD_EXT = (".mp3", ".wav", ".flac", ".m4a", ".aac", ".ogg")


def _kind_of(suffix: str) -> str:
    if suffix in _IMG_EXT:
        return "image"
    if suffix in _AUD_EXT:
        return "audio"
    return "video"


def _stable_id(path: str) -> str:
    return "as" + hashlib.md5(path.replace("\\", "/").lower().encode("utf-8")).hexdigest()[:12]


def _safe_source(path: str) -> pathlib.Path:
    """只收工程目录里的文件（outputs/ 与 input/），防目录穿越。"""
    raw = from_portable(str(path or ""))
    if not raw.strip():
        raise HTTPException(400, "缺素材路径")
    target = pathlib.Path(raw).resolve()
    ok = False
    for base in (OUTPUTS, INPUT):
        try:
            target.relative_to(base.resolve())
            ok = True
            break
        except Exception:
            continue
    if not ok:
        raise HTTPException(400, "素材不在工程目录里（只收 outputs/ 与 input/ 下的文件）")
    if not target.exists() or not target.is_file():
        raise HTTPException(404, f"文件不存在：{target.name}")
    return target


def _asset_from_path(path: str, src: str = "") -> dict[str, typing.Any]:
    target = _safe_source(path)
    url = media_url(str(target))
    if not url:
        raise HTTPException(400, "这个文件没有页面预览地址")
    stat = target.stat()
    return {
        "id": _stable_id(str(target)),
        "kind": _kind_of(target.suffix.lower()),
        "name": target.name,
        "path": to_portable(str(target)),
        "url": url,
        "size": stat.st_size,
        "mtime": int(stat.st_mtime),
        "src": src or ("input" if str(target).startswith(str(INPUT)) else "outputs"),
    }


def _load_json(path: pathlib.Path, default: typing.Any) -> typing.Any:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def _push_asset(bucket: list, asset: dict) -> tuple[list, bool]:
    """按 path 去重；已在列表里就刷新元数据，返回 (列表, 是否新增)。"""
    for i, row in enumerate(bucket):
        if row.get("path") == asset["path"]:
            bucket[i] = {**row, **asset}
            return bucket, False
    bucket.append(asset)
    return bucket, True


# ---------------- 综合素材库 ----------------
@router.get("/api/pipe/assets")
def pipe_assets() -> dict[str, typing.Any]:
    """画布 / 剪辑面板的「全部素材」：outputs 产物 + input 素材库一次给全。"""
    from . import content
    try:
        gal = content.api_input(limit=500)
    except Exception:
        gal = {"items": []}
    items: list[dict[str, typing.Any]] = []
    seen: set[str] = set()
    for row in gal.get("items") or []:
        url = str(row.get("url") or "")
        path = str(row.get("path") or "")
        if not url or not path or url in seen:
            continue
        seen.add(url)
        items.append({
            "id": _stable_id(path),
            "kind": _kind_of(pathlib.Path(path).suffix.lower()),
            "name": pathlib.Path(path).name,
            "path": to_portable(path),
            "url": url,
            "size": row.get("size") or 0,
            "mtime": row.get("mtime") or 0,
            "src": row.get("scope") or "input",
        })
    # outputs 产物补进来（input 接口只扫素材库，生成历史走 media_url 能对上的都算）
    for base, sub in ((OUTPUTS / "videos", "/media/videos/"),
                      (OUTPUTS / "images", "/media/images/"),
                      (OUTPUTS / "upscaled", "/media/upscaled/"),
                      (OUTPUTS / "audio", "/media/audio/")):
        if not base.is_dir():
            continue
        for f in sorted(base.iterdir(), key=lambda x: x.stat().st_mtime, reverse=True):
            if not f.is_file() or f.name.startswith("."):
                continue
            url = sub + f.name
            if url in seen:
                continue
            seen.add(url)
            items.append({
                "id": _stable_id(str(f)),
                "kind": _kind_of(f.suffix.lower()),
                "name": f.name,
                "path": to_portable(str(f)),
                "url": url,
                "size": f.stat().st_size,
                "mtime": int(f.stat().st_mtime),
                "src": "outputs",
            })
    items.sort(key=lambda r: str(r.get("mtime") or 0), reverse=True)
    return {"items": items, "count": len(items)}


# ---------------- 画布（LiteGraph 布局 + 素材引用） ----------------
@router.get("/api/pipe/canvas")
def canvas_get() -> dict[str, typing.Any]:
    data = _load_json(CANVAS_FILE, {})
    return {"graph": data.get("graph") or None, "assets": data.get("assets") or []}


@router.post("/api/pipe/canvas")
def canvas_put(payload: dict[str, typing.Any] = Body(default={})) -> dict[str, typing.Any]:
    data = {
        "graph": payload.get("graph") or None,
        "assets": payload.get("assets") or [],
        "saved_at": int(time.time()),
    }
    atomicio.write_json(CANVAS_FILE, data)
    return {"ok": True, "file": CANVAS_FILE.name}


def _resolve_ref(payload: dict) -> str:
    """前端可能只给 kind+name（生成历史卡片口径），补出完整路径。"""
    path = str(payload.get("path", "") or "")
    if path:
        return path
    name = pathlib.Path(str(payload.get("name", "") or "")).name
    if not name:
        raise HTTPException(400, "缺素材路径（path 或 name）")
    kind = str(payload.get("kind", "") or "")
    root = OUTPUTS
    cand = root / ("images" if kind == "image" else "videos") / name
    if not cand.exists():
        alt = root / "upscaled" / name
        if alt.exists():
            cand = alt
    return str(cand)


@router.post("/api/pipe/to-canvas")
def to_canvas(payload: dict[str, typing.Any] = Body(default={})) -> dict[str, typing.Any]:
    """生成历史 / 素材库 → 画布：登记引用，画布打开时按列表铺节点。"""
    asset = _asset_from_path(_resolve_ref(payload), src="gallery")
    data = _load_json(CANVAS_FILE, {})
    assets = data.get("assets") or []
    assets, added = _push_asset(assets, asset)
    atomicio.write_json(CANVAS_FILE, {**data, "assets": assets})
    return {"ok": True, "added": added, "asset": asset, "count": len(assets)}


@router.post("/api/pipe/canvas/remove-asset")
def canvas_remove_asset(payload: dict[str, typing.Any] = Body(default={})) -> dict[str, typing.Any]:
    target = from_portable(str(payload.get("path", "")))
    data = _load_json(CANVAS_FILE, {})
    assets = [a for a in (data.get("assets") or [])
              if from_portable(str(a.get("path", ""))) != target]
    atomicio.write_json(CANVAS_FILE, {**data, "assets": assets})
    return {"ok": True, "count": len(assets)}


# ---------------- 剪辑项目（素材池 + 时间轴） ----------------
@router.get("/api/edit/project")
def edit_project_get() -> dict[str, typing.Any]:
    data = _load_json(PROJECT_FILE, {})
    return {
        "pool": data.get("pool") or [],
        "timeline": data.get("timeline") or [],
        "name": data.get("name") or "未命名短片",
    }


@router.post("/api/edit/project")
def edit_project_put(payload: dict[str, typing.Any] = Body(default={})) -> dict[str, typing.Any]:
    keep = {k: payload.get(k) for k in ("pool", "timeline", "name") if payload.get(k) is not None}
    atomicio.write_json(PROJECT_FILE, {**_load_json(PROJECT_FILE, {}), **keep})
    return {"ok": True, "file": PROJECT_FILE.name}


@router.post("/api/pipe/to-editor")
def to_editor(payload: dict[str, typing.Any] = Body(default={})) -> dict[str, typing.Any]:
    """生成历史 / 画布 → 剪辑素材池。"""
    asset = _asset_from_path(_resolve_ref(payload), src="gallery")
    data = _load_json(PROJECT_FILE, {})
    pool = data.get("pool") or []
    pool, added = _push_asset(pool, asset)
    atomicio.write_json(PROJECT_FILE, {**data, "pool": pool})
    return {"ok": True, "added": added, "asset": asset, "count": len(pool)}


@router.post("/api/pipe/editor/remove")
def editor_remove(payload: dict[str, typing.Any] = Body(default={})) -> dict[str, typing.Any]:
    target = from_portable(str(payload.get("path", "")))
    data = _load_json(PROJECT_FILE, {})
    pool = [a for a in (data.get("pool") or [])
            if from_portable(str(a.get("path", ""))) != target]
    atomicio.write_json(PROJECT_FILE, {**data, "pool": pool})
    return {"ok": True, "count": len(pool)}
