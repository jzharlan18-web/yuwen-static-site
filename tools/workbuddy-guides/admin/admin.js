/* 留言管理（仅站长）：WorkBuddy 账号登录 → 查看全部留言 → 回复 → 点星（预览/脱敏/确认发布）→ 取消星标撤下。
 * 权限边界：anon 无 SELECT 权，无法从外部读取留言；本页所有写操作依赖 authenticated 会话。
 */
(function () {
  'use strict';

  var config = window.WB_GUIDES_PUBLIC_CONFIG;

  /* 非官方域名（GitHub/Netlify 镜像）：登录回跳只认官方域名，直接转到官方管理页。 */
  (function () {
    var officialOrigin = config && config.officialOrigin;
    var shareCode = config && config.shareCode;
    var isLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(location.origin);
    if (officialOrigin && shareCode && !isLocal && location.origin !== officialOrigin) {
      /* GitHub Pages 部署在 /yuwen-static-site/ 子路径下，镜像站为根路径，需剥去该前缀 */
      var inSitePath = location.pathname.replace(/^\/yuwen-static-site(?=\/)/, '');
      location.replace(officialOrigin + inSitePath + '?sharecode=' + encodeURIComponent(shareCode));
    }
  })();

  if (!config || !window.WorkBuddyCloud) {
    document.getElementById('login-status').textContent = '云服务配置缺失，无法使用。';
    return;
  }
  var cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
    endpoint: config.endpoint,
    oauthRelayBaseUrl: config.oauthRelayBaseUrl,
    publishableKey: config.publishableKey,
  });

  var loginView = document.getElementById('login-view');
  var adminView = document.getElementById('admin-view');
  var loginStatus = document.getElementById('login-status');
  var listEl = document.getElementById('list');
  var filterEl = document.getElementById('filter');
  var messages = [];

  function esc(s) {
    return (s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtTime(iso) {
    if (!iso) return '';
    try { return new Date(iso).toLocaleString('zh-CN', { hour12: false }); } catch (_) { return iso; }
  }

  /* ---- 登录 ---- */
  document.getElementById('login-btn').addEventListener('click', async function () {
    loginStatus.textContent = '';
    var back = new URL(location.href);
    back.pathname = back.pathname.replace(/admin\/index\.html$/, 'admin/index.html');
    for (var _i = 0, _a = ['code', 'state', 'provider']; _i < _a.length; _i++) back.searchParams.delete(_a[_i]);
    try {
      var _ref = await cloud.auth.signInWithOAuth({ provider: 'workbuddy', redirectTo: back.toString() });
      if (_ref.error) { loginStatus.textContent = '登录失败：' + _ref.error.message; return; }
      location.assign(_ref.data.url);
    } catch (e) {
      loginStatus.textContent = '登录失败：' + (e && e.message ? e.message : e);
    }
  });

  document.getElementById('logout').addEventListener('click', async function () {
    await cloud.auth.signOut();
    render();
  });

  /* ---- 数据 ---- */
  async function loadMessages() {
    var _ref = await cloud.database.from('guide_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    if (_ref.error) throw _ref.error;
    messages = _ref.data || [];
  }

  async function saveUpdate(id, patch) {
    var _ref = await cloud.database.from('guide_messages').update(patch).eq('id', id);
    if (_ref.error) throw _ref.error;
  }

  /* ---- 渲染 ---- */
  function itemHtml(m) {
    var starred = !!m.starred;
    var stateTag = starred
      ? '<span class="state-tag state-starred">已精选</span>'
      : '<span class="state-tag state-pending">未精选</span>';
    var shots = (m.images || []).map(function (src, i) {
      return '<img class="admin-shot" src="' + esc(src) + '" alt="截图 ' + (i + 1) + '">';
    }).join('');
    var starLabel = starred ? '★ 取消星标（撤下）' : '☆ 点星精选';
    return '' +
      '<article class="admin-item" data-id="' + m.id + '">' +
      '<h3>#' + m.id + ' ' + esc(m.lesson) + stateTag + '</h3>' +
      '<p class="meta">提交：' + fmtTime(m.created_at) +
      (m.reply ? ' · 已回复' : ' · 未回复') +
      (starred && m.published_at ? ' · 发布：' + fmtTime(m.published_at) : '') + '</p>' +
      '<p class="msg">' + esc(m.message) + '</p>' +
      shots +
      (m.reply ? '<div class="pub-preview"><h4>当前回复（未精选则不公开）</h4><p>' + esc(m.reply) + '</p></div>' : '') +
      (starred && (m.public_question || m.public_reply)
        ? '<div class="pub-preview"><h4>公开版预览（前台展示）</h4><p>' +
          (m.public_question ? '问：' + esc(m.public_question) : '') +
          (m.public_reply ? '\n答：' + esc(m.public_reply) : '') + '</p></div>' : '') +
      '<div class="row">' +
      '<button class="button star-btn' + (starred ? ' on' : '') + '" data-act="star">' + starLabel + '</button>' +
      '<button class="button" data-act="del">删除</button>' +
      '</div>' +
      '<div class="row" data-edit hidden>' +
      '<label style="width:100%">编辑公开版（可脱敏）' +
      '<textarea data-pub-q placeholder="公开版问题（留空用原文）">' + esc(m.public_question || '') + '</textarea></label>' +
      '<label style="width:100%">公开版回复' +
      '<textarea data-pub-r placeholder="公开版回复">' + esc(m.public_reply || '') + '</textarea></label>' +
      '<button class="button primary" data-act="publish">确认发布 / 更新公开版</button>' +
      '</div>' +
      '</article>';
  }

  function render() {
    var filter = filterEl.value;
    var rows = messages.filter(function (m) {
      if (filter === 'pending') return !m.starred;
      if (filter === 'starred') return m.starred;
      return true;
    });
    listEl.innerHTML = rows.length
      ? rows.map(itemHtml).join('')
      : '<p class="wb-faq-empty">暂无留言。</p>';
  }

  listEl.addEventListener('click', async function (event) {
    var btn = event.target.closest('button[data-act]');
    if (!btn) {
      // 点星后展开编辑区
      var star = event.target.closest('.star-btn');
      return;
    }
    var item = btn.closest('.admin-item');
    var id = Number(item.dataset.id);
    var m = messages.find(function (x) { return x.id === id; });
    var act = btn.dataset.act;

    if (act === 'star') {
      if (!m.starred) {
        // 进入预览/编辑态，由站长确认后才发布
        item.querySelector('[data-edit]').hidden = false;
        item.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        btn.disabled = true;
        try {
          await saveUpdate(id, { starred: false, published_at: null });
          m.starred = false; m.published_at = null;
          render();
        } catch (e) { alert('操作失败：' + (e.message || e)); btn.disabled = false; }
      }
    } else if (act === 'publish') {
      var pubQ = item.querySelector('[data-pub-q]').value.trim();
      var pubR = item.querySelector('[data-pub-r]').value.trim();
      if (!pubR) { alert('请填写公开版回复（可先在上方填写回复）。'); return; }
      btn.disabled = true;
      try {
        var patch = {
          reply: m.reply || pubR,
          public_question: pubQ || m.message,
          public_reply: pubR,
          starred: true,
          published_at: new Date().toISOString(),
          starred_at: new Date().toISOString(),
          starred_by: 'owner',
        };
        await saveUpdate(id, patch);
        Object.assign(m, patch);
        render();
      } catch (e) { alert('发布失败：' + (e.message || e)); btn.disabled = false; }
    } else if (act === 'del') {
      if (!confirm('删除留言 #' + id + '？删除后不可恢复。')) return;
      btn.disabled = true;
      try {
        var _ref = await cloud.database.from('guide_messages').delete().eq('id', id);
        if (_ref.error) throw _ref.error;
        messages = messages.filter(function (x) { return x.id !== id; });
        render();
      } catch (e) { alert('删除失败：' + (e.message || e)); btn.disabled = false; }
    }
  });

  filterEl.addEventListener('change', render);
  document.getElementById('reload').addEventListener('click', function () { boot(); });

  /* ---- 截图查看：点击放大，Esc 或点击空白关闭 ---- */
  listEl.addEventListener('click', function (event) {
    var img = event.target.closest('img.admin-shot');
    if (!img) return;
    var box = document.createElement('div');
    box.className = 'img-lightbox';
    box.innerHTML = '<img src="' + img.getAttribute('src') + '" alt="截图放大查看">';
    box.addEventListener('click', function () { box.remove(); });
    document.addEventListener('keydown', function onKey(e) {
      if (e.key === 'Escape') { box.remove(); document.removeEventListener('keydown', onKey); }
    });
    document.body.appendChild(box);
  });

  /* ---- 启动（含 WorkBuddy 回调分发） ---- */
  async function boot() {
    var url = new URL(location.href);
    if (url.searchParams.has('code') || url.searchParams.has('error')) {
      var provider = url.searchParams.get('provider');
      if (provider === 'workbuddy') {
        var _ref = await cloud.auth.handleWorkBuddyCallback.call(cloud.auth);
        if (_ref.error) loginStatus.textContent = '登录失败：' + _ref.error.message;
      } else if (url.searchParams.has('error')) {
        loginStatus.textContent = '授权回调缺少有效的登录方式，请重新登录。';
      }
      for (var _i2 = 0, _a2 = ['code', 'state', 'provider']; _i2 < _a2.length; _i2++) url.searchParams.delete(_a2[_i2]);
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }

    var _ref2 = await cloud.auth.getSession();
    var sessionData = _ref2 && typeof _ref2 === 'object' && 'data' in _ref2 ? _ref2.data : _ref2;
    if (sessionData && sessionData.user) {
      loginView.hidden = true;
      adminView.hidden = false;
      try {
        await loadMessages();
        render();
      } catch (e) {
        listEl.textContent = '加载失败：' + (e.message || e);
      }
    } else {
      loginView.hidden = false;
      adminView.hidden = true;
    }
  }

  boot();
})();
