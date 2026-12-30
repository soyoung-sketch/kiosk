/* =========================================================
   widgets.js — 홈 화면에 놓는 위젯 (휴대폰 위젯처럼)
   디자인: 아이리젠 홈페이지 'PRODUCTS IN ACTION' 벤토 타일
     흰 타일(sk-white) · 진한 타일(sk-dark) · 포인트 타일(sk-acc) · 유리(sk-glass)
     위쪽 작은 영문 코드(t-code) → 굵은 제목 → 아래에 움직이는 작은 화면(mock)
   각 위젯: name·icon·sizes(작게/보통/크게)·props()·fields·render(el, props, ctx)
   render는 정리 함수(타이머 해제)를 돌려줄 수 있어요
   ========================================================= */
(function () {
  'use strict';
  const KX = window.KX, { h, esc, $, $$ } = KX;
  const t = (k, v) => KX.t(k, v);
  const L4 = (ko) => ({ ko, en: '', ja: '', zh: '' });
  const pad = (n) => String(n).padStart(2, '0');
  const DOW = { ko: ['일', '월', '화', '수', '목', '금', '토'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ja: ['日', '月', '火', '水', '木', '金', '土'], zh: ['日', '一', '二', '三', '四', '五', '六'] };
  const dateStr = (d) => {
    const m = d.getMonth() + 1, dd = d.getDate(), w = DOW[KX.lang] || DOW.ko;
    if (KX.lang === 'en') return w[d.getDay()] + ', ' + d.toLocaleString('en', { month: 'short' }) + ' ' + dd;
    if (KX.lang === 'ja') return m + '月' + dd + '日 (' + w[d.getDay()] + ')';
    if (KX.lang === 'zh') return m + '月' + dd + '日 星期' + w[d.getDay()];
    return m + '월 ' + dd + '일 ' + w[d.getDay()] + '요일';
  };
  // 매장 이용 — 김이 나는 머그컵
  const ICON_DINE = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 20h26v10a11 11 0 0 1-11 11h-4A11 11 0 0 1 9 30z"/><path d="M35 23h3a5 5 0 0 1 0 10h-3.6"/><path d="M6 44h32"/><path d="M17 6c-2 3 2 5 0 8M24 6c-2 3 2 5 0 8"/></svg>';
  const ICON_TAKE = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 16h30l-2.5 25a3 3 0 0 1-3 2.7H14.5a3 3 0 0 1-3-2.7z"/><path d="M17 20v-6a7 7 0 0 1 14 0v6"/></svg>';
  KX.ICON_DINE = ICON_DINE; KX.ICON_TAKE = ICON_TAKE;
  const code = (s) => '<span class="t-code">' + esc(s) + '</span>';
  const won = (n) => KX.won(n) + (KX.lang === 'ko' ? '원' : '');

  /* 숫자가 0부터 차르르 올라가는 효과 (홈페이지 data-count 처럼) */
  KX.countUp = function (el, to, fmt, dur) {
    if (!el) return;
    fmt = fmt || ((v) => KX.won(v));
    const t0 = performance.now(), D = dur || 1100;
    const step = (now) => { const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round(to * e)); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };

  const SKIN = { k: 'skin', type: 'seg', l: '타일 색', opts: [{ v: 'white', l: '흰 타일' }, { v: 'dark', l: '진한 타일' }, { v: 'acc', l: '포인트' }, { v: 'glass', l: '유리' }] };
  // 색 샘플 — 기본(따라가기) · 흰 · 진한 · 포인트 + 카페 톤 몇 가지 (끝의 무지개로 아무 색이나)
  const SWATCH = ['auto', 'white', 'ink', 'ac', '#F4EEE6', '#E3CDB0', '#B8875A', '#6B4630', '#3E5A47', '#2E4A6B', '#C4473A', '#E9A23B'];
  // 색 값 → CSS (auto/빈 값이면 '')
  const colOf = (v) => (!v || v === 'auto' ? '' : v === 'ink' ? 'var(--ink)' : v === 'ac' ? 'var(--ac)' : v === 'white' ? '#fff' : v === 'gray' ? 'var(--gray)' : v);
  KX.SWATCH = SWATCH; KX.colOf = colOf;
  // 부분별 글자색 · 크기 — [[선택자, 색 키, 크기 키], …] (렌더 끝에 불러요)
  // 문구별 글꼴 — 키(예: tcF)에 글꼴 값 · 없으면 '' (위젯 글꼴 그대로)
  const fontCss = (v) => { const f = v && KX.loadFont && KX.loadFont(v); return f && f.css ? f.css : ''; };
  KX.fontCss = fontCss;
  const parts = (el, p, list) => list.forEach(([sel, ck, zk]) => $$(sel, el).forEach((n) => {
    const v = ck && colOf(p[ck]); if (v) { n.style.color = v; n.style.opacity = 1; }
    const fc = ck && fontCss(p[ck + 'F']); if (fc) n.style.setProperty('font-family', fc, 'important');
    if (zk && p[zk] != null && p[zk] !== 1) n.style.zoom = p[zk];
  }));
  // 부분 크기 슬라이더 (pt 로도 넣을 수 있어요) — sel: 크기를 잴 부분
  const ZF = (k, l, sel, when) => ({ k, type: 'range', l, min: 0.5, max: 2, step: 0.05, pt: sel, when });
  // 타일 위젯 공통 — 타일 색을 다시 고르면 직접 고른 바탕색은 지워져요
  const SKINC = Object.assign({}, SKIN, { clear: ['tbg'] });
  // 타일 위젯 공통 색 · 보이기 (renderWidget 에서 CSS 변수로 입혀요)
  const TILECOL = [
    { type: 'head', l: '색' },
    { type: 'colors', items: [{ k: 'tbg', l: '바탕' }, { k: 'fg', l: '글자 전체' }, { k: 'pc', l: '포인트' }] },
    { type: 'colors', items: [{ k: 'nc', l: '큰 글자' }, { k: 'sc', l: '작은 글자' }] },
    { type: 'head', l: '문구' },
    { k: 'codeT', type: 'ltext', l: '작은 코드 문구', phRaw: '비워 두면 기본 문구', col: 'cc', tog: 'showC' },
    { type: 'head', l: '글자 크기' },
    ZF('zC', '작은 코드 크기', '.t-code', (p) => p.showC !== false), ZF('zN', '큰 글자 크기', 'b'), ZF('zS', '작은 글자 크기', ':is(small, .eta, .wtx span, .dt)')
  ];
  const BLEED = { k: 'bleed', type: 'switch', l: '화면 끝까지 (틈 없이)' };
  const SQUARE = { k: 'square', type: 'switch', l: '정사각으로 고정' };
  const BGFULL = { k: 'bgfull', type: 'switch', l: '배경으로 깔기 (아래 흰 그라데이션)' };
  const toneOpts = [{ v: 'dark', l: '진한 글자' }, { v: 'light', l: '흰 글자' }];
  const W = (KX.WIDGETS = {});
  const firstPhoto = () => { const it = KX.state.menu.items.find((i) => i.img && i.img.indexOf('emoji:') < 0); return it ? it.img : ''; };

  /* ---------- 사진 슬라이드 (로테이션) ---------- */
  W.rotator = {
    name: '사진 슬라이드', icon: 'image', cat: '사진', desc: '여러 장을 자동으로 넘겨요 · 시간과 전환 효과 선택',
    // full: 화면 전체 배경으로 (맨 뒤에 깔리고 다른 위젯을 밀지 않아요)
    sizes: [{ l: '가로 띠', s: [22, 8] }, { l: '크게', s: [22, 15] }, { l: '화면 가득', s: [24, 22] }, { l: '화면 전체', s: [24, 40], full: true }],
    props: () => ({ slides: [], interval: 5, effect: 'fade', radius: 44, dots: true, caption: true, bleed: false }),
    fields: [
      { k: 'slides', type: 'slides', l: '사진 · 배너' },
      { k: 'interval', type: 'range', l: '넘어가는 시간', min: 2, max: 20, step: 1, unit: '초' },
      { k: 'effect', type: 'dd', l: '화면 전환 효과', opts: () => KX.DATA.effects },
      { k: 'radius', type: 'range', l: '모서리 둥글기', min: 0, max: 80, step: 4, unit: 'px' },
      { type: 'head', l: '색' },
      { type: 'colors', items: [{ k: 'wbg', l: '사진 배경' }, { k: 'wfg', l: '글자' }] },
      { type: 'head', l: '보이기' },
      { k: 'caption', type: 'switch', l: '메뉴 이름 · 가격 자막' },
      { k: 'dots', type: 'switch', l: '진행 막대' },
      BLEED, SQUARE, BGFULL
    ],
    render(el, p, ctx) {
      const effects = ['fade', 'slide', 'kenburns', 'zoom', 'blur', 'flip', 'wipe', 'circle'];
      el.innerHTML = '<div class="w-rot"></div>';
      const box = el.firstChild;
      box.style.borderRadius = (p.bleed ? 0 : p.radius || 0) + 'px';
      const list = p.slides && p.slides.length ? p.slides : [{ empty: true }];
      const items = KX.state.menu.items;
      // 사진 배경 '색 없음' — 바탕 · 그림자 없이 사진만 (배경 없는 사진이면 뒤 화면이 그대로 비쳐요)
      const none = p.wbg === 'transparent' || (!!list[0].bg && list.every((s) => s.bg === 'transparent')) ? ' nobg' : '';
      const nodes = list.map((s) => {
        const n = h('<div class="rs"><div class="rs-img"></div></div>');
        if (s.empty) n.firstChild.innerHTML = '<div class="w-empty">' + KX.ic('image') + '<span>사진을 넣어 주세요</span></div>';
        // 꾸민 슬라이드: 바탕색(사진이 없을 때) + 위에 글자 · 사진 · 스티커
        // 관리자에서 꾸민 배너(kind: deco)를 고른 슬라이드는 그 배너의 바탕색 · 꾸미기를 써요
        const bnr = s.bannerId && (KX.state.banners || []).find((b) => b.id === s.bannerId && b.kind === 'deco');
        const sBg = s.bg || (bnr && bnr.bg), sDeco = (s.deco && (s.deco.layers || []).length ? s.deco : null) || (bnr && bnr.deco);
        if (sBg && KX.colOf(sBg)) n.firstChild.style.background = KX.colOf(sBg);
        if (sDeco && KX.strip && KX.strip.decoHtml) n.insertAdjacentHTML('beforeend', KX.strip.decoHtml(sDeco));
        if (!s.empty) KX.banner.resolve(s).then((src) => {
          if (!src) return;
          n.firstChild.style.backgroundSize = 'cover'; if (/assets\/menu\/[a-z]+-cut\//.test(src)) { n.firstChild.style.backgroundSize = 'contain'; n.firstChild.style.backgroundRepeat = 'no-repeat'; if (!sBg && !p.wbg) n.firstChild.style.backgroundColor = /stationery/.test(src) ? '#eef2f8' : '#f8efe7'; } n.firstChild.style.backgroundPosition = 'center';
          n.firstChild.style.backgroundImage = 'url("' + src + '")';
          // 배경으로 깔 때: 사진 아래쪽 밝기를 재서 어두우면 어두운 그라데이션·버튼으로
          if (p.bgfull) KX.bottomTone(src).then((tone) => { n.dataset.tone = tone; if (nodes[i] === n) applyTone(); });
        });
        const it = s.src && items.find((i) => i.img === s.src && !i.hidden);
        if (it && p.caption) {
          const cat = KX.state.menu.categories.find((c) => c.id === it.cat);
          const cap = h('<div class="rs-cap"><span class="t-code"></span><b></b><em class="tnum"></em></div>');
          $('.t-code', cap).textContent = ((it.badges || []).indexOf('best') > -1 ? 'BEST · ' : (it.badges || []).indexOf('new') > -1 ? 'NEW · ' : '') + (cat ? KX.tx(cat.name) : '');
          $('b', cap).textContent = KX.tx(it.name);
          $('em', cap).textContent = won(it.price);
          n.appendChild(cap);
        }
        if (it) n.dataset.item = it.id;
        box.appendChild(n); return n;
      });
      let bar = null;
      if (p.dots && nodes.length > 1) { bar = h('<div class="rs-bar">' + nodes.map(() => '<i><b></b></i>').join('') + '</div>'); box.appendChild(bar); }
      let i = 0, timer = 0;
      const applyTone = () => box.classList.toggle('bg-dark', !!p.bgfull && nodes[i] && nodes[i].dataset.tone === 'dark');
      const setFx = () => { const e = p.effect === 'random' ? effects[Math.floor(Math.random() * effects.length)] : p.effect || 'fade'; box.className = 'w-rot fx-' + e + none; box.style.setProperty('--iv', (p.interval || 5) + 's'); };
      const show = (n, first) => {
        const prev = nodes[i];
        setFx();
        nodes.forEach((x) => x.classList.remove('on', 'off'));
        if (!first && prev !== nodes[n]) prev.classList.add('off');
        i = n; void nodes[i].offsetWidth; nodes[i].classList.add('on');
        applyTone();
        if (bar) $$('i', bar).forEach((d, k) => { d.classList.toggle('done', k < i); d.classList.remove('on'); if (k === i) { void d.offsetWidth; d.classList.add('on'); } });
      };
      show(0, true);
      if (ctx.mode === 'live') box.addEventListener('click', () => { const id = nodes[i].dataset.item; if (id) ctx.go('item', id); });
      if (ctx.mode !== 'thumb' && nodes.length > 1) timer = setInterval(() => show((i + 1) % nodes.length), (p.interval || 5) * 1000);
      return () => clearInterval(timer);
    }
  };

  /* 사진 아래쪽(버튼이 올라가는 40%)의 평균 밝기 → 'dark' | 'light' (사진마다 한 번만 계산) */
  const toneCache = {};
  KX.bottomTone = function (src) {
    if (toneCache[src]) return toneCache[src];
    toneCache[src] = new Promise((res) => {
      const im = new Image();
      im.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = 32; c.height = 24;
          const g = c.getContext('2d');
          g.drawImage(im, 0, im.naturalHeight * 0.6, im.naturalWidth, im.naturalHeight * 0.4, 0, 0, 32, 24);
          const d = g.getImageData(0, 0, 32, 24).data;
          let sum = 0;
          for (let k = 0; k < d.length; k += 4) sum += (0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]) / 255;
          res(sum / (d.length / 4) < 0.5 ? 'dark' : 'light');
        } catch (e) { res('light'); }
      };
      im.onerror = () => res('light');
      im.src = src;
    });
    return toneCache[src];
  };

  /* ---------- 사진 한 장 ---------- */
  W.photo = {
    name: '사진', icon: 'bg', cat: '사진', desc: '원하는 사진·배너를 원하는 크기로',
    sizes: [{ l: '작게', s: [8, 8] }, { l: '보통', s: [11, 12] }, { l: '크게', s: [22, 14] }],
    props: () => ({ src: '', radius: 44, fit: 'cover', shadow: true, bleed: false }),
    fields: [
      { k: 'src', type: 'image', l: '사진' },
      { k: 'fit', type: 'seg', l: '맞춤', opts: [{ v: 'cover', l: '꽉 채우기' }, { v: 'contain', l: '전체 보이기' }] },
      { k: 'radius', type: 'range', l: '모서리 둥글기', min: 0, max: 240, step: 4, unit: 'px' },
      { k: 'shadow', type: 'switch', l: '그림자' },
      BLEED
    ],
    render(el, p) {
      el.innerHTML = '<div class="w-photo' + (p.shadow ? ' sh' : '') + '"></div>';
      const b = el.firstChild; b.style.borderRadius = (p.bleed ? 0 : p.radius || 0) + 'px';
      if (p.src) { b.style.backgroundImage = 'url("' + p.src + '")'; b.style.backgroundSize = p.fit || 'cover'; if (/assets\/menu\/[a-z]+-cut\/|assets\/(tpl|char)\//.test(p.src)) b.classList.add('cutp'); }
      else b.innerHTML = '<div class="w-empty">' + KX.ic('image') + '<span>사진을 골라 주세요</span></div>';
    }
  };

  /* ---------- 시계 ---------- */
  W.clock = {
    name: '시계', icon: 'clock', cat: '정보', desc: '타일 · 큰 숫자 · 아날로그 · 작게',
    // set: 이 크기를 고르면 모양도 같이 바뀌어요
    sizeLabel: '모양', sizes: [{ l: '작게', s: [6, 3], set: { style: 'mini' } }, { l: '타일', s: [11, 7], set: { style: 'tile' } }, { l: '큰 숫자', s: [22, 6], set: { style: 'big' } }, { l: '아날로그', s: [8, 8], rd: 1, set: { style: 'analog' } }],
    props: () => ({ style: 'tile', skin: 'white', tone: 'dark', showC: true, showD: true, showB: true, showN: true, showK: true }),
    fields: (() => {
      const S = (p) => p.style || 'tile';
      const tiled = (p) => S(p) === 'tile' || S(p) === 'analog';
      return [
        Object.assign({}, SKIN, { when: tiled, clear: ['tbg'] }),
        { type: 'head', l: '색' },
        { type: 'colors', items: [{ k: 'tbg', l: '바탕', when: tiled }, { k: 'fg', l: '글자 전체' }, { k: 'nc', l: '숫자', when: (p) => S(p) !== 'analog' || p.showN !== false }] },
        { type: 'colors', when: (p) => S(p) !== 'mini' && S(p) !== 'analog', items: [{ k: 'dc', l: '날짜', when: (p) => p.showD !== false }, { k: 'bc', l: '초 막대', when: (p) => S(p) === 'tile' && p.showB !== false }] },
        { type: 'colors', when: (p) => S(p) === 'analog', items: [{ k: 'fc', l: '시계판' }, { k: 'kc', l: '눈금', when: (p) => p.showK !== false }] },
        { type: 'colors', when: (p) => S(p) === 'analog', items: [{ k: 'hc', l: '시침 · 분침' }, { k: 'sc', l: '초침' }] },
        { type: 'head', l: '보이기 · 문구', when: (p) => S(p) !== 'mini' },
        { k: 'showN', type: 'switch', l: '숫자 (12 · 3 · 6 · 9 …) 보이기', when: (p) => S(p) === 'analog' },
        { k: 'showK', type: 'switch', l: '눈금 보이기', when: (p) => S(p) === 'analog' },
        { k: 'showC', type: 'switch', l: '작은 코드 보이기', when: (p) => S(p) === 'tile' },
        { k: 'showD', type: 'switch', l: '날짜 보이기', when: (p) => S(p) === 'tile' || S(p) === 'big' },
        { k: 'showB', type: 'switch', l: '초 막대 보이기', when: (p) => S(p) === 'tile' },
        { k: 'codeT', type: 'ltext', l: '작은 코드 문구', phRaw: 'TIME · 도시 이름', col: 'cc', when: (p) => S(p) === 'tile' && p.showC !== false }
      ];
    })(),
    render(el, p) {
      const st = p.style || 'tile';
      const tiled = st === 'tile' || st === 'analog';
      // 직접 고른 색은 CSS 변수로 (매초 다시 그려도 그대로)
      const v = { bg: colOf(p.tbg), fg: colOf(p.fg), n: colOf(p.nc), d: colOf(p.dc), c: colOf(p.cc), b: colOf(p.bc), h: colOf(p.hc), s: colOf(p.sc), f: colOf(p.fc), k: colOf(p.kc) };
      const css = Object.keys(v).filter((k) => v[k]).map((k) => '--ck-' + k + ':' + v[k]).join(';');
      const cls = Object.keys(v).filter((k) => v[k]).map((k) => ' ck-' + k).join('') + (p.showC === false ? ' no-c' : '') + (p.showD === false ? ' no-d' : '') + (p.showB === false ? ' no-b' : '');
      el.innerHTML = '<div class="w-clock s-' + st + ' t-' + (p.tone || 'dark') + (p.align === 'start' ? ' start' : '') + (tiled ? ' tile sk-' + (p.skin || 'white') : '') + cls + '" style="' + css + '"></div>';
      const b = el.firstChild;
      if (st === 'analog') {
        // 숫자는 눈금 안쪽에 (1~12)
        const nums = p.showN !== false ? Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) * 30 - 90) * Math.PI / 180, r = p.showK !== false ? 62 : 74; return '<text class="num" x="' + (100 + r * Math.cos(a)).toFixed(1) + '" y="' + (100 + r * Math.sin(a)).toFixed(1) + '">' + (i + 1) + '</text>'; }).join('') : '';
        b.innerHTML = '<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="94" class="face"/>' + (p.showK !== false ? Array.from({ length: 60 }, (_, i) => '<line x1="100" y1="12" x2="100" y2="' + (i % 5 ? 17 : 26) + '" class="tick' + (i % 5 ? ' s' : '') + '" transform="rotate(' + i * 6 + ' 100 100)"/>').join('') : '') + nums +
          '<line class="hh" x1="100" y1="100" x2="100" y2="54"/><line class="mm" x1="100" y1="100" x2="100" y2="30"/><line class="ss" x1="100" y1="118" x2="100" y2="22"/><circle cx="100" cy="100" r="6" class="pin"/></svg>';
      } else if (st === 'tile') {
        b.innerHTML = code((p.codeT && KX.tx(p.codeT).trim()) || 'TIME · ' + (KX.state.store.city || 'LOCAL')) + '<b class="tnum"></b><span class="dt"></span><em class="sec"><i></i></em>';
      }
      const tick = () => {
        const d = new Date();
        if (st === 'analog') {
          const s = d.getSeconds(), m = d.getMinutes() + s / 60, hr = (d.getHours() % 12) + m / 60;
          $('.hh', b).setAttribute('transform', 'rotate(' + hr * 30 + ' 100 100)');
          $('.mm', b).setAttribute('transform', 'rotate(' + m * 6 + ' 100 100)');
          $('.ss', b).setAttribute('transform', 'rotate(' + s * 6 + ' 100 100)');
          return;
        }
        const hm = pad(d.getHours()) + '<i class="colon">:</i>' + pad(d.getMinutes());
        if (st === 'mini') b.innerHTML = KX.ic('clock') + '<b class="tnum">' + hm + '</b>';
        else if (st === 'big') b.innerHTML = '<b class="tnum">' + hm + '</b><span>' + esc(dateStr(d)) + '</span>';
        else { $('b', b).innerHTML = hm; $('.dt', b).textContent = dateStr(d); $('.sec i', b).style.width = (d.getSeconds() / 59) * 100 + '%'; }
      };
      tick();
      const tm = setInterval(tick, 1000);
      return () => clearInterval(tm);
    }
  };

  /* ---------- 날씨 ---------- */
  W.weather = {
    name: '날씨', icon: 'sun', cat: '정보', desc: '실제 날씨 · 비가 오면 화면에도 비가 내려요',
    sizeLabel: '모양', sizes: [{ l: '작게', s: [7, 3], set: { style: 'pill' } }, { l: '타일', s: [11, 7], set: { style: 'tile' } }, { l: '크게', s: [22, 7], set: { style: 'tile' } }],
    props: () => ({ style: 'tile', skin: 'white', showC: true }),
    tileCol: true,
    fields: [SKINC].concat(TILECOL),
    render(el, p) {
      const pill = p.style === 'pill';
      el.innerHTML = '<div class="w-weather ' + (pill ? 's-pill pill' : 's-tile tile') + ' sk-' + (p.skin || 'white') + '">' + (pill ? '' : code('WEATHER · ' + (KX.state.store.city || ''))) + '<div class="wi-wrap"></div><div class="wtx"><b class="tnum">--°</b><span></span></div></div>';
      const b = el.firstChild;
      let alive = true;
      KX.weather.get().then((w) => {
        if (!alive) return;
        b.dataset.kind = w.kind;
        $('.wi-wrap', b).innerHTML = KX.weather.icon(w.kind, w.isDay);
        $('b', b).textContent = w.temp == null ? '—' : w.temp + '°';
        $('span', b.querySelector('.wtx')).textContent = KX.weather.label(w.kind);
      });
      return () => { alive = false; };
    }
  };

  /* ---------- 언어 ---------- */
  // 국기 (사진 대신 SVG — 동그랗게 잘라 써요)
  const trig = (x, y, r, bars) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')">' + bars.map((br, i) => { const yy = (i - 1) * 1.5 - 0.4; return br ? '<rect x="-2.2" y="' + yy + '" width="4.4" height=".8"/>' : '<rect x="-2.2" y="' + yy + '" width="2" height=".8"/><rect x=".2" y="' + yy + '" width="2" height=".8"/>'; }).join('') + '</g>';
  const star = (cx, cy, r, rot) => { let d = ''; for (let i = 0; i < 10; i++) { const a = (rot + i * 36 - 90) * Math.PI / 180, rr = i % 2 ? r * 0.38 : r; d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy + rr * Math.sin(a)).toFixed(2); } return '<path d="' + d + 'Z" fill="#FFDE00"/>'; };
  KX.FLAGS = {
    ko: '<rect width="24" height="24" fill="#fff"/><g transform="rotate(-33.7 12 12)"><path d="M6 12a6 6 0 0 1 12 0z" fill="#CD2E3A"/><path d="M6 12a6 6 0 0 0 12 0z" fill="#0047A0"/><circle cx="9" cy="12" r="3" fill="#CD2E3A"/><circle cx="15" cy="12" r="3" fill="#0047A0"/></g>' +
      '<g fill="#111">' + trig(4.6, 7.1, -33.7, [1, 1, 1]) + trig(19.4, 16.9, -33.7, [0, 0, 0]) + trig(19.4, 7.1, 33.7, [0, 1, 0]) + trig(4.6, 16.9, 33.7, [1, 0, 1]) + '</g>',
    en: '<rect width="24" height="24" fill="#fff"/>' + Array.from({ length: 7 }, (_, i) => '<rect y="' + (i * 2 * 24 / 13).toFixed(2) + '" width="24" height="' + (24 / 13).toFixed(2) + '" fill="#B22234"/>').join('') +
      '<rect width="11" height="' + (7 * 24 / 13).toFixed(2) + '" fill="#3C3B6E"/><g fill="#fff">' + Array.from({ length: 12 }, (_, i) => '<circle cx="' + (1.6 + (i % 4) * 2.6 + (Math.floor(i / 4) % 2) * 1.3).toFixed(1) + '" cy="' + (2 + Math.floor(i / 4) * 3.8).toFixed(1) + '" r=".55"/>').join('') + '</g>',
    ja: '<rect width="24" height="24" fill="#fff"/><circle cx="12" cy="12" r="6.4" fill="#BC002D"/>',
    zh: '<rect width="24" height="24" fill="#DE2910"/>' + star(7, 8, 4, 0) + star(13, 3.6, 1.3, 20) + star(15.4, 6.4, 1.3, 45) + star(15.4, 10, 1.3, 0) + star(13, 12.6, 1.3, 20)
  };
  const flag = (c) => '<i class="flag"><svg viewBox="0 0 24 24" aria-hidden="true">' + (KX.FLAGS[c] || '') + '</svg></i>';
  // 예전 모양(지구본 · 타일)도 그대로 열려요
  const langStyle = (p) => ({ globe: 'flags', tile: 'pillsf' }[p.style] || p.style || 'pills');
  W.lang = {
    name: '언어 선택', icon: 'globe', cat: '버튼', desc: '국기 동그라미 · 글자 · 국기 + 글자',
    sizeLabel: '모양', sizes: [{ l: '국기 동그라미', s: [9, 2], set: { style: 'flags' } }, { l: '글자', s: [14, 2], set: { style: 'pills' } }, { l: '국기 + 글자', s: [17, 2], set: { style: 'pillsf' } }],
    props: () => ({ style: 'pills' }),
    fields: [
      { type: 'head', l: '색' },
      { type: 'colors', when: (p) => langStyle(p) !== 'flags', items: [{ k: 'onBg', l: '고른 언어 바탕' }, { k: 'onFg', l: '고른 언어 글자' }] },
      { type: 'colors', when: (p) => langStyle(p) !== 'flags', items: [{ k: 'offBg', l: '나머지 바탕' }, { k: 'offFg', l: '나머지 글자' }] },
      { type: 'colors', when: (p) => langStyle(p) === 'flags', items: [{ k: 'ring', l: '고른 국기 테두리' }] }
    ],
    render(el, p, ctx) {
      const langs = KX.LANGS.filter((l) => KX.state.store.langs.indexOf(l.code) > -1);
      const st = langStyle(p);
      const set = [['on-bg', p.onBg], ['on-fg', p.onFg], ['off-bg', p.offBg], ['off-fg', p.offFg], ['ring', p.ring]].filter((x) => colOf(x[1]));
      const vars = set.map((x) => '--lg-' + x[0] + ':' + colOf(x[1])).join(';');
      el.innerHTML = '<div class="w-lang s-' + st + (p.align === 'end' ? ' end' : '') + set.map((x) => ' c-' + x[0]).join('') + '" style="' + vars + '">' + langs.map((l) =>
        '<button data-l="' + l.code + '" class="' + (l.code === KX.lang ? 'on' : '') + '" title="' + esc(l.label) + '" aria-label="' + esc(l.label) + '">' + (st !== 'pills' ? flag(l.code) : '') + (st !== 'flags' ? '<span>' + esc(l.label) + '</span>' : '') + '</button>').join('') + '</div>';
      $$('button', el).forEach((b) => (b.onclick = () => ctx.go('lang', b.dataset.l)));
    }
  };

  /* ---------- 주문 시작 타일 ---------- */
  W.start = {
    name: '주문 시작', icon: 'hand', cat: '버튼', desc: '누르면 메뉴 화면으로 · 반짝이는 큰 타일',
    sizes: [{ l: '보통', s: [16, 5] }, { l: '넓게', s: [22, 6] }, { l: '크게', s: [22, 9] }],
    props: () => ({ skin: 'acc', action: 'choose', label: L4(''), showC: true }),
    tileCol: true,
    fields: [
      { k: 'label', type: 'ltext', l: '버튼 글자 (비우면 기본 문구)', fk: 'ncF' },
      SKINC,
      { k: 'action', type: 'seg', l: '누르면', opts: [{ v: 'choose', l: '매장/포장 묻기' }, { v: 'menu', l: '바로 메뉴로' }] }
    ].concat(TILECOL),
    render(el, p, ctx) {
      el.innerHTML = '<button class="w-start tile sk-' + (p.skin || 'acc') + '"><span class="shine"></span>' + code('SELF ORDER') + '<b></b><small></small><i class="go">' + KX.ic('arrow', 2.4) + '</i></button>';
      $('b', el).textContent = KX.tx(p.label) || t('start');
      $('small', el).textContent = t('touch');
      el.firstChild.onclick = () => ctx.go(p.action === 'menu' ? 'menu' : 'start');
    }
  };

  /* ---------- 매장 / 포장 ---------- */
  // 예전 값(큰 타일/알약형)도 그대로 읽어요
  const otShape = (p) => p.shape || (p.style === 'pills' ? 'circle' : 'round');
  // which: both(둘 다) · dine(매장만) · take(포장만)
  function otFields(which) {
      const CO = SWATCH;
      // 버튼 하나(매장/포장)의 모든 부분 — 바탕, 작은 코드, 제목, 설명, 아이콘, 화살표
      const part = (k, n, nm, code) => [
        { type: 'head', l: nm + ' 버튼' },
        { type: 'head', l: '문구' },
        { k: k + 'C', type: 'ltext', l: '작은 코드 (맨 위 작은 영어 글자)', phRaw: code, col: 'cc' + n, when: (p) => p.showC !== false },
        { k: k + 'T', type: 'ltext', l: '제목', ph: k, col: 'tc' + n },
        { k: k + 'S', type: 'ltext', l: '설명', ph: k + 'S', col: 'sc' + n, when: (p) => p.showS !== false },
        // 아이콘 바꾸기 — 기본 그림 / 이모지·글자 / 사진
        { type: 'head', l: '아이콘', when: (p) => p.showI !== false },
        { k: k + 'IcM', type: 'seg', l: '아이콘 종류', opts: [{ v: '', l: '기본 그림' }, { v: 'text', l: '이모지 · 글자' }, { v: 'img', l: '사진' }], when: (p) => p.showI !== false },
        { k: k + 'IcT', type: 'ltext', l: '이모지 또는 글자', phRaw: k === 'dine' ? '예) ☕  🍽  IN' : '예) 🛍  🥤  GO', noFont: true, when: (p) => p.showI !== false && p[k + 'IcM'] === 'text' },
        { k: k + 'IcI', type: 'image', l: '아이콘 사진', when: (p) => p.showI !== false && p[k + 'IcM'] === 'img' },
        { type: 'head', l: '색' },
        { type: 'colors', items: [
          { k: 'bg' + n, l: '바탕', opts: CO },
          { k: 'ic' + n, l: '아이콘', opts: CO, when: (p) => p.showI !== false },
          { k: 'ac' + n, l: '화살표', opts: CO, when: (p) => p.showA !== false && otShape(p) !== 'circle' }] }
      ];
      return [
        { k: 'rad', type: 'range', l: '모서리 둥글기', min: 0, max: 120, step: 2, unit: 'px', when: (p) => otShape(p) !== 'circle' },
        // 추천 조합을 고르면 직접 고른 색은 지워져요
        { k: 'look', type: 'seg', l: '색 조합', clear: ['bg', 'fg', 'cc', 'tc', 'sc', 'ic', 'ac'].reduce((a, x) => a.concat([x + '1', x + '2']), []),
          opts: [{ v: 'dark-acc', l: '진한 + 포인트', badge: '추천' }, { v: 'acc-white', l: '포인트 + 흰' }, { v: 'dark-white', l: '진한 + 흰' }, { v: 'white', l: '모두 흰' }] },
        { type: 'head', l: '보이기 · 크기' },
        { k: 'showC', type: 'switch', l: '작은 코드 보이기' },
        { k: 'showS', type: 'switch', l: '설명 보이기' },
        { k: 'showI', type: 'switch', l: '아이콘 보이기' },
        { k: 'showA', type: 'switch', l: '화살표 보이기', when: (p) => otShape(p) !== 'circle' },
        { k: 'zT', type: 'range', l: '제목 크기', min: 0.5, max: 1.8, step: 0.05, pt: '.w-ot > button b' },
        { k: 'zS', type: 'range', l: '설명 크기', min: 0.5, max: 1.8, step: 0.05, pt: '.w-ot > button small', when: (p) => p.showS !== false },
        { k: 'zC', type: 'range', l: '작은 코드 크기', min: 0.5, max: 1.8, step: 0.05, pt: '.w-ot > button .t-code', when: (p) => p.showC !== false },
        { k: 'zI', type: 'range', l: '아이콘 크기', min: 0.4, max: 1.6, step: 0.05, pt: '.w-ot > button .ic', ptIn: 'svg', box: true, when: (p) => p.showI !== false },
        { k: 'zA', type: 'range', l: '화살표 크기', min: 0.5, max: 1.6, step: 0.05, pt: '.w-ot > button .go', box: true, when: (p) => p.showA !== false && otShape(p) !== 'circle' }
      ].map((x) => (which === 'both' ? Object.assign({ tab: '공통' }, x) : x))
        // 매장·포장이 함께 있으면 편집창 위 탭으로 나눠 보여줘요 (공통 · 매장 · 포장)
        .concat(which !== 'take' ? tabbed(part('dine', 1, '매장', 'DINE-IN'), '매장') : [], which !== 'dine' ? tabbed(part('take', 2, '포장', 'TAKE-OUT'), '포장') : []);
      function tabbed(arr, tb) { return which === 'both' ? arr.slice(1).map((x) => Object.assign({ tab: tb }, x)) : arr; }
  }
  const OT_PROPS = () => ({ shape: 'round', rad: 44, look: 'dark-acc', showC: true, showS: true, showI: true, showA: true, zC: 1, zT: 1, zS: 1, zI: 1, zA: 1 });
  W.ordertype = {
    name: '매장 · 포장', icon: 'store', cat: '버튼', desc: '두 개의 큰 타일로 바로 주문 시작',
    // 모양 = 버튼 비율 (i: 편집창 그림은 버튼 하나 기준)
    sizeLabel: '모양', sizeWith: ['rad'], sizes: [{ l: '정사각', s: [22, 11], i: [1, 1], set: { shape: 'round' } }, { l: '직사각', s: [22, 7], i: [3, 2], set: { shape: 'round' } }, { l: '작은 직사각', s: [22, 4], i: [3, 1], set: { shape: 'round' } }, { l: '원형', s: [22, 11], i: [1, 1], rd: 1, set: { shape: 'circle' } }],
    props: OT_PROPS,
    fields: otFields('both'),
    render(el, p, ctx) {
      const ot = KX.state.store.orderTypes;
      const which = p.which || 'both';
      const sk = { 'dark-acc': ['dark', 'acc'], 'acc-white': ['acc', 'white'], 'dark-white': ['dark', 'white'], white: ['white', 'white'] }[p.look || 'dark-acc'];
      const shape = otShape(p);
      // 직접 고른 색 (auto/빈 값이면 색 조합 그대로)
      const col = (v) => (!v || v === 'auto' ? '' : v === 'ink' ? 'var(--ink)' : v === 'ac' ? 'var(--ac)' : v === 'white' ? '#fff' : v);
      const own = (o, d) => (o && KX.tx(o).trim()) || d;
      const z = (k) => (p[k] != null && p[k] !== 1 ? 'zoom:' + p[k] + ';' : '');
      // 직접 고른 아이콘 (이모지·글자 / 사진) — 없으면 기본 그림
      const myIc = (k, ic) => {
        const m = p[k + 'IcM'];
        if (m === 'text') { const tx = own(p[k + 'IcT'], ''); if (tx) return '<b class="ic-tx" style="--n:' + Math.max(1, Array.from(tx).length) + '">' + esc(tx) + '</b>'; }
        if (m === 'img' && p[k + 'IcI']) return '<img class="ic-img" src="' + esc(p[k + 'IcI']) + '" alt="">';
        return ic;
      };
      const btn = (k, ic, i) => {
        const n = i + 1, c = (x) => col(p[x + n]);
        const bg = c('bg'), fg = c('fg');
        const st = (bg ? '--ot-bg:' + bg + ';' : '') + (fg ? '--ot-fg:' + fg + ';' : '') + (shape === 'round' ? 'border-radius:' + (p.rad != null ? p.rad : 44) + 'px;' : '');
        const sty = (x, zk) => { const v = c(x), fc = fontCss(p[x + n + 'F']); return ' style="' + (v ? 'color:' + v + ';opacity:1;' : '') + (fc ? 'font-family:' + fc.replace(/"/g, "'") + ' !important;' : '') + z(zk) + '"'; };
        const acol = c('ac');
        return '<button class="tile sk-' + sk[i] + (bg ? ' cbg' : '') + (fg ? ' cfg' : '') + '" style="' + st + '" data-t="' + k + '">' +
          '<span class="t-code"' + sty('cc', 'zC') + '>' + esc(own(p[k + 'C'], k === 'dine' ? 'DINE-IN' : 'TAKE-OUT')) + '</span>' +
          '<b' + sty('tc', 'zT') + '>' + esc(own(p[k + 'T'], t(k))) + '</b><small' + sty('sc', 'zS') + '>' + esc(own(p[k + 'S'], t(k + 'S'))) + '</small>' +
          '<span class="ic"' + sty('ic', 'zI') + '>' + myIc(k, ic) + '</span>' +
          '<i class="go" style="' + (acol ? 'color:' + acol + ';background:color-mix(in srgb,' + acol + ' 16%,transparent);' : '') + z('zA') + '">' + KX.ic('arrow', 2.4) + '</i></button>';
      };
      const hide = (p.showC === false ? ' no-c' : '') + (p.showS === false ? ' no-s' : '') + (p.showI === false ? ' no-i' : '') + (p.showA === false ? ' no-a' : '');
      const inner = which === 'dine' ? btn('dine', ICON_DINE, 0) : which === 'take' ? btn('take', ICON_TAKE, 1) :
        (ot.dine ? btn('dine', ICON_DINE, 0) : '') + (ot.take ? btn('take', ICON_TAKE, ot.dine ? 1 : 0) : '');
      el.innerHTML = '<div class="w-ot s-' + shape + hide + '">' + inner + '</div>';
      $$('button', el).forEach((b) => (b.onclick = () => ctx.go('menu', b.dataset.t)));
    }
  };
  // 매장 주문 · 포장 주문 따로 (하나짜리 버튼 — 꾸미기는 매장·포장과 같아요)
  W.dineBtn = Object.assign({}, W.ordertype, {
    name: '매장 주문', icon: 'store', desc: '매장에서 먹기 버튼 하나',
    sizeLabel: '모양', sizeWith: ['rad'], sizes: [{ l: '정사각', s: [11, 11], i: [1, 1], set: { shape: 'round' } }, { l: '직사각', s: [11, 7], i: [3, 2], set: { shape: 'round' } }, { l: '작은 직사각', s: [11, 4], i: [3, 1], set: { shape: 'round' } }, { l: '원형', s: [11, 11], i: [1, 1], rd: 1, set: { shape: 'circle' } }],
    props: () => Object.assign(OT_PROPS(), { which: 'dine' }), fields: otFields('dine')
  });
  W.takeBtn = Object.assign({}, W.ordertype, {
    name: '포장 주문', icon: 'bag', desc: '포장하기 버튼 하나',
    sizeLabel: '모양', sizeWith: ['rad'], sizes: [{ l: '정사각', s: [11, 11], i: [1, 1], set: { shape: 'round' } }, { l: '직사각', s: [11, 7], i: [3, 2], set: { shape: 'round' } }, { l: '작은 직사각', s: [11, 4], i: [3, 1], set: { shape: 'round' } }, { l: '원형', s: [11, 11], i: [1, 1], rd: 1, set: { shape: 'circle' } }],
    props: () => Object.assign(OT_PROPS(), { which: 'take' }), fields: otFields('take')
  });

  /* ---------- 글자 (영문 코드 + 큰 제목, 마지막 줄 포인트색) ---------- */
  W.text = {
    name: '제목 · 글자', icon: 'edit', cat: '꾸미기', desc: '작은 영문 코드 + 굵은 제목 · 마지막 줄 강조',
    sizes: [{ l: '한 줄', s: [16, 3] }, { l: '두 줄', s: [16, 6] }, { l: '크게', s: [22, 9] }],
    props: () => ({ eyebrow: L4(''), text: L4('여기에 문구를\n입력하세요'), size: 60, weight: 800, align: 'left', color: 'ink', hl: true }),
    fields: [
      { k: 'eyebrow', type: 'ltext', l: '위쪽 작은 코드 (예: SELF ORDER)', col: 'cc' },
      ZF('zC', '위쪽 작은 코드 크기', '.w-text .t-code', (p) => !!(p.eyebrow && KX.tx(p.eyebrow))),
      { k: 'text', type: 'ltext', l: '문구', multi: true, col: 'color' },
      { k: 'size', type: 'range', l: '글자 크기', min: 20, max: 200, step: 2, unit: 'px' },
      { k: 'weight', type: 'seg', l: '굵기', opts: [{ v: 500, l: '보통' }, { v: 650, l: '중간' }, { v: 800, l: '굵게' }, { v: 900, l: '아주 굵게' }] },
      { k: 'align', type: 'seg', l: '정렬', opts: [{ v: 'left', l: '왼쪽' }, { v: 'center', l: '가운데' }, { v: 'right', l: '오른쪽' }] },
      { k: 'hl', type: 'switch', l: '마지막 줄 포인트색' }
    ],
    render(el, p) {
      const c = { ink: 'var(--ink)', gray: 'var(--gray)', ac: 'var(--ac)', white: '#fff' }[p.color] || p.color || 'var(--ink)';
      const lines = String(KX.tx(p.text) || '').split('\n');
      const body = lines.map((ln, i) => (p.hl && lines.length > 1 && i === lines.length - 1 ? '<span class="hl">' + esc(ln) + '</span>' : esc(ln))).join('<br>');
      const eb = KX.tx(p.eyebrow);
      el.innerHTML = '<div class="w-text a-' + (p.align || 'left') + (p.color === 'white' ? ' on-dark' : '') + '">' + (eb ? code(eb) : '') + '<div class="tx">' + body + '</div></div>';
      Object.assign($('.tx', el).style, { fontSize: (p.size || 48) + 'px', fontWeight: p.weight || 800, color: c });
      parts(el, p, [['.t-code', 'cc', 'zC']]);
      const tf = fontCss(p.colorF); if (tf) $$('.tx, .tx *', el).forEach((n) => n.style.setProperty('font-family', tf, 'important'));
    }
  };

  /* ---------- 로고 ---------- */
  W.logo = {
    name: '매장 로고', icon: 'store', cat: '정보', desc: '매장 이름과 로고',
    sizes: [{ l: '보통', s: [12, 3] }, { l: '크게', s: [16, 4] }],
    props: () => ({ tone: 'dark', lz: 50, showN: false, showS: false }),
    fields: [{ k: 'tone', type: 'seg', l: '글자 · 로고 톤', opts: toneOpts }, { k: '_logo', type: 'logo', l: '로고 사진 (매장 설정과 같아요)' },
      { k: 'lz', type: 'range', l: '로고 크기', min: 30, max: 100, step: 2, unit: '%', def: 88 },
      { k: 'lbg', type: 'seg', l: '로고 뒤 바탕판', def: '', opts: [{ v: '', l: '없음' }, { v: 'white', l: '흰색' }, { v: 'black', l: '검은색' }] },
      { type: 'head', l: '문구' },
      { k: 'nameT', type: 'ltext', l: '매장 이름', phRaw: '비워 두면 매장 설정 이름', col: 'nc', tog: 'showN' },
      { k: 'subT', type: 'ltext', l: '작은 글자', phRaw: 'SELF ORDER KIOSK', col: 'sc', tog: 'showS' },
      { type: 'head', l: '글자 크기' },
      ZF('zN', '매장 이름 크기', '.w-logo b', (p) => p.showN !== false), ZF('zS', '작은 글자 크기', '.w-logo small', (p) => p.showS !== false)],
    render(el, p) {
      const st = KX.state.store;
      el.innerHTML = '<div class="w-logo t-' + (p.tone || 'dark') + '">' + (st.logo ? '<span class="lgp' + (p.lbg ? ' b-' + p.lbg : '') + '" style="--lz:' + (p.lz || 88) + '"><img src="' + KX.logoSrc(st.logo, p.lbg ? p.lbg === 'black' && 'white' : p.tone === 'light' && 'white') + '" alt=""></span>' : '<span class="mk">' + esc((st.name || 'K').trim().charAt(0)) + '</span>') + (p.showN !== false || p.showS !== false ? '<div>' + (p.showN !== false ? '<b></b>' : '') + (p.showS !== false ? '<small></small>' : '') + '</div>' : '') + '</div>';
      const nb = $('b', el), sm = $('small', el), lim = $('.lgp img', el);
      // 로고 비율대로 칸을 잡아요 — 찌그러지거나 옆에 빈 자리가 생기지 않게
      if (lim) { if (p.showN === false && p.showS === false) lim.parentNode.classList.add('solo'); const fit = () => lim.naturalWidth && lim.parentNode.style.setProperty('--r', lim.naturalWidth / lim.naturalHeight); if (lim.complete) fit(); lim.onload = fit; }
      if (sm && p.subT && KX.tx(p.subT).trim()) sm.style.display = 'block'; // 직접 쓴 작은 글자는 보여요
      if (nb) nb.textContent = (p.nameT && KX.tx(p.nameT).trim()) || st.name;
      if (sm) sm.textContent = (p.subT && KX.tx(p.subT).trim()) || 'SELF ORDER KIOSK';
      parts(el, p, [['b', 'nc', 'zN'], ['small', 'sc', 'zS']]);
    }
  };

  /* ---------- 흐르는 공지 ---------- */
  W.notice = {
    name: '흐르는 공지', icon: 'bell', cat: '꾸미기', desc: '행사·안내를 띠로 흘려요',
    sizes: [{ l: '띠', s: [24, 2] }, { l: '두껍게', s: [24, 3] }],
    props: () => ({ text: L4('오늘의 이벤트를 입력하세요  ·  '), tone: 'accent', speed: 28, bleed: true }),
    fields: [
      { k: 'text', type: 'ltext', l: '공지 문구', col: 'tc' },
      ZF('zT', '공지 글자 크기', '.w-notice .mq span'),
      { k: 'tone', type: 'seg', l: '색', opts: [{ v: 'accent', l: '포인트색' }, { v: 'dark', l: '진하게' }, { v: 'light', l: '밝게' }] },
      { k: 'speed', type: 'range', l: '속도 (작을수록 빠름)', min: 10, max: 60, step: 2, unit: '초' },
      BLEED
    ],
    render(el, p) {
      const tx = esc(KX.tx(p.text));
      el.innerHTML = '<div class="w-notice t-' + (p.tone || 'accent') + '"><div class="mq" style="animation-duration:' + (p.speed || 28) + 's"><span>' + tx + '</span><span>' + tx + '</span><span>' + tx + '</span><span>' + tx + '</span></div></div>';
      parts(el, p, [['.mq span', 'tc', 'zT']]);
    }
  };

  /* ---------- 공지 카드 (관리자 > 공지사항에서 쓴 글) ---------- */
  // [API] 공지 목록 — 지금은 기기 안(state.notices)에 저장
  KX.notices = () => (KX.state.notices || (KX.state.notices = KX.DATA.defaultState().notices));
  KX.NOTICE_TAGS = { notice: '공지', event: '이벤트', info: '안내' };
  KX.liveNotices = () => KX.notices().filter((n) => n.on !== false).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.ts - a.ts);
  KX.openNotice = function (n) {
    const d = new Date(n.ts);
    const s = KX.ui.sheet({ mode: 'center', cls: 'nt-sheet', title: KX.tx(n.title), sub: (KX.NOTICE_TAGS[n.tag] || '공지') + ' · ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일', body: '<p class="nt-body"></p>' });
    $('.nt-body', s.body).textContent = KX.tx(n.body);
  };
  W.board = {
    name: '공지 카드', icon: 'bell', cat: '정보', desc: '관리자 > 공지사항에 쓴 글을 카드로 보여줘요',
    sizes: [{ l: '작게', s: [11, 6] }, { l: '넓게', s: [22, 6] }, { l: '크게', s: [22, 10] }],
    props: () => ({ skin: 'white', look: 'list', count: 3, showTag: true, showDate: true, showC: true, title: L4('') }),
    tileCol: true,
    fields: [
      { k: 'title', type: 'ltext', l: '카드 제목', phRaw: '공지사항', col: 'hc' },
      ZF('zH', '카드 제목 크기', '.w-board h4'),
      { k: 'look', type: 'seg', l: '보여주기', opts: [{ v: 'list', l: '목록' }, { v: 'one', l: '한 개씩 넘기기' }] },
      { k: 'count', type: 'range', l: '보여줄 개수', min: 1, max: 6, step: 1, unit: '개', when: (p) => p.look !== 'one' },
      { k: 'showTag', type: 'switch', l: '종류 (공지 · 이벤트 · 안내) 보이기' },
      { k: 'showDate', type: 'switch', l: '날짜 보이기' },
      SKINC
    ].concat(TILECOL),
    render(el, p, ctx) {
      const all = KX.liveNotices();
      const list = p.look === 'one' ? all : all.slice(0, p.count || 3);
      const ttl = (p.title && KX.tx(p.title).trim()) || '공지사항';
      const row = (n) => { const d = new Date(n.ts); return '<button class="nt-i" data-id="' + n.id + '">' + (p.showTag !== false ? '<em class="nt-tag t-' + (n.tag || 'notice') + '">' + esc(KX.NOTICE_TAGS[n.tag] || '공지') + '</em>' : '') + (n.pin ? '<i class="nt-pin">' + KX.ic('pin') + '</i>' : '') + '<b></b>' + (p.showDate !== false ? '<small class="tnum">' + (d.getMonth() + 1) + '.' + pad(d.getDate()) + '</small>' : '') + '</button>'; };
      el.innerHTML = '<div class="w-board tile sk-' + (p.skin || 'white') + ' l-' + (p.look || 'list') + '">' + code('NOTICE') + '<h4></h4><div class="nt-list">' +
        (list.length ? list.map(row).join('') : '<p class="nt-none">등록된 공지가 없어요</p>') + '</div>' + (p.look === 'one' && list.length > 1 ? '<div class="nt-dots">' + list.map((_, i) => '<i class="' + (i ? '' : 'on') + '"></i>').join('') + '</div>' : '') + '</div>';
      $('h4', el).textContent = ttl;
      parts(el, p, [['h4', 'hc', 'zH']]);
      $$('.nt-i', el).forEach((b, i) => { $('b', b).textContent = KX.tx(list[i].title); b.onclick = () => { if (!ctx || ctx.mode !== 'edit') KX.openNotice(list[i]); }; });
      // 한 개씩: 5초마다 다음 공지로
      if (p.look === 'one' && list.length > 1) {
        let k = 0; const items = $$('.nt-i', el), dots = $$('.nt-dots i', el);
        items.forEach((x, i) => x.classList.toggle('on', i === 0));
        const tm = setInterval(() => { k = (k + 1) % items.length; items.forEach((x, i) => x.classList.toggle('on', i === k)); dots.forEach((x, i) => x.classList.toggle('on', i === k)); }, 5000);
        return () => clearInterval(tm);
      }
    }
  };

  /* ---------- 리젠이 ---------- */
  W.regen = {
    name: '리젠이 도우미', icon: 'spark', cat: '꾸미기', desc: '누르면 메뉴 추천·도움말을 알려줘요',
    sizes: [{ l: '작게', s: [5, 6] }, { l: '보통', s: [7, 8] }, { l: '크게', s: [10, 13] }],
    props: () => ({ pose: 'c02_wave', bubble: L4('도와드릴까요?') }),
    fields: [{ k: 'pose', type: 'pose', l: '동작' }, { k: 'bubble', type: 'ltext', l: '말풍선 (비우면 숨김)', col: 'bc' }],
    render(el, p, ctx) {
      const bub = KX.tx(p.bubble);
      el.innerHTML = '<button class="w-regen"><img src="' + KX.char(p.pose || 'c02_wave') + '" alt="리젠이">' + (bub ? '<span class="bub"></span>' : '') + '</button>';
      if (bub) { const bb = $('.bub', el); bb.textContent = bub; if (p.bc && KX.colOf(p.bc)) bb.style.color = KX.colOf(p.bc); const bf = fontCss(p.bcF); if (bf) bb.style.setProperty('font-family', bf, 'important'); }
      el.firstChild.onclick = () => ctx.go('assistant');
    }
  };

  /* ---------- 도움말 버튼 (리젠이 얼굴 + 도움말) ---------- */
  W.help = {
    name: '도움말 버튼', icon: 'spark', cat: '버튼', desc: '누르면 리젠이가 주문 방법을 알려줘요',
    sizes: [{ l: '보통', s: [5, 3] }, { l: '넓게', s: [7, 3] }],
    props: () => ({ label: L4('도움말') }),
    fields: [{ k: 'label', type: 'ltext', l: '글자', col: 'wfg' }],
    render(el, p, ctx) {
      const lb = KX.tx(p.label) || { ko: '도움말', en: 'Help', ja: 'ヘルプ', zh: '帮助' }[KX.lang] || '도움말';
      el.innerHTML = '<button class="w-help"><span class="av"><img src="' + KX.char('c09_think') + '" alt=""><i>?</i></span><b></b></button>';
      $('b', el).textContent = KX.lang === 'ko' || !p.label ? lb : ({ en: 'Help', ja: 'ヘルプ', zh: '帮助' }[KX.lang] || lb);
      const hf = fontCss(p.wfgF); if (hf) $('b', el).style.setProperty('font-family', hf, 'important');
      el.firstChild.onclick = (e) => { e.stopPropagation(); ctx.go('assistant'); };
    }
  };

  /* ---------- 오늘의 추천 메뉴 ---------- */
  W.best = {
    name: '오늘의 추천 메뉴', icon: 'chart', cat: '정보', desc: '추천 배지가 붙은 메뉴를 보여줘요',
    sizes: [{ l: '한 줄', s: [15, 5] }, { l: '카드', s: [22, 8] }, { l: '세로', s: [11, 12] }],
    props: () => ({ count: 3, skin: 'white', showC: true }),
    tileCol: true,
    fields: [{ k: 'count', type: 'range', l: '보여줄 개수', min: 2, max: 4, step: 1, unit: '개' }, { k: 'look', type: 'seg', l: '모양', opts: [{ v: 'tile', l: '한 판' }, { v: 'cards', l: '메뉴별 카드' }] }, SKINC].concat(TILECOL),
    render(el, p, ctx) {
      // 홈의 추천 메뉴는 보여주기 전용 — 메뉴 화면 맨 위 '오늘의 추천'과 같은 목록
      const list = KX.todayPicks(p.count || 3);
      // 실사 사진 사용 (배경 없는 그림 cut 은 쓰지 않음)
      const pic = (i) => KX.thumb(i);
      // 메뉴별 카드: 제목은 카드 밖, 메뉴마다 카드 하나
      if (p.look === 'cards') {
        el.innerHTML = '<div class="w-bestc"><div class="hd"><b>' + esc(t('bestTitle')) + '</b></div><div class="ls" style="--n:' + list.length + '">' +
          list.map((i, k) => '<div class="it tile sk-' + (p.skin || 'white') + '" style="--d:' + k * 0.08 + 's">' + pic(i) + '<span><b>' + esc(KX.tx(i.name)) + '</b><small class="tnum">' + won(i.price) + '</small></span></div>').join('') + '</div></div>';
        return;
      }
      el.innerHTML = '<div class="w-best tile sk-' + (p.skin || 'white') + '"><div class="hd">' + code('PICK · ' + t('bestTitle')) + '<span class="more">' + KX.ic('arrow', 2.4) + '</span></div><div class="ls" style="--n:' + list.length + '">' +
        list.map((i, k) => '<button data-id="' + i.id + '" style="--d:' + k * 0.08 + 's">' + pic(i) + '<span><b>' + esc(KX.tx(i.name)) + '</b><small class="tnum">' + won(i.price) + '</small></span></button>').join('') + '</div></div>';
      el.firstChild.classList.add('view');
    }
  };

  /* 오늘의 추천 목록 — 추천(best) 배지 음료 먼저, 모자라면 다른 음료·메뉴로 채움 */
  KX.todayPicks = function (n, all) {
    const items = KX.state.menu.items.filter((i) => !i.hidden && !i.soldOut).sort((a, b) => (a.order || 0) - (b.order || 0));
    // 사장님이 직접 고른 목록이 있으면 그대로 (빼고 넣은 그대로 · 순서도 그대로) — all 이면 개수 제한 없이
    const mp = KX.state.menu.picks;
    if (Array.isArray(mp)) { const l = mp.map((id) => items.find((i) => i.id === id)).filter(Boolean); return all ? l : l.slice(0, n); }
    // 메뉴 화면 편집에서 '오늘의 추천'에 직접 끌어 넣은 메뉴가 맨 앞 (최근 넣은 순)
    const pinned = items.filter((i) => i.pickAt).sort((a, b) => b.pickAt - a.pickAt);
    if (pinned.length >= n) return pinned.slice(0, n);
    let list = items.filter((i) => (i.badges || []).indexOf('best') > -1 && pinned.indexOf(i) < 0);
    // 음료를 먼저 보여주는 건 카페 메뉴일 때만 — 음식점은 인기 메뉴를 그대로, 모자라면 아직 안 나온 분류부터 하나씩
    const cafe = (KX.state.menu.cats || []).some((c) => /커피|coffee/i.test((c.name && (c.name.ko || c.name.en)) || ''));
    if (!cafe) {
      const l = pinned.concat(list), seen = new Set(l.map((i) => i.cat));
      items.forEach((i) => { if (l.indexOf(i) < 0 && !seen.has(i.cat)) { seen.add(i.cat); l.push(i); } });
      return l.concat(items.filter((i) => l.indexOf(i) < 0)).slice(0, n);
    }
    if (list.length < n) list = list.concat(items.filter((i) => list.indexOf(i) < 0));
    const isDrink = (i) => ['c0', 'c1', 'c2'].indexOf(i.cat) > -1;
    const drinks = list.filter(isDrink).concat(items.filter((i) => isDrink(i) && list.indexOf(i) < 0));
    if (drinks.length >= n - pinned.length) list = drinks;
    return pinned.concat(list).slice(0, n);
  };

  /* ---------- 대기 현황 (새 위젯) ---------- */
  W.queue = {
    name: '대기 현황', icon: 'users', cat: '정보', desc: '지금 만들고 있는 주문 수와 예상 시간',
    sizes: [{ l: '타일', s: [7, 5] }, { l: '넓게', s: [11, 5] }],
    props: () => ({ skin: 'acc', per: 3, showC: true }),
    tileCol: true,
    fields: [SKINC, { k: 'per', type: 'range', l: '한 팀당 예상 시간', min: 1, max: 10, step: 1, unit: '분' }].concat(TILECOL),
    render(el, p) {
      const today = KX.ymd(new Date());
      const n = (KX.state.orders || []).filter((o) => o.status === 'new' && KX.ymd(o.ts) === today).length;
      const ready = { ko: '바로 준비돼요', en: 'Ready right away', ja: 'すぐにご用意', zh: '马上就好' }[KX.lang];
      el.innerHTML = '<div class="w-queue tile sk-' + (p.skin || 'acc') + '">' + code('WAITING') + '<b class="tnum">0</b><span class="eta"></span><div class="dots">' + Array.from({ length: Math.min(8, Math.max(n, 3)) }, (_, k) => '<i class="' + (k < n ? 'on' : '') + '" style="--d:' + k * 0.12 + 's"></i>').join('') + '</div></div>';
      const b = $('b', el);
      KX.countUp(b, n, (v) => t('teams', { n: v }), 900);
      $('.eta', el).textContent = n ? t('eta', { n: Math.max(2, n * (p.per || 3)) }) : ready;
    }
  };

  /* ---------- 이벤트 카드 (새 위젯) ---------- */
  W.promo = {
    name: '이벤트 카드', icon: 'tag', cat: '꾸미기', desc: '신메뉴·행사를 벤토 타일로 · 누르면 그 메뉴로',
    // 모양 = 카드 비율 (매장·포장과 같아요) · 모서리 둥글기는 모양 칸 안에
    sizeLabel: '모양', sizeWith: ['rad'], sizes: [{ l: '정사각', s: [11, 11], i: [1, 1] }, { l: '직사각', s: [22, 8], i: [3, 2] }, { l: '작은 직사각', s: [22, 5], i: [3, 1] }],
    props: () => ({ skin: 'dark', rad: 44, pfit: '', pz: 1, px: 50, py: 50, code: L4('NEW MENU'), title: L4('새로 나온\n대표 메뉴'), sub: L4('오늘부터 만나보세요'), chips: L4(''), photo: '', item: '' }),
    fields: [
      { k: 'rad', type: 'range', l: '모서리 둥글기', min: 0, max: 120, step: 2, unit: 'px' },
      { k: 'photo', type: 'image', l: '사진' },
      // 사진 위치 — 잘려 보이면 통째로 보이게 하거나, 확대·위치를 옮겨요
      { k: 'pfit', type: 'seg', l: '사진 맞춤', opts: [{ v: '', l: '자동' }, { v: 'cover', l: '꽉 채우기' }, { v: 'contain', l: '통째로 보이기' }] },
      { k: 'pz', type: 'range', l: '사진 확대', min: 0.5, max: 3, step: 0.05 },
      { k: 'px', type: 'range', l: '사진 좌우 위치', min: 0, max: 100, step: 1, unit: '%' },
      { k: 'py', type: 'range', l: '사진 위아래 위치', min: 0, max: 100, step: 1, unit: '%' },
      { k: 'item', type: 'item', l: '누르면 열 메뉴' },
      SKIN,
      { type: 'colors', items: [{ k: 'bg', l: '바탕' }, { k: 'fg', l: '글자 전체' }] },
      { type: 'head', l: '문구' },
      { k: 'code', type: 'ltext', l: '작은 코드', col: 'cc' },
      { k: 'title', type: 'ltext', l: '제목', multi: true, col: 'tc' },
      { k: 'sub', type: 'ltext', l: '설명', col: 'sc' },
      { k: 'chips', type: 'ltext', l: '태그 (/ 로 나눠요)', col: 'hc' },
      { type: 'head', l: '글자 설정' },
      ZF('zC', '작은 코드 크기', '.w-promo .t-code'), ZF('zT', '제목 크기', '.w-promo h3'),
      ZF('zS', '설명 크기', '.w-promo .pt > p', (p) => !!(p.sub && KX.tx(p.sub).trim())), ZF('zH', '태그 크기', '.w-promo .feat span', (p) => !!(p.chips && KX.tx(p.chips).trim()))
    ],
    render(el, p, ctx) {
      const it = p.item && KX.state.menu.items.find((i) => i.id === p.item);
      const photo = p.photo || (it && it.img) || '';
      const chips = String(KX.tx(p.chips) || '').split(/[\/·]/).map((s) => s.trim()).filter(Boolean);
      el.innerHTML = '<button class="w-promo tile sk-' + (p.skin || 'dark') + '"><div class="pt">' + code(KX.tx(p.code) || 'EVENT') + '<h3></h3><p></p>' + (chips.length ? '<div class="feat">' + chips.map((c) => '<span>' + esc(c) + '</span>').join('') + '</div>' : '') + '</div><div class="pm">' + (photo.indexOf('emoji:') === 0 || (!photo && it) ? KX.thumb(it || { id: 'x', img: photo }) : photo ? '<i class="thumb ' + KX.pkOf(photo) + '" style="background-image:url(&quot;' + photo + '&quot;)"></i>' : '') + '</div></button>';
      $('h3', el).innerHTML = esc(KX.tx(p.title)).replace(/\n/g, '<br>');
      // 직접 고른 색 (auto 면 타일 색 그대로)
      const cv = (v) => ({ white: '#FFFFFF', ink: 'var(--ink)', ac: 'var(--ac)' }[v] || (/^#/.test(v || '') ? v : ''));
      const bg = cv(p.bg), fg = cv(p.fg), card = el.firstChild;
      if (bg) { card.style.background = bg; card.classList.add('cbg'); }
      if (fg) { card.style.color = fg; card.classList.add('cfg'); }
      if (p.rad != null) card.style.borderRadius = p.rad + 'px';
      // 사진 맞춤 · 확대 · 위치 — 틀은 그대로 두고 안쪽 사진만 움직여요
      const th = $('.pm .thumb:not(.emo)', el);
      if (th && (p.pfit || (p.pz != null && p.pz !== 1) || (p.px != null && p.px !== 50) || (p.py != null && p.py !== 50))) {
        const x = p.px == null ? 50 : p.px, y = p.py == null ? 50 : p.py, z = Number(p.pz) || 1;
        const bgi = th.style.backgroundImage; th.style.backgroundImage = ''; th.classList.add('pmz');
        const im = document.createElement('b'); im.className = 'pmi';
        im.style.backgroundImage = bgi;
        im.style.backgroundSize = p.pfit === 'contain' || (!p.pfit && th.classList.contains('pk')) ? 'contain' : 'cover';
        im.style.backgroundPosition = x + '% ' + y + '%';
        im.style.transform = 'scale(' + z + ')'; im.style.transformOrigin = x + '% ' + y + '%';
        // 카페 사진 묶음은 바탕이 크림색이라 남는 자리도 같은 색으로 채워요
        if (/assets\/menu\/cafe\//.test(bgi)) th.style.backgroundColor = '#f8efe7';
        th.appendChild(im);
      }
      const sub = KX.tx(p.sub); if (sub) $('p', el).textContent = sub; else $('p', el).remove();
      parts(el, p, [['.pt > .t-code', 'cc', 'zC'], ['h3', 'tc', 'zT'], ['.pt > p', 'sc', 'zS'], ['.feat span', 'hc', 'zH']]);
      el.firstChild.onclick = () => (it ? ctx.go('item', it.id) : ctx.go('start'));
    }
  };

  /* ---------- 직원 호출 / 쉬운 모드 / 영업시간 ---------- */
  W.call = {
    name: '직원 호출', icon: 'bell', cat: '버튼', desc: '누르면 관리자 화면에 알림', sizes: [{ l: '버튼', s: [4, 2] }, { l: '넓게', s: [6, 3] }],
    props: () => ({}), fields: [],
    render(el, p, ctx) { el.innerHTML = '<button class="w-pillbtn pill sk-white">' + KX.ic('bell') + '<span>' + esc(t('call')) + '</span></button>'; el.firstChild.onclick = (e) => { KX.ui.shake(e.currentTarget.querySelector('svg'), 'buzz'); ctx.go('call'); }; }
  };
  // 말로 주문하기 — 누르면 말(또는 글)로 주문하는 창 (voice.js)
  W.voice = {
    name: '말로 주문하기', icon: 'mic', cat: '버튼', desc: '말로 메뉴 · 옵션 · 수량을 말하면 담고 결제까지 (한국어 · 영어 · 일본어 · 중국어)', sizes: [{ l: '버튼', s: [4, 2] }, { l: '넓게', s: [6, 3] }],
    props: () => ({}), fields: [],
    render(el, p, ctx) { el.innerHTML = '<button class="w-pillbtn pill sk-white">' + KX.ic('mic') + '<span>' + esc(t('voiceBtn')) + '</span></button>'; el.firstChild.onclick = () => ctx.go('voice'); }
  };
  W.a11y = {
    name: '쉬운 모드', icon: 'a11y', cat: '버튼', desc: '휠체어·어르신용 낮은 화면 + 큰 글씨', sizes: [{ l: '버튼', s: [4, 2] }, { l: '넓게', s: [6, 3] }],
    props: () => ({}), fields: [],
    render(el, p, ctx) { el.innerHTML = '<button class="w-pillbtn pill sk-white">' + KX.ic('a11y') + '<span>' + esc(t('a11y')) + '</span></button>'; el.firstChild.onclick = () => ctx.go('a11y'); }
  };
  W.hours = {
    name: '영업 시간', icon: 'clock', cat: '정보', desc: '지금 영업 중인지 표시', sizeLabel: '모양', sizes: [{ l: '띠', s: [11, 2], set: { style: 'pill' } }, { l: '타일', s: [13, 4], set: { style: 'tile' } }],
    props: () => ({ style: 'pill' }),
    fields: [{ type: 'head', l: '문구' }, { type: 'colors', items: [{ k: 'nc', l: '영업 중' }, { k: 'sc', l: '시간' }] },
      ZF('zN', '영업 중 크기', '.w-hours b'), ZF('zS', '시간 크기', '.w-hours .tnum')],
    render(el, p) {
      const st = KX.state.store, d = new Date(), now = pad(d.getHours()) + ':' + pad(d.getMinutes());
      const open = now >= st.hours.open && now < st.hours.close;
      if (p.style === 'tile') el.innerHTML = '<div class="w-hours s-tile tile sk-white ' + (open ? 'open' : '') + '">' + code('OPEN HOURS') + '<div class="hr"><i></i><b>' + esc(t(open ? 'open' : 'close')) + '</b><span class="tnum">' + st.hours.open + ' – ' + st.hours.close + '</span></div></div>';
      else el.innerHTML = '<div class="w-hours pill sk-white ' + (open ? 'open' : '') + '"><i></i><b>' + esc(t(open ? 'open' : 'close')) + '</b><span class="tnum">' + st.hours.open + ' – ' + st.hours.close + '</span></div>';
      parts(el, p, [['b', 'nc', 'zN'], ['.tnum', 'sc', 'zS']]);
    }
  };

  /* ---------- 색 블록 ---------- */
  W.shape = {
    name: '색 블록', icon: 'layers', cat: '꾸미기', desc: '배경 면·포인트 면 만들기',
    sizes: [{ l: '작게', s: [11, 8] }, { l: '넓게', s: [22, 12] }, { l: '화면 위쪽', s: [24, 20] }],
    props: () => ({ color: '', color2: '', radius: 44, opacity: 1, bleed: false }),
    fields: [
      { type: 'colors', items: [{ k: 'color', l: '색' }, { k: 'color2', l: '그라데이션 끝' }] },
      { k: 'radius', type: 'range', l: '모서리 둥글기', min: 0, max: 300, step: 4, unit: 'px' },
      { k: 'opacity', type: 'range', l: '진하기', min: 0.1, max: 1, step: 0.05 },
      BLEED
    ],
    render(el, p) {
      const c1 = !p.color || p.color === 'ac' ? 'var(--ac-2)' : p.color;
      const c2 = p.color2 && p.color2 !== 'none' ? (p.color2 === 'ac' ? 'var(--ac)' : p.color2) : !p.color || p.color === 'ac' ? 'var(--ac-deep)' : c1;
      el.innerHTML = '<div class="w-shape"></div>';
      Object.assign(el.firstChild.style, { background: 'linear-gradient(150deg,' + c1 + ',' + c2 + ')', borderRadius: (p.bleed ? 0 : p.radius || 0) + 'px', opacity: p.opacity == null ? 1 : p.opacity });
    }
  };

  /* 메뉴 사진(또는 이모지 자리) 공용 */
  // 통째로 보여줄 상품 사진: pk 크림 바탕(카페 · 샐러드) · pkb 옅은 회청 바탕(문구, 투명 사진)
  KX.pkOf = (s) => (/^assets\/menu\/stationery-cut\//.test(s || '') ? 'pk pkb ' : /^assets\/menu\/(cafe|salad)\//.test(s || '') ? 'pk ' : /^assets\/menu\/[a-z]+-cut\//.test(s || '') ? 'pk pkc ' : '');
  KX.thumb = function (item, cls) {
    const s = (item && item.img) || '';
    if (s.indexOf('emoji:') === 0) {
      const hue = (String(item.id || 'x').split('').reduce((a, c) => a + c.charCodeAt(0), 0) * 47) % 360;
      return '<i class="thumb emo ' + (cls || '') + '" style="--h:' + hue + '"><span>' + s.slice(6) + '</span></i>';
    }
    if (!s) return '<i class="thumb emo ' + (cls || '') + '" style="--h:220"><span>🍽️</span></i>';
    // 사진 테마가 켜져 있고 누끼가 있으면 — 테마 배경 위에 누끼를 올려요
    const th = KX.state && KX.state.menu && KX.state.menu.photoTheme;
    if (th && item.cut && KX.themeBg) return '<i class="thumb th ' + (cls || '') + '" style="background-image:url(&quot;' + item.cut + '&quot;),url(&quot;' + KX.themeBg(th) + '&quot;)"></i>';
    // 바탕이 고른 상품 사진(카페 사진 묶음)은 잘리지 않게 통째로 보여줘요 — 바탕색을 사진 바탕과 맞춰요
    const pk = KX.pkOf(s);
    return '<i class="thumb ' + pk + (cls || '') + '" style="background-image:url(&quot;' + s + '&quot;)"></i>';
  };

  /* 위젯 하나 그리기 (위치 포함) — 홈 화면·편집기·템플릿 미리보기 공용
     격자: 가로 24칸(45px) × 세로 40칸. 세로 칸 높이(rh)는 화면 비율에 맞춰 kiosk.js가 정해요 */
  KX.GRID = KX.GRID || { c: 24, r: 40, cw: 45, rh: 48 };
  KX.renderWidget = function (w, ctx, grid) {
    const def = W[w.type];
    const el = h('<div class="wd"></div>');
    el.dataset.id = w.id; el.dataset.type = w.type;
    if (w.props && w.props.bleed) el.classList.add('bleed');
    // 끝까지 붙는 위젯도 위아래는 다른 타일과 같은 20px 간격을 지키게 (화면 맨 위·맨 아래에 붙을 때만 틈 없이)
    if (w.props && w.props.bleed && w.y > 0.01) el.classList.add('gy-t');
    if (w.props && w.props.bleed && w.y + w.h < 39.99) el.classList.add('gy-b');
    if (w.props && w.props.square) el.classList.add('sq');
    if (w.props && w.props.bgfull) el.classList.add('bgfull'); // 화면 전체 배경 사진 // 정사각 유지 (세로가 긴 화면에서도)
    KX.placeWidget(el, w, grid);
    const body = h('<div class="wd-in"></div>');
    el.appendChild(body);
    let cleanup = null;
    if (def) { try { cleanup = def.render(body, Object.assign(def.props(), w.props), ctx) || null; } catch (e) { console.error(e); } }
    // 모든 위젯 공통 배경색 · 글자색 (위젯에 따로 색 칸이 없을 때 편집창에 붙어요)
    if (w.props) {
      const bg = colOf(w.props.wbg), fg = colOf(w.props.wfg);
      if (bg) { body.style.setProperty('--w-bg', bg); body.classList.add('wc-bg'); body.classList.toggle('bg-none', bg === 'transparent'); }
      if (fg) { body.style.setProperty('--w-fg', fg); body.classList.add('wc-fg'); }
    }
    // 타일 위젯 공통 — 직접 고른 색 · 작은 코드 (CSS 변수라 나중에 바뀌는 글자에도 그대로)
    if (def && def.tileCol && w.props) {
      const p = w.props;
      [['bg', 'tbg'], ['fg', 'fg'], ['n', 'nc'], ['s', 'sc'], ['c', 'cc'], ['p', 'pc']].forEach(([k, pk]) => { const v = colOf(p[pk]); if (v) { body.style.setProperty('--t-' + k, v); body.classList.add('tc-' + k); } });
      if (p.tbg === 'transparent') body.classList.add('bg-none');
      if (p.showC === false) body.classList.add('no-c');
      // 부분별 크기 (CSS 변수라 안에서 다시 그려도 그대로 · 전체 글자 크기와 곱해요)
      const fz = p.fz || 1;
      [['c', 'zC'], ['n', 'zN'], ['s', 'zS']].forEach(([k, zk]) => { if (p[zk] != null && p[zk] !== 1) { body.style.setProperty('--tz-' + k, p[zk] * fz); body.classList.add('tz-' + k); } });
      const ct = p.codeT && KX.tx(p.codeT).trim(); const ce = ct && $('.t-code', body); if (ce) ce.textContent = ct;
    }
    if (w.props) { const cf = fontCss(w.props.ccF); if (cf) $$('.t-code', body).forEach((n) => n.style.setProperty('font-family', cf, 'important'));
      // 타일의 큰 글자(b) 글꼴 — 주문 시작 버튼 글자 등
      const nf = fontCss(w.props.ncF); if (nf) $$('.tile > b', body).forEach((n) => n.style.setProperty('font-family', nf, 'important')); }
    if (w.props && w.props.fz && w.props.fz !== 1) KX.zoomText(body, w.props.fz);
    if (w.props && w.props.ff) { const f = KX.loadFont(w.props.ff); if (f && f.css) { body.style.setProperty('--wff', f.css); body.classList.add('ff'); } }
    el._cleanup = cleanup;
    return el;
  };
  /* 글꼴 — 고르면 그때 구글 폰트에서 불러와요 (기본은 SUIT) */
  KX.FONTS = [
    { v: '', l: '기본', css: '' },
    { v: 'gothic', l: '고딕', css: '"Noto Sans KR", sans-serif', g: 'Noto+Sans+KR:wght@400;700;900' },
    { v: 'serif', l: '명조', css: '"Nanum Myeongjo", serif', g: 'Nanum+Myeongjo:wght@400;700;800' },
    { v: 'round', l: '둥근', css: '"Gowun Dodum", sans-serif', g: 'Gowun+Dodum' },
    { v: 'cute', l: '귀여운', css: '"Jua", sans-serif', g: 'Jua' },
    { v: 'bold', l: '굵은 제목', css: '"Black Han Sans", sans-serif', g: 'Black+Han+Sans' },
    { v: 'hand', l: '손글씨', css: '"Nanum Pen Script", cursive', g: 'Nanum+Pen+Script' },
    { v: 'brush', l: '붓글씨', css: '"East Sea Dokdo", cursive', g: 'East+Sea+Dokdo' }
  ];
  const fontLoaded = {};
  KX.loadFont = function (v) {
    const f = KX.FONTS.find((x) => x.v === v);
    if (!f || !f.g || fontLoaded[v]) return f;
    fontLoaded[v] = true;
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + f.g + '&display=swap';
    document.head.appendChild(l);
    return f;
  };

  /* 글자 크기 — 위젯 크기는 그대로 두고 글자가 든 요소만 키우거나 줄여요 (겹쳐서 두 번 커지지 않게 가장 바깥 것만) */
  KX.zoomText = function (root, z) {
    const walk = (el, inZ) => {
      for (const ch of el.children) {
        if (ch.tagName === 'svg' || ch.tagName === 'IMG') continue;
        const hasText = [...ch.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (!inZ && hasText) { ch.style.zoom = (parseFloat(ch.style.zoom) || 1) * z; /* 부분별 크기(제목 크기 등)와 곱해요 */ walk(ch, true); } else walk(ch, inZ);
      }
    };
    walk(root, false);
  };
  KX.placeWidget = function (el, w, grid) {
    const G = grid || KX.GRID;
    Object.assign(el.style, { left: w.x * G.cw + 'px', top: w.y * G.rh + 'px', width: w.w * G.cw + 'px', height: w.h * G.rh + 'px', zIndex: (w.z || 0) + 1 });
  };
  KX.cleanupWidgets = function (host) { $$('.wd', host).forEach((n) => n._cleanup && n._cleanup()); };
})();
