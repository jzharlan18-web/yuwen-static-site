/* 镜像站访问码（sharecode）通行辅助
 * ---------------------------------------------------------
 * 背景：官方镜像域名有访问码门槛，且重新发布后旧通行 cookie 会失效。
 * 作用：
 *   1. 页面 URL 带有 sharecode 时记入 localStorage（持久）；
 *   2. 点击任何站内链接时自动补上访问码，避免中途被门槛页拦住。
 * 域名/访问码均运行时推导，不写死具体值，平台轮换后无需改本文件。
 * 在 GitHub Pages / 本地等其他环境自动不生效。
 */
(function () {
  'use strict';
  /* 只在 WorkBuddy 发布域名内生效；换域名后无需同步修改。 */
  if (!/\.app\.workbuddy\.host$/.test(location.hostname)) return;

  var cfg = window.WB_GUIDES_PUBLIC_CONFIG;
  /* 兜底码优先取 config.js 运行时解析结果；首页未引入 config.js 时留空。 */
  var fallback = (cfg && cfg.shareCode) || '';

  var m = location.search.match(/[?&]sharecode=([^&]+)/);
  if (m) {
    try { localStorage.setItem('wbShareCode', decodeURIComponent(m[1])); } catch (e) { }
  }
  function currentCode() {
    if (m) return decodeURIComponent(m[1]);
    try { return localStorage.getItem('wbShareCode') || fallback; } catch (e) { return fallback; }
  }
  function withCode(raw) {
    var u;
    try { u = new URL(raw, location.href); } catch (e) { return null; }
    if (u.origin !== location.origin) return null;   /* 只给站内链接补码 */
    if (u.searchParams.has('sharecode')) return null;
    var code = currentCode();
    if (!code) return null;                          /* 取不到码就不补，避免补错码 */
    u.searchParams.set('sharecode', code);
    return u.pathname + u.search + u.hash;
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var fixed = withCode(a.getAttribute('href'));
    if (fixed) {
      e.preventDefault();
      location.assign(fixed);
    }
  }, true);
})();
