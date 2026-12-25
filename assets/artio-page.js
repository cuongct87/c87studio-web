/* Trang Artio: đọc data/artio.json rồi tự vẽ. Cách sửa nội dung: data/HUONG-DAN.md */
(function () {
  'use strict';

  const DATA_URL = 'data/artio.json';
  const TILE_TEXT = 'absolute inset-x-0 bottom-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/25 to-transparent p-5 text-white';

  // Độ rộng (trên 12 cột) và tỷ lệ của từng ô theo cặp; hết danh sách thì lặp lại từ đầu.
  const LAYOUT = {
    'lam-dep': { grid: 'grid gap-6 lg:grid-cols-12', o: [['lg:col-span-7', 'aspect-[4/3]'], ['lg:col-span-5', 'aspect-[4/3] min-h-[300px]']] },
    'chinh-anh': {
      grid: 'grid gap-6 luoi-ngang-doc',
      o: [['', 'aspect-[4/3]'], ['', 'aspect-[9/16]']]
    },
    'thiet-ke': { grid: 'grid gap-6 lg:grid-cols-12', o: [['lg:col-span-12', 'aspect-[4/3]']] }
  };

  const view = { data: null, lang: 'en', openModal: null, tone: {}, slider: {}, screen: 0 };
  const $ = (id) => document.getElementById(id);
  const t = (o) => (o && (o[view.lang] || o.vi || o.en)) || '';
  // Ảnh, màu nền hoặc cả bộ ảnh: ghi thẳng thì dùng cho cả hai ngôn ngữ, ghi { vi, en } thì lấy theo ngôn ngữ đang xem.
  const pick = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? t(v) : v);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const label = (key) => t((view.data.chu_chung || {})[key]);

  /* ---------- Khung ảnh ---------- */

  function frameHtml(cls) {
    return `<span class="khung ${cls || ''}"><img class="khung-img" alt="" decoding="async" draggable="false" /><span class="khung-chu">${esc(label('dang_cap_nhat'))}</span></span>`;
  }

  // Tải chậm: ảnh chỉ bắt đầu tải khi khung còn cách màn hình 300px.
  // (loading="lazy" của trình duyệt tải trước quá xa, gần như tải cả trang.)
  const loaders = new WeakMap();
  const nearby = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    nearby.unobserve(target);
    target.dataset.daToi = '1';
    loaders.get(target)();
  }), { rootMargin: '300px 0px' });

  // Đổi ảnh trong khung. Không có ảnh hoặc tải lỗi thì hiện ô "Ảnh đang cập nhật".
  function setImage(frame, value, alt, onChange) {
    const src = pick(value);
    const img = frame.querySelector('img');
    const mark = (ok) => {
      frame.classList.toggle('co-anh', ok);
      frame.classList.toggle('thieu-anh', !ok);
      if (onChange) onChange(ok);
    };
    img.onload = () => mark(true);
    img.onerror = () => {
      console.warn(`[Artio] Chưa có ảnh: ${src}`);
      mark(false);
    };
    img.alt = alt;
    if (!src) {
      nearby.unobserve(frame);
      img.removeAttribute('src');
      mark(false);
    } else if (frame.dataset.daToi) {
      img.src = src;
    } else {
      loaders.set(frame, () => { img.src = src; });
      nearby.observe(frame);
    }
  }

  const hasImage = (frame) => frame.classList.contains('co-anh');
  const preload = (list) => list.map(pick).filter(Boolean).forEach((src) => { new Image().src = src; });

  function zoom(title, src, alt, cls) {
    view.openModal(title, `<img src="${esc(pick(src))}" alt="${esc(alt)}" class="${cls}" />`);
  }

  /* ---------- Công cụ ---------- */

  // Có ô "truoc" (kể cả còn để trống) hoặc có tông ảnh thì là thanh kéo so sánh.
  const isCompare = (tool) => 'truoc' in (tool.anh || {}) || Boolean((tool.tong || []).length);

  const stripHtml = (tool) => `
    <span class="dai-chu">
      <span class="font-display text-[15px] font-bold sm:text-base">${esc(t(tool.ten))}</span>
      <span class="text-xs text-white/80">${esc(t(tool.mo_ta))}</span>
    </span>`;

  // Số ô lẻ (từ 3 trở lên): 3 ô cuối chia đều một hàng để không hở chỗ trống.
  function cellLayout(groupId, i, total) {
    const cells = (LAYOUT[groupId] || LAYOUT['thiet-ke']).o;
    const [span, ratio] = cells[i % cells.length];
    if (total % 2 === 0) return [span, ratio];
    if (total === 1) return ['col-span-full', ratio];
    if (i < total - 3) return [span, ratio];
    // Nhóm này xếp cặp ảnh ngang + ảnh dọc: ô lẻ cuối trải hết hàng.
    if (groupId === 'chinh-anh') return i === total - 1 ? ['col-span-full', 'aspect-[4/3]'] : [span, ratio];
    return ['lg:col-span-4', 'aspect-[4/3]'];
  }

  function tileHtml(tool, i, total) {
    const [span, ratio] = cellLayout(tool.nhom, i, total);
    if (tool.kieu === 'quang-cao') {
      return `
        <button type="button" data-cong-cu="${esc(tool.id)}" class="o-quang-cao text-left ${span}">
          <span class="block w-full ${ratio}"></span>
          ${frameHtml()}
          ${stripHtml(tool)}
        </button>`;
    }
    const tag = t(tool.nhan);
    return `
      <button type="button" data-cong-cu="${esc(tool.id)}" class="visual-tile group rounded-2xl text-left ${span}">
        <span class="block w-full ${ratio}"></span>
        ${frameHtml()}
        <span class="block ${TILE_TEXT}">
          ${tag ? `<span class="mb-0.5 block text-[10px] font-bold uppercase tracking-[0.2em] text-fuchsia-200">${esc(tag)}</span>` : ''}
          <span class="block font-display text-xl font-bold">${esc(t(tool.ten))}</span>
          <span class="mt-1 block text-xs text-white/85">${esc(t(tool.mo_ta))}</span>
        </span>
      </button>`;
  }

  function compareHtml(tool, i, total) {
    const [span, ratio] = cellLayout(tool.nhom, i, total);
    const badge = 'pointer-events-none absolute top-4 z-10 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider';
    const tones = (tool.tong || []).map((tone, k) => `
      <button type="button" data-tong="${k}"><span class="h-2.5 w-2.5 rounded-full" style="background:${esc(tone.mau || '#d4d4d8')}"></span><span>${esc(t(tone.ten))}</span></button>`).join('');
    const name = tones ? `
          <div class="pointer-events-none absolute bottom-3 left-4 z-10">
            <span class="rounded-full bg-zinc-950/65 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">${esc(t(tool.ten))}</span>
          </div>` : stripHtml(tool);
    return `
      <div data-cong-cu="${esc(tool.id)}" class="space-y-3 ${span}">
        <div class="ba-stage w-full overflow-hidden rounded-2xl ${tones ? 'aspect-[16/11]' : `${ratio} bong-mem`}">
          ${frameHtml('khung-sau')}
          <div class="ba-before ba-chi-khi-co">${frameHtml('khung-truoc')}</div>
          <div class="ba-line ba-chi-khi-co"></div>
          <div class="ba-knob ba-chi-khi-co"><i data-lucide="move-horizontal" class="h-4 w-4"></i></div>
          <input type="range" min="5" max="95" value="50" aria-label="${esc(label('keo_so_sanh'))}: ${esc(t(tool.ten))}" class="ba-input ba-chi-khi-co" />
          <span class="${badge} left-4 bg-zinc-950/70 text-white ba-chi-khi-co">${esc(sideName(tool, 'truoc'))}</span>
          <span class="${badge} right-4 bg-white/95 text-zinc-950 ba-chi-khi-co">${esc(sideName(tool, 'sau'))}</span>
          ${name}
        </div>
        ${tones ? '' : `<div class="chu-duoi">${captionHtml(tool)}</div>`}
        ${tones ? `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5 whitespace-nowrap"><span class="w-full text-xs font-bold uppercase tracking-wider text-zinc-400 sm:w-auto">${esc(label('tong_anh'))}</span>${tones}</div>
          <span class="text-[11px] text-zinc-400">${esc(t(tool.mo_ta))}</span>
        </div>` : ''}
      </div>`;
  }

  // Tên hai bên thanh kéo: lấy tên riêng của công cụ, không có thì dùng Trước / Sau.
  const sideName = (tool, side) => t(tool[`nhan_${side}`]) || label(side);

  const captionHtml = (tool) => `
    <span class="mt-4 block">
      <span class="block font-display text-xl font-bold text-zinc-950">${esc(t(tool.ten))}</span>
      <span class="mt-1 block text-[13px] leading-relaxed text-zinc-500">${esc(t(tool.mo_ta))}</span>
    </span>`;

  // Thiệp và poster xếp chồng so le. Vị trí từng tấm nằm trong artio-page.css (.xep-lop).
  function scatterHtml(tool, i, total) {
    const [span] = cellLayout(tool.nhom, i, total);
    const items = (pick(tool.bo_anh) || []).slice(0, 4).map((x, k) => `
      <button type="button" data-anh="${k}" aria-label="${esc(label('phong_to'))}: ${esc(t(x.ten))}">${frameHtml()}</button>`).join('');
    return `<div data-cong-cu="${esc(tool.id)}" class="${span}"><div class="xep-lop">${items}</div>${captionHtml(tool)}</div>`;
  }

  function bindScatter(el, tool) {
    const items = pick(tool.bo_anh) || [];
    el.querySelectorAll('[data-anh]').forEach((b, k) => {
      const item = items[k];
      const frame = b.firstElementChild;
      setImage(frame, item.anh, t(item.ten));
      b.addEventListener('click', () => {
        if (hasImage(frame)) zoom(t(item.ten), item.anh, t(item.ten), 'mx-auto max-h-[74vh] rounded-lg');
      });
    });
  }

  // Khung ảnh: thẻ tối, ba khung xòe như quân bài. Bấm cả thẻ hoặc nút đều mở bộ sưu tập vuốt ngang.
  function galleryHtml(tool, i, total) {
    const [span] = cellLayout(tool.nhom, i, total);
    return `
      <div data-cong-cu="${esc(tool.id)}" class="the-khung ${span}">
        <div class="tk-chu">
          <span class="tk-nhan">${esc(t(tool.nhan))}</span>
          <h3>${esc(t(tool.ten))}</h3>
          <p>${esc(t(tool.mo_ta))}</p>
          <button type="button" class="tk-nut" aria-haspopup="dialog">${esc(t(tool.nut))} <span aria-hidden="true">›</span></button>
        </div>
        <div class="tk-xoe">${(pick(tool.xoe) || []).slice(0, 3).map(() => `<span class="tk-la">${frameHtml()}</span>`).join('')}</div>
      </div>`;
  }

  function bindGallery(el, tool) {
    const items = pick(tool.bo_anh) || [];
    const fan = (pick(tool.xoe) || []).map(pick);
    el.querySelectorAll('.tk-la .khung').forEach((frame, k) => {
      const item = items.find((x) => pick(x.anh) === fan[k]);
      setImage(frame, fan[k], item ? t(item.ten) : '');
    });
    el.addEventListener('click', () => { if (items.length) openGallery(tool, items); });
  }

  function openGallery(tool, items) {
    const arrow = 'inline-flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-950 transition hover:bg-zinc-950 hover:text-white disabled:opacity-30 disabled:hover:bg-zinc-100 disabled:hover:text-zinc-950';
    view.openModal(t(tool.ten), `
      <div class="bo-anh" tabindex="0">${items.map((x) => `
        <figure><img src="${esc(pick(x.anh))}" alt="${esc(t(x.ten))}" draggable="false" /><figcaption>${esc(t(x.ten))}</figcaption></figure>`).join('')}
      </div>
      <div class="mt-3 flex items-center justify-center gap-4">
        <button type="button" data-lui class="${arrow}" aria-label="${esc(label('anh_truoc_do'))}"><i data-lucide="arrow-left" class="h-4 w-4"></i></button>
        <span class="min-w-[44px] text-center text-xs font-semibold text-zinc-500" data-dem aria-live="polite"></span>
        <button type="button" data-toi class="${arrow}" aria-label="${esc(label('anh_tiep'))}"><i data-lucide="arrow-right" class="h-4 w-4"></i></button>
      </div>`);
    const track = document.querySelector('.bo-anh');
    const count = document.querySelector('[data-dem]');
    const back = document.querySelector('[data-lui]');
    const next = document.querySelector('[data-toi]');
    const at = () => Math.round(track.scrollLeft / track.clientWidth);
    const update = () => {
      count.textContent = `${at() + 1} / ${items.length}`;
      back.disabled = at() === 0;
      next.disabled = at() === items.length - 1;
    };
    const step = (d) => track.scrollTo({ left: (at() + d) * track.clientWidth, behavior: 'smooth' });
    back.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    track.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      step(e.key === 'ArrowRight' ? 1 : -1);
    });
    track.addEventListener('scroll', update, { passive: true });
    track.focus({ preventScroll: true });
    update();
  }

  // Ảnh nền sáng để trọn tấm, chữ nằm phía trên, cả ô cùng màu với nền ảnh.
  function brightHtml(tool, i, total) {
    const [span] = cellLayout(tool.nhom, i, total);
    return `
      <button type="button" data-cong-cu="${esc(tool.id)}" class="o-nen-sang text-left ${span}" style="background:${esc(pick(tool.nen) || '#f6f3ec')}">
        <span class="block p-5 pb-3 sm:p-6 sm:pb-3">
          <span class="block text-[11px] font-bold uppercase tracking-[0.18em] text-[#a8543f]">${esc(t(tool.nhan))}</span>
          <span class="mt-1 block font-display text-xl font-bold text-zinc-950 sm:text-2xl">${esc(t(tool.ten))}</span>
          <span class="mt-1 block text-[13px] leading-relaxed text-zinc-600">${esc(t(tool.mo_ta))}</span>
        </span>
        <span class="o-nen-sang-anh">${frameHtml()}</span>
      </button>`;
  }

  // Banner quảng cáo dựng bằng HTML/CSS: chữ lấy từ JSON nên đổi VI/EN được và luôn nét.
  function bannerHtml(tool) {
    const icon = (name, spot) => `<span class="bn-icon ${spot}" aria-hidden="true"><i data-lucide="${name}"></i></span>`;
    return `
      <div data-cong-cu="${esc(tool.id)}" class="bn ${tool.dao_chieu ? 'bn-dao' : ''} col-span-full">
        <div class="bn-chu">
          <span class="bn-nhan">${esc(t(tool.ten))}</span>
          <h3>${t(tool.tieu_de).map((line) => `<span>${esc(line)}</span>`).join('')}</h3>
          <p>${esc(t(tool.mo_ta))}</p>
        </div>
        <div class="bn-san">
          <div class="bn-may"><div class="bn-man">${frameHtml()}</div></div>
          ${(tool.bieu_tuong || ['palette', 'sparkles', 'droplet']).map((name, k) => icon(name, `bn-i${k + 1}`)).join('')}
          <div class="bn-mau">${tool.lua_chon.map((x, k) => `
            <button type="button" data-mau="${k}"><span class="bn-anh">${frameHtml()}</span><span class="bn-ten"><i style="background:${esc(x.mau)}"></i>${esc(t(x.ten))}</span></button>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function bindBanner(el, tool) {
    const big = el.querySelector('.bn-man .khung');
    const buttons = [...el.querySelectorAll('[data-mau]')];
    const alt = (x) => `${t(tool.alt)} ${t(x.ten).toLowerCase()}`;
    const show = (k) => {
      view.tone[tool.id] = k;
      setImage(big, tool.lua_chon[k].anh, alt(tool.lua_chon[k]));
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === k));
    };
    buttons.forEach((b, k) => {
      setImage(b.querySelector('.khung'), tool.lua_chon[k].anh, '');
      b.addEventListener('click', () => show(k));
    });
    show(view.tone[tool.id] || 0);
  }

  const KINDS = {
    banner: [bannerHtml, bindBanner],
    'nen-sang': [brightHtml, (el, tool) => bindTile(el, tool)],
    'so-sanh': [compareHtml, (el, tool) => bindCompare(el, tool)],
    'xep-lop': [scatterHtml, bindScatter],
    'bo-suu-tap': [galleryHtml, bindGallery],
    o: [tileHtml, (el, tool) => bindTile(el, tool)]
  };
  const kindOf = (tool) => (isCompare(tool) ? KINDS['so-sanh'] : KINDS[tool.kieu] || KINDS.o);

  function bindTile(el, tool) {
    const frame = el.querySelector('.khung');
    const src = (tool.anh || {}).sau;
    setImage(frame, src, t(tool.alt));
    el.addEventListener('click', () => {
      if (hasImage(frame)) zoom(t(tool.ten), src, t(tool.alt), 'w-full max-h-[72vh] rounded-2xl object-contain bg-zinc-50');
    });
  }

  function bindCompare(el, tool) {
    const stage = el.querySelector('.ba-stage');
    const before = el.querySelector('.khung-truoc');
    const after = el.querySelector('.khung-sau');
    const tones = tool.tong || [];
    const buttons = [...el.querySelectorAll('[data-tong]')];
    const images = { truoc: pick((tool.anh || {}).truoc), sau: pick((tool.anh || {}).sau) };
    if (images.sau && images.sau === images.truoc) images.sau = ''; // không dùng một ảnh cho cả hai bên
    const refresh = () => stage.classList.toggle('thieu-ca-hai',
      before.classList.contains('thieu-anh') && after.classList.contains('thieu-anh'));
    let preloaded = false;

    const showTone = (k) => {
      view.tone[tool.id] = k;
      const tone = tones[k];
      const name = tone ? ` (${t(tone.ten)})` : '';
      setImage(after, tone ? tone.anh : images.sau, `${t(tool.alt)} — ${sideName(tool, 'sau')}${name}`, (ok) => {
        refresh();
        if (ok && !preloaded) {
          preloaded = true;
          preload(tones.filter((x) => x !== tone).map((x) => x.anh));
        }
      });
      buttons.forEach((b, i) => {
        const on = i === k;
        b.setAttribute('aria-pressed', on);
        b.className = `tone-btn flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
          on ? 'border-zinc-950 bg-zinc-950 text-white' : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-950'
        }`;
      });
    };

    setImage(before, images.truoc, `${t(tool.alt)} — ${sideName(tool, 'truoc')}`, refresh);
    buttons.forEach((b, i) => b.addEventListener('click', () => showTone(i)));
    showTone(view.tone[tool.id] || 0);
    bindSlider(stage, tool.id, tool.vi_tri);
  }

  function bindSlider(stage, id, first = 50) {
    const input = stage.querySelector('.ba-input');
    const clip = stage.querySelector('.ba-before');
    const line = stage.querySelector('.ba-line');
    const knob = stage.querySelector('.ba-knob');
    let start = null; // điểm chạm đầu; null = không kéo
    let sliding = false;

    const show = (value) => {
      input.value = value;
      const p = Number(input.value);
      view.slider[id] = p;
      clip.style.clipPath = `inset(0 ${100 - p}% 0 0)`;
      line.style.left = `${p}%`;
      knob.style.left = `${p}%`;
    };
    const follow = (e) => {
      const r = stage.getBoundingClientRect();
      show(((e.clientX - r.left) / r.width) * 100);
    };

    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !e.isPrimary || stage.classList.contains('thieu-ca-hai')) return;
      start = { x: e.clientX, y: e.clientY };
      sliding = e.pointerType === 'mouse';
      stage.setPointerCapture(e.pointerId);
      if (sliding) follow(e);
    });
    stage.addEventListener('pointermove', (e) => {
      if (!start || !e.isPrimary) return;
      // Ngón tay: chỉ nhận khi kéo ngang rõ, để vuốt dọc cuộn trang không làm nhảy thanh.
      const dx = Math.abs(e.clientX - start.x);
      if (!sliding && dx > 5 && dx > Math.abs(e.clientY - start.y)) sliding = true;
      if (sliding) follow(e);
    });
    stage.addEventListener('pointerup', (e) => {
      if (!start || !e.isPrimary) return;
      const tapped = Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6;
      if (sliding || tapped) follow(e);
      start = null;
    });
    stage.addEventListener('pointercancel', () => { start = null; });
    input.addEventListener('input', () => show(input.value));
    show(view.slider[id] === undefined ? first : view.slider[id]);
  }

  /* ---------- Các phần của trang ---------- */

  function renderHero() {
    const hero = view.data.dau_trang || {};
    $('artio-hero-tag').textContent = t(hero.nhan);
    $('artio-hero-heading').textContent = t(hero.ten);
    $('artio-hero-desc').textContent = t(hero.mo_ta);
    [['artio-hero-img', 'khung-dau-trang'], ['artio-hero-img-nho', 'khung-dau-trang-nho']].forEach(([id, cls]) => {
      $(id).innerHTML = frameHtml(cls);
      setImage($(id).firstElementChild, hero.anh, t(hero.alt));
    });
  }

  function renderGroups() {
    const groups = view.data.nhom || [];
    const tools = view.data.cong_cu || [];
    tools.filter((x) => !groups.some((g) => g.id === x.nhom))
      .forEach((x) => console.warn(`[Artio] Công cụ "${x.id}" có nhóm lạ "${x.nhom}" nên không hiện.`));

    $('artio-nav').innerHTML = groups.map((g) =>
      `<a href="#artio-${esc(g.id)}" class="rounded-full bg-zinc-100 px-3.5 py-1.5 text-zinc-800 hover:bg-zinc-950 hover:text-white transition">${esc(t(g.ten))}</a>`).join('');

    $('artio-groups').innerHTML = groups.map((g, n) => {
      const list = tools.filter((x) => x.nhom === g.id);
      const small = list.filter((x) => x.kieu !== 'banner'); // banner chiếm trọn hàng, không tính vào cách xếp ô
      const cells = list.map((x) => kindOf(x)[0](x, small.indexOf(x), small.length)).join('');
      return `
        <section id="artio-${esc(g.id)}" class="scroll-mt-24 pt-16">
          <div class="mb-6 flex items-end justify-between gap-4 border-b border-zinc-200 pb-4">
            <div>
              <span class="text-xs font-bold uppercase tracking-[0.2em] text-fuchsia-600">${String(n + 1).padStart(2, '0')}</span>
              <h2 class="mt-1 font-display text-3xl font-extrabold text-zinc-950 sm:text-4xl">${esc(t(g.ten))}</h2>
            </div>
            <p class="hidden text-sm text-zinc-500 sm:block">${esc(t(g.mo_ta))}</p>
          </div>
          <div class="${(LAYOUT[g.id] || LAYOUT['thiet-ke']).grid}">${cells}</div>
        </section>`;
    }).join('');

    const shown = groups.flatMap((g) => tools.filter((x) => x.nhom === g.id));
    $('artio-groups').querySelectorAll('[data-cong-cu]').forEach((el, i) => {
      kindOf(shown[i])[1](el, shown[i]);
    });
  }

  // Khung điện thoại chỉ hiện ảnh kết quả, không hiện giao diện app.
  function renderScreens() {
    const block = view.data.ket_qua || {};
    const screens = block.muc || [];
    $('artio-screens').classList.toggle('hidden', !screens.length);
    if (!screens.length) return;

    $('artio-screens-tag').textContent = t(block.nhan);
    $('artio-phone-zoom').setAttribute('aria-label', label('phong_to'));
    $('artio-phone-img').innerHTML = frameHtml();
    const frame = $('artio-phone-img').firstElementChild;
    const tabs = $('artio-screen-tabs');
    tabs.innerHTML = screens.map((s) => `<button type="button">${esc(t(s.tab))}</button>`).join('');
    const buttons = [...tabs.children];
    let preloaded = false;

    const show = (k) => {
      view.screen = k;
      const cur = screens[k];
      frame.classList.toggle('vua-khung', Boolean(pick(cur.nen)));
      frame.style.background = pick(cur.nen) || '';
      setImage(frame, cur.anh, t(cur.alt), (ok) => {
        if (ok && !preloaded) {
          preloaded = true;
          preload(screens.filter((s) => s !== cur).map((s) => s.anh));
        }
      });
      $('artio-phone-title').textContent = t(cur.ten);
      $('artio-phone-caption').textContent = t(cur.mo_ta);
      buttons.forEach((b, i) => {
        const on = i === k;
        b.setAttribute('aria-pressed', on);
        b.className = `rounded-full px-3 py-1 text-xs font-semibold transition ${
          on ? 'bg-zinc-950 text-white' : 'border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-950'
        }`;
      });
    };
    buttons.forEach((b, i) => b.addEventListener('click', () => show(i)));
    $('artio-phone-zoom').onclick = () => {
      const cur = screens[view.screen];
      if (hasImage(frame)) zoom(`Artio — ${t(cur.tab)}`, cur.anh, t(cur.alt), 'mx-auto max-h-[70vh] rounded-2xl border border-zinc-200');
    };
    show(Math.min(view.screen, screens.length - 1));
  }

  function render(lang) {
    if (lang) view.lang = lang;
    if (!view.data) return;
    nearby.disconnect();
    renderHero();
    renderGroups();
    renderScreens();
    if (window.lucide) window.lucide.createIcons();
  }

  async function init(options) {
    view.lang = options.lang;
    view.openModal = options.openModal;
    try {
      const res = await fetch(DATA_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      view.data = await res.json();
      render();
    } catch (err) {
      console.error(`[Artio] Không đọc được ${DATA_URL}:`, err);
      $('artio-groups').innerHTML = `<p class="py-16 text-center text-sm text-zinc-500">${
        view.lang === 'vi' ? 'Chưa tải được nội dung. Bạn thử tải lại trang nhé.' : 'Content could not be loaded. Please refresh the page.'
      }</p>`;
    }
  }

  window.ArtioPage = { init, render };
})();
