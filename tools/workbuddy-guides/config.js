/* 云服务公开配置（不含任何密钥；publishableKey 本身无权限，来源见 .workbuddy 应用配置）。
 * 域名与访问码改为运行时推导：平台重新发布后域名/分享码轮换，无需再改本文件。
 * Origin 校验由服务端按发布域名强制执行。
 */
(function () {
  'use strict';
  /* 仅在非镜像环境（GitHub Pages 等）用作留言页跳转目标与云服务默认端点。
   * 镜像站内一律以当前 location.origin 为准，本值不参与站内判定。 */
  var CANONICAL_ORIGIN = 'https://rgjazx.app.workbuddy.host';
  /* 最后已知访问码，仅作兜底；URL 带 ?sharecode= 时会被覆盖并写入 localStorage。 */
  var FALLBACK_CODE = '2HRXKFZDMP';

  var isMirror = /\.app\.workbuddy\.host$/.test(location.hostname);
  var code = FALLBACK_CODE;
  try {
    var m = location.search.match(/[?&]sharecode=([^&]+)/);
    if (m) {
      code = decodeURIComponent(m[1]);
      localStorage.setItem('wbShareCode', code);
    } else {
      code = localStorage.getItem('wbShareCode') || FALLBACK_CODE;
    }
  } catch (e) { /* 隐私模式禁用 localStorage 时退回兜底值 */ }

  window.WB_GUIDES_PUBLIC_CONFIG = {
    endpoint: isMirror ? location.origin : CANONICAL_ORIGIN,
    oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
    publishableKey: 'wbpk_atM99Kq7epHBLegJgk20bg_5GxYUMhPSXwnRm1wLKW6GoA0rRVQdP0T',
    /* 镜像站内等于当前域名 → 留言表单正常显示；其他环境指向官方页供引导跳转。 */
    officialOrigin: isMirror ? location.origin : CANONICAL_ORIGIN,
    isMirror: isMirror,
    shareCode: code
  };
})();
