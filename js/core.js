/* =========================================================
   core.js — 키오스크·관리자 화면이 같이 쓰는 바탕
   - 저장소(IndexedDB, 서버로 바꿀 자리 [API]), 화면 간 실시간 반영
   - 다국어, 테마 색 계산, 공통 팝업(토스트·시트·확인창·드롭다운·색상팔레트)
   ========================================================= */
(function () {
  'use strict';
  const KX = (window.KX = window.KX || {});

  /* ---------- 작은 도구 ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p) => (p || 'x') + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const won = (n) => (Math.round(n) || 0).toLocaleString('ko-KR');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const ymd = (d) => { d = new Date(d); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  Object.assign(KX, { $, $$, h, esc, uid, clamp, won, sleep, clone, debounce, ymd });

  /* ---------- 아이콘 (선 아이콘, currentColor) ---------- */
  const P = {
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    back: '<path d="M15 18l-6-6 6-6"/>', next: '<path d="M9 18l6-6-6-6"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    reset: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    eraser: '<path d="m7 20-4-4a2 2 0 0 1 0-2.8L13.2 3a2 2 0 0 1 2.8 0l5 5a2 2 0 0 1 0 2.8L12 20z"/><path d="M7 20h14M8.5 7.8l7.8 7.8"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>', palette: '<path d="M12 3a9 9 0 1 0 0 18c1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4.3-4-7.6-9-7.6z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="14.5" cy="7" r="1.2"/><circle cx="17" cy="11" r="1.2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',
    edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', menu: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', store: '<path d="M4 9 5.5 4h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
    send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>', bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4"/>',
    up: '<path d="M18 15l-6-6-6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', copy: '<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', a11y: '<circle cx="12" cy="4.5" r="1.8"/><path d="M5 8.5l7 1.5 7-1.5M12 10v5M9 21l3-6 3 6"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 8h.01"/>',
    volume: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', banner: '<rect x="3" y="5" width="18" height="12" rx="2.5"/><path d="M7 21h10M7 9h6M7 12.5h3.5"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>', qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14h1"/>',
    coupon: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M10 6v12" stroke-dasharray="2 2"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>', doc: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>', drag: '<circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>', monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    template: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 21V9"/>', bg: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 15l5-5 4 4 3-3 6 6"/>',
    front: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    swap: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
    pin: '<path d="M9 4h6l-1 6 4 4H6l4-4z"/><path d="M12 14v6"/>',
    // 맨 앞으로 · 맨 뒤로 — 겹친 네모(칠한 쪽이 옮겨갈 자리) + 작은 화살표
    toFront: '<rect x="3" y="3" width="11" height="11" rx="2.5"/><rect x="9" y="9" width="11" height="11" rx="2.5" fill="currentColor"/><path d="M20 7V2M17.8 4.2 20 2l2.2 2.2"/>',
    toBack: '<rect x="3" y="3" width="11" height="11" rx="2.5" fill="currentColor"/><rect x="9" y="9" width="11" height="11" rx="2.5" fill="var(--card, #fff)"/><path d="M4 17v5M1.8 19.8 4 22l2.2-2.2"/>',
    bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    note: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
    tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>', sold: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.8-2.4L3 15.5a1.5 1.5 0 0 1 2.3-1.9L8 16"/>'
  };
  KX.ic = (n, sw) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2) + '" stroke-linecap="round" stroke-linejoin="round">' + (P[n] || '') + '</svg>';
  KX.char = (n) => 'assets/char/' + n + '.webp';

  /* ---------- 색 계산 ---------- */
  const hexToRgb = (hex) => { hex = String(hex || '#000').replace('#', ''); if (hex.length === 3) hex = hex.split('').map((c) => c + c).join(''); const n = parseInt(hex, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  const mix = (a, b, t) => { const x = hexToRgb(a), y = hexToRgb(b); return rgbToHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
  const lum = (hex) => { const c = hexToRgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const hsvToHex = (hh, s, v) => { const f = (n) => { const k = (n + hh / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return rgbToHex(f(5) * 255, f(3) * 255, f(1) * 255); };
  const hexToHsv = (hex) => { const [r, g, b] = hexToRgb(hex).map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let hh = 0; if (d) { if (mx === r) hh = ((g - b) / d) % 6; else if (mx === g) hh = (b - r) / d + 2; else hh = (r - g) / d + 4; hh *= 60; if (hh < 0) hh += 360; } return [hh, mx ? d / mx : 0, mx]; };
  KX.color = { hexToRgb, rgbToHex, mix, lum, hsvToHex, hexToHsv };

  /* 포인트 색 하나로 화면 전체 톤 만들기 */
  KX.widgetTint = function (ac, mode) {
    mode = mode || 'deep';
    if (mode === 'off') return null;
    if (mode === 'acc' && lum(ac) <= 0.5) return [mix(ac, '#FFFFFF', 0.06), mix(ac, '#000000', 0.24)];
    return [mix(ac, '#0B0B0D', 0.58), mix(ac, '#050506', 0.8)]; // 밝은 색은 그대로 두면 흰 글자가 안 보여서 진하게
  };
  KX.applyTheme = function (el, theme) {
    theme = theme || {};
    const ac = theme.accent || '#D9653B';
    const s = el.style;
    s.setProperty('--ac', ac);
    s.setProperty('--ac-rgb', hexToRgb(ac).join(','));
    s.setProperty('--ac-deep', mix(ac, '#000000', 0.18));
    s.setProperty('--ac-soft', mix(ac, '#FFFFFF', 0.88));
    s.setProperty('--ac-ink', lum(ac) > 0.48 ? '#15171C' : '#FFFFFF');
    const tone = (KX.DATA && KX.DATA.tones[theme.tone]) || null;
    s.setProperty('--ac-2', mix(ac, '#FFFFFF', 0.16));
    s.setProperty('--ac-hi', mix(ac, '#FFFFFF', 0.62));
    if (tone) {
      s.setProperty('--bg', tone.bg); s.setProperty('--card', tone.card); s.setProperty('--ink', tone.ink); s.setProperty('--ink-2', tone.ink2);
      s.setProperty('--line', tone.line); s.setProperty('--line-2', tone.line2); s.setProperty('--gray', tone.gray);
      s.setProperty('--dk1', tone.dk1); s.setProperty('--dk2', tone.dk2);
    }
    // 위젯 색 — 진한 타일(--dk1/--dk2)도 포인트 색을 따라가요
    //   deep: 포인트 색을 진하게(추천)  acc: 포인트 색 그대로  off: 바탕 톤 기본색
    const wt = KX.widgetTint(ac, theme.wtint);
    if (wt) { s.setProperty('--dk1', wt[0]); s.setProperty('--dk2', wt[1]); }
    else if (!tone) { s.removeProperty('--dk1'); s.removeProperty('--dk2'); }
  };

  /* ---------- 저장소 : IndexedDB (용량 큼 · 사진 저장 가능) ----------
     [API] 서버를 붙이면 load()/persist()를 GET/PUT /api/store/{id}/state 로 바꾸면 됩니다. */
  const DBN = 'kx-kiosk', ST = 'kv';
  function idb() { return new Promise((res, rej) => { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  async function dbGet(k) { const d = await idb(); return new Promise((res) => { const q = d.transaction(ST).objectStore(ST).get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); }
  async function dbSet(k, v) { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction(ST, 'readwrite'); t.objectStore(ST).put(v, k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); }
  KX.db = { get: dbGet, set: dbSet };

  const bc = 'BroadcastChannel' in window ? new BroadcastChannel('kx-kiosk') : null;
  const listeners = [];
  KX.onRemote = (fn) => listeners.push(fn);
  // 다른 탭(키오스크 ↔ 포스 ↔ 관리자)에 바뀐 것을 알리는 길은 세 가지 — 하나라도 닿으면 돼요
  //   ① BroadcastChannel  ② localStorage 신호  ③ 3초마다 저장소 확인 (file:// 로 열었을 때 ①②가 막혀도 돼요)
  let seen = 0; // 마지막으로 받은 저장 시각
  // a 를 b 와 같게 만들되, 같은 자리의 객체와 같은 id 를 가진 객체는 새로 만들지 않고 고쳐서 다시 써요
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  function syncInto(a, b) {
    Object.keys(a).forEach((k) => { if (!(k in b)) delete a[k]; });
    Object.keys(b).forEach((k) => {
      const x = a[k], y = b[k];
      if (isObj(x) && isObj(y)) syncInto(x, y);
      else if (Array.isArray(x) && Array.isArray(y)) syncArr(x, y);
      else a[k] = y;
    });
    return a;
  }
  function syncArr(a, b) {
    const byId = new Map(); a.forEach((x) => { if (isObj(x) && x.id != null) byId.set(x.id, x); });
    const out = b.map((y) => (isObj(y) && y.id != null && byId.has(y.id) ? syncInto(byId.get(y.id), y) : y));
    a.length = 0; out.forEach((v) => a.push(v));
    return a;
  }
  const fire = async (what, t) => {
    if (t && t <= seen) return; if (t) seen = t;
    const n = await dbGet('state');
    // 통째로 바꾸지 않고 지금 객체에 맞춰 넣어요 — 열려 있는 편집 창 · 주문 창이 붙잡은 객체(같은 id)가 그대로 살아 있게
    if (KX.state && n) syncInto(KX.state, n); else KX.state = n;
    listeners.forEach((f) => f(what));
  };
  if (bc) bc.onmessage = (e) => { if (e.data && e.data.type === 'state') fire(e.data.what, e.data.t); };
  window.addEventListener('storage', (e) => { if (e.key !== 'kx-ping' || !e.newValue) return; try { const p = JSON.parse(e.newValue); fire(p.what, p.t); } catch (er) { /* 무시 */ } });
  setInterval(async () => {
    if (!listeners.length || !KX.state) return;
    try { const st = await dbGet('state'); const p = st && st._ping; if (p && p.t > seen && p.from !== TAB) fire(p.what, p.t); } catch (e) { /* 무시 */ }
  }, 3000);
  const TAB = Math.random().toString(36).slice(2);

  KX.load = async function () {
    let s = null;
    try { s = await dbGet('state'); } catch (e) { console.warn('저장소 열기 실패', e); }
    if (!s || (s.v || 0) < 19) { s = KX.DATA.defaultState(); try { await dbSet('state', s); } catch (e) {} }
    KX.state = s; seen = (s._ping && s._ping.t) || 0;
    if (KX.DATA.cafe3 && KX.DATA.cafe3(s)) { try { await dbSet('state', s); } catch (e) { /* 저장 못 함 */ } }
    if (KX.DATA.salad2 && KX.DATA.salad2(s)) { try { await dbSet('state', s); } catch (e) { /* 저장 못 함 */ } }
    if (KX.DATA.retail2 && KX.DATA.retail2(s)) { try { await dbSet('state', s); } catch (e) { /* 저장 못 함 */ } }
    if (KX.DATA.slim1 && KX.DATA.slim1(s)) { try { await dbSet('state', s); } catch (e) { /* 저장 못 함 */ } }
    if (KX.DATA.addCoffee && KX.DATA.addCoffee(s)) { try { await dbSet('state', s); } catch (e) { /* 저장 못 함 */ } }
    // 예전에 투명한 로고를 올리면 바탕이 검게 저장됐어요 — 저장된 로고의 검은 바탕을 한 번만 지워요 (원래 것은 logoBak 에)
    if (s.store && !s.store._logoFix) {
      const lg = s.store.logo || '';
      if (lg.indexOf('data:image/jp') === 0) { const f = await KX.ui.logoFix(lg, 'black'); if (f) { s.store.logoBak = lg; s.store.logo = f.src; } }
      s.store._logoFix = 1; try { await dbSet('state', s); } catch (e) { /* 저장 못 함 */ }
    }
    if (KX.DATA.brand1 && KX.DATA.brand1(s)) { try { await dbSet('state', s); } catch (e) { /* 저장 못 함 */ } }
    // 날씨: 처음 샘플이 '비'로 고정돼 있었어요 — 한 번만 실제 날씨(자동)로 바꿔요
    if (s.store && !s.store.wxAuto) { if (s.store.weatherMode !== 'off') s.store.weatherMode = 'auto'; s.store.weatherPick = 'auto'; s.store.wxAuto = 1; try { await dbSet('state', s); } catch (e) { /* 저장 못 함 */ } }
    return s;
  };
  /* what: 'design' | 'menu' | 'store' | 'orders' ... 다른 탭에 무엇이 바뀌었는지 알려줌 */
  KX.save = async function (what) {
    const t = Date.now(); seen = Math.max(seen, t);
    KX.state._ping = { t, what: what || 'all', from: TAB };
    try { await dbSet('state', KX.state); } catch (e) { KX.ui.toast('저장 공간이 부족해요. 사진 수를 줄여 주세요', 'err'); throw e; }
    if (bc) bc.postMessage({ type: 'state', what: what || 'all', t });
    try { localStorage.setItem('kx-ping', JSON.stringify({ what: what || 'all', t })); } catch (e) { /* 무시 */ }
  };
  KX.reset = async function () { KX.state = KX.DATA.defaultState(); await KX.save('all'); };

  /* 관리자 로그인 상태 (탭 단위) — [API] 서버 토큰으로 교체 */
  KX.auth = {
    ok: () => sessionStorage.getItem('kx-admin') === '1',
    login(id, pw) { const st = KX.state.store; if (String(id).trim() === st.adminId && String(pw) === st.adminPw) { sessionStorage.setItem('kx-admin', '1'); return true; } return false; },
    logout: () => sessionStorage.removeItem('kx-admin')
  };

  /* ---------- 다국어 ---------- */
  KX.lang = 'ko';
  KX.LANGS = [
    { code: 'ko', label: '한국어', short: 'KR' }, { code: 'en', label: 'English', short: 'EN' },
    { code: 'ja', label: '日本語', short: 'JP' }, { code: 'zh', label: '中文', short: 'CN' }
  ];
  KX.t = function (key, vars) {
    const d = KX.I18N || {};
    let s = (d[KX.lang] && d[KX.lang][key]) || (d.ko && d.ko[key]) || key;
    if (vars) Object.keys(vars).forEach((k) => { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  };
  /* {ko,en,ja,zh} 또는 문자열 → 지금 언어 */
  KX.tx = (o) => (o == null ? '' : typeof o === 'string' ? o : o[KX.lang] || o.ko || '');
  // 설명글처럼 번역이 없으면 숨기는 게 나은 글: 한국어가 아닌 화면에서는 번역이 있을 때만 보여 줘요
  KX.txo = (o) => (o == null ? '' : typeof o === 'string' ? (KX.lang === 'ko' ? o : '') : o[KX.lang] || (KX.lang === 'ko' ? o.ko || '' : ''));

  /* 자동 번역 — [API] 서버 POST /translate {text, to} 로 교체 권장.
     데모는 공개 번역 주소를 브라우저에서 바로 부릅니다(관리자가 버튼을 눌렀을 때만). */
  KX.translate = async function (text, to) {
    if (!text) return '';
    const cfg = window.KX_CONFIG || {};
    try {
      if (cfg.translateUrl) { const r = await fetch(cfg.translateUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, to }) }); return (await r.json()).text; }
      const tl = to === 'zh' ? 'zh-CN' : to;
      const r = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=' + tl + '&dt=t&q=' + encodeURIComponent(text));
      const j = await r.json(); return j[0].map((x) => x[0]).join('');
    } catch (e) { return ''; }
  };

  /* =========================================================
     공통 팝업
     ========================================================= */
  const ui = (KX.ui = {});
  ui.root = () => KX.uiRoot || document.body;

  ui.toast = function (msg, type) {
    const root = ui.root();
    let box = root.querySelector(':scope > .toasts');
    if (!box) { box = h('<div class="toasts"></div>'); root.appendChild(box); }
    const icon = type === 'err' ? '!' : type === 'warn' ? '!' : '✓';
    const t = h('<div class="toast ' + (type || '') + '"><i>' + icon + '</i><span></span></div>');
    t.querySelector('span').textContent = msg;
    box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2400);
  };

  /* 시트: {title, sub, body(html|el), foot(html), mode:'bottom'|'center'|'side', cls, onClose} */
  ui.sheet = function (o) {
    const root = ui.root();
    const ov = h('<div class="ov"></div>');
    const sh = h('<div class="sheet ' + (o.mode === 'center' ? 'center' : o.mode === 'side' ? 'side' : '') + ' ' + (o.cls || '') + '">' +
      (o.mode === 'bottom' || !o.mode ? '<div class="sh-grab"></div>' : '') +
      (o.title ? '<div class="sh-head"><div style="flex:1"><h3></h3>' + (o.sub ? '<p></p>' : '') + '</div><button class="ib sh-x" aria-label="닫기">' + KX.ic('x') + '</button></div>' : '') +
      '<div class="sh-body"></div>' + (o.foot ? '<div class="sh-foot">' + o.foot + '</div>' : '') + '</div>');
    if (o.title) { sh.querySelector('h3').textContent = o.title; if (o.sub) sh.querySelector('.sh-head p').textContent = o.sub; }
    const body = sh.querySelector('.sh-body');
    if (typeof o.body === 'string') body.innerHTML = o.body; else if (o.body) body.appendChild(o.body);
    // 부분 편집창(.ed-insp.pe)이 떠 있을 때 여는 창은 그 위로 (사진 고르기 등이 가려지지 않게)
    // 설정 창 위로 띄울 창(확인 등)만 — 닫히는 중인 설정 창(.in 빠짐)은 세지 않아요 (장바구니 펼친 모습이 새 설정 창을 덮던 문제)
    if (document.querySelector('.ed-insp.pe.in')) { ov.style.zIndex = 870; sh.style.zIndex = 871; }
    // 뒤 화면에서 쓰던 글자 칸은 놓아 줘요 (화면 키보드가 새 창을 가리지 않게)
    const ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName)) ae.blur(); if (KX.vkb && KX.vkb.open) KX.vkb.hide();
    root.appendChild(ov); root.appendChild(sh);
    requestAnimationFrame(() => { ov.classList.add('in'); sh.classList.add('in'); });
    let closed = false;
    const close = (v) => {
      if (closed) return; closed = true;
      ov.classList.remove('in'); sh.classList.remove('in');
      setTimeout(() => { ov.remove(); sh.remove(); }, 450);
      o.onClose && o.onClose(v);
    };
    if (!o.lock) ov.addEventListener('click', () => close());
    const x = sh.querySelector('.sh-x'); if (x) x.onclick = () => close();
    sh._close = close; // 화면을 통째로 바꿀 때 onClose 까지 불러 깔끔히 닫을 수 있게
    return { el: sh, body, close, foot: sh.querySelector('.sh-foot') };
  };

  /* 확인창 (confirm/alert/prompt 대신) → Promise<true|false|문자열> */
  ui.ask = function (o) {
    return new Promise((res) => {
      const ic = o.char ? '<div class="ask-ic"><img src="' + KX.char(o.char) + '" alt=""></div>' : o.icon ? '<div class="ask-ic">' + o.icon + '</div>' : '';
      const s = ui.sheet({
        mode: 'center', cls: 'ask', lock: !!o.lock,
        body: ic + '<h3></h3><p></p>' + (o.input != null ? '<input class="inp" />' : ''),
        foot: (o.cancel === false ? '' : '<button class="kb ghost lg" data-a="no"></button>') + '<button class="kb ' + (o.danger ? 'danger' : 'pri') + ' lg" data-a="ok"></button>',
        onClose: (v) => res(v === undefined ? false : v)
      });
      s.body.querySelector('h3').textContent = o.title || '';
      s.body.querySelector('p').textContent = o.msg || '';
      const inp = s.body.querySelector('input');
      if (inp) { inp.value = o.input; inp.placeholder = o.placeholder || ''; setTimeout(() => inp.focus(), 300); inp.onkeydown = (e) => { if (e.key === 'Enter') s.close(inp.value); }; }
      const no = s.foot.querySelector('[data-a=no]'); if (no) { no.textContent = o.cancel || '취소'; no.onclick = () => s.close(false); }
      const ok = s.foot.querySelector('[data-a=ok]'); ok.textContent = o.ok || '확인';
      ok.onclick = () => s.close(inp ? inp.value : true);
    });
  };

  /* 드롭다운 (select 대신): ui.dd(button, [{v,l}], 현재값) → Promise<v> */
  ui.dd = function (anchor, opts, cur) {
    return new Promise((res) => {
      $$('.dd-pop').forEach((p) => p.remove());
      const pop = h('<div class="dd-pop"></div>');
      opts.forEach((o) => { const b = h('<button></button>'); b.innerHTML = o.html || esc(o.l); if (o.v === cur) b.classList.add('on'); b.onclick = (e) => { e.stopPropagation(); done(o.v); }; pop.appendChild(b); });
      document.body.appendChild(pop);
      const r = anchor.getBoundingClientRect();
      const ph = pop.offsetHeight, below = window.innerHeight - r.bottom;
      pop.style.minWidth = r.width + 'px';
      pop.style.left = Math.min(r.left, window.innerWidth - pop.offsetWidth - 8) + 'px';
      pop.style.top = (below > ph + 12 ? r.bottom + 6 : Math.max(8, r.top - ph - 6)) + 'px';
      const off = (e) => { if (!pop.contains(e.target)) done(undefined); };
      setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
      function done(v) { document.removeEventListener('pointerdown', off, true); pop.remove(); res(v); }
    });
  };
  /* 드롭다운 버튼 만들기 → 바뀌면 onChange(v) */
  ui.ddBtn = function (opts, cur, onChange) {
    const b = h('<button type="button" class="dd-btn"><span></span></button>');
    const label = () => { const o = opts.find((x) => x.v === cur); b.firstChild.textContent = o ? o.l : '선택'; };
    label();
    b.onclick = async () => { const v = await ui.dd(b, opts, cur); if (v !== undefined && v !== cur) { cur = v; label(); onChange(v); } };
    return b;
  };

  ui.shake = function (el, cls) { if (!el) return; el.classList.remove(cls || 'shake'); void el.offsetWidth; el.classList.add(cls || 'shake'); setTimeout(() => el.classList.remove(cls || 'shake'), 600); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {} };

  /* 반짝 터지는 효과 (저장·주문완료) */
  ui.burst = function (x, y, colors, host) {
    host = host || ui.root();
    colors = colors || ['var(--ac)', '#FFC94D', '#5CC8FF', '#7BE0A6', '#FF8FA3'];
    for (let i = 0; i < 26; i++) {
      const p = document.createElement('i'); p.className = 'burst';
      const a = Math.random() * Math.PI * 2, d = 4 + Math.random() * 9;
      p.style.cssText = 'left:' + x + 'px;top:' + y + 'px;background:' + colors[i % colors.length] + ';--x:' + Math.cos(a) * d + 'em;--y:' + (Math.sin(a) * d + 3) + 'em;--r:' + (Math.random() * 720 - 360) + 'deg;border-radius:' + (i % 3 ? '2px' : '50%');
      host.appendChild(p); setTimeout(() => p.remove(), 1100);
    }
  };

  /* 캔버스 → dataURL. 투명한 곳이 있으면(로고 · 누끼) 투명을 살려 WebP 로, 없으면 JPG 로
     (JPG 는 투명을 못 담아서 투명한 자리가 검게 나와요) */
  ui.canvasURL = function (c, q) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return c.toDataURL('image/webp', 0.92);
    return c.toDataURL('image/jpeg', q || 0.84);
  };

  /* 로고 다듬기 — 투명한 여백을 잘라 칸에 꽉 차게. bg: 'solid' 한 가지 색 바탕을 지움 · 'black' 검은 바탕일 때만 지움
     → { src, cut(바탕을 지웠는지) } · 바꿀 게 없거나 지우면 로고가 거의 사라질 때는 null */
  ui.logoFix = (src, bg) => new Promise((res) => {
    const im = new Image();
    im.onerror = () => res(null);
    im.onload = () => {
      try {
        const w = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = H;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
        const D = x.getImageData(0, 0, w, H), d = D.data; let cut = false;
        if (bg) {
          // 바깥 테두리 색을 봐요
          const e = []; for (let i = 0; i < w; i++) e.push(i, (H - 1) * w + i); for (let j = 0; j < H; j++) e.push(j * w, j * w + w - 1);
          const op = e.filter((i) => d[i * 4 + 3] > 200), med = (k) => { const a = op.map((i) => d[i * 4 + k]).sort((p, q) => p - q); return a[a.length >> 1]; };
          if (op.length > e.length * 0.9) {
            const B = [med(0), med(1), med(2)], far = (i) => Math.max(Math.abs(d[i * 4] - B[0]), Math.abs(d[i * 4 + 1] - B[1]), Math.abs(d[i * 4 + 2] - B[2]));
            const same = op.filter((i) => far(i) < 26).length / op.length, blk = Math.max(B[0], B[1], B[2]) < 22;
            if (same > 0.9 && (bg === 'solid' || blk)) {
              const T0 = 14, T1 = blk ? 90 : 70, n = w * H, hit = new Uint8Array(n);
              // 검은 바탕은 글자 속 구멍까지 통째로, 다른 색은 바깥에서 이어진 곳만 지워요
              if (!blk) { const st = e.filter((i) => far(i) < T1); st.forEach((i) => (hit[i] = 1)); while (st.length) { const i = st.pop(), a = i % w; [a ? i - 1 : -1, a < w - 1 ? i + 1 : -1, i - w, i + w].forEach((q) => { if (q >= 0 && q < n && !hit[q] && far(q) < T1) { hit[q] = 1; st.push(q); } }); } }
              const A = new Uint8ClampedArray(n); let left = 0;
              // 검은 바탕: 가장자리는 옆의 진한 색과 견줘 얼마나 섞였는지로 투명도를 정해요 (어두운 테두리가 안 남게)
              if (blk) for (let i = 0; i < n; i++) {
                const v = far(i), a = i % w, y0 = (i - a) / w; let mx = v, mn = v;
                if (v >= T0) for (let q = -2; q <= 2; q++) for (let z = -2; z <= 2; z++) { const X = a + z, Y = y0 + q; if (X < 0 || Y < 0 || X >= w || Y >= H) continue; const f = far(Y * w + X); if (f > mx) mx = f; if (f < mn) mn = f; }
                hit[i] = v < T0 || mn < 30 ? 1 : 0; A[i] = v < T0 ? 0 : hit[i] ? Math.min(1, v / Math.max(mx, T1)) * 255 : d[i * 4 + 3]; if (A[i] > 128) left++;
              }
              else for (let i = 0; i < n; i++) { A[i] = hit[i] ? Math.max(0, (far(i) - T0) / (T1 - T0)) * 255 : d[i * 4 + 3]; if (A[i] > 128) left++; }
              if (left > n * 0.012) {
                for (let i = 0; i < n; i++) if (hit[i]) { const a = A[i] / 255; if (a > 0.02) for (let k = 0; k < 3; k++) d[i * 4 + k] = B[k] + (d[i * 4 + k] - B[k]) / a; d[i * 4 + 3] = A[i]; }
                cut = true; x.putImageData(D, 0, 0);
              }
            }
          }
          if (!cut) return res(null);
        }
        let l = w, t = H, r = -1, b = -1;
        for (let j = 0; j < H; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 12) { if (i < l) l = i; if (i > r) r = i; if (j < t) t = j; if (j > b) b = j; }
        if (r < 0) return res(null);
        if (!cut && l < 2 && t < 2 && r > w - 3 && b > H - 3) return res(null);
        const o = document.createElement('canvas'); o.width = r - l + 1; o.height = b - t + 1; o.getContext('2d').drawImage(c, l, t, o.width, o.height, 0, 0, o.width, o.height);
        res({ src: o.toDataURL('image/webp', 0.94), cut });
      } catch (err) { res(null); }
    };
    im.src = src;
  });
  // 기본 로고(아이리젠 홈페이지 원본)는 자리에 맞는 파일로 — 'white' 어두운 바탕 · 'mark' 작은 네모 자리. 직접 올린 로고는 그대로
  KX.LOGO = 'assets/brand/iregen-logo.svg';
  KX.logoSrc = (src, kind) => (src === KX.LOGO && kind ? 'assets/brand/' + (kind === 'white' ? 'iregen-logo-white' : 'iregen-mark') + '.svg' : src);
  // 로고 고르기: 투명한 여백은 잘라서 담아요
  ui.pickLogo = async () => { const s = await ui.pickImage(700); if (!s) return null; const f = await ui.logoFix(s); return f ? f.src : s; };

  /* 사진 고르기 → 줄인 dataURL. [API] 업로드 API로 바꾸고 URL을 저장하세요 */
  ui.pickImage = function (maxW) {
    return new Promise((res) => {
      const inp = h('<input type="file" accept="image/*" style="display:none">');
      document.body.appendChild(inp);
      inp.onchange = () => {
        const f = inp.files[0]; inp.remove(); if (!f) return res(null);
        const img = new Image();
        img.onload = () => {
          const W = maxW || 1280, sc = Math.min(1, W / img.width);
          const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(ui.canvasURL(c, 0.84)); URL.revokeObjectURL(img.src);
        };
        img.onerror = () => res(null);
        img.src = URL.createObjectURL(f);
      };
      inp.click();
    });
  };

  /* 색상 팔레트: ui.colorPick(현재색, 추천색들) → Promise<hex|null> */
  ui.colorPick = function (cur, swatches, title) {
    return new Promise((res) => {
      const cp = ui.colorPanel(cur, swatches);
      const s = ui.sheet({ title: title || '색상 고르기', mode: 'center', body: cp.el, foot: '<button class="kb ghost" data-a="no">취소</button><button class="kb pri" data-a="ok">이 색으로</button>', onClose: (v) => res(v || null) });
      s.foot.querySelector('[data-a=no]').onclick = () => s.close(null);
      s.foot.querySelector('[data-a=ok]').onclick = () => s.close(cp.hex());
    });
  };
  /* 색 고르기 판 — { el, hex() } · 바뀔 때마다 onInput(hex) */
  ui.colorPanel = function (cur, swatches, onInput) {
    {
      let [hh, ss, vv] = hexToHsv(cur || '#D9653B');
      const el = h('<div class="cp"><div class="cp-sw"></div><div style="height:1.2em"></div><div class="cp-sv"><i class="cp-dot"></i></div><div class="cp-hue"><i class="cp-dot"></i></div>' +
        '<div class="cp-prev"><b></b><input class="inp" maxlength="7" style="font-weight:700;text-transform:uppercase"></div></div>');
      const sw = el.querySelector('.cp-sw'), sv = el.querySelector('.cp-sv'), hue = el.querySelector('.cp-hue'), prev = el.querySelector('.cp-prev b'), hexIn = el.querySelector('.cp-prev input');
      (swatches || KX.DATA.palette.map((p) => p.hex)).forEach((c) => { const b = h('<button type="button"></button>'); b.style.background = c; b.title = c; b.onclick = () => { [hh, ss, vv] = hexToHsv(c); paint(); }; sw.appendChild(b); });
      const hex = () => hsvToHex(hh, ss, vv);
      function paint(skipInput) {
        sv.style.background = hsvToHex(hh, 1, 1);
        sv.querySelector('.cp-dot').style.cssText = 'left:' + ss * 100 + '%;top:' + (1 - vv) * 100 + '%;background:' + hex();
        hue.querySelector('.cp-dot').style.cssText = 'left:' + hh / 3.6 + '%;background:' + hsvToHex(hh, 1, 1);
        prev.style.background = hex(); if (!skipInput) hexIn.value = hex();
        $$('button', sw).forEach((b) => b.classList.toggle('on', b.title.toUpperCase() === hex()));
        if (onInput && ready) onInput(hex());
      }
      let ready = false;
      const drag = (target, fn) => target.addEventListener('pointerdown', (e) => {
        target.setPointerCapture(e.pointerId); fn(e);
        const mv = (ev) => fn(ev); const up = () => { target.removeEventListener('pointermove', mv); target.removeEventListener('pointerup', up); };
        target.addEventListener('pointermove', mv); target.addEventListener('pointerup', up);
      });
      drag(sv, (e) => { const r = sv.getBoundingClientRect(); ss = clamp((e.clientX - r.left) / r.width, 0, 1); vv = 1 - clamp((e.clientY - r.top) / r.height, 0, 1); paint(); });
      drag(hue, (e) => { const r = hue.getBoundingClientRect(); hh = clamp((e.clientX - r.left) / r.width, 0, 0.999) * 360; paint(); });
      hexIn.oninput = () => { if (/^#?[0-9a-f]{6}$/i.test(hexIn.value.trim())) { [hh, ss, vv] = hexToHsv('#' + hexIn.value.trim().replace('#', '')); paint(true); } };
      paint(); ready = true;
      return { el, hex };
    }
  };

  /* 스위치 */
  ui.sw = function (on, onChange) {
    const b = h('<button type="button" class="sw' + (on ? ' on' : '') + '" role="switch"></button>');
    b.onclick = (e) => { e.stopPropagation(); on = !on; b.classList.toggle('on', on); onChange(on); };
    return b;
  };
  /* 세그먼트 */
  ui.seg = function (opts, cur, onChange) {
    const w = h('<div class="seg"></div>');
    opts.forEach((o) => { const b = h('<button type="button"></button>'); b.textContent = o.l; if (o.badge) { const e = document.createElement('em'); e.className = 'seg-bd'; e.textContent = o.badge; b.prepend(e); } if (o.v === cur) b.classList.add('on'); b.onclick = () => { $$('button', w).forEach((x) => x.classList.remove('on')); b.classList.add('on'); onChange(o.v); }; w.appendChild(b); });
    return w;
  };
})();

/* 직원 호출을 관리자 휴대폰으로 — [API] 문자 보내기 서비스 주소(store.alert.hook)가 있어야 실제로 가요 */
(function () {
  const KX = window.KX;
  // 직원 호출 한 줄 정보 — 시각 · 매장/포장 · 담은 메뉴 수
  KX.callInfo = (c) => new Date(c.ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) + ' · ' + (c.type === 'take' ? '포장' : '매장') + (c.cart ? ' · 담은 메뉴 ' + c.cart + '개' : '');
  KX.alertText = (c) => '[' + ((KX.state.store && KX.state.store.name) || '키오스크') + '] 직원 호출' + (c.msg ? ' · 손님 말: ' + c.msg : '') + ' (' + new Date(c.ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) + ')';
  KX.alertPhone = function (c) {
    const a = (KX.state.store && KX.state.store.alert) || {};
    if (!a.phoneOn || !a.phone || !a.hook) return Promise.resolve(false);
    // [API] 문자 발송 업체(또는 매장 서버)의 주소로 { to, text } 를 보내요. 업체마다 받는 모양이 다르면 서버에서 맞춰 주세요.
    return fetch(a.hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: a.phone.replace(/[^0-9+]/g, ''), text: KX.alertText(c), kind: 'staff-call', msg: c.msg || '' }) })
      .then((r) => r.ok).catch(() => false);
  };
})();
