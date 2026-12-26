/* ═══════════════════════════════════════════════════════════════
   PigHoush 画轴画布：顶部下拉的覆盖层 + LiteGraph 节点画布
   - 轴头拖拽调高度、双击全开/收起、低于 90px 自动收回
   - 节点：pig/asset 素材卡（缩略图 + 送到剪辑）、pig/note 备注、pig/export 成片出口
   - 布局与素材引用存 data/pipe_canvas.json；「生成历史」卡片按钮直接推送素材进来
   依赖：/ui/static/vendor/litegraph.js 先于本文件加载；失败时给降级提示。
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var HEAD_H = 46;
  var OPEN_KEY = 'pighoush_canvas_h';
  var roll = null, body = null, head = null, lgCanvas = null;
  var graph = null, lgc = null;
  var ready = false, drawer = null;
  var assets = [];            // 画布登记的素材引用（data/pipe_canvas.json.assets）
  var allAssets = [];         // 全部素材（画布抽屉用）
  var saveTimer = null;
  var galObserver = null;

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

  function isOpenHeight() { return roll && roll.offsetHeight > HEAD_H + 8; }

  /* ---------- 画轴开合 ---------- */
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
      requestAnimationFrame(function () { if (lgc) lgc.resize(); });
    } else {
      roll.style.height = '0px';
      roll.classList.remove('on');
      saveLayout();
    }
  }

  function openCanvas() {
    var saved = 0;
    try { saved = Number(localStorage.getItem(OPEN_KEY)) || 0; } catch (e) {}
    var h = saved || Math.round(window.innerHeight * 0.62);
    h = Math.max(260, Math.min(h, Math.round(window.innerHeight * 0.86)));
    setHeight(h, true);
    if (!graph) initGraph();
    loadCanvasState(true);
    if (lgc) setTimeout(function () { lgc.resize(); }, 60);
  }

  function closeCanvas() { setHeight(0, true); }

  function toggleCanvas() { isOpenHeight() ? closeCanvas() : openCanvas(); }

  /* ---------- 轴头拖拽 ---------- */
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
      var dy = e.clientY - startY;
      if (Math.abs(dy) > 4) moved = true;
      if (roll.classList.contains('ph-btm')) dy = -dy;
      var h = Math.max(0, startH + dy);
      var maxH = Math.round(window.innerHeight * 0.88);
      if (h > maxH) h = maxH;
      roll.classList.add('on');
      roll.style.height = h + 'px';
      if (lgc) lgc.resize();
      if (h < 70) { dragging = false; closeCanvas(); }
    });
    head.addEventListener('pointerup', function (e) {
      if (!dragging) return;
      dragging = false;
      try { head.releasePointerCapture(e.pointerId); } catch (err) {}
      if (!moved) return;
      var h = roll.offsetHeight;
      if (h < 90) { closeCanvas(); return; }
      setHeight(h, false);
    });
    head.addEventListener('dblclick', function (e) {
      if (e.target.closest('button')) return;
      var full = Math.round(window.innerHeight * 0.88);
      var target = (isOpenHeight() && roll.offsetHeight > full * 0.8) ? 300 : full;
      setHeight(target, true);
      if (lgc) setTimeout(function () { lgc.resize(); }, 80);
    });
  }

  /* ---------- LiteGraph 水墨主题 ---------- */
  function applyInkTheme() {
    if (!window.LGraphCanvas) return;
    LGraphCanvas.node_colors = LGraphCanvas.node_colors || {};
    LGraphCanvas.node_colors.pig_ink = {
      color: '#5b5348',
      bgcolor: '#2f2a24',
      groupcolor: '#a8632f'
    };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function sendToEditor(list, i) {
    if (i >= list.length) {
      toast('已把 ' + list.length + ' 条素材送进剪辑素材池');
      if (window.__phEditRefreshPool) window.__phEditRefreshPool();
      return;
    }
    var p = list[i];
    phFetch('/api/pipe/to-editor', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: p.path, kind: p.kind, name: p.name })
    }).then(function () { sendToEditor(list, i + 1); })
      .catch(function () { sendToEditor(list, i + 1); });
  }

  /* ---------- 节点定义 ---------- */
  function defineNodes() {
    if (!window.LiteGraph || window.__pigNodesReady) return;
    window.__pigNodesReady = true;

    function PigAssetNode() {
      this.addInput('引用', 'pig_asset');
      this.addOutput('素材', 'pig_asset');
      this.properties = { path: '', url: '', kind: 'video', name: '', aid: '' };
      this.color = '#5b5348';
      this.bgcolor = '#2f2a24';
      this.size = [236, 148];
      var self = this;
      this.addWidget('button', '送到剪辑 ✂', null, function () {
        var p = self.properties;
        phFetch('/api/pipe/to-editor', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: p.path, kind: p.kind, name: p.name })
        }).then(function (d) {
          toast(d.added ? '「' + p.name + '」已进剪辑素材池' : '剪辑素材池里已有这条');
          if (window.__phEditRefreshPool) window.__phEditRefreshPool();
        }).catch(function (e) { toast('送剪辑失败：' + e.message); });
      });
      this._thumb = null;
    }
    PigAssetNode.title = '素材卡';
    PigAssetNode.desc = '生成历史 / 素材库的画面引用';
    PigAssetNode.prototype.onAdded = function () {
      var p = this.properties;
      if (!p.url || this._thumb) return;
      var self = this;
      if (p.kind === 'image') {
        var img = new Image();
        img.onload = function () { self._thumb = img; repaint(); };
        img.src = p.url;
      } else if (p.kind === 'video') {
        var v = document.createElement('video');
        v.muted = true; v.preload = 'metadata'; v.src = p.url;
        v.onloadeddata = function () {
          try { v.currentTime = Math.min(0.4, (v.duration || 1) * 0.15); } catch (e) {}
        };
        v.onseeked = function () {
          try {
            var c = document.createElement('canvas');
            c.width = 160; c.height = 90;
            c.getContext('2d').drawImage(v, 0, 0, 160, 90);
            var img = new Image();
            img.onload = function () { self._thumb = img; repaint(); };
            img.src = c.toDataURL('image/jpeg', 0.7);
          } catch (e) {}
        };
      }
    };
    PigAssetNode.prototype.onDrawBackground = function (ctx) {
      if (this.flags.collapsed) return;
      var w = this.size[0] - 16;
      var h = 78;
      ctx.save();
      ctx.beginPath();
      roundRectPath(ctx, 8, 26, w, h, 7);
      ctx.fillStyle = '#221e19';
      ctx.fill();
      ctx.clip();
      if (this._thumb) {
        var img = this._thumb;
        var s = Math.max(w / img.width, h / img.height);
        ctx.drawImage(img, 8 + (w - img.width * s) / 2, 26 + (h - img.height * s) / 2,
                      img.width * s, img.height * s);
      } else {
        ctx.fillStyle = '#8a7a5e';
        ctx.font = '30px serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.properties.kind === 'image' ? '🖼' : '🎞',
                     this.size[0] / 2, 26 + h / 2 + 10);
      }
      ctx.restore();
      ctx.fillStyle = '#d8cfae';
      ctx.font = '600 10px sans-serif';
      ctx.textAlign = 'left';
      var name = this.properties.name || '';
      ctx.fillText(name.length > 26 ? name.slice(0, 25) + '…' : name, 10, 26 + h + 16);
    };
    LiteGraph.registerNodeType('pig/asset', PigAssetNode);

    function PigNoteNode() {
      this.addOutput('备注', 'pig_note');
      this.properties = { text: '写点拍摄备注…' };
      this.color = '#8a6d3a';
      this.bgcolor = '#4a3d28';
      this.size = [214, 78];
      var that = this;
      this.addWidget('text', '', this.properties.text, function (v) {
        that.properties.text = v;
        scheduleSave();
      });
      this.serialize_widgets = true;
    }
    PigNoteNode.title = '备注';
    PigNoteNode.desc = '水墨便签：写思路、卡点、运镜提示';
    LiteGraph.registerNodeType('pig/note', PigNoteNode);

    function PigExportNode() {
      this.addInput('素材', 'pig_asset');
      this.properties = {};
      this.color = '#b23a2f';
      this.bgcolor = '#571f18';
      this.size = [230, 96];
      var self2 = this;
      this.addWidget('button', '全部素材 → 剪辑 ✂', null, function () {
        var nodes = graph.findNodesByType('pig/asset');
        var list = nodes.map(function (n) { return n.properties; })
                        .filter(function (p) { return p && p.path; });
        if (!list.length) { toast('画布上还没有素材卡'); return; }
        sendToEditor(list, 0);
      });
    }
    PigExportNode.title = '成片出口';
    PigExportNode.desc = '把画布素材批量送进剪辑工作台';
    PigExportNode.prototype.onDrawBackground = function (ctx) {
      if (this.flags.collapsed) return;
      ctx.fillStyle = 'rgba(251,238,228,0.75)';
      ctx.font = '600 10.5px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('出片走这里 → 底部剪辑画轴', 10, this.size[1] - 12);
    };
    LiteGraph.registerNodeType('pig/export', PigExportNode);
  }

  /* ---------- 图初始化 / 布局存取 ---------- */
  function initGraph() {
    if (!window.LiteGraph) {
      body.innerHTML = '<div style="padding:40px;text-align:center;color:#8a7a5e;">' +
        'LiteGraph 没加载出来（static/vendor/litegraph.js 缺失），画布不可用</div>';
      return;
    }
    applyInkTheme();
    try {
      graph = new LGraph();
      lgc = new LGraphCanvas('#phCvLg', graph);
      lgc.clear_background_color = null;     // 不涂底色，宣纸从 CSS 透上来
      lgc.background_image = null;
      lgc.render_shadows = false;
      lgc.round_radius = 8;
      lgc.links_default_color = '#8a7a5e';
      lgc.link_render_type = 2;              // 曲线，像墨线
      graph.start();
      defineNodes();
      lgc.resize();
      repaint();
    } catch (err) {
      body.innerHTML = '<div style="padding:24px;color:#a83226;font-size:12px;">画布初始化失败：' +
        String(err && err.message || err).replace(/</g, '&lt;') + '</div>';
      console.error('[pig-canvas] initGraph', err);
      graph = null;
      return;
    }

    graph.onNodeAdded = scheduleSave;
    graph.onNodeRemoved = scheduleSave;
    graph.onAfterChange = scheduleSave;
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveLayout, 1200);
  }

  function saveLayout() {
    if (!graph || !ready) return;
    phFetch('/api/pipe/canvas', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ graph: graph.serialize(), assets: assets })
    }).catch(function () {});
  }

  function repaint() {
    /* 这个 build 只有 dirty_canvas 时才重画，程序加的节点必须手动标脏 */
    if (lgc && lgc.setDirty) lgc.setDirty(true, true);
  }

  function nextFreePos() {
    /* 网格瀑布摆放，新节点不再随机叠加 */
    if (!graph) return [90, 90];
    var used = graph._nodes.map(function (n) {
      return Math.round((n.pos[0] || 0) / 10) + ':' + Math.round((n.pos[1] || 0) / 10);
    });
    for (var row = 0; row < 8; row++) {
      for (var col = 0; col < 5; col++) {
        var x = 80 + col * 260, y = 70 + row * 180;
        if (used.indexOf(Math.round(x / 10) + ':' + Math.round(y / 10)) === -1) return [x, y];
      }
    }
    return [80 + Math.round(Math.random() * 300), 70 + Math.round(Math.random() * 200)];
  }

  function addAssetByProps(p, pos, skipSave) {
    if (!graph) return false;
    if (p.kind === 'note') {
      var n0 = LiteGraph.createNode('pig/note');
      n0.pos = pos || nextFreePos();
      graph.add(n0);
      repaint();
      if (!skipSave) scheduleSave();
      return true;
    }
    var exists = graph._nodes.some(function (n) {
      return n.type === 'pig/asset' && n.properties.path === p.path;
    });
    if (exists) return 'exists';
    var n = LiteGraph.createNode('pig/asset');
    n.pos = pos || nextFreePos();
    n.size = [236, 150];
    n.properties = { path: p.path, url: p.url, kind: p.kind, name: p.name, aid: p.id || '' };
    n.title = p.name || '素材';
    graph.add(n);
    repaint();
    if (!skipSave) scheduleSave();
    return true;
  }

  function loadCanvasState(withDrawer) {
    phFetch('/api/pipe/canvas').then(function (d) {
      assets = d.assets || [];
      if (d.graph && graph) {
        try { graph.configure(d.graph); repaint(); } catch (e) {}
      }
      if (graph) {
        assets.forEach(function (a) { addAssetByProps(a, null, true); });
        scheduleSave();
      }
      if (withDrawer) loadAllAssets();
    }).catch(function () {});
  }

  function loadAllAssets() {
    phFetch('/api/pipe/assets').then(function (d) {
      allAssets = d.items || [];
      refreshDrawer();
    }).catch(function () {});
  }

  function refreshDrawer() {
    if (!drawer) return;
    var html = '<h4>全部素材（点击铺到画布）</h4>';
    if (!allAssets.length) {
      html += '<div class="ph-drawer-empty">生成历史和素材库都还空着。<br>先生成一段，或点历史卡片上的「⤴画布」。</div>';
    } else {
      html += allAssets.map(function (a, i) {
        var icon = a.kind === 'image' ? '<img src="' + esc(a.url) + '" loading="lazy">' :
          (a.kind === 'audio' ? '🎵' : '<video src="' + esc(a.url) + '" muted preload="metadata"></video>');
        var tag = a.kind === 'image' ? '图片' : (a.kind === 'audio' ? '音频' : '视频');
        return '<div class="ph-drawer-item" data-i="' + i + '">' +
          '<div class="th">' + icon + '</div>' +
          '<div class="nm"><b>' + tag + '</b>' + esc(a.name) + '</div></div>';
      }).join('');
    }
    drawer.innerHTML = html;
    drawer.querySelectorAll('.ph-drawer-item').forEach(function (el) {
      el.addEventListener('click', function () {
        var a = allAssets[Number(el.getAttribute('data-i'))];
        if (!a || !graph) return;
        var r = addAssetByProps(a);
        if (r === true) {
          toast('已铺上画布');
          if (!assets.some(function (x) { return x.path === a.path; })) {
            assets.push(a);
          }
        } else if (r === 'exists') {
          toast('画布上已经有这条素材了');
        }
      });
    });
  }

  /* ---------- DOM 搭建 ---------- */
  function buildDom() {
    roll = document.createElement('div');
    roll.className = 'ph-roll';
    roll.id = 'phCanvasRoll';
    roll.innerHTML =
      '<div class="ph-roll-head">' +
      '  <div class="ph-roll-knob"></div>' +
      '  <span class="ph-roll-title">🖼 画布</span>' +
      '  <span class="ph-roll-hint">拖我调高度 · 双击全开 / 收起 · 右键加节点</span>' +
      '  <div class="ph-roll-btns">' +
      '    <button id="phCvAssets">＋ 素材</button>' +
      '    <button id="phCvNote">📝 备注</button>' +
      '    <button id="phCvSave">保存</button>' +
      '    <button id="phCvClose" class="warn">收起 ✕</button>' +
      '  </div>' +
      '</div>' +
      '<div class="ph-roll-body">' +
      '  <canvas id="phCvLg"></canvas>' +
      '  <div class="ph-cv-toolbar">' +
      '    <button id="phCvExit">成片出口</button>' +
      '  </div>' +
      '  <div class="ph-cv-drawer" id="phCvDrawer"></div>' +
      '</div>';
    document.body.appendChild(roll);
    body = roll.querySelector('.ph-roll-body');
    head = roll.querySelector('.ph-roll-head');
    drawer = document.getElementById('phCvDrawer');

    document.getElementById('phCvAssets').addEventListener('click', function () {
      drawer.classList.toggle('on');
      if (drawer.classList.contains('on')) loadAllAssets();
    });
    document.getElementById('phCvNote').addEventListener('click', function () {
      if (!graph) initGraph();
      addAssetByProps({ kind: 'note' });
    });
    document.getElementById('phCvSave').addEventListener('click', function () {
      saveLayout();
      toast('画布已保存');
    });
    document.getElementById('phCvClose').addEventListener('click', closeCanvas);
    document.getElementById('phCvExit').addEventListener('click', function () {
      if (!graph) initGraph();
      var n = LiteGraph.createNode('pig/export');
      n.pos = [60 + Math.round(Math.random() * 100), 40 + Math.round(Math.random() * 60)];
      graph.add(n);
    });

    bindDrag();
    window.addEventListener('resize', function () {
      if (isOpenHeight() && lgc) lgc.resize();
    });
    window.addEventListener('beforeunload', saveLayout);
    ready = true;
  }

  /* ---------- 顶栏入口按钮 ---------- */
  function injectNavBtn() {
    var bar = document.querySelector('header.topbar .top-r');
    if (!bar || document.getElementById('phNavCanvas')) return;
    var btn = document.createElement('button');
    btn.className = 'btn ph-nav-btn';
    btn.id = 'phNavCanvas';
    btn.type = 'button';
    btn.textContent = '🖼 画布';
    btn.title = '画轴画布：铺素材、写备注、连线成片流程（顶部下拉）';
    btn.addEventListener('click', toggleCanvas);
    var anchor = bar.querySelector('.qc-entry');
    if (anchor) bar.insertBefore(btn, anchor); else bar.appendChild(btn);
  }

  /* ---------- 生成历史卡片注入「⤴画布 / ✂剪辑」按钮 ---------- */
  function cardRef(card) {
    /* 从卡片自带的删除按钮 onclick 里抠 kind+name（galleryItems 是 let 全局，别依赖） */
    var del = card.querySelector('.gal-x');
    if (del) {
      var m = /deleteGallery\('([^']*)','([^']*)'\)/.exec(del.getAttribute('onclick') || '');
      if (m) return { kind: m[1], name: m[2] };
    }
    return null;
  }

  function injectGalButtons() {
    var row = document.getElementById('appGalRow');
    if (!row) return;
    row.querySelectorAll('.gal-card').forEach(function (card) {
      if (card.querySelector('.ph-gal-btns')) return;
      var ref = cardRef(card);
      if (!ref) return;
      var box = document.createElement('div');
      box.className = 'ph-gal-btns';
      var b1 = document.createElement('button');
      b1.textContent = '⤴ 画布';
      b1.title = '把这条例子铺到画轴画布';
      b1.addEventListener('click', function (e) {
        e.stopPropagation();
        phFetch('/api/pipe/to-canvas', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(ref)
        }).then(function (d) {
          toast(d.added ? '已登记到画布（打开画布即铺上）' : '画布已有这条素材');
          loadCanvasState(false);
        }).catch(function (err) { toast('推送失败：' + err.message); });
      });
      var b2 = document.createElement('button');
      b2.textContent = '✂ 剪辑';
      b2.title = '送进底部剪辑工作台的素材池';
      b2.addEventListener('click', function (e) {
        e.stopPropagation();
        phFetch('/api/pipe/to-editor', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(ref)
        }).then(function (d) {
          toast(d.added ? '已进剪辑素材池' : '素材池里已有这条');
          if (window.__phEditRefreshPool) window.__phEditRefreshPool();
        }).catch(function (err) { toast('推送失败：' + err.message); });
      });
      box.appendChild(b1);
      box.appendChild(b2);
      card.appendChild(box);
    });
  }

  function watchGallery() {
    var row = document.getElementById('appGalRow');
    if (!row || galObserver) return;
    galObserver = new MutationObserver(function () { injectGalButtons(); });
    galObserver.observe(row, { childList: true, subtree: true });
    var tries = 0;
    var t = setInterval(function () {
      injectGalButtons();
      if (++tries > 20) clearInterval(t);
    }, 1500);
  }

  /* ---------- 启动 ---------- */
  function boot() {
    injectNavBtn();
    buildDom();
    watchGallery();
    if (!window.LiteGraph) {
      console.warn('[pig-canvas] LiteGraph 未加载，画布功能降级');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
