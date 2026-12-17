/* =========================================================
   fx.js — 실제 날씨 반영 (비·눈·구름·햇살·안개·천둥) 화면 효과
   날씨 정보: Open-Meteo (키 필요 없음). 매장 좌표만 보냅니다.
   ========================================================= */
(function () {
  'use strict';
  const KX = window.KX;

  const KIND = (code) => {
    if (code === 0 || code === 1) return 'clear';
    if (code === 2 || code === 3) return 'cloud';
    if (code === 45 || code === 48) return 'fog';
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
    if (code >= 95) return 'storm';
    return 'cloud';
  };
  const LABEL = {
    clear: { ko: '맑음', en: 'Clear', ja: '晴れ', zh: '晴' }, cloud: { ko: '흐림', en: 'Cloudy', ja: 'くもり', zh: '多云' },
    rain: { ko: '비', en: 'Rain', ja: '雨', zh: '雨' }, snow: { ko: '눈', en: 'Snow', ja: '雪', zh: '雪' },
    fog: { ko: '안개', en: 'Fog', ja: '霧', zh: '雾' }, storm: { ko: '뇌우', en: 'Storm', ja: '雷雨', zh: '雷雨' }
  };
  let cache = null, pending = null;
  const W = (KX.weather = {});
  W.label = (k) => KX.tx(LABEL[k] || LABEL.cloud);
  W.get = async function () {
    const st = KX.state.store;
    const mode = st.weatherMode || 'auto';
    const hr = new Date().getHours();
    if (mode !== 'auto' && mode !== 'off') return { kind: mode, temp: cache ? cache.temp : 3, isDay: hr >= 7 && hr < 18, forced: true, city: st.city };
    if (cache && Date.now() - cache.at < 15 * 60e3 && cache.key === st.lat + ',' + st.lon) return cache;
    if (pending) return pending;
    pending = (async () => {
      try {
        const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + st.lat + '&longitude=' + st.lon + '&current=temperature_2m,weather_code,is_day&timezone=auto');
        const j = await r.json();
        cache = { at: Date.now(), key: st.lat + ',' + st.lon, kind: KIND(j.current.weather_code), code: j.current.weather_code, temp: Math.round(j.current.temperature_2m), isDay: !!j.current.is_day, city: st.city };
      } catch (e) {
        cache = { at: Date.now() - 14 * 60e3, key: '', kind: 'clear', temp: null, isDay: hr >= 7 && hr < 18, city: st.city, offline: true };
      }
      pending = null; return cache;
    })();
    return pending;
  };
  W.reset = () => { cache = null; };

  /* 날씨 아이콘 (움직이는 SVG) */
  W.icon = function (kind, isDay) {
    const sun = '<g class="wi-sun"><circle cx="24" cy="24" r="9" fill="#FFC23D"/><g stroke="#FFC23D" stroke-width="3" stroke-linecap="round">' + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => '<line x1="24" y1="6" x2="24" y2="10" transform="rotate(' + a + ' 24 24)"/>').join('') + '</g></g>';
    const moon = '<path class="wi-moon" d="M30 10a14 14 0 1 0 9 22 11 11 0 0 1-9-22z" fill="#FFD66B"/>';
    const cloud = (x, y, c) => '<path class="wi-cloud" transform="translate(' + x + ' ' + y + ')" d="M14 34h22a9 9 0 0 0 0-18 12 12 0 0 0-23-2A8 8 0 0 0 14 34z" fill="' + (c || '#E8EDF5') + '" stroke="#C9D2E0" stroke-width="1.5"/>';
    let g = '';
    if (kind === 'clear') g = isDay ? sun : moon;
    else if (kind === 'cloud') g = '<g transform="translate(-6 -6) scale(.8)">' + (isDay ? sun : moon) + '</g>' + cloud(2, 4);
    else if (kind === 'rain') g = cloud(0, -2, '#DCE3EE') + '<g class="wi-rain" stroke="#4C9BFF" stroke-width="3" stroke-linecap="round"><line x1="16" y1="38" x2="14" y2="44"/><line x1="25" y1="38" x2="23" y2="44"/><line x1="34" y1="38" x2="32" y2="44"/></g>';
    else if (kind === 'snow') g = cloud(0, -2) + '<g class="wi-snow" fill="#8EC5FF"><circle cx="16" cy="41" r="2.4"/><circle cx="25" cy="44" r="2.4"/><circle cx="34" cy="41" r="2.4"/></g>';
    else if (kind === 'fog') g = cloud(0, -6) + '<g class="wi-fog" stroke="#AEB8C8" stroke-width="3" stroke-linecap="round"><line x1="8" y1="36" x2="40" y2="36"/><line x1="12" y1="42" x2="36" y2="42"/></g>';
    else g = cloud(0, -2, '#C9D1DE') + '<path class="wi-bolt" d="M25 32l-6 9h5l-3 7 9-11h-5l3-5z" fill="#FFC23D"/>';
    return '<svg class="wi" viewBox="0 0 48 48">' + g + '</svg>';
  };

  /* =========================================================
     화면 위 날씨 효과 — 캔버스 하나, 키오스크 무대(1080×1920) 기준
     ========================================================= */
  KX.fx = {};
  KX.fx.attach = function (host) {
    const cv = document.createElement('canvas');
    cv.className = 'wfx';
    // 배경 위, 위젯 아래에 깔아요 — 타일 사이 여백으로 은은하게 비쳐요
    const under = host.querySelector('.home-canvas');
    host.insertBefore(cv, under || null);
    const ctx = cv.getContext('2d');
    let kind = 'off', isDay = true, parts = [], raf = 0, flash = 0, Wd = 0, Hd = 0, last = 0;
    function size() { Wd = cv.width = host.clientWidth || 1080; Hd = cv.height = host.clientHeight || 1920; }
    function seed() {
      parts = [];
      const n = { rain: 70, storm: 90, snow: 120, cloud: 9, fog: 6, clear: isDay ? 26 : 70 }[kind] || 0;
      for (let i = 0; i < n; i++) parts.push(make(true));
    }
    function make(init) {
      const r = Math.random;
      if (kind === 'rain' || kind === 'storm') { const top = Hd * 0.6; return { x: r() * Wd, y: top + r() * (Hd - top), r: 2.5 + r() * r() * 11, t: init ? -Math.floor(r() * 240) : 0, life: 420 + r() * 700, vy: 0, sx: 0, trail: 0 }; }
      if (kind === 'snow') return { x: r() * Wd, y: init ? r() * Hd : -20, r: 2.5 + r() * 6.5, v: 1.2 + r() * 2.4, s: r() * 6.28, sw: 0.6 + r() * 1.4, a: 0.55 + r() * 0.4 };
      if (kind === 'cloud') return { x: init ? -200 + r() * (Wd + 200) : -900, y: -160 + r() * Hd * 0.5, s: 1.4 + r() * 1.6, v: 0.18 + r() * 0.3, a: 0.38 + r() * 0.24, d: r() < 0.5 };
      if (kind === 'fog') return { x: init ? r() * Wd : -900, y: Hd * (0.15 + r() * 0.8), s: 1 + r() * 1.4, v: 0.3 + r() * 0.5, a: 0.18 + r() * 0.2 };
      if (kind === 'clear') return isDay ? { x: r() * Wd, y: r() * Hd, r: 4 + r() * 18, v: 0.15 + r() * 0.35, a: 0.05 + r() * 0.12, p: r() * 6.28 } : { x: r() * Wd, y: r() * Hd * 0.55, r: 1 + r() * 2.2, p: r() * 6.28, a: 0.5 + r() * 0.5 };
      return {};
    }
    // 물방울 하나 — 아래 그림자 · 투명한 몸통 · 왼쪽 위 반짝임
    function drop(x, y, r, a) {
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(40,50,70,.10)'; ctx.beginPath(); ctx.ellipse(x + r * 0.12, y + r * 0.35, r * 0.95, r * 0.85, 0, 0, 7); ctx.fill();
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
      g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(0.55, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(150,170,200,.38)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r * 0.92, r, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(110,130,160,.28)'; ctx.lineWidth = 1; ctx.stroke();
      if (r > 2.2) { ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.45, r * 0.22, r * 0.14, -0.6, 0, 7); ctx.fill(); }
    }
    // 흐린 날 구름 — 윗면은 밝은 회색, 아랫면은 짙은 회청색 (d: 더 짙은 구름)
    function cloudShape(x, y, s, a, d) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = a; ctx.filter = 'blur(' + Math.round(16 / s) + 'px)';
      const g = ctx.createLinearGradient(0, -60, 0, 140); g.addColorStop(0, d ? 'rgba(196,204,218,1)' : 'rgba(226,231,240,1)'); g.addColorStop(1, d ? 'rgba(128,140,162,1)' : 'rgba(168,179,198,1)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(80, 60, 60, 0, 7); ctx.arc(160, 40, 80, 0, 7); ctx.arc(250, 66, 56, 0, 7); ctx.arc(170, 96, 62, 0, 7); ctx.arc(100, 100, 46, 0, 7); ctx.fill();
      ctx.restore();
    }
    function frame(t) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(3, (t - last) / 16.7 || 1); last = t;
      ctx.clearRect(0, 0, Wd, Hd);
      if (kind === 'rain' || kind === 'storm') {
        // 유리창에 맺힌 물방울 — 화면 아래쪽(버튼 영역)에만. 맺혔다가 가끔 주르륵 흘러내리며 작은 자국을 남겨요
        const top = Hd * 0.6, fadeH = Hd * 0.09;
        const extra = [];
        parts.forEach((p) => {
          p.t += dt;
          if (p.t < 0) return;
          if (!p.vy && p.r > 7.5 && Math.random() < 0.0025 * dt) { p.vy = 0.6; p.sx = p.x; }
          if (p.vy) {
            p.vy = Math.min(p.vy + 0.05 * dt, 3.2 + p.r * 0.12); p.y += p.vy * dt; p.x = p.sx + Math.sin(p.y / 23) * 2.2;
            p.trail += p.vy * dt;
            if (p.trail > 16) { p.trail = 0; p.r *= 0.985; if (parts.length + extra.length < 260) extra.push({ x: p.x + (Math.random() - 0.5) * 2, y: p.y - p.r * 1.4, r: 1 + Math.random() * 1.6, t: 0, life: 160 + Math.random() * 160, vy: 0, sx: 0, trail: 0, dot: true }); }
          }
          const fin = Math.min(1, p.t / 40), fout = Math.max(0, Math.min(1, (p.life - p.t) / 60));
          const mask = Math.max(0, Math.min(1, (p.y - top) / fadeH));
          const a = fin * fout * mask;
          if (a > 0.01) drop(p.x, p.y, p.r, a);
          if (p.t > p.life || p.y > Hd + 30) { if (p.dot) p.dead = true; else Object.assign(p, make(false)); }
        });
        if (extra.length) parts.push(...extra);
        if (parts.some((p) => p.dead)) parts = parts.filter((p) => !p.dead);
        ctx.globalAlpha = 1;
        if (kind === 'storm') {
          if (flash <= 0 && Math.random() < 0.003) flash = 1;
          if (flash > 0) { ctx.globalAlpha = flash * 0.35; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, Wd, Hd); flash -= 0.05 * dt; ctx.globalAlpha = 1; }
        }
      } else if (kind === 'snow') {
        parts.forEach((p) => {
          p.s += 0.02 * dt; p.y += p.v * dt; p.x += Math.sin(p.s) * p.sw * dt;
          ctx.globalAlpha = p.a; ctx.fillStyle = '#B9C9E6'; ctx.shadowColor = 'rgba(120,150,200,.6)'; ctx.shadowBlur = 6; // 밝은 배경에서도 보이게 옅은 하늘색
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
          if (p.y > Hd + 10) Object.assign(p, make(false));
        });
        ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      } else if (kind === 'cloud') {
        // 화면 전체를 살짝 회청색으로 가라앉혀요 (위쪽이 더 흐리게)
        const g = ctx.createLinearGradient(0, 0, 0, Hd); g.addColorStop(0, 'rgba(96,110,136,.30)'); g.addColorStop(0.55, 'rgba(110,124,150,.14)'); g.addColorStop(1, 'rgba(120,134,160,.08)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, Wd, Hd);
        parts.forEach((p) => { p.x += p.v * dt; cloudShape(p.x, p.y, p.s, p.a, p.d); if (p.x > Wd + 50) Object.assign(p, make(false)); });
      } else if (kind === 'fog') {
        parts.forEach((p) => {
          p.x += p.v * dt;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 520 * p.s);
          g.addColorStop(0, 'rgba(235,238,244,' + p.a * 2 + ')'); g.addColorStop(1, 'rgba(235,238,244,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y, 700 * p.s, 160 * p.s, 0, 0, 7); ctx.fill();
          if (p.x - 700 * p.s > Wd) Object.assign(p, make(false));
        });
      } else if (kind === 'clear') {
        if (isDay) {
          const pulse = 0.85 + Math.sin(t / 2400) * 0.15;
          const g = ctx.createRadialGradient(Wd * 0.92, -Hd * 0.02, 0, Wd * 0.92, -Hd * 0.02, Hd * 0.55);
          g.addColorStop(0, 'rgba(255,214,120,' + 0.42 * pulse + ')'); g.addColorStop(0.4, 'rgba(255,200,110,' + 0.12 * pulse + ')'); g.addColorStop(1, 'rgba(255,200,110,0)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, Wd, Hd);
          ctx.save(); ctx.translate(Wd * 0.92, -Hd * 0.02); ctx.rotate(t / 26000);
          for (let i = 0; i < 9; i++) { ctx.rotate(Math.PI * 2 / 9); const rg = ctx.createLinearGradient(0, 0, 0, Hd * 0.6); rg.addColorStop(0, 'rgba(255,225,150,.16)'); rg.addColorStop(1, 'rgba(255,225,150,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-40, Hd * 0.6); ctx.lineTo(40, Hd * 0.6); ctx.fill(); }
          ctx.restore();
          parts.forEach((p) => { p.y -= p.v * dt; p.p += 0.01 * dt; if (p.y < -30) { p.y = Hd + 20; p.x = Math.random() * Wd; } ctx.globalAlpha = p.a * (0.6 + Math.sin(p.p) * 0.4); ctx.fillStyle = '#FFE3A3'; ctx.beginPath(); ctx.arc(p.x + Math.sin(p.p) * 20, p.y, p.r, 0, 7); ctx.fill(); });
          ctx.globalAlpha = 1;
        } else {
          parts.forEach((p) => { p.p += 0.03 * dt; ctx.globalAlpha = p.a * (0.5 + Math.sin(p.p) * 0.5); ctx.fillStyle = '#FFF6D8'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); });
          ctx.globalAlpha = 1;
        }
      }
    }
    const api = {
      set(k, day) {
        if (k === kind && day === isDay) return;
        kind = k || 'off'; isDay = day !== false;
        cancelAnimationFrame(raf); size(); ctx.clearRect(0, 0, Wd, Hd);
        cv.dataset.kind = kind;
        if (kind !== 'off') { seed(); raf = requestAnimationFrame(frame); }
      },
      stop() { cancelAnimationFrame(raf); kind = 'off'; ctx.clearRect(0, 0, Wd, Hd); },
      el: cv
    };
    return api;
  };
})();
