// Chuyển tiếng Việt / tiếng Anh cho web C87 Studio — tự viết, không dùng thư viện ngoài.
// Lần đầu theo ngôn ngữ trình duyệt; sau đó nhớ lựa chọn của người xem (localStorage).
(function () {
  var KEY = 'c87-lang';
  var root = document.documentElement;

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function save(v) {
    try { localStorage.setItem(KEY, v); } catch (e) { /* trình duyệt chặn lưu: vẫn đổi được trong trang */ }
  }
  function fromHash() {
    var h = (location.hash || '').toLowerCase();
    return h === '#en' ? 'en' : h === '#vi' ? 'vi' : null;
  }
  function fromBrowser() {
    var l = (navigator.languages && navigator.languages[0]) || navigator.language || 'vi';
    return /^vi/i.test(l) ? 'vi' : 'en';
  }

  var lang = fromHash() || saved() || fromBrowser();
  if (lang !== 'en') lang = 'vi';
  root.setAttribute('data-ui', lang);
  root.setAttribute('lang', lang);

  function swapAttr(el, name, to) {
    var vi = 'data-' + name + '-vi', en = 'data-' + name + '-en';
    if (!el.hasAttribute(en)) return;
    if (!el.hasAttribute(vi)) el.setAttribute(vi, el.getAttribute(name === 'title' || name === 'sub' ? 'data-' + name : name) || '');
    var val = el.getAttribute(to === 'en' ? en : vi);
    if (name === 'title' || name === 'sub') el.setAttribute('data-' + name, val);
    else el.setAttribute(name, val);
  }

  function apply(to) {
    lang = to;
    root.setAttribute('data-ui', to);
    root.setAttribute('lang', to);
    Array.prototype.forEach.call(document.querySelectorAll('[data-en]'), function (el) {
      if (!el.hasAttribute('data-vi')) el.setAttribute('data-vi', el.innerHTML);
      el.innerHTML = el.getAttribute(to === 'en' ? 'data-en' : 'data-vi');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-alt-en]'), function (el) { swapAttr(el, 'alt', to); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-aria-label-en]'), function (el) { swapAttr(el, 'aria-label', to); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-title-en]'), function (el) { swapAttr(el, 'title', to); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-sub-en]'), function (el) { swapAttr(el, 'sub', to); });
    var t = document.querySelector('meta[name="title-en"]');
    if (t) {
      if (!root.hasAttribute('data-title-vi')) root.setAttribute('data-title-vi', document.title);
      document.title = to === 'en' ? t.getAttribute('content') : root.getAttribute('data-title-vi');
    }
    Array.prototype.forEach.call(document.querySelectorAll('.lang-switch button'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-set') === to));
    });
    // Dải ảnh C87 Travel đọc lại chú thích theo ngôn ngữ mới.
    window.dispatchEvent(new Event('resize'));
  }

  function addSwitch() {
    var nav = document.querySelector('header.top nav');
    if (!nav || nav.querySelector('.lang-switch')) return;
    var box = document.createElement('span');
    box.className = 'lang-switch';
    box.innerHTML = '<button type="button" data-set="vi" aria-label="Tiếng Việt">VI</button><span aria-hidden="true">|</span><button type="button" data-set="en" aria-label="English">EN</button>';
    nav.appendChild(box);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var to = b.getAttribute('data-set');
      save(to);
      apply(to);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    addSwitch();
    apply(lang);
  });
  // Bấm liên kết "#en" / "#vi" trong trang thì đổi ngôn ngữ.
  window.addEventListener('hashchange', function () {
    var h = fromHash();
    if (h && h !== lang) { save(h); apply(h); }
  });
})();
