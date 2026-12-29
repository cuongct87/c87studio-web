/* Trang C87 Travel: ảnh hiện dần khi cuộn tới, tuyến đi vẽ dọc bản đồ theo tay cuộn. */
(function () {
  'use strict';

  const view = document.getElementById('view-travel');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (!view || calm.matches || !('IntersectionObserver' in window)) return; // để nguyên: ảnh hiện sẵn, tuyến vẽ sẵn

  // Ảnh "đặt xuống trang" một lần, khi đã lộ ra một phần.
  const waiting = view.querySelectorAll('.tv-anh');
  const io = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    io.unobserve(target);
    target.classList.remove('tv-cho');
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  waiting.forEach((el) => { el.classList.add('tv-cho'); io.observe(el); });

  const book = view.querySelector('.tv-so');
  const reveal = view.querySelector('.tv-tuyen-mo');
  const dot = view.querySelector('.tv-cham');
  const length = reveal.getTotalLength();
  reveal.style.strokeDasharray = `${length} ${length}`;
  let queued = false;

  function draw() {
    queued = false;
    if (!book.offsetParent && !book.getClientRects().length) return; // đang ở trang khác
    const box = book.getBoundingClientRect();
    const screen = window.innerHeight;
    const p = Math.min(1, Math.max(0.04, (screen * 0.62 - box.top) / (box.height - screen * 0.38)));
    const at = reveal.getPointAtLength(length * p);
    reveal.style.strokeDashoffset = length * (1 - p);
    dot.setAttribute('cx', at.x);
    dot.setAttribute('cy', at.y);
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  window.addEventListener('scroll', ask, { passive: true });
  new ResizeObserver(ask).observe(book); // gọi cả lúc trang vừa được mở
  calm.addEventListener('change', () => {
    waiting.forEach((el) => el.classList.remove('tv-cho'));
    reveal.style.strokeDashoffset = 0;
  });
})();
