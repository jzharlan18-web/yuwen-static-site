/* 镜像站访问码（sharecode）通行辅助
 * ---------------------------------------------------------
 * 背景：官方镜像域名有访问码门槛，且重新发布后旧通行 cookie 会失效。
 * 作用：
 *   1. 页面 URL 带有 sharecode 时记入 localStorage（持久）；
 *   2. 点击任何站内链接时自动补上访问码，避免中途被门槛页拦住。
 * 在 GitHub Pages / 本地等其他环境自动不生效。
 */
(function () {
  'use strict';
  var OFFICIAL = 'https://yuwen-feedback-97434.app.workbuddy.host';
  var FALLBACK_CODE = '2HRXKFZDMP';
  if (location.origin !== OFFICIAL) return;

  var m = location.search.match(/[?&]sharecode=([^&]+)/);
  if (m) {
    try { localStorage.setItem('wbShareCode', decodeURIComponent(m[1])); } catch (e) { }
  }
  function currentCode() {
    if (m) return decodeURIComponent(m[1]);
    try { return localStorage.getItem('wbShareCode') || FALLBACK_CODE; } catch (e) { return FALLBACK_CODE; }
  }
  function withCode(raw) {
    var u;
    try { u = new URL(raw, location.href); } catch (e) { return null; }
    if (u.origin !== OFFICIAL) return null;
    if (u.searchParams.has('sharecode')) return null;
    u.searchParams.set('sharecode', currentCode());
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
