/* 留言反馈区（说明页共用）
 * 免注册留言：anon 仅插入 guide_messages；图片转 base64 存 JSONB（≤3 张、单张 ≤5MB，服务端校验）。
 * 未精选的留言不回读——提交成功只提示「已收到，默认不公开」。
 * 云端配置：publicConfig 由 config.js 提供（window.WB_GUIDES_PUBLIC_CONFIG）。
 */
(function () {
  'use strict';

  var MAX_IMAGES = 3;
  var MAX_SIZE = 5 * 1024 * 1024;
  var ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

  var root = document.querySelector('[data-guide-feedback]');
  if (!root) return;

  var lesson = root.getAttribute('data-lesson') || document.title;
  var form = root.querySelector('form');
  var text = root.querySelector('textarea[name="message"]');
  var input = root.querySelector('input[name="images"]');
  var list = root.querySelector('.wb-feedback-files');
  var status = root.querySelector('.wb-feedback-status');
  var submit = root.querySelector('button[type="submit"]');
  var images = [];

  var config = window.WB_GUIDES_PUBLIC_CONFIG;
  var cloud = null;
  if (config && window.WorkBuddyCloud) {
    cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
      endpoint: config.endpoint,
      oauthRelayBaseUrl: config.oauthRelayBaseUrl,
      publishableKey: config.publishableKey,
    });
  }

  /* 非官方域名（GitHub/Netlify 镜像）：云端按域名白名单拦截提交，
   * 此处直接把留言区替换为「前往官方留言页」引导，不做注定失败的请求。 */
  var officialOrigin = config && config.officialOrigin;
  var shareCode = config && config.shareCode;
  var isLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(location.origin);
  if (officialOrigin && shareCode && !isLocal && location.origin !== officialOrigin) {
    /* GitHub Pages 部署在 /yuwen-static-site/ 子路径下，镜像站为根路径，需剥去该前缀 */
    var inSitePath = location.pathname.replace(/^\/yuwen-static-site(?=\/)/, '');
    form.innerHTML = '';
    var tip = document.createElement('p');
    tip.className = 'wb-feedback-jump-tip';
    tip.textContent = '留言在官方留言页提交（免注册）。点击下方按钮前往，留言后可直接关闭页面。';
    var jump = document.createElement('a');
    jump.className = 'wb-feedback-jump-btn';
    jump.href = officialOrigin + inSitePath + '?sharecode=' + encodeURIComponent(shareCode);
    jump.textContent = '前往留言页 →';
    form.appendChild(tip);
    form.appendChild(jump);
    return;
  }

  function setStatus(msg, kind) {
    status.textContent = msg || '';
    status.className = 'wb-feedback-status' + (kind ? ' is-' + kind : '');
  }

  function fileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(new Error('read-failed')); };
      reader.readAsDataURL(file);
    });
  }

  function renderList() {
    list.textContent = '';
    images.forEach(function (file, i) {
      var item = document.createElement('span');
      item.className = 'wb-feedback-file';
      item.textContent = file.name + '（' + Math.max(1, Math.round(file.size / 1024)) + ' KB）';
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '移除';
      remove.setAttribute('aria-label', '移除图片 ' + file.name);
      remove.addEventListener('click', function () {
        images.splice(i, 1);
        renderList();
      });
      item.appendChild(remove);
      list.appendChild(item);
    });
  }

  input.addEventListener('change', function () {
    var tooBig = [];
    var wrongType = [];
    Array.prototype.forEach.call(input.files, function (file) {
      if (ACCEPTED.indexOf(file.type) === -1) { wrongType.push(file.name); return; }
      if (file.size > MAX_SIZE) { tooBig.push(file.name); return; }
      if (images.length < MAX_IMAGES) images.push(file);
    });
    input.value = '';
    renderList();
    if (wrongType.length) setStatus('仅支持 JPG / PNG / WebP：' + wrongType.join('、'), 'error');
    else if (tooBig.length) setStatus('单张图片不超过 5MB：' + tooBig.join('、'), 'error');
    else if (images.length >= MAX_IMAGES) setStatus('每条留言最多附 ' + MAX_IMAGES + ' 张图片。', 'info');
    else setStatus('');
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (submit.disabled) return;

    var message = (text.value || '').trim();
    if (!message) {
      setStatus('请先填写留言内容。', 'error');
      text.focus();
      return;
    }
    if (!cloud) {
      setStatus('反馈服务尚未接入，暂时无法提交；请稍后再试。', 'error');
      return;
    }

    submit.disabled = true;
    setStatus('正在提交…', 'info');

    var imagePayload = [];
    var chain = Promise.resolve();
    images.forEach(function (file) {
      chain = chain.then(function () { return fileToDataUrl(file); })
        .then(function (dataUrl) { imagePayload.push(dataUrl); });
    });

    chain
      .then(function () {
        return cloud.database.from('guide_messages').insert({
          lesson: lesson,
          message: message,
          images: imagePayload,
        });
      })
      .then(function (_ref) {
        var error = _ref.error;
        if (error) throw error;
        text.value = '';
        images = [];
        renderList();
        setStatus('留言已收到，默认不公开；感谢反馈。', 'ok');
      })
      .catch(function (err) {
        console.error('feedback submit failed:', err && err.message ? err.message : err);
        setStatus('提交失败，请检查网络后重试；已填内容保留。', 'error');
      })
      .finally(function () { submit.disabled = false; });
  });
})();
