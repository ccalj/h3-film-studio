/* ═══════════════════════════════════════════════════════════════
   PigHoush 剪辑工作台：底部上拉的画轴
   - 左：素材池（生成历史 / 画布推送进来 + 本地 input 素材）
   - 中：预览 + 时间轴（片段块拖拽排序、选中可 trim、逐段预览）
   - 右：工具面板（成片名 / 画质 / 分辨率 / 字幕 / 配乐 / 导出 + 任务进度）
   - 导出走 /api/edit/run（ffmpeg 拼接+字幕+配乐一条龙），产物落 outputs/videos
     自动进生成历史 →「剪辑 → 历史 → 画布」闭环。
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var HEAD_H = 46;
  var OPEN_KEY = 'pighoush_edit_h';
  var roll = null, body = null, head = null;
  var poolList = null, track = null, video = null, taskBox = null, histBox = null;
  var pool = [];          // 素材池 [{path,kind,name,url,...}]
  var clips = [];         // 时间轴 [{path,kind,name,url,start,end,dur}]
  var selIdx = -1;
  var probeCache = {};    // path -> {duration,...}
  var pollTimer = null;
  var busy = false;

  /* ---------- 小工具 ---------- */
  function phFetch(url, opts) {
    return fetch(url, opts || {}).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok) throw new Error(d && (d.detail || d.error) || ('HTTP ' + r.status));
        return d;
      });
    });
  }

  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'ph-sent';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtT(sec) {
    var s = Math.max(0, Number(sec) || 0);
    var m = Math.floor(s / 60);
    var r = (s - m * 60).toFixed(1);
    return m + ':' + (Number(r) < 10 ? '0' : '') + r;
  }

  function isOpenHeight() { return roll && roll.offsetHeight > HEAD_H + 8; }

  /* ---------- 画轴开合（底部） ---------- */
  function setHeight(h, animate) {
    if (!roll) return;
    if (animate) {
      roll.classList.add('anim');
      setTimeout(function () { roll.classList.remove('anim'); }, 320);
    }
    if (h > HEAD_H + 8) {
      roll.style.height = h + 'px';
      roll.classList.add('on');
      try { localStorage.setItem(OPEN_KEY, String(Math.round(h))); } catch (e) {}
    } else {
      roll.style.height = '0px';
      roll.classList.remove('on');
      saveProject();
    }
  }

  function openEdit() {
    var saved = 0;
    try { saved = Number(localStorage.getItem(OPEN_KEY)) || 0; } catch (e) {}
    var h = saved || Math.round(window.innerHeight * 0.72);
    h = Math.max(320, Math.min(h, Math.round(window.innerHeight * 0.9)));
    setHeight(h, true);
    refreshPool();
    refreshHistory();
  }

  function closeEdit() { setHeight(0, true); }
  function toggleEdit() { isOpenHeight() ? closeEdit() : openEdit(); }

  /* ---------- 轴头拖拽（底部：向下拖 = 收起） ---------- */
  function bindDrag() {
    var startY = 0, startH = 0, dragging = false, moved = false;
    head.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      dragging = true; moved = false;
      startY = e.clientY; startH = roll.offsetHeight;
      head.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    head.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dy = startY - e.clientY;              // 向上拖 dy>0 = 展开
      if (Math.abs(e.clientY - startY) > 4) moved = true;
      var h = Math.max(0, startH + dy);
      var maxH = Math.round(window.innerHeight * 0.9);
      if (h > maxH) h = maxH;
      roll.classList.add('on');
      roll.style.height = h + 'px';
      if (h < 70) { dragging = false; closeEdit(); }
    });
    head.addEventListener('pointerup', function (e) {
      if (!dragging) return;
      dragging = false;
      try { head.releasePointerCapture(e.pointerId); } catch (err) {}
      if (!moved) return;
      var h = roll.offsetHeight;
      if (h < 90) { closeEdit(); return; }
      setHeight(h, false);
    });
    head.addEventListener('dblclick', function (e) {
      if (e.target.closest('button')) return;
      var full = Math.round(window.innerHeight * 0.9);
      var target = (isOpenHeight() && roll.offsetHeight > full * 0.8) ? 300 : full;
      setHeight(target, true);
    });
  }

  /* ---------- 素材池 ---------- */
  function refreshPool() {
    var jobs = [
      phFetch('/api/edit/project'),
      phFetch('/api/pipe/assets')
    ];
    return Promise.all(jobs).then(function (rs) {
      var proj = rs[0] || {}, all = (rs[1] && rs[1].items) || [];
      var map = {};
      pool = [];
      (proj.pool || []).forEach(function (a) {          // 被推送进来的排前面
        map[a.path] = 1;
        pool.push(a);
      });
      all.forEach(function (a) {
        if (!map[a.path]) pool.push(a);
      });
      renderPool();
    }).catch(function () {});
  }
  window.__phEditRefreshPool = refreshPool;

  function renderPool() {
    if (!poolList) return;
    var html = '';
    if (!pool.length) {
      html = '<div class="ph-tl-empty">素材池是空的。<br>点生成历史卡片上的「✂ 剪辑」，<br>或在画布上用「成片出口」送素材过来。</div>';
    } else {
      html = pool.map(function (a, i) {
        var icon = a.kind === 'image' ? '<img src="' + esc(a.url) + '" loading="lazy">' :
          (a.kind === 'audio' ? '🎵' : '<video src="' + esc(a.url) + '" muted preload="metadata"></video>');
        var tag = a.kind === 'image' ? '图片' : (a.kind === 'audio' ? '音频' : '视频');
        var btn = a.kind === 'audio' ? '作配乐' : '＋时间轴';
        return '<div class="ph-pool-item">' +
          '<div class="th">' + icon + '</div>' +
          '<div class="nm"><b>' + tag + '</b><span title="' + esc(a.name) + '">' + esc(a.name) + '</span></div>' +
          '<button data-i="' + i + '" data-act="add">' + btn + '</button>' +
          '</div>';
      }).join('');
    }
    poolList.innerHTML = html;
    poolList.querySelectorAll('button[data-act="add"]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = pool[Number(b.getAttribute('data-i'))];
        if (!a) return;
        if (a.kind === 'audio') {
          musicSel.value = a.path;
          toast('已选为配乐：' + a.name);
          return;
        }
        addClip(a);
      });
    });
  }

  /* ---------- 时间轴 ---------- */
  function probeOf(path) {
    if (probeCache[path]) return Promise.resolve(probeCache[path]);
    return phFetch('/api/edit/probe?path=' + encodeURIComponent(path))
      .then(function (d) { probeCache[path] = d; return d; })
      .catch(function () { return { ok: false, duration: 0 }; });
  }

  function addClip(a) {
    if (clips.length >= 24) { toast('时间轴最多 24 段，先导出再来'); return; }
    var item = { path: a.path, kind: a.kind, name: a.name, url: a.url, start: 0, end: 0, dur: 0 };
    clips.push(item);
    renderTrack();
    probeOf(a.path).then(function (d) {
      item.dur = d.duration || 0;
      renderTrack();
      if (!video.src) previewClip(clips.length - 1);
    });
    saveProject();
  }

  function renderTrack() {
    if (!track) return;
    var html = clips.length ? '' : '<div class="ph-tl-empty">把素材池里的条目「＋时间轴」，拖动卡片调整顺序</div>';
    html += clips.map(function (c, i) {
      var thumb = c.kind === 'image' ? '<img src="' + esc(c.url) + '">' :
        '<video src="' + esc(c.url) + '" muted preload="metadata"></video>';
      var trimmed = (c.start > 0.05 || (c.end > 0.05 && c.end < (c.dur || 999) - 0.05));
      var durTxt = trimmed ? fmtT(trimLen(c)) : (c.dur ? fmtT(c.dur) : '…');
      return '<div class="ph-tl-clip' + (i === selIdx ? ' sel' : '') + (trimmed ? ' trimmed' : '') + '"' +
        ' draggable="true" data-i="' + i + '">' +
        '<div class="ct">' + thumb + '</div>' +
        '<span class="cd">' + durTxt + '</span>' +
        (trimmed ? '<span class="trim-tag">已裁 ' + fmtT(c.start) + '-' + fmtT(c.end || c.dur) + '</span>' : '') +
        '<span class="cn">' + esc(c.name) + '</span>' +
        '<button class="cx" data-x="' + i + '" title="从时间轴移除">✕</button>' +
        '</div>';
    }).join('');
    track.innerHTML = html;
    bindTrackEvents();
    var cnt = document.getElementById('phTlCount');
    if (cnt) cnt.textContent = String(clips.length);
    updateGoBtn();
  }

  function trimLen(c) {
    var s = c.start || 0;
    var e = (c.end && c.end > s) ? c.end : (c.dur || 0);
    return Math.max(0.1, e - s);
  }

  function bindTrackEvents() {
    var dragIdx = -1;
    track.querySelectorAll('.ph-tl-clip').forEach(function (el) {
      var i = Number(el.getAttribute('data-i'));
      el.addEventListener('click', function () {
        selIdx = i;
        renderTrack();
        showTrim(i);
        previewClip(i);
      });
      el.addEventListener('dragstart', function (e) {
        dragIdx = i;
        el.classList.add('dragging');
        try { e.dataTransfer.setData('text/plain', String(i)); } catch (err) {}
      });
      el.addEventListener('dragend', function () { el.classList.remove('dragging'); });
      el.addEventListener('dragover', function (e) { e.preventDefault(); });
      el.addEventListener('drop', function (e) {
        e.preventDefault();
        if (dragIdx < 0 || dragIdx === i) return;
        var moved = clips.splice(dragIdx, 1)[0];
        clips.splice(i, 0, moved);
        dragIdx = -1;
        renderTrack();
        saveProject();
      });
    });
    var xbtns = track.querySelectorAll('button[data-x]');
    xbtns.forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        clips.splice(Number(b.getAttribute('data-x')), 1);
        selIdx = -1;
        renderTrack();
        saveProject();
      });
    });
  }

  function previewClip(i) {
    var c = clips[i];
    if (!c || c.kind !== 'video') return;
    video.src = c.url;
    video.play().catch(function () {});
    var s = c.start || 0;
    var e = (c.end && c.end > s) ? c.end : (c.dur || Infinity);
    var stopper = function () {
      if (video.currentTime >= e - 0.05) {
        video.currentTime = s;
        video.play().catch(function () {});
      }
    };
    video.ontimeupdate = stopper;
  }

  /* ---------- 右栏：trim / 导出 ---------- */
  function showTrim(i) {
    var c = clips[i];
    var box = document.getElementById('phTrimBox');
    var empty = document.getElementById('phTrimEmpty');
    if (!c) {
      box.style.display = 'none';
      if (empty) empty.style.display = '';
      return;
    }
    if (empty) empty.style.display = 'none';
    box.style.display = '';
    document.getElementById('phTrimName').textContent = c.name;
    document.getElementById('phTrimStart').value = (c.start || 0).toFixed(1);
    document.getElementById('phTrimEnd').value = c.end ? c.end.toFixed(1) : '';
    document.getElementById('phTrimDur').textContent =
      '全片 ' + fmtT(c.dur) + ' · 当前段 ' + fmtT(trimLen(c));
  }

  function bindTrim() {
    document.getElementById('phTrimApply').addEventListener('click', function () {
      if (selIdx < 0) return;
      var c = clips[selIdx];
      var s = Number(document.getElementById('phTrimStart').value) || 0;
      var e = Number(document.getElementById('phTrimEnd').value) || 0;
      if (s < 0) s = 0;
      if (c.dur && s >= c.dur - 0.1) { toast('起点超过全片长度'); return; }
      if (e && e <= s) { toast('终点要大于起点'); return; }
      if (c.dur && e > c.dur) e = c.dur;
      c.start = s; c.end = e;
      renderTrack();
      saveProject();
      toast('裁剪已记上（导出时生效）');
    });
    document.getElementById('phTrimReset').addEventListener('click', function () {
      if (selIdx < 0) return;
      clips[selIdx].start = 0;
      clips[selIdx].end = 0;
      renderTrack();
      saveProject();
    });
    document.getElementById('phTrimPrev').addEventListener('click', function () { previewClip(selIdx); });
  }

  function updateGoBtn() {
    var go = document.getElementById('phEditGo');
    var n = clips.filter(function (c) { return c.kind === 'video' || c.kind === 'image'; }).length;
    go.disabled = busy || n === 0;
    go.textContent = busy ? '正在合成…' : (n ? '剪辑出片（' + n + ' 段）' : '时间轴上还没有片段');
  }

  function buildPayload() {
    var usable = clips.filter(function (c) { return c.kind === 'video' || c.kind === 'image'; });
    return {
      clips: usable.map(function (c) {
        return { path: c.path, start: c.start || 0, end: c.end || 0,
                 img_dur: Number(document.getElementById('phImgDur').value) || 3 };
      }),
      title: document.getElementById('phEditName').value.trim() || '拼接成片',
      target: document.getElementById('phEditSize').value,
      quality: document.getElementById('phEditQuality').value,
      srt: document.getElementById('phEditSrt').value || '',
      music: musicSel.value || '',
      music_volume: Number(document.getElementById('phMusicVol').value || 1),
      music_mode: document.getElementById('phMusicMode').value
    };
  }

  function exportRun() {
    if (busy) return;
    var payload = buildPayload();
    if (!payload.clips.length) { toast('先把素材加进时间轴'); return; }
    busy = true;
    updateGoBtn();
    setTaskBox('已交给 ffmpeg，正在合成…', 0, '');
    phFetch('/api/edit/run', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function () { pollStatus(); })
      .catch(function (e) {
        busy = false; updateGoBtn();
        setTaskBox('提交失败：' + e.message, 0, 'err');
      });
  }

  function setTaskBox(txt, pct, cls, url) {
    if (!taskBox) return;
    var bar = pct > 0 ? '<div class="prog"><i style="width:' + Math.min(100, pct) + '%' +
      (cls === 'ok' ? '" class="ok' : '') + '"></i></div>' : '<div class="prog"><i style="width:0"></i></div>';
    var link = url ? '<a class="out" href="' + esc(url) + '" target="_blank">▶ 打开成片</a>' : '';
    taskBox.innerHTML = '<div class="st' + (cls ? ' ' + cls : '') + '">' + esc(txt) + '</div>' + bar + link;
  }

  function pollStatus() {
    clearTimeout(pollTimer);
    phFetch('/api/edit/status').then(function (d) {
      var t = d.task;
      if (t && t.state === 'running') {
        setTaskBox(t.title + ' · ' + Math.round(t.progress || 0) + '%', t.progress || 0);
        pollTimer = setTimeout(pollStatus, 1200);
        return;
      }
      busy = false;
      updateGoBtn();
      if (t && t.state === 'done') {
        setTaskBox('出片完成！已自动进生成历史 ✅', 100, 'ok', t.url);
        toast('成片已进生成历史');
        if (video) { video.src = t.url; video.play().catch(function () {}); }
        refreshHistory();
        refreshPool();                                  // 新成片也进素材池，可再加工
      } else if (t && t.state === 'error') {
        setTaskBox('出错：' + (t.error || 'ffmpeg 报错'), 0, 'err');
      }
    }).catch(function () { pollTimer = setTimeout(pollStatus, 2500); });
  }

  function refreshHistory() {
    phFetch('/api/edit/tasks').then(function (d) {
      var rows = (d.tasks || []).filter(function (t) { return t.state !== 'running'; }).slice(0, 6);
      histBox.innerHTML = rows.length ? rows.map(function (t) {
        var cls = t.state === 'done' ? 'ok' : 'err';
        return '<div class="row"><span class="' + cls + '">' + (t.state === 'done' ? '✓' : '✗') +
          '</span><a href="' + esc(t.url || '') + '" target="_blank">' + esc(t.title) + '</a>' +
          '<span>' + new Date((t.started || 0) * 1000).toLocaleTimeString('zh-CN', { hour12: false }) + '</span></div>';
      }).join('') : '<div class="ph-tl-empty">还没剪过片子</div>';
    }).catch(function () {});
  }

  /* ---------- 项目存取 ---------- */
  function saveProject() {
    clearTimeout(saveProject._t);
    saveProject._t = setTimeout(function () {
      phFetch('/api/edit/project', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pool: pool.slice(0, 60).map(function (a) {
            return { id: a.id, kind: a.kind, name: a.name, path: a.path, url: a.url };
          }),
          timeline: clips.map(function (c) {
            return { path: c.path, kind: c.kind, name: c.name, url: c.url,
                     start: c.start || 0, end: c.end || 0, dur: c.dur || 0 };
          }),
          name: document.getElementById('phEditName').value || ''
        })
      }).catch(function () {});
    }, 900);
  }

  function loadProject() {
    phFetch('/api/edit/project').then(function (d) {
      clips = (d.timeline || []).filter(function (c) { return c && c.path; });
      if (d.name) document.getElementById('phEditName').value = d.name;
      clips.forEach(function (c) {
        probeOf(c.path).then(function (p) { c.dur = p.duration || c.dur || 0; renderTrack(); });
      });
      renderTrack();
    }).catch(function () {});
  }

  /* ---------- DOM 搭建 ---------- */
  var musicSel = null;

  function buildDom() {
    roll = document.createElement('div');
    roll.className = 'ph-roll ph-btm';
    roll.id = 'phEditRoll';
    roll.innerHTML =
      '<div class="ph-roll-body">' +
      '  <aside class="ph-edit-pool">' +
      '    <div class="ph-pool-head"><span>📥 素材池</span><button id="phPoolReload">刷新</button></div>' +
      '    <div class="ph-pool-list" id="phPoolList"></div>' +
      '  </aside>' +
      '  <section class="ph-edit-main">' +
      '    <div class="ph-edit-preview" id="phPreviewBox">' +
      '      <video id="phEditVideo" controls playsinline></video>' +
      '      <div class="ph-empty-tip" id="phPreviewTip">点时间轴上的片段预览<br>成片出来也在这播</div>' +
      '    </div>' +
      '    <div class="ph-edit-timeline">' +
      '      <div class="ph-tl-bar"><span>🎞 时间轴（' + '<span id="phTlCount">0</span> 段）</span>' +
      '        <span class="ops"><button id="phTlClear">清空</button></span></div>' +
      '      <div class="ph-tl-track" id="phTlTrack"></div>' +
      '    </div>' +
      '  </section>' +
      '  <aside class="ph-edit-tools">' +
      '    <div class="ph-tools-sec"><h5>✂ 选中片段裁剪</h5>' +
      '      <div id="phTrimBox" style="display:none">' +
      '        <div class="ph-trim-row" style="margin-bottom:4px"><b id="phTrimName" style="max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></b></div>' +
      '        <div class="ph-trim-row">起点 <input type="number" id="phTrimStart" step="0.1" min="0"> 秒' +
      '          终点 <input type="number" id="phTrimEnd" step="0.1" min="0"> 秒</div>' +
      '        <div class="ph-trim-row"><button id="phTrimApply">记下裁剪</button>' +
      '          <button id="phTrimReset">还原</button><button id="phTrimPrev">预览本段</button></div>' +
      '        <div id="phTrimDur" style="font-size:11px;color:#7a6848"></div>' +
      '      </div>' +
      '      <div id="phTrimEmpty" style="font-size:11.5px;color:#9c8a68">点时间轴选一个片段再裁</div>' +
      '    </div>' +
      '    <div class="ph-tools-sec"><h5>🎬 成片设置</h5>' +
      '      <label class="fld"><span>片名</span><input type="text" id="phEditName" placeholder="我的短片"></label>' +
      '      <label class="fld"><span>分辨率</span><select id="phEditSize">' +
      '        <option value="first" selected>跟随第一段</option>' +
      '        <option value="1080x1920">竖屏 1080×1920</option>' +
      '        <option value="720x1280">竖屏 720×1280</option>' +
      '        <option value="1920x1080">横屏 1920×1080</option>' +
      '      </select></label>' +
      '      <label class="fld"><span>画质</span><select id="phEditQuality">' +
      '        <option value="fast" selected>流畅（CRF23）</option>' +
      '        <option value="high">高清（CRF18）</option>' +
      '      </select></label>' +
      '      <label class="fld"><span>图定格秒</span><input type="number" id="phImgDur" value="3" min="1" max="30" step="1" title="图片片段默认出几秒"></label>' +
      '    </div>' +
      '    <div class="ph-tools-sec"><h5>💬 字幕（SRT 粘进来）</h5>' +
      '      <textarea id="phEditSrt" placeholder="1&#10;00:00:00,000 --> 00:00:02,400&#10;这一句是台词…"></textarea>' +
      '    </div>' +
      '    <div class="ph-tools-sec"><h5>🎵 配乐</h5>' +
      '      <label class="fld"><span>音乐</span><select id="phMusicSel"><option value="">不配</option></select></label>' +
      '      <label class="fld"><span>方式</span><select id="phMusicMode">' +
      '        <option value="mix" selected>跟原声混</option><option value="replace">替换原声</option>' +
      '      </select></label>' +
      '      <label class="fld"><span>音量</span><input type="number" id="phMusicVol" value="1" min="0" max="3" step="0.1"></label>' +
      '    </div>' +
      '    <div class="ph-tools-sec"><button id="phEditGo">剪辑出片</button>' +
      '      <div id="phTaskBox" style="margin-top:8px"></div></div>' +
      '    <div class="ph-tools-sec"><h5>📋 最近剪辑</h5><div class="ph-history-list" id="phHistBox"></div></div>' +
      '  </aside>' +
      '</div>' +
      '<div class="ph-roll-head">' +
      '  <div class="ph-roll-knob"></div>' +
      '  <span class="ph-roll-title">🎞 剪辑工作台</span>' +
      '  <span class="ph-roll-hint">拖我调高度 · 双击全开 / 收起 · 拼接+裁剪+字幕+配乐一条龙</span>' +
      '  <div class="ph-roll-btns"><button id="phEditClose" class="warn">收起 ✕</button></div>' +
      '</div>';
    document.body.appendChild(roll);
    body = roll.querySelector('.ph-roll-body');
    head = roll.querySelector('.ph-roll-head');
    poolList = document.getElementById('phPoolList');
    track = document.getElementById('phTlTrack');
    video = document.getElementById('phEditVideo');
    taskBox = document.getElementById('phTaskBox');
    histBox = document.getElementById('phHistBox');
    musicSel = document.getElementById('phMusicSel');

    document.getElementById('phEditClose').addEventListener('click', closeEdit);
    document.getElementById('phPoolReload').addEventListener('click', refreshPool);
    document.getElementById('phTlClear').addEventListener('click', function () {
      clips = []; selIdx = -1; renderTrack(); saveProject();
    });
    document.getElementById('phEditGo').addEventListener('click', exportRun);
    bindTrim();

    video.addEventListener('play', function () {
      var tip = document.getElementById('phPreviewTip');
      if (tip) tip.style.display = 'none';
    });

    // 音乐下拉：音频素材自动进来
    function fillMusic() {
      var cur = musicSel.value;
      var auds = pool.filter(function (a) { return a.kind === 'audio'; });
      musicSel.innerHTML = '<option value="">不配</option>' + auds.map(function (a) {
        return '<option value="' + esc(a.path) + '">' + esc(a.name) + '</option>';
      }).join('');
      if (cur) musicSel.value = cur;
    }
    var _oldRefresh = refreshPool;
    refreshPool = function () { return _oldRefresh().then(fillMusic); };
    window.__phEditRefreshPool = refreshPool;

    bindDrag();
    window.addEventListener('resize', function () {
      if (roll.offsetHeight > window.innerHeight * 0.92) {
        roll.style.height = Math.round(window.innerHeight * 0.9) + 'px';
      }
    });
  }

  /* ---------- 顶栏入口 ---------- */
  function injectNavBtn() {
    var bar = document.querySelector('header.topbar .top-r');
    if (!bar || document.getElementById('phNavEdit')) return;
    var btn = document.createElement('button');
    btn.className = 'btn ph-nav-btn';
    btn.id = 'phNavEdit';
    btn.type = 'button';
    btn.textContent = '🎞 剪辑';
    btn.title = '剪辑工作台：底部上拉，拼接 / 裁剪 / 字幕 / 配乐';
    btn.addEventListener('click', toggleEdit);
    var anchor = bar.querySelector('#phNavCanvas');
    if (anchor) bar.insertBefore(btn, anchor.nextSibling);
    else {
      anchor = bar.querySelector('.qc-entry');
      if (anchor) bar.insertBefore(btn, anchor); else bar.appendChild(btn);
    }
  }

  /* ---------- 启动 ---------- */
  function boot() {
    injectNavBtn();
    buildDom();
    loadProject();
    // 打开时补一次项目恢复
    var _openEdit = openEdit;
    openEdit = function () { _openEdit(); loadProject(); };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
