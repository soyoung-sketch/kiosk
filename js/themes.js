/* 사진 테마 배경 — 테이블 · 시즌(크리스마스 · 명절 · 바다 …)
   사진 파일 없이 캔버스로 그려요. 메뉴 누끼(투명 PNG)를 이 위에 올려요
   KX.PHOTO_THEMES : 목록   KX.themeCanvas(k, W, H) : 그림   KX.themeBg(k) : 카드용 data URL */
(function () {
  const KX = (window.KX = window.KX || {});
  const TOP = 0.7; // 상판 윗선 (높이 비율) — 메뉴 바닥이 이 아래에 놓여요
  KX.THEME_TOP = TOP;
  const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // 나무 상판 (정면에서 본 테이블)
  const wood = (x, W, H, base, dark, seed) => {
    const r = rnd(seed), y0 = H * TOP, y1 = H * 0.9;
    const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, dark); g.addColorStop(1, base);
    x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0);
    for (let i = 0; i < 140; i++) {
      const yy = y0 + r() * (y1 - y0), a = 0.04 + r() * 0.1, amp = 1 + r() * 4, ph = r() * 6, fq = 60 + r() * 4;
      x.strokeStyle = (r() > 0.5 ? 'rgba(80,45,15,' : 'rgba(255,240,215,') + a + ')'; x.lineWidth = 0.6 + r() * 1.6;
      x.beginPath(); for (let xx = -10; xx <= W + 10; xx += 20) { const v = yy + Math.sin(xx / fq + ph) * amp * (H / 900); if (xx < 0) x.moveTo(xx, v); else x.lineTo(xx, v); } x.stroke();
    }
    for (let i = 0; i < 3; i++) { const cx = r() * W, cy = y0 + 12 + r() * (y1 - y0 - 24); const k = x.createRadialGradient(cx, cy, 0, cx, cy, W * 0.03); k.addColorStop(0, 'rgba(70,35,10,.35)'); k.addColorStop(1, 'rgba(70,35,10,0)'); x.fillStyle = k; x.beginPath(); x.ellipse(cx, cy, W * 0.034, W * 0.01, 0, 0, Math.PI * 2); x.fill(); }
    const e = x.createLinearGradient(0, y1, 0, H); e.addColorStop(0, dark); e.addColorStop(1, 'rgb(40,20,5)');
    x.fillStyle = e; x.fillRect(0, y1, W, H - y1);
    x.fillStyle = 'rgba(255,235,200,.35)'; x.fillRect(0, y1, W, Math.max(1, H / 450));
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, y0, W, Math.max(1, H / 300));
  };
  // 데크 (앞으로 뻗은 널빤지 — 원근)
  const deck = (x, W, H, base, line, seed) => {
    const r = rnd(seed), y0 = H * TOP, vx = W / 2, n = 11;
    const g = x.createLinearGradient(0, y0, 0, H); g.addColorStop(0, line); g.addColorStop(0.15, base); g.addColorStop(1, base);
    x.fillStyle = g; x.fillRect(0, y0, W, H - y0);
    for (let i = 0; i <= n; i++) {
      const tx = (i / n) * W, bx = vx + (tx - vx) * 2.2;
      x.strokeStyle = 'rgba(60,40,25,.45)'; x.lineWidth = Math.max(1, W / 400); x.beginPath(); x.moveTo(tx, y0); x.lineTo(bx, H); x.stroke();
      // 결
      for (let k = 0; k < 4; k++) { const f = r(); const ax = tx + (W / n) * f, cx2 = vx + (ax - vx) * 2.2; x.strokeStyle = 'rgba(255,255,255,' + (0.05 + r() * 0.08) + ')'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(ax, y0); x.lineTo(cx2, H); x.stroke(); }
    }
    x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, y0, W, Math.max(1, H / 450));
  };
  const marble = (x, W, H, seed) => {
    const r = rnd(seed), y0 = H * TOP, y1 = H * 0.9;
    const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#E4E2DF'); g.addColorStop(1, '#F7F6F4'); x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0);
    x.save(); x.beginPath(); x.rect(0, y0, W, y1 - y0); x.clip();
    for (let i = 0; i < 18; i++) { x.strokeStyle = 'rgba(120,120,125,' + (0.06 + r() * 0.16) + ')'; x.lineWidth = 0.6 + r() * 1.8; let px = r() * W, py = y0 + r() * (y1 - y0); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 8; k++) { px += W * (0.045 + r() * 0.09); py += (r() - 0.5) * H * 0.045; x.lineTo(px, py); } x.stroke(); }
    x.restore();
    const e = x.createLinearGradient(0, y1, 0, H); e.addColorStop(0, '#D6D3CF'); e.addColorStop(1, '#A9A6A2'); x.fillStyle = e; x.fillRect(0, y1, W, H - y1);
    x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(0, y1, W, Math.max(1, H / 450));
  };
  // 흐린 뒤 배경 — 모양을 그리고 흐리게. 모양: {c, a, x, y, w, h, n, round, tri, blur}
  const backdrop = (x, W, H, base, shapes, seed, blur) => {
    const r = rnd(seed), h = H * TOP;
    x.save(); x.beginPath(); x.rect(0, 0, W, h + 4); x.clip();
    if (typeof base === 'function') base(x, W, h + 4); else { x.fillStyle = base; x.fillRect(0, 0, W, h + 4); }
    shapes.forEach((b) => {
      x.filter = 'blur(' + Math.round((b.blur != null ? b.blur : blur != null ? blur : 26) * W / 900) + 'px)';
      for (let i = 0; i < (b.n || 1); i++) {
        x.fillStyle = b.c; x.globalAlpha = b.a || 1;
        const vary = b.n ? 0.6 + r() * 0.8 : 1;
        const bx = b.x != null ? b.x * W + (b.n ? (r() - 0.5) * (b.dx || 0) * W : 0) : r() * W;
        const by = b.y != null ? b.y * h + (b.n ? (r() - 0.5) * (b.dy || 0) * h : 0) : r() * h;
        const bw = (b.w || 0.1) * W * vary, bh = (b.h || b.w || 0.1) * h * vary;
        x.beginPath();
        if (b.round) x.arc(bx, by, bw / 2, 0, Math.PI * 2);
        else if (b.tri) { x.moveTo(bx, by - bh / 2); x.lineTo(bx + bw / 2, by + bh / 2); x.lineTo(bx - bw / 2, by + bh / 2); x.closePath(); }
        else x.rect(bx - bw / 2, by - bh / 2, bw, bh);
        x.fill();
      }
    });
    x.filter = 'none'; x.globalAlpha = 1; x.restore();
  };
  const sky = (top, bot) => (x, W, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, W, h); };

  const T = {
    cafe: (x, W, H) => { backdrop(x, W, H, '#3B2A1E', [{ c: '#6B4A32', n: 9, w: 0.22, h: 0.5 }, { c: '#8C6A4A', n: 6, w: 0.12, h: 0.7 }, { c: '#FFD9A0', a: 0.9, n: 5, w: 0.05, round: true, y: 0.16, dy: 0.1 }, { c: '#E8C9A0', a: 0.7, x: 0.18, y: 0.32, w: 0.16, h: 0.4 }], 11); wood(x, W, H, '#B9824D', '#8E5E33', 3); },
    wood: (x, W, H) => { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H); wood(x, W, H, '#C8935C', '#A87444', 7); },
    kitchen: (x, W, H) => { backdrop(x, W, H, '#F4F2EE', [{ c: '#FFFFFF', x: 0.22, y: 0.36, w: 0.3, h: 0.62 }, { c: '#BFD8A8', a: 0.8, x: 0.22, y: 0.4, w: 0.22, h: 0.4 }, { c: '#E7E3DC', x: 0.75, y: 0.8, w: 0.5, h: 0.3 }, { c: '#D9D4CC', a: 0.8, x: 0.8, y: 0.3, w: 0.24, h: 0.08 }, { c: '#8DB87A', a: 0.7, x: 0.92, y: 0.2, w: 0.06, round: true }], 5); wood(x, W, H, '#E3BF8E', '#C99D68', 9); },
    marble: (x, W, H) => { backdrop(x, W, H, '#ECE9E4', [{ c: '#FFFFFF', x: 0.7, y: 0.3, w: 0.4, h: 0.6 }, { c: '#D8D2C8', n: 4, w: 0.14, h: 0.4 }], 13); marble(x, W, H, 21); },
    // 시즌
    xmas: (x, W, H) => { backdrop(x, W, H, '#2A1E17', [{ c: '#1F3B26', x: 0.32, y: 0.55, w: 0.62, h: 1.3, tri: true, blur: 18 }, { c: '#26452D', x: 0.8, y: 0.6, w: 0.42, h: 1.1, tri: true, blur: 22 }, { c: '#C8262E', a: 0.95, n: 14, x: 0.34, y: 0.6, dx: 0.5, dy: 0.7, w: 0.035, round: true, blur: 4 }, { c: '#FFD27A', a: 0.95, n: 22, x: 0.45, y: 0.55, dx: 0.9, dy: 0.8, w: 0.022, round: true, blur: 3 }, { c: '#FFF1C9', a: 0.8, n: 10, w: 0.012, round: true, blur: 1 }], 31, 18); wood(x, W, H, '#A9784B', '#6E4A2C', 5); },
    holiday: (x, W, H) => { backdrop(x, W, H, sky('#7A1E22', '#B8452F'), [{ c: '#E9B44C', a: 0.9, n: 16, w: 0.04, round: true, blur: 5 }, { c: '#FFE3A1', a: 0.85, n: 6, x: 0.5, y: 0.25, dx: 1, dy: 0.3, w: 0.08, h: 0.16, blur: 10 }, { c: '#5E1418', a: 0.6, x: 0.5, y: 0.95, w: 1.2, h: 0.3 }], 41, 16); wood(x, W, H, '#8A5A34', '#5A361E', 13); },
    spring: (x, W, H) => { backdrop(x, W, H, sky('#DDEBF7', '#F7E6EC'), [{ c: '#F5B7C8', a: 0.9, n: 30, w: 0.09, round: true, y: 0.3, dy: 0.6 }, { c: '#FFFFFF', a: 0.8, n: 12, w: 0.05, round: true }, { c: '#9DBE86', a: 0.7, x: 0.5, y: 0.95, w: 1.2, h: 0.25 }], 51, 14); wood(x, W, H, '#E2BC8C', '#C2966A', 17); },
    beach: (x, W, H) => { backdrop(x, W, H, (c, w, h) => { sky('#7FC8EE', '#CBEAF6')(c, w, h); const g = c.createLinearGradient(0, h * 0.5, 0, h); g.addColorStop(0, '#1C9DC0'); g.addColorStop(0.6, '#5FD0D6'); g.addColorStop(1, '#F1E3C8'); c.fillStyle = g; c.fillRect(0, h * 0.5, w, h * 0.5); }, [{ c: '#FFFFFF', a: 0.9, n: 40, x: 0.5, y: 0.68, dx: 1, dy: 0.25, w: 0.012, round: true, blur: 2 }, { c: '#FFFBE6', a: 0.9, x: 0.78, y: 0.12, w: 0.1, round: true, blur: 20 }], 61, 8); wood(x, W, H, '#A89077', '#7D6A57', 23); },
    harbor: (x, W, H) => { backdrop(x, W, H, (c, w, h) => { sky('#4E9DE0', '#BFE0F7')(c, w, h); c.fillStyle = '#2F78B8'; c.fillRect(0, h * 0.72, w, h * 0.3); }, [{ c: '#FFFFFF', n: 14, x: 0.5, y: 0.66, dx: 1, w: 0.07, h: 0.1, blur: 6 }, { c: '#F4F4F4', a: 0.9, n: 16, x: 0.5, y: 0.4, dx: 1, w: 0.004, h: 0.65, blur: 3 }, { c: '#DCE6EE', a: 0.6, x: 0.5, y: 0.6, w: 1.2, h: 0.05, blur: 10 }], 71, 6); deck(x, W, H, '#B59A80', '#8C735C', 3); },
    vineyard: (x, W, H) => { backdrop(x, W, H, sky('#9CC5E8', '#F3E3C4'), [{ c: '#8FA6B8', a: 0.8, x: 0.5, y: 0.42, w: 1.3, h: 0.14, blur: 10 }, { c: '#7FAE4E', x: 0.3, y: 0.6, w: 0.9, h: 0.25, blur: 12 }, { c: '#5E9A3A', x: 0.75, y: 0.66, w: 0.9, h: 0.25, blur: 12 }, { c: '#3F7A2A', a: 0.9, n: 10, x: 0.5, y: 0.88, dx: 1, w: 0.05, h: 0.3, blur: 8 }], 81, 10); deck(x, W, H, '#B08965', '#83603F', 7); }
  };
  KX.PHOTO_THEMES = [
    { v: 'cafe', l: '카페 테이블', g: 'table', rec: true },
    { v: 'wood', l: '나무 테이블', g: 'table' },
    { v: 'kitchen', l: '주방 테이블', g: 'table' },
    { v: 'marble', l: '대리석 테이블', g: 'table' },
    { v: 'xmas', l: '크리스마스', g: 'season' },
    { v: 'holiday', l: '설 · 추석 명절', g: 'season' },
    { v: 'spring', l: '봄 벚꽃', g: 'season' },
    { v: 'beach', l: '여름 바다', g: 'season' },
    { v: 'harbor', l: '항구 휴가', g: 'season' },
    { v: 'vineyard', l: '포도밭 소풍', g: 'season' }
  ];
  // 실제 배경 사진 (assets/themes/키.jpg · 1080px 정사각) — 테이블 앞 모서리가 높이 약 72% 쯤
  // PC 파일(file://)로 열면 캔버스에 사진을 그리면 저장이 막혀서, 그때만 위의 그림으로 그려요
  KX.themeSrc = (k) => 'assets/themes/' + k + '.jpg';
  const canPhoto = location.protocol !== 'file:';
  const photos = {};
  if (canPhoto) Object.keys(T).forEach((k) => { const i = new Image(); i.onload = () => { for (const id in cache) if (id.indexOf(k + ':') === 0) delete cache[id]; window.dispatchEvent(new CustomEvent('kx-theme', { detail: k })); }; i.src = KX.themeSrc(k); photos[k] = i; });
  const cache = {};
  KX.themeCanvas = function (k, W, H) {
    const id = k + ':' + W + 'x' + H;
    if (!cache[id]) {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), p = photos[k];
      if (p && p.complete && p.naturalWidth) { const s = Math.max(W / p.naturalWidth, H / p.naturalHeight); x.drawImage(p, (W - p.naturalWidth * s) / 2, (H - p.naturalHeight * s) / 2, p.naturalWidth * s, p.naturalHeight * s); cache[id] = c; }
      else { if (T[k]) T[k](x, W, H); return c; } // 사진이 아직이면 그림으로 (저장 안 함 → 사진 오면 바뀌어요)
    }
    return cache[id];
  };
  // 카드 배경(CSS)은 사진 파일 그대로
  KX.themeBg = function (k) { return T[k] ? KX.themeSrc(k) : ''; };
})();
