/* =========================================================
   banner.js — 배너 직접 만들기 (어택라이브 배너 기능 계승)
   spec → 캔버스로 그려 사진(dataURL)으로 만듦. 슬라이드·사진 위젯에서 사용
   ========================================================= */
(function () {
  'use strict';
  const KX = window.KX, { h, esc, $, $$ } = KX;
  const B = (KX.banner = {});
  const memo = new Map();
  const imgCache = new Map();
  const loadImg = (src) => {
    if (!imgCache.has(src)) imgCache.set(src, new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));
    return imgCache.get(src);
  };

  function cover(ctx, img, x, y, w, h) {
    const r = Math.max(w / img.width, h / img.height), iw = img.width * r, ih = img.height * r;
    ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function wrap(ctx, text, maxW) {
    const out = [];
    String(text || '').split('\n').forEach((para) => {
      let line = '';
      for (const ch of para) { if (ctx.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; } else line += ch; }
      out.push(line);
    });
    return out;
  }

  B.render = async function (spec) {
    const key = JSON.stringify(spec);
    if (memo.has(key)) return memo.get(key);
    const p = (async () => {
      const F = '"Pretendard Variable", Pretendard, "Malgun Gothic", sans-serif';
      try { await Promise.all([document.fonts.load('850 80px ' + F), document.fonts.load('600 40px ' + F)]); } catch (e) {}
      const W = spec.w || 1080, H = spec.h || 1080, u = Math.min(W, H * 1.15) / 1080;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      const bg = spec.bg || { type: 'grad', from: '#D9653B', to: '#F2A65A', angle: 135 };
      let dark = true;
      if (bg.type === 'image' && bg.src) {
        const im = await loadImg(bg.src);
        ctx.fillStyle = '#222'; ctx.fillRect(0, 0, W, H);
        if (im) cover(ctx, im, 0, 0, W, H);
        const g = ctx.createLinearGradient(0, H * 0.25, 0, H);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (bg.dim == null ? 0.5 : bg.dim + 0.25) + ')');
        ctx.fillStyle = 'rgba(0,0,0,' + (bg.dim == null ? 0.2 : bg.dim * 0.5) + ')'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      } else {
        const a = ((bg.angle == null ? 135 : bg.angle) * Math.PI) / 180;
        const g = ctx.createLinearGradient(W / 2 - Math.cos(a) * W / 2, H / 2 - Math.sin(a) * H / 2, W / 2 + Math.cos(a) * W / 2, H / 2 + Math.sin(a) * H / 2);
        g.addColorStop(0, bg.from || '#D9653B'); g.addColorStop(1, bg.to || bg.from || '#F2A65A');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // 은은한 빛 번짐
        const rg = ctx.createRadialGradient(W * 0.85, H * 0.1, 0, W * 0.85, H * 0.1, Math.max(W, H) * 0.7);
        rg.addColorStop(0, 'rgba(255,255,255,.28)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
        dark = KX.color.lum(KX.color.mix(bg.from || '#000', bg.to || bg.from || '#000', 0.5)) < 0.45;
      }
      const ink = spec.ink || (dark ? '#FFFFFF' : '#1B1A17');
      const pad = 80 * u;
      const lay = spec.layout || 'bottom';
      // 사진 (원형)
      let textW = W - pad * 2;
      if (spec.photo && lay === 'left') {
        const im = await loadImg(spec.photo);
        const R = Math.min(H * 0.38, W * 0.3);
        const cx = W - R * 0.95, cy = H / 2 + (H > W ? H * 0.12 : 0);
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 60 * u; ctx.shadowOffsetY = 24 * u;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R - 10 * u, 0, Math.PI * 2); ctx.clip(); if (im) cover(ctx, im, cx - R, cy - R, R * 2, R * 2); ctx.restore();
        textW = W - R * 2 - pad * 1.2;
      }
      if (spec.char) {
        const im = await loadImg(KX.char(spec.char));
        if (im) { const ch = H * 0.42, cw = ch * im.width / im.height; ctx.drawImage(im, W - cw - pad * 0.4, H - ch - pad * 0.2, cw, ch); textW = Math.min(textW, W - cw - pad * 1.2); }
      }
      // 글자 크기
      const tS = (spec.titleSize || 1) * 92 * u, sS = 38 * u, eS = 28 * u;
      ctx.textBaseline = 'top';
      ctx.font = '850 ' + tS + 'px ' + F;
      const tl = wrap(ctx, spec.title, textW);
      ctx.font = '500 ' + sS + 'px ' + F;
      const sl = spec.sub ? wrap(ctx, spec.sub, textW) : [];
      const blockH = (spec.eyebrow ? eS * 2.6 : 0) + tl.length * tS * 1.16 + (sl.length ? sS * 0.6 + sl.length * sS * 1.45 : 0) + (spec.tag ? sS * 3 : 0);
      const center = lay === 'center';
      let y = lay === 'bottom' ? H - pad - blockH : (H - blockH) / 2 + (lay === 'left' && H > W ? -H * 0.15 : 0);
      const x = center ? W / 2 : pad;
      ctx.textAlign = center ? 'center' : 'left';
      if (spec.eyebrow) {
        ctx.font = '800 ' + eS + 'px ' + F;
        const ew = ctx.measureText(spec.eyebrow).width + eS * 1.6;
        rr(ctx, center ? x - ew / 2 : x, y, ew, eS * 1.85, eS * 0.93);
        ctx.fillStyle = dark ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.08)'; ctx.fill();
        ctx.fillStyle = ink; ctx.fillText(spec.eyebrow, center ? x : x + eS * 0.8, y + eS * 0.45);
        y += eS * 2.6;
      }
      ctx.font = '850 ' + tS + 'px ' + F; ctx.fillStyle = ink;
      tl.forEach((l) => { ctx.fillText(l, x, y); y += tS * 1.16; });
      if (sl.length) { y += sS * 0.6; ctx.font = '500 ' + sS + 'px ' + F; ctx.globalAlpha = 0.86; sl.forEach((l) => { ctx.fillText(l, x, y); y += sS * 1.45; }); ctx.globalAlpha = 1; }
      if (spec.tag) {
        y += sS * 0.8; ctx.font = '800 ' + sS + 'px ' + F;
        const tw = ctx.measureText(spec.tag).width + sS * 1.4;
        rr(ctx, center ? x - tw / 2 : x, y, tw, sS * 1.8, sS * 0.9); ctx.fillStyle = dark ? '#FFFFFF' : '#1B1A17'; ctx.fill();
        ctx.fillStyle = dark ? (bg.from || '#222') : '#FFFFFF'; ctx.fillText(spec.tag, center ? x : x + sS * 0.7, y + sS * 0.42);
      }
      return c.toDataURL('image/jpeg', 0.88);
    })();
    memo.set(key, p);
    return p;
  };

  /* 슬라이드/사진 소스 해석: {src} | {banner:spec} | {bannerId} */
  B.resolve = async function (s) {
    if (!s) return '';
    if (s.src) return s.src;
    if (s.bannerId) { const b = (KX.state.banners || []).find((x) => x.id === s.bannerId); return b ? b.src : ''; }
    if (s.banner) return B.render(s.banner);
    return '';
  };

  /* ---------- 배경 프리셋 (포인트 색에서 자동 + 시즌) ---------- */
  B.presets = function () {
    const ac = (KX.state.theme && KX.state.theme.accent) || '#D9653B';
    const m = KX.color.mix;
    return [
      { from: ac, to: m(ac, '#FFD39A', 0.45), angle: 135, name: '포인트' },
      { from: m(ac, '#000', 0.25), to: ac, angle: 160, name: '딥' },
      { from: m(ac, '#fff', 0.75), to: m(ac, '#fff', 0.5), angle: 140, name: '파스텔' },
      { from: '#1F4D3A', to: '#2E6B4F', angle: 150, name: '크리스마스' },
      { from: '#B3261E', to: '#E8504A', angle: 135, name: '레드' },
      { from: '#15171C', to: '#3A3F4A', angle: 150, name: '블랙' },
      { from: '#F6D58E', to: '#E2A23B', angle: 150, name: '버터' },
      { from: '#7A6CF0', to: '#B7A8FF', angle: 135, name: '라벤더' },
      { from: '#1E88C7', to: '#6CC6F0', angle: 135, name: '오션' },
      { from: '#F7C7CF', to: '#D9667E', angle: 150, name: '로즈' }
    ];
  };

  /* =========================================================
     배너 만들기 창 → Promise<banner | null>
     ========================================================= */
  B.open = function (init, keepId) { // keepId: 이미 있는 배너를 고칠 때 — 같은 자리 · 같은 id 로 덮어써요
    return new Promise((resolve) => {
      const presets = B.presets();
      const spec = Object.assign({ w: 1080, h: 1920, layout: 'bottom', bg: Object.assign({ type: 'grad' }, presets[0]), eyebrow: 'NEW', title: '새로 나온\n대표 메뉴', sub: '오늘부터 만나보세요', tag: '', photo: '', char: '' }, KX.clone(init || {}));
      const sizes = [{ v: '1080x1920', l: '세로 전체' }, { v: '1080x1080', l: '정사각' }, { v: '1080x760', l: '가로 배너' }];
      const el = h('<div class="bm">' +
        '<div class="bm-prev"><div class="bm-canvas"><img alt=""></div><p class="bm-tip">미리보기 · 저장하면 사진 슬라이드·사진 위젯에서 고를 수 있어요</p></div>' +
        '<div class="bm-form">' +
        '<div class="fld"><span>크기</span><div data-k="size"></div></div>' +
        '<div class="fld"><span>글자 배치</span><div data-k="layout"></div></div>' +
        '<div class="fld"><span>배경</span><div class="bm-bgs"></div><div class="row" style="margin-top:.6em"><button class="kb ghost sm" data-a="bgcolor">' + KX.ic('palette') + '직접 색 고르기</button><button class="kb ghost sm" data-a="bgimg">' + KX.ic('image') + '사진 배경</button></div><div class="bm-dim hide" style="margin-top:.8em"><span style="font-size:.8em;color:var(--gray)">사진 어둡게</span><input type="range" class="range" min="0" max="80" data-k="dim"></div></div>' +
        '<label class="fld"><span>작은 머리글</span><input class="inp" data-k="eyebrow" maxlength="24"></label>' +
        '<label class="fld"><span>제목 (줄바꿈 가능)</span><textarea class="inp" data-k="title" rows="2" style="min-height:4.2em"></textarea></label>' +
        '<label class="fld"><span>설명</span><input class="inp" data-k="sub" maxlength="60"></label>' +
        '<label class="fld"><span>가격·태그</span><input class="inp" data-k="tag" maxlength="20" placeholder="예) 9,900원"></label>' +
        '<div class="fld"><span>메뉴 사진 (원형)</span><div class="bm-photos"></div></div>' +
        '<div class="fld"><span>리젠이 스티커</span><div class="bm-chars"></div></div>' +
        '</div></div>');
      const img = $('.bm-canvas img', el);
      const redraw = KX.debounce(async () => {
        $('.bm-canvas', el).style.aspectRatio = spec.w + '/' + spec.h;
        img.src = await B.render(spec);
      }, 120);
      // 크기·배치
      $('[data-k=size]', el).appendChild(KX.ui.seg(sizes, spec.w + 'x' + spec.h, (v) => { const [w, hh] = v.split('x').map(Number); spec.w = w; spec.h = hh; redraw(); }));
      $('[data-k=layout]', el).appendChild(KX.ui.seg([{ v: 'bottom', l: '아래' }, { v: 'left', l: '왼쪽 + 사진' }, { v: 'center', l: '가운데' }], spec.layout, (v) => { spec.layout = v; redraw(); }));
      // 배경 프리셋
      const bgs = $('.bm-bgs', el);
      const paintBgs = () => { $$('button', bgs).forEach((b, i) => b.classList.toggle('on', spec.bg.type === 'grad' && spec.bg.from === presets[i].from && spec.bg.to === presets[i].to)); };
      presets.forEach((p) => { const b = h('<button type="button" title="' + p.name + '"></button>'); b.style.background = 'linear-gradient(' + p.angle + 'deg,' + p.from + ',' + p.to + ')'; b.onclick = () => { spec.bg = Object.assign({ type: 'grad' }, p); $('.bm-dim', el).classList.add('hide'); paintBgs(); redraw(); }; bgs.appendChild(b); });
      paintBgs();
      $('[data-a=bgcolor]', el).onclick = async () => { const c = await KX.ui.colorPick(spec.bg.from || '#D9653B', null, '배경 색'); if (c) { spec.bg = { type: 'grad', from: c, to: KX.color.mix(c, '#FFFFFF', 0.35), angle: 140 }; paintBgs(); redraw(); } };
      $('[data-a=bgimg]', el).onclick = async () => { const src = await KX.ui.pickImage(1600); if (src) { spec.bg = { type: 'image', src, dim: 0.35 }; $('.bm-dim', el).classList.remove('hide'); $('[data-k=dim]', el).value = 35; paintBgs(); redraw(); } };
      if (spec.bg.type === 'image') { $('.bm-dim', el).classList.remove('hide'); $('[data-k=dim]', el).value = Math.round((spec.bg.dim || 0) * 100); }
      $('[data-k=dim]', el).oninput = (e) => { spec.bg.dim = e.target.value / 100; redraw(); };
      ['eyebrow', 'title', 'sub', 'tag'].forEach((k) => { const i = $('[data-k=' + k + ']', el); i.value = spec[k] || ''; i.oninput = () => { spec[k] = i.value; redraw(); }; });
      // 사진
      const ph = $('.bm-photos', el);
      const photoList = [''].concat(Array.from(new Set(KX.state.menu.items.map((i) => i.img).filter((s) => s && s.indexOf('emoji:') !== 0))));
      const paintPh = () => $$('button', ph).forEach((b) => b.classList.toggle('on', b.dataset.v === (spec.photo || '')));
      photoList.forEach((s) => { const b = h('<button type="button"></button>'); b.dataset.v = s; if (s) b.style.backgroundImage = 'url("' + s + '")'; else b.innerHTML = '<small>없음</small>'; b.onclick = () => { spec.photo = s; if (s && spec.layout === 'bottom') spec.layout = 'left'; paintPh(); redraw(); }; ph.appendChild(b); });
      const up = h('<button type="button" class="up">' + KX.ic('plus') + '</button>'); up.onclick = async () => { const s = await KX.ui.pickImage(900); if (s) { spec.photo = s; const b = h('<button type="button"></button>'); b.dataset.v = s; b.style.backgroundImage = 'url("' + s + '")'; b.onclick = () => { spec.photo = s; paintPh(); redraw(); }; ph.insertBefore(b, up); paintPh(); redraw(); } }; ph.appendChild(up);
      // 다른 업종 메뉴 사진까지 분류 탭에서 골라요
      if (KX.editor && KX.editor.pickSource) {
        const al = h('<button type="button" class="all"><small>전체 메뉴</small></button>'); al.dataset.v = '-';
        al.onclick = async () => {
          const r = await KX.editor.pickSource(false), src = r[0] && await KX.banner.resolve(r[0]); if (!src) return;
          spec.photo = src; if (spec.layout === 'bottom') spec.layout = 'left';
          if (!$$('button', ph).some((x) => x.dataset.v === src)) { const b = h('<button type="button"></button>'); b.dataset.v = src; b.style.backgroundImage = 'url("' + src + '")'; b.onclick = () => { spec.photo = src; paintPh(); redraw(); }; ph.insertBefore(b, ph.children[1] || null); }
          paintPh(); redraw();
        };
        ph.insertBefore(al, ph.children[1] || null);
      }
      paintPh();
      const chs = $('.bm-chars', el);
      ['', 'c02_wave', 'c03_thumb', 'c04_heart', 'c05_jump', 'c15_idea', 'c16_party', 'c18_trophy', 'c17_bow'].forEach((c) => { const b = h('<button type="button"></button>'); b.dataset.v = c; b.innerHTML = c ? '<img src="' + KX.char(c) + '" alt="">' : '<small>없음</small>'; b.onclick = () => { spec.char = c; $$('button', chs).forEach((x) => x.classList.toggle('on', x.dataset.v === c)); redraw(); }; chs.appendChild(b); });
      $$('button', chs).forEach((x) => x.classList.toggle('on', x.dataset.v === (spec.char || '')));
      redraw();
      const s = KX.ui.sheet({ title: '배너 만들기', sub: '글자와 배경만 고르면 세련된 배너가 완성돼요', mode: 'center', cls: 'bm-sheet', body: el, foot: '<button class="kb ghost" data-a="no">취소</button><button class="kb pri" data-a="ok">' + KX.ic('check') + '배너 저장</button>', onClose: (v) => resolve(v || null) });
      s.foot.querySelector('[data-a=no]').onclick = () => s.close(null);
      s.foot.querySelector('[data-a=ok]').onclick = async () => {
        const src = await B.render(spec);
        const bn = { id: keepId || KX.uid('bn'), name: (spec.title || '배너').replace(/\n/g, ' '), spec: KX.clone(spec), src, ts: Date.now() };
        const at = keepId ? KX.state.banners.findIndex((x) => x.id === keepId) : -1;
        if (at > -1) KX.state.banners[at] = Object.assign({}, KX.state.banners[at], bn); else KX.state.banners.unshift(bn);
        await KX.save('banners');
        KX.ui.toast('배너를 저장했어요');
        s.close(bn);
      };
    });
  };
})();
