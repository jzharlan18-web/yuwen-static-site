/* 留言反馈区（说明页共用）
 * 首版：免注册留言，界面文案「留言已收到，默认不公开」。
 * 提交目标由页面 data-endpoint 指定；未配置时进入演示态，
 * 提交被拦截并提示「反馈服务未接入」，不会显示虚假成功。
 * 建议限制：JPG/PNG/WebP，每条最多 3 张，单张 ≤5MB（最终由服务端校验）。
 */
(function () {
  'use strict';

  var MAX_IMAGES = 3;
  var MAX_SIZE = 5 * 1024 * 1024;
  var ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

  var root = document.querySelector('[data-guide-feedback]');
  if (!root) return;

  var endpoint = root.getAttribute('data-endpoint');
  var lesson = root.getAttribute('data-lesson') || document.title;
  var form = root.querySelector('form');
  var text = root.querySelector('textarea[name="message"]');
  var input = root.querySelector('input[name="images"]');
  var list = root.querySelector('.wb-feedback-files');
  var status = root.querySelector('.wb-feedback-status');
  var submit = root.querySelector('button[type="submit"]');
  var images = [];

  function setStatus(msg, kind) {
    status.textContent = msg || '';
    status.className = 'wb-feedback-status' + (kind ? ' is-' + kind : '');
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
    if (!endpoint) {
      setStatus('反馈服务尚未接入，暂时无法提交；请稍后再试。', 'error');
      return;
    }

    submit.disabled = true;
    setStatus('正在提交…', 'info');

    var data = new FormData();
    data.append('lesson', lesson);
    data.append('message', message);
    images.forEach(function (file) { data.append('images', file); });

    fetch(endpoint, { method: 'POST', body: data })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        text.value = '';
        images = [];
        renderList();
        setStatus('留言已收到，默认不公开；感谢反馈。', 'ok');
      })
      .catch(function () {
        setStatus('提交失败，请检查网络后重试；已填内容保留。', 'error');
      })
      .finally(function () { submit.disabled = false; });
  });
})();
