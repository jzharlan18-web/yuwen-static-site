/* 云服务公开配置（不含任何密钥；publishableKey 本身无权限，来源见 .workbuddy 应用配置）。
 * endpoint 变更时更新此处；Origin 校验由服务端按发布域名强制执行。
 */
window.WB_GUIDES_PUBLIC_CONFIG = {
  endpoint: "https://yuwen-feedback-97434.app.workbuddy.host",
  oauthRelayBaseUrl: "https://www.workbuddy.cn/v2/as/genie-baas/oauth",
  publishableKey: "wbpk_atM99Kq7epHBLegJgk20bg_5GxYUMhPSXwnRm1wLKW6GoA0rRVQdP0T",
  /* 官方留言页（镜像站）：云端按域名白名单拦截 GitHub/Netlify 域名的提交，
   * 非官方域名上的留言区与管理页会引导跳转到此处。shareCode 为站点访问码（非密钥）。 */
  officialOrigin: "https://yuwen-feedback-97434.app.workbuddy.host",
  shareCode: "2HRXKFZDMP"
};
