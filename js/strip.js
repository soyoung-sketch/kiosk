/* =========================================================================
   strip.js — 띠 배너 (메뉴 화면 위젯)
   · 사진 한 장으로 넣거나, 직접 만들기: 바탕색 · 바탕 사진 위에 글자 · 사진 · 스티커를 올려요
   · 편집 중에는 올린 것을 끌어서 옮기고, 모서리 손잡이로 크기, 위 손잡이로 각도를 바꿔요
   · 위치 · 크기는 배너 크기에 대한 % 라서 화면 크기가 달라도 같은 모양으로 보여요
   ========================================================================= */
(function () {
  'use strict';
  const KX = window.KX;
  const { $, h, esc, ui } = KX;
  const $$ = KX.$$ || ((q, r) => Array.from((r || document).querySelectorAll(q)));
  const S = (KX.strip = {});
  const uid = () => 'l' + Math.random().toString(36).slice(2, 8);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const col = (v, d) => (v && KX.colOf ? KX.colOf(v) : v) || d || '';

  /* ── 스티커 ───────────────────────────────────────────── */
  // 톱니 모양 터짐 (가격표 · 할인 스티커)
  function burst(fill, text, tc, fs, n) {
    n = n || 16; let p = '';
    for (let i = 0; i < n * 2; i++) { const a = (Math.PI * i) / n - Math.PI / 2, r = i % 2 ? 40 : 49; p += (50 + Math.cos(a) * r).toFixed(1) + ',' + (50 + Math.sin(a) * r).toFixed(1) + ' '; }
    return '<svg viewBox="0 0 100 100"><polygon points="' + p + '" fill="' + fill + '"/><text x="50" y="51" text-anchor="middle" dominant-baseline="middle" font-size="' + fs + '" font-weight="900" fill="' + tc + '" letter-spacing="-1">' + text + '</text></svg>';
  }
  const STK = {
    sale: { l: '세일', svg: burst('#FFC531', 'SALE', '#2A1A00', 22) },
    new: { l: '새 메뉴', svg: burst('#FF4D4F', 'NEW', '#fff', 25) },
    pct: { l: '할인', svg: burst('#7C4DFF', '할인', '#fff', 26) },
    one: { l: '1+1', svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#FF7A1A"/><circle cx="50" cy="50" r="39" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 4"/><text x="50" y="53" text-anchor="middle" dominant-baseline="middle" font-size="32" font-weight="900" fill="#fff">1+1</text></svg>' },
    best: { l: '베스트', svg: '<svg viewBox="0 0 100 110"><path d="M30 60 18 104l17-8 9 14 10-40zM70 60l12 44-17-8-9 14-10-40z" fill="#E0463C"/><circle cx="50" cy="44" r="40" fill="#F5B700"/><circle cx="50" cy="44" r="32" fill="#FFD34D"/><text x="50" y="46" text-anchor="middle" dominant-baseline="middle" font-size="20" font-weight="900" fill="#7A4B00">BEST</text></svg>' },
    hot: { l: '인기', svg: '<svg viewBox="0 0 100 120"><path d="M50 4c6 22 34 34 34 70a34 34 0 0 1-68 0c0-18 10-28 16-36 2 12 8 18 14 20-4-22 0-40 4-54z" fill="#FF5A1F"/><path d="M50 56c4 12 18 18 18 36a18 18 0 0 1-36 0c0-10 6-16 10-20 2 6 4 9 8 10-2-10-2-18 0-26z" fill="#FFC531"/></svg>' },
    heart: { l: '하트', svg: '<svg viewBox="0 0 100 92"><path d="M50 88S6 60 6 30A22 22 0 0 1 50 18a22 22 0 0 1 44 12c0 30-44 58-44 58z" fill="#FF4D6D"/><path d="M26 22a12 12 0 0 0-10 12" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/></svg>' },
    star: { l: '별', svg: '<svg viewBox="0 0 100 96"><polygon points="50,4 63,35 96,37 70,58 79,91 50,73 21,91 30,58 4,37 37,35" fill="#FFC531" stroke="#F2A200" stroke-width="3" stroke-linejoin="round"/></svg>' },
    spark: { l: '반짝', svg: '<svg viewBox="0 0 100 100"><path d="M50 2c4 28 20 44 48 48-28 4-44 20-48 48-4-28-20-44-48-48C30 46 46 30 50 2z" fill="#FFD84D"/><path d="M82 10c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" fill="#FFD84D"/></svg>' },
    bubble: { l: '말풍선', svg: '<svg viewBox="0 0 130 90"><path d="M14 4h102a10 10 0 0 1 10 10v44a10 10 0 0 1-10 10H50L28 86l4-18H14A10 10 0 0 1 4 58V14A10 10 0 0 1 14 4z" fill="#fff" stroke="#15171C" stroke-width="4"/><text x="65" y="37" text-anchor="middle" dominant-baseline="middle" font-size="24" font-weight="900" fill="#15171C">강력추천!</text></svg>' },
    ribbon: { l: '리본', svg: '<svg viewBox="0 0 160 56"><path d="M0 12h22v38H0l10-19z M160 12h-22v38h22l-10-19z" fill="#B3261E"/><rect x="14" y="4" width="132" height="40" rx="3" fill="#E0463C"/><text x="80" y="25" text-anchor="middle" dominant-baseline="middle" font-size="22" font-weight="900" fill="#fff" letter-spacing="2">EVENT</text></svg>' },
    open: { l: '오픈', svg: '<svg viewBox="0 0 140 60"><rect x="3" y="3" width="134" height="54" rx="27" fill="#1DB954"/><text x="70" y="31" text-anchor="middle" dominant-baseline="middle" font-size="24" font-weight="900" fill="#fff">GRAND OPEN</text></svg>' },
    arrow: { l: '화살표', svg: '<svg viewBox="0 0 120 80"><path d="M8 66C30 20 70 10 104 26" fill="none" stroke="#15171C" stroke-width="7" stroke-linecap="round"/><path d="M86 10l22 17-26 9" fill="none" stroke="#15171C" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
    gift: { l: '선물', svg: '<svg viewBox="0 0 100 100"><rect x="10" y="40" width="80" height="54" rx="6" fill="#FF4D6D"/><rect x="4" y="28" width="92" height="18" rx="5" fill="#FF7A93"/><rect x="44" y="28" width="12" height="66" fill="#FFC531"/><path d="M50 28C40 6 18 10 24 24c3 6 16 4 26 4zM50 28c10-22 32-18 26-4-3 6-16 4-26 4z" fill="none" stroke="#FFC531" stroke-width="6"/></svg>' },
    cup: { l: '커피', svg: '<svg viewBox="0 0 100 100"><path d="M16 36h56v26a24 24 0 0 1-24 24h-8a24 24 0 0 1-24-24z" fill="#8A5A3B"/><path d="M72 44h6a12 12 0 0 1 0 24h-8" fill="none" stroke="#8A5A3B" stroke-width="7"/><path d="M32 8c-6 8 6 12 0 20M48 6c-6 8 6 12 0 20" stroke="#C9A27E" stroke-width="5" stroke-linecap="round" fill="none"/><rect x="10" y="88" width="70" height="6" rx="3" fill="#5A3A26"/></svg>' },
    check: { l: '체크', svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#1DB954"/><path d="M28 52l15 15 30-32" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>' }
  };
  // 글자 배지 몇 가지 더
  const pill = (bg, t, fg, w) => '<svg viewBox="0 0 ' + (w || 140) + ' 60"><rect x="3" y="3" width="' + ((w || 140) - 6) + '" height="54" rx="27" fill="' + bg + '"/><text x="' + (w || 140) / 2 + '" y="32" text-anchor="middle" dominant-baseline="middle" font-size="25" font-weight="900" fill="' + fg + '">' + t + '</text></svg>';
  Object.assign(STK, {
    hotb: { l: 'HOT', svg: burst('#FF3B30', 'HOT', '#fff', 26, 12) },
    free: { l: 'FREE', svg: burst('#00B894', 'FREE', '#fff', 23, 14) },
    lim: { l: '한정', svg: pill('#15171C', '한정 수량', '#FFD84D') },
    newm: { l: '신메뉴', svg: pill('#FF4D6D', '신메뉴 출시', '#fff', 160) },
    time: { l: '타임세일', svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="54" r="40" fill="#fff" stroke="#FF3B30" stroke-width="8"/><path d="M50 30v26l16 10" stroke="#15171C" stroke-width="7" stroke-linecap="round" fill="none"/><rect x="40" y="2" width="20" height="10" rx="3" fill="#FF3B30"/></svg>' },
    coupon: { l: '쿠폰', svg: '<svg viewBox="0 0 150 70"><path d="M8 6h134v20a9 9 0 0 0 0 18v20H8V44a9 9 0 0 0 0-18z" fill="#FFC531"/><path d="M104 10v50" stroke="#2A1A00" stroke-width="3" stroke-dasharray="5 5"/><text x="56" y="37" text-anchor="middle" dominant-baseline="middle" font-size="24" font-weight="900" fill="#2A1A00">COUPON</text><text x="124" y="37" text-anchor="middle" dominant-baseline="middle" font-size="20" font-weight="900" fill="#2A1A00">%</text></svg>' },
    wow: { l: 'WOW', svg: '<svg viewBox="0 0 120 100"><path d="M60 4l12 18 21-8-3 22 22 6-17 15 13 18-22 0-4 22-18-13-18 13-4-22H20l13-18L16 42l22-6-3-22 21 8z" fill="#FF7A1A" stroke="#15171C" stroke-width="4" stroke-linejoin="round"/><text x="60" y="54" text-anchor="middle" dominant-baseline="middle" font-size="28" font-weight="900" fill="#fff" stroke="#15171C" stroke-width="1.5">WOW!</text></svg>' },
    thumb: { l: '최고', svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="#2B6BFF"/><path d="M30 48h10v28H30zM44 76h22a6 6 0 0 0 6-5l5-17a6 6 0 0 0-6-8H58l2-10c1-6-3-10-7-10l-9 18z" fill="#fff"/></svg>' }
  });
  // 참고 배너 느낌의 스티커 — 둥근 글자 배지 · 주문 버튼 · 붓 밑줄 · 강조 선
  const cb = (t, bg, fs) => '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="' + bg + '"/><circle cx="50" cy="50" r="40" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/><text x="50" y="52" text-anchor="middle" dominant-baseline="middle" font-size="' + (fs || 24) + '" font-weight="900" fill="#fff">' + t + '</text></svg>';
  const btn = (t, bg, fg, w) => '<svg viewBox="0 0 ' + w + ' 64"><rect x="2" y="4" width="' + (w - 4) + '" height="56" rx="28" fill="' + bg + '"/><text x="' + (w / 2 - 8) + '" y="33" text-anchor="middle" dominant-baseline="middle" font-size="25" font-weight="800" fill="' + fg + '">' + t + '</text><path d="M' + (w - 34) + ' 23l9 9-9 9" fill="none" stroke="' + fg + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  Object.assign(STK, {
    cbBest: { l: 'BEST 원', svg: cb('BEST', '#C2574A') },
    cbNew: { l: 'NEW 원', svg: cb('NEW', '#C2574A', 27) },
    cbFresh: { l: 'FRESH 원', svg: cb('FRESH', '#C2574A', 21) },
    cbHot: { l: 'HOT 원', svg: cb('HOT', '#C2574A', 28) },
    cbSet: { l: 'SET 원', svg: cb('SET', '#C2574A', 28) },
    cbRec: { l: '추천 원', svg: cb('추천', '#C2574A', 27) },
    cbPrem: { l: 'PREMIUM 원', svg: cb('PREMIUM', '#7A4A33', 15) },
    btnOrder: { l: '지금 주문하기', svg: btn('지금 주문하기', '#5A2E1C', '#fff', 236) },
    btnMenu: { l: '메뉴 보기', svg: btn('메뉴 보기', '#5A2E1C', '#fff', 190) },
    btnSet: { l: '세트 주문하기', svg: btn('세트 주문하기', '#5A2E1C', '#fff', 236) },
    swoosh: { l: '붓 밑줄', svg: '<svg viewBox="0 0 220 34"><path d="M6 26C70 10 150 6 214 12" fill="none" stroke="#C9935F" stroke-width="5" stroke-linecap="round"/><path d="M40 30C100 20 160 18 200 20" fill="none" stroke="#C9935F" stroke-width="2.5" stroke-linecap="round" opacity=".6"/></svg>' },
    swooshW: { l: '흰 밑줄', svg: '<svg viewBox="0 0 220 34"><path d="M6 24C70 8 150 6 214 14" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg>' },
    dash3: { l: '강조 선', svg: '<svg viewBox="0 0 60 60"><path d="M10 46 20 30M28 42 40 18M44 48 56 38" stroke="#D9824F" stroke-width="6" stroke-linecap="round"/></svg>' },
    dash3Y: { l: '노랑 강조 선', svg: '<svg viewBox="0 0 60 60"><path d="M10 46 20 30M28 42 40 18M44 48 56 38" stroke="#FFD23F" stroke-width="7" stroke-linecap="round"/></svg>' },
    ticket: { l: '쿠폰 종이', svg: '<svg viewBox="0 0 300 120"><path d="M12 6h276a6 6 0 0 1 6 6v30a18 18 0 0 0 0 36v30a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V78a18 18 0 0 0 0-36V12a6 6 0 0 1 6-6z" fill="#fff"/><path d="M222 12v96" stroke="#E0352B" stroke-width="4" stroke-dasharray="8 7"/><circle cx="260" cy="60" r="26" fill="#E0352B"/><text x="260" y="62" text-anchor="middle" dominant-baseline="middle" font-size="30" font-weight="900" fill="#fff">%</text></svg>' },
    stamp: { l: '도장', svg: '<svg viewBox="0 0 100 110"><rect x="38" y="4" width="24" height="44" rx="12" fill="#B3372B"/><rect x="22" y="44" width="56" height="16" rx="6" fill="#8E2A20"/><ellipse cx="50" cy="80" rx="42" ry="22" fill="#C8473A"/><ellipse cx="50" cy="78" rx="30" ry="13" fill="#fff"/><path d="M38 76h18v5a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8zM56 78h4a3 3 0 0 1 0 6h-4" fill="none" stroke="#C8473A" stroke-width="3"/></svg>' },
    card: { l: '적립 카드', svg: '<svg viewBox="0 0 200 110"><rect x="4" y="4" width="192" height="102" rx="12" fill="#FFFDF6" stroke="#E2D6B8" stroke-width="3"/><g fill="none" stroke="#C8473A" stroke-width="3"><circle cx="38" cy="36" r="15"/><circle cx="78" cy="36" r="15"/><circle cx="118" cy="36" r="15"/></g><g fill="#C8473A"><circle cx="38" cy="36" r="8"/><circle cx="78" cy="36" r="8"/><circle cx="118" cy="36" r="8"/></g><g fill="none" stroke="#B9AD92" stroke-width="2.5" stroke-dasharray="5 4"><circle cx="158" cy="36" r="15"/><circle cx="38" cy="76" r="15"/><circle cx="78" cy="76" r="15"/><circle cx="118" cy="76" r="15"/><circle cx="158" cy="76" r="15"/></g></svg>' },
    alarm: { l: '자명종', svg: '<svg viewBox="0 0 100 100"><path d="M14 26a16 16 0 0 1 22-14M86 26a16 16 0 0 0-22-14" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none"/><circle cx="50" cy="54" r="36" fill="#fff"/><circle cx="50" cy="54" r="29" fill="none" stroke="#E0352B" stroke-width="5"/><path d="M50 34v21l13 9" stroke="#15171C" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M24 90l8-10M76 90l-8-10" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg>' },
    snowman: { l: '눈사람', svg: '<svg viewBox="0 0 100 120"><circle cx="50" cy="84" r="32" fill="#fff"/><circle cx="50" cy="40" r="22" fill="#fff"/><path d="M30 24h40l-4-16H34z" fill="#D62D3A"/><rect x="26" y="22" width="48" height="7" rx="3" fill="#B21F2C"/><circle cx="43" cy="38" r="3" fill="#15171C"/><circle cx="57" cy="38" r="3" fill="#15171C"/><path d="M50 44l12 4-12 2z" fill="#FF8A1F"/><path d="M30 60h40v8H30z" fill="#D62D3A"/><path d="M62 62h8v22h-8z" fill="#D62D3A"/></svg>' }
  });
  // 그림 스티커 (이모지) — 폭죽 · 선물 · 풍선 · 음식 등
  S.EMO = ['🎉', '🎊', '🎁', '🎈', '🎂', '🍰', '🧁', '👑', '🎀', '👍', '💯', '🔥', '✨', '⭐', '🌟', '💖', '❤️', '💕', '🌸', '🌷', '🌈', '☀️', '❄️', '🎄', '🎃', '🎵', '⏰', '📣', '🛍️', '💸', '☕', '🧋', '🥤', '🍹', '🍦', '🍓', '🍋', '🍑', '🥐', '🍞', '🍔', '🍕', '🍗', '🍜', '🥗', '🌶️', '🥇', '🎯', '😋', '😍', '🥳', '🤩'];
  /* 도형 — '도형 색'으로 색을 바꿔요 (fn: 색 → 그림 · c: 처음 색) */
  // 꼭짓점을 둥글게 깎은 다각형 (r: 깎는 길이 · 그림 단위)
  const rpoly = (P, r) => {
    if (!r) return 'M' + P.map((p) => p.join(' ')).join('L') + 'Z';
    const n = P.length, f = (v) => Math.round(v * 100) / 100; let d = '';
    for (let i = 0; i < n; i++) {
      const p0 = P[(i + n - 1) % n], p1 = P[i], p2 = P[(i + 1) % n];
      const l1 = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]), l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), q = Math.min(r, l1 / 2, l2 / 2);
      const a = [p1[0] + (p0[0] - p1[0]) / l1 * q, p1[1] + (p0[1] - p1[1]) / l1 * q], b = [p1[0] + (p2[0] - p1[0]) / l2 * q, p1[1] + (p2[1] - p1[1]) / l2 * q];
      d += (i ? 'L' : 'M') + f(a[0]) + ' ' + f(a[1]) + 'Q' + p1[0] + ' ' + p1[1] + ' ' + f(b[0]) + ' ' + f(b[1]);
    }
    return d + 'Z';
  };
  // 테두리 — 그림 단위 두께 (배너에서 크기를 바꾸면 같이 커져요)
  const bd = (o) => (o && o.bw ? ' stroke="' + (o.bc || '#15171C') + '" stroke-width="' + o.bw + '" stroke-linejoin="round"' : '');
  const SV2 = (vb, body) => '<svg viewBox="' + vb + '" overflow="visible">' + body + '</svg>';
  const STAR = []; for (let i = 0; i < 10; i++) { const a = Math.PI * i / 5 - Math.PI / 2, r = i % 2 ? 19.5 : 47; STAR.push([Math.round((50 + Math.cos(a) * r) * 10) / 10, Math.round((50 + Math.sin(a) * r) * 10) / 10]); }
  /* 도형 — [이름(찾기 말) · 처음 색 · 그리기(색, 꾸밈) · 모서리 둥글기 되는지 · 테두리 되는지] */
  const SHP = {
    shCircle: ['원 동그라미', '#FFC531', (c, o) => SV2('0 0 100 100', '<circle cx="50" cy="50" r="48" fill="' + c + '"' + bd(o) + '/>'), 0, 1],
    shRing: ['동그라미 테 원 선', '#FF6F61', (c) => SV2('0 0 100 100', '<circle cx="50" cy="50" r="44" fill="none" stroke="' + c + '" stroke-width="8"/>'), 0, 0],
    shSquare: ['네모 사각형', '#4D8DFF', (c, o) => SV2('0 0 100 100', '<path d="' + rpoly([[2, 2], [98, 2], [98, 98], [2, 98]], (o && o.rad) || 0) + '" fill="' + c + '"' + bd(o) + '/>'), 1, 1],
    shRound: ['둥근 네모 사각형', '#7ED6A5', (c, o) => SV2('0 0 100 100', '<path d="' + rpoly([[2, 2], [98, 2], [98, 98], [2, 98]], o && o.rad != null ? o.rad : 20) + '" fill="' + c + '"' + bd(o) + '/>'), 1, 1, 20],
    shPill: ['알약 둥근 띠 버튼', '#15171C', (c, o) => SV2('0 0 200 80', '<rect x="2" y="2" width="196" height="76" rx="38" fill="' + c + '"' + bd(o) + '/>'), 0, 1],
    shLine: ['선 줄 밑줄', '#15171C', (c, o) => SV2('0 0 200 12', '<rect x="0" y="2" width="200" height="8" rx="' + Math.min(4, ((o && o.rad != null ? o.rad : 50) / 50) * 4) + '" fill="' + c + '"' + bd(o) + '/>'), 1, 1, 50],
    shTri: ['세모 삼각형', '#FF9F43', (c, o) => SV2('0 0 100 92', '<path d="' + rpoly([[50, 2], [98, 90], [2, 90]], (o && o.rad) || 0) + '" fill="' + c + '"' + bd(o) + '/>'), 1, 1],
    shDia: ['마름모', '#A66CFF', (c, o) => SV2('0 0 100 100', '<path d="' + rpoly([[50, 2], [98, 50], [50, 98], [2, 50]], (o && o.rad) || 0) + '" fill="' + c + '"' + bd(o) + '/>'), 1, 1],
    shStar: ['별', '#FFC531', (c, o) => SV2('0 0 100 100', '<path d="' + rpoly(STAR, ((o && o.rad) || 0) / 3) + '" fill="' + c + '"' + bd(o) + '/>'), 1, 1],
    shHeart: ['하트', '#FF4D6D', (c, o) => SV2('0 0 100 92', '<path d="M50 88 C50 88 4 60 4 30 C4 14 16 4 29 4 C38 4 45 9 50 17 C55 9 62 4 71 4 C84 4 96 14 96 30 C96 60 50 88 50 88 Z" fill="' + c + '"' + bd(o) + '/>'), 0, 1],
    shArch: ['아치 문', '#F3E3D3', (c, o) => SV2('0 0 100 125', '<path d="M0 125 V50 A50 50 0 0 1 100 50 V125 Z" fill="' + c + '"' + bd(o) + '/>'), 0, 1],
    shHalf: ['반원', '#F7C9CB', (c, o) => SV2('0 0 100 50', '<path d="M0 50 A50 50 0 0 1 100 50 Z" fill="' + c + '"' + bd(o) + '/>'), 0, 1],
    shCloud: ['구름', '#FFFFFF', (c, o) => SV2('0 0 160 72', '<path d="M35 72 A13 13 0 0 1 35 46 A24 24 0 0 1 50 24 A30 30 0 0 1 100 18 A24 24 0 0 1 130 40 A16 16 0 0 1 146 59 A13 13 0 0 1 133 72 Z" fill="' + c + '"' + bd(o) + '/>'), 0, 1],
    shBubble: ['말풍선', '#FFFFFF', (c, o) => { const r = Math.min(30, o && o.rad != null ? o.rad : 12); return SV2('0 0 130 92', '<path d="M' + (4 + r) + ' 4 H' + (126 - r) + ' A' + r + ' ' + r + ' 0 0 1 126 ' + (4 + r) + ' V' + (70 - r) + ' A' + r + ' ' + r + ' 0 0 1 ' + (126 - r) + ' 70 H52 L30 88 L34 70 H' + (4 + r) + ' A' + r + ' ' + r + ' 0 0 1 4 ' + (70 - r) + ' V' + (4 + r) + ' A' + r + ' ' + r + ' 0 0 1 ' + (4 + r) + ' 4 Z" fill="' + c + '"' + bd(o) + '/>'); }, 1, 1, 12],
    shBlob: ['물방울 얼룩 자연스러운', '#FCE4E4', (c, o) => SV2('0 0 100 100', '<path d="M52 4 C74 4 96 18 96 44 C96 70 80 96 50 96 C22 96 4 78 4 52 C4 26 28 4 52 4 Z" fill="' + c + '"' + bd(o) + '/>'), 0, 1]
  };
  Object.keys(SHP).forEach((k) => { const d = SHP[k]; STK[k] = { sh: 1, l: d[0], c: d[1], fn: d[2], rd: d[3], bd: d[4], r0: d[5] || 0, svg: d[2](d[1]) }; });
  // 스티커 한 장의 그림 — 도형은 고른 색으로
  const stkSvg = (L) => { if (L.e) return emoSvg(L.e); const st = STK[L.k] || STK.star; return st.fn ? st.fn(col(L.fc, st.c), { bw: L.bw || 0, bc: col(L.bc, '#15171C'), rad: L.rad }) : st.svg; };
  S.STK = STK;
  // 그림 이름 (찾기 칸에서 써요)
  const EMN = { '🎉': '폭죽 축하 파티 이벤트', '🎊': '축하 색종이 파티', '🎁': '선물 상자 기프트', '🎈': '풍선 파티', '🎂': '생일 케이크', '🍰': '케이크 조각 디저트', '🧁': '컵케이크 디저트', '👑': '왕관 베스트 1등', '🎀': '리본', '👍': '최고 좋아요 엄지', '💯': '백점 만점 최고', '🔥': '불 인기 핫 hot', '✨': '반짝 빛', '⭐': '별 스타', '🌟': '별 반짝 스타', '💖': '하트 사랑', '❤️': '하트 사랑 빨강', '💕': '하트 두개 사랑', '🌸': '벚꽃 꽃 봄', '🌷': '튤립 꽃 봄', '🌈': '무지개', '☀️': '해 여름 날씨', '❄️': '눈 겨울 시원', '🎄': '크리스마스 트리 겨울', '🎃': '호박 할로윈', '🎵': '음악 노래', '⏰': '시계 알람 타임 시간', '📣': '확성기 공지 알림 이벤트', '🛍️': '쇼핑백 쇼핑', '💸': '돈 할인 세일', '☕': '커피 따뜻한 음료 카페', '🧋': '버블티 밀크티 음료', '🥤': '음료 컵 테이크아웃 아이스', '🍹': '칵테일 에이드 음료 여름', '🍦': '아이스크림 소프트콘 디저트', '🍓': '딸기 과일', '🍋': '레몬 과일 에이드', '🍑': '복숭아 과일', '🥐': '크루아상 빵 베이커리', '🍞': '식빵 빵 베이커리', '🍔': '햄버거 버거', '🍕': '피자', '🍗': '치킨 닭다리', '🍜': '라면 국수 면', '🥗': '샐러드', '🌶️': '고추 매운맛', '🥇': '금메달 1등 베스트', '🎯': '과녁 목표', '😋': '맛있다 냠냠 얼굴', '😍': '하트눈 좋아 얼굴', '🥳': '파티 축하 얼굴', '🤩': '별눈 신남 얼굴' };
  const emoSvg = (e) => '<svg viewBox="0 0 100 100"><text x="50" y="55" text-anchor="middle" dominant-baseline="middle" font-size="82">' + e + '</text></svg>';
  const FONTS = { '': 'inherit', round: "'SUIT Variable', 'SUIT', sans-serif", serif: "'Noto Serif KR', 'Nanum Myeongjo', serif", hand: "'Gaegu', 'Nanum Pen Script', cursive" };

  /* ── 기본값 ───────────────────────────────────────────── */
  S.def = () => ({
    on: false, pos: 'head', mode: 'make', h: 220, rad: 28, img: '', fit: 'cover', bg: '#FFE7D1', bgImg: '',
    layers: [
      { id: uid(), type: 'text', text: '오늘만! 아메리카노 1+1', x: 36, y: 50, s: 30, r: -2, col: '#3A1F0F', fw: 900, font: '', fx: 'none', o: 100 },
      { id: uid(), type: 'stk', k: 'sale', x: 80, y: 48, w: 17, r: 12, o: 100 },
      { id: uid(), type: 'stk', k: 'spark', x: 93, y: 20, w: 6, r: 0, o: 100 }
    ]
  });

  /* ── 견본 — 눌러서 바로 쓰고, 글자 · 스티커는 그대로 고쳐 써요 ── */
  const T = (text, x, y, s, col, o) => Object.assign({ type: 'text', text, x, y, s, r: 0, col, fw: 900, font: '', fx: 'none', o: 100 }, o || {});
  const K = (k, x, y, w, r) => ({ type: 'stk', k, x, y, w, r: r || 0, o: 100 });
  const EM = (e, x, y, w, r) => ({ type: 'stk', e, x, y, w, r: r || 0, o: 100 });
  const IM = (src, x, y, w, o) => Object.assign({ type: 'img', src, x, y, w, r: 0, o: 100, frame: 'circle', bw: 6, bc: '#FFFFFF', sh: true }, o || {});
  // 누끼 딴 메뉴 사진(투명 바탕) — 흐림 없이 그대로 얹어요
  const P = (n) => 'assets/menu/cafe-cut/' + n + '.webp';
  const PS = (n, x, y, w, o) => Object.assign({ type: 'img', src: P(n), x, y, w, r: 0, o: 100, frame: 'orig', rad: 0, bw: 0, sh: false, ds: 'soft' }, o || {});
  const TL = (text, x, y, s, c, o) => T(text, x, y, s, c, Object.assign({ al: 'l' }, o || {}));
  const POP = (text, x, y, s, c, lc, o) => T(text, x, y, s, c, Object.assign({ fx: 'pop', lc }, o || {}));
  const CREAM = '#F8EFE7';
  // 크림 바탕 + 왼쪽 아래 · 오른쪽 위 물결
  const creamBg = (a, b) => 'radial-gradient(48% 70% at 4% 118%, ' + (a || '#EFD6BF') + ' 0 62%, transparent 63%), radial-gradient(42% 80% at 100% -18%, ' + (b || '#F3E0CE') + ' 0 62%, transparent 63%), radial-gradient(40% 30% at 70% 100%, ' + (a || '#EFD6BF') + ' 0 50%, transparent 100%), ' + CREAM;
  // 크림 띠 배너: 왼쪽 제목 · 밑줄 · 설명 · 버튼, 오른쪽 메뉴 사진 3개 · 둥근 배지
  const cream = (n, title, sub, bt, badge, imgs, o) => {
    o = o || {};
    const tw = o.tw || 34; // 제목 끝(밑줄 · 강조 선 자리) — 보통 높이(300) 기준 제목 폭 %
    const bw0 = bt === 'btnMenu' ? 17.2 : 21.2;
    // _r: 자리 이름 — 높이를 바꾸면 이 이름끼리 새 배치로 옮겨요 (글 · 색은 그대로)
    const R = (L, r) => Object.assign(L, { _r: r });
    const gen = (bH) => {
      if (bH <= 100) {
        // 얇은 띠: 제목 · 설명이 한 줄로, 사진은 가운데 오른쪽에 모으고, 버튼은 맨 오른쪽
        const TW = tw * 0.64, bw = bw0 * 0.62;
        return [
          R(K('dash3', 6 + TW + 0.8, 22, 2.6, 8), 'dash'),
          R(TL(title, 6, 52, 44, '#4A2616'), 'title'),
          R(K('swoosh', 6 + TW * 0.45, 86, TW * 0.75), 'swoosh'),
          R(TL(sub, 6 + TW + 3.2, 55, 16, '#5C3B28', { fw: 600 }), 'sub'),
          R(K(bt, 96 - bw / 2, 50, bw), 'btn'),
          R(PS(imgs[0], 61, 36, 6.5), 'p0'), R(PS(imgs[1], 66, 68, 11), 'p1'), R(PS(imgs[2], 75.5, 60, 10.5), 'p2'),
          R(K(badge, 80.5, 30, 5, 8), 'badge')
        ];
      }
      if (bH >= 560) {
        // 높은 배너: 제목을 크게, 사진은 크게 겹쳐서 오른쪽에 한 무리로
        const TW = tw * 1.25, bw = bw0 * 1.15;
        return [
          R(K('dash3', 6 + TW + 1, 15, 5, 8), 'dash'),
          R(TL(title, 6, 27, 15.4, '#4A2616'), 'title'),
          R(K('swoosh', 6 + TW * 0.42, 37.5, TW * 0.62), 'swoosh'),
          R(TL(sub, 6.2, 47, 5.3, '#5C3B28', { fw: 600 }), 'sub'),
          R(K(bt, 6 + bw / 2, 63, bw), 'btn'),
          R(PS(imgs[0], 70, 32, 24), 'p0'), R(PS(imgs[1], 62, 64, 33), 'p1'), R(PS(imgs[2], 84, 61, 32), 'p2'),
          R(K(badge, 86, 27, 11, 8), 'badge')
        ];
      }
      // 보통 띠 (300)
      return [
        R(K('dash3', 6 + tw + 1, 17, 4.2, 8), 'dash'),
        R(TL(title, 6, 36, 23, '#4A2616'), 'title'),
        R(K('swoosh', 6 + tw * 0.72, 53, tw * 0.55), 'swoosh'),
        R(TL(sub, 6.2, 66, 9, '#5C3B28', { fw: 600 }), 'sub'),
        R(K(bt, 6 + bw0 / 2, 86, bw0), 'btn'),
        R(PS(imgs[0], 55, 55, 22), 'p0'), R(PS(imgs[1], 70, 59, 22), 'p1'), R(PS(imgs[2], 85, 55, 22), 'p2'),
        R(K(badge, 93.5, 20, 8.2, 8), 'badge')
      ];
    };
    return { n, gen, c: { h: 300, bg: creamBg(o.a, o.b), layers: gen(300) } };
  };
  // 색이 큰 이벤트 띠: 메뉴 사진 뒤에 크림색 둥근 판
  // r: 배너 폭 대비 반지름(%) — 1000×300 띠에서 동그랗게 보이도록 세로는 3.3배
  const plate = (x, y, r, k) => 'radial-gradient(' + r * (k || 1) + '% ' + (r * 3.3).toFixed(1) + '% at ' + x + '% ' + y + '%, ' + CREAM + ' 0 96%, transparent 100%)';

  /* 이벤트 띠 배너 그림 — 참고 배너(해피아워 · 1+1 · 겨울 · 생일 · 스탬프 · 할인쿠폰)를 보고 그렸어요 */
  const EVS = (vb, body) => '<svg viewBox="' + vb + '" overflow="visible">' + body + '</svg>';
  const rays = (c, flip) => EVS('0 0 100 100', '<g' + (flip ? ' transform="matrix(-1 0 0 1 100 0)"' : '') + ' stroke="' + c + '" stroke-width="10" stroke-linecap="round"><path d="M30 64 22 22"/><path d="M46 66 70 30"/><path d="M54 80 92 68"/></g>');
  const swo = (c) => EVS('0 0 220 34', '<path d="M6 24C70 8 150 6 214 12" fill="none" stroke="' + c + '" stroke-width="9" stroke-linecap="round"/><path d="M40 31C100 21 160 19 200 21" fill="none" stroke="' + c + '" stroke-width="4" stroke-linecap="round" opacity=".7"/>');
  const STARP = (cx, cy, r1, r2, n) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n - Math.PI / 2, r = i % 2 ? r2 : r1; p.push((cx + Math.cos(a) * r).toFixed(1) + ',' + (cy + Math.sin(a) * r).toFixed(1)); } return p.join(' '); };
  const gift = (box, lid, rib) => EVS('0 0 160 160', '<ellipse cx="80" cy="150" rx="66" ry="8" fill="#000" opacity=".12"/><rect x="20" y="64" width="120" height="86" rx="6" fill="' + box + '"/><rect x="12" y="46" width="136" height="26" rx="6" fill="' + lid + '"/><rect x="68" y="46" width="24" height="104" fill="' + rib + '"/><path d="M80 46C60 14 28 18 40 40c6 10 26 8 40 6zM80 46c20-32 52-28 40-6-6 10-26 8-40 6z" fill="' + rib + '"/><circle cx="80" cy="44" r="9" fill="' + rib + '"/><rect x="20" y="72" width="120" height="8" fill="#000" opacity=".08"/>');
  Object.assign(STK, {
    xRayY: { x: 1, l: '노랑 반짝 선', svg: rays('#FFD21E') }, xRayYL: { x: 1, l: '노랑 반짝 선 (왼쪽)', svg: rays('#FFD21E', 1) },
    xRayR: { x: 1, l: '빨강 반짝 선', svg: rays('#E0352B') }, xRayRL: { x: 1, l: '빨강 반짝 선 (왼쪽)', svg: rays('#E0352B', 1) },
    xRayW: { x: 1, l: '흰 반짝 선', svg: rays('#FFFFFF') }, xRayWL: { x: 1, l: '흰 반짝 선 (왼쪽)', svg: rays('#FFFFFF', 1) },
    xSwooshR: { x: 1, l: '빨강 밑줄', svg: swo('#D7262E') }, xSwooshY: { x: 1, l: '노랑 밑줄', svg: swo('#FFD21E') },
    // 해피아워: 기울어진 노랑 띠 · 자명종
    xRibbon: { x: 1, l: '노랑 띠', svg: EVS('0 0 700 260', '<path d="M46 74 690 12 664 206 12 252Z" fill="#B8121A" opacity=".35" transform="translate(8 10)"/><path d="M46 74 690 12 664 206 12 252Z" fill="#FFD21E"/><path d="M70 236 330 214M380 44 650 22" stroke="#FFF6B8" stroke-width="7" stroke-linecap="round"/>') },
    xRibbonT: { x: 1, l: '노랑 띠 (얇은)', svg: EVS('0 0 700 170', '<path d="M34 30 690 8 668 150 10 166Z" fill="#B8121A" opacity=".35" transform="translate(6 6)"/><path d="M34 30 690 8 668 150 10 166Z" fill="#FFD21E"/>') },
    xAlarm2: { x: 1, l: '자명종', svg: EVS('0 0 200 196', '<path d="M30 58a36 36 0 0 1 50-38z" fill="#FFF3E3" stroke="#D81E28" stroke-width="9" stroke-linejoin="round"/><path d="M170 58a36 36 0 0 0-50-38z" fill="#FFF3E3" stroke="#D81E28" stroke-width="9" stroke-linejoin="round"/><path d="M58 172 44 190M142 172l14 18" stroke="#FFF3E3" stroke-width="12" stroke-linecap="round"/><circle cx="100" cy="110" r="76" fill="#FFF3E3" stroke="#D81E28" stroke-width="14"/><g stroke="#D81E28" stroke-width="6" stroke-linecap="round"><path d="M100 48v12M100 160v12M38 110h12M150 110h12M69 57l5 9M131 57l-5 9M69 163l5-9M131 163l-5-9"/></g><path d="M100 110V66M100 110l26 22" stroke="#D81E28" stroke-width="9" stroke-linecap="round"/><circle cx="100" cy="110" r="8" fill="#D81E28"/>') },
    // 할인쿠폰: 쿠폰 종이 (보통 · 얇은) · 누르는 손
    xCoupon: { x: 1, l: '할인 쿠폰', svg: EVS('0 0 720 300', '<g transform="translate(6 10)" opacity=".18"><path d="M32 14H514V108A42 42 0 0 0 514 192V286H32A20 20 0 0 1 12 266V192A42 42 0 0 0 12 108V34A20 20 0 0 1 32 14Z"/></g><path d="M32 14H514V108A42 42 0 0 0 514 192V286H32A20 20 0 0 1 12 266V192A42 42 0 0 0 12 108V34A20 20 0 0 1 32 14Z" fill="#FFFFFF"/><path d="M526 14H688A20 20 0 0 1 708 34V266A20 20 0 0 1 688 286H526V192A42 42 0 0 0 526 108Z" fill="#FFD21E"/><path d="M520 22V100M520 200V280" stroke="#E0352B" stroke-width="6" stroke-dasharray="14 10"/><polygon points="' + STARP(617, 150, 66, 56, 14) + '" fill="#D9141B"/><circle cx="617" cy="150" r="48" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/><text x="617" y="152" text-anchor="middle" dominant-baseline="middle" font-size="74" font-weight="900" fill="#fff">%</text>') },
    xCouponT: { x: 1, l: '할인 쿠폰 (얇은)', svg: EVS('0 0 640 110', '<path d="M14 4H470V36A19 19 0 0 0 470 74V106H14A10 10 0 0 1 4 96V74A19 19 0 0 0 4 36V14A10 10 0 0 1 14 4Z" fill="#FFFFFF"/><path d="M480 4H626A10 10 0 0 1 636 14V96A10 10 0 0 1 626 106H480V74A19 19 0 0 0 480 36Z" fill="#FFD21E"/><path d="M475 8V32M475 78V102" stroke="#E0352B" stroke-width="4" stroke-dasharray="7 5"/><polygon points="' + STARP(558, 55, 38, 32, 12) + '" fill="#D9141B"/><text x="558" y="57" text-anchor="middle" dominant-baseline="middle" font-size="40" font-weight="900" fill="#fff">%</text>') },
    xHand: { x: 1, l: '누르는 손', svg: EVS('0 0 110 120', '<g stroke="#111" stroke-width="5" stroke-linecap="round"><path d="M14 22 4 14M30 12 28 2M8 40H0"/></g><path d="M40 24a8 8 0 0 1 16 0v34l3-2a7 7 0 0 1 12 3v2a7 7 0 0 1 12 3v2a7 7 0 0 1 12 4v24c0 15-10 26-26 26H58c-10 0-17-5-23-13L20 86a7 7 0 0 1 11-9l9 8Z" fill="#fff" stroke="#111" stroke-width="5" stroke-linejoin="round"/><path d="M59 58v16M71 62v13M83 67v10" stroke="#111" stroke-width="3.5" stroke-linecap="round"/>') },
    // 스탬프: 빨간 도장 · 적립 카드
    xStamp2: { x: 1, l: '빨간 도장', svg: EVS('0 0 200 220', '<ellipse cx="100" cy="196" rx="78" ry="14" fill="#000" opacity=".14"/><circle cx="100" cy="46" r="38" fill="#C8232C"/><ellipse cx="88" cy="32" rx="14" ry="9" fill="#fff" opacity=".28"/><path d="M80 80H120L128 122H72Z" fill="#B01E26"/><rect x="54" y="116" width="92" height="24" rx="11" fill="#C8232C"/><ellipse cx="100" cy="164" rx="82" ry="42" fill="#A61A22"/><ellipse cx="100" cy="160" rx="72" ry="34" fill="#FFF6EC"/><ellipse cx="100" cy="160" rx="60" ry="26" fill="none" stroke="#C8232C" stroke-width="5"/><path d="M80 150h34v10a14 14 0 0 1-14 14h-6a14 14 0 0 1-14-14z" fill="#C8232C"/><path d="M114 153a7 7 0 0 1 0 12" fill="none" stroke="#C8232C" stroke-width="4"/><path d="M76 178h46" stroke="#C8232C" stroke-width="4" stroke-linecap="round"/><path d="M90 142c-3-4 3-6 0-10M100 142c-3-4 3-6 0-10" stroke="#C8232C" stroke-width="3" fill="none" stroke-linecap="round"/>') },
    xCard2: { x: 1, l: '적립 카드', svg: (() => { let c = ''; for (let i = 0; i < 8; i++) { const cx = 56 + (i % 4) * 62, cy = 56 + Math.floor(i / 4) * 64; c += i < 3 ? '<circle cx="' + cx + '" cy="' + cy + '" r="24" fill="#FFF" stroke="#D7262E" stroke-width="4" stroke-dasharray="6 4"/><path d="M' + (cx - 11) + ' ' + (cy - 3) + 'h18v5a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8z" fill="#D7262E"/><path d="M' + (cx + 7) + ' ' + (cy - 1) + 'a4 4 0 0 1 0 7" fill="none" stroke="#D7262E" stroke-width="2.5"/>' : '<circle cx="' + cx + '" cy="' + cy + '" r="24" fill="none" stroke="#9AA0A8" stroke-width="3" stroke-dasharray="6 5"/>'; } return EVS('0 0 300 176', '<rect x="10" y="14" width="284" height="160" rx="20" fill="#000" opacity=".14"/><rect x="4" y="6" width="284" height="160" rx="20" fill="#FFF8EE" stroke="#4A2616" stroke-width="6"/>' + c.replace(/cy="(\d+)"/g, (m, v) => 'cy="' + (+v + 6) + '"').replace(/ (\d+(?:\.\d+)?)h18/g, (m, v) => ' ' + (+v + 6) + 'h18').replace(/ (\d+(?:\.\d+)?)a4 4/g, (m, v) => ' ' + (+v + 6) + 'a4 4')); })() },
    // 생일: 고깔모자 · 케이크 · 선물 상자 · 색종이 · 하트
    xHat: { x: 1, l: '고깔모자', svg: EVS('0 0 100 116', '<path d="M50 12 86 100Q50 112 14 100Z" fill="#FFFFFF"/><path d="M41 34 59 30 64 42 37 48ZM31 58 69 52 75 66 25 74ZM21 82 79 76 84 92 16 98Z" fill="#F0287A"/><path d="M14 100Q50 112 86 100" fill="none" stroke="#F0287A" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="10" r="10" fill="#F0287A"/><circle cx="46" cy="7" r="3" fill="#fff" opacity=".6"/>') },
    xCake: { x: 1, l: '생일 케이크', svg: EVS('0 0 240 220', '<ellipse cx="120" cy="200" rx="112" ry="18" fill="#E9E9EE"/><ellipse cx="120" cy="196" rx="104" ry="13" fill="#FFFFFF"/><path d="M30 110h180v70c0 9-40 16-90 16s-90-7-90-16Z" fill="#F7D9A8"/><path d="M30 128h180v18H30z" fill="#FFF8F0"/>' + [44, 72, 100, 128, 156, 184].map((x) => '<path d="M' + x + ' 196c0-18 6-26 13-26s13 8 13 26z" fill="#E0303A"/><path d="M' + (x + 13) + ' 176v14" stroke="#FFF" stroke-width="2" opacity=".7"/>').join('') + '<path d="M26 110c0-16 42-26 94-26s94 10 94 26c0 10-8 10-12 18-6-10-14-10-18 0-6-10-14-10-20 0-6-10-14-10-20 0-6-10-14-10-20 0-6-10-14-10-20 0-6-10-14-10-20 0-6-10-14-10-20 0-6-10-14-10-20 0-4-8-18-8-18-18z" fill="#FFFFFF"/>' + [[70, 96, '#7FC8FF'], [96, 92, '#FFB020'], [150, 94, '#FF6FA8'], [176, 98, '#9B7BFF'], [122, 90, '#4FD18B']].map((p) => '<rect x="' + p[0] + '" y="' + p[1] + '" width="7" height="3" rx="1.5" fill="' + p[2] + '"/>').join('') + [[90, '#7FC8FF'], [120, '#FF6FA8'], [150, '#FFC531']].map((p) => '<rect x="' + (p[0] - 6) + '" y="36" width="12" height="52" rx="4" fill="#FFFFFF"/><path d="M' + (p[0] - 6) + ' 46l12-6M' + (p[0] - 6) + ' 60l12-6M' + (p[0] - 6) + ' 74l12-6" stroke="' + p[1] + '" stroke-width="5"/><path d="M' + p[0] + ' 8c8 10 8 18 0 24-8-6-8-14 0-24z" fill="#FFB020"/><path d="M' + p[0] + ' 16c4 6 4 10 0 14-4-4-4-8 0-14z" fill="#FFF3B0"/>').join('')) },
    xGiftP: { x: 1, l: '분홍 선물 상자', svg: gift('#FFF1F4', '#FFFFFF', '#F0287A') },
    xGiftB: { x: 1, l: '파랑 선물 상자', svg: gift('#62AEF5', '#7DBCF7', '#FFFFFF') },
    xConf: { x: 1, l: '색종이', svg: EVS('0 0 200 120', [[20, 20, '#F0287A', 30], [70, 10, '#3B82F6', -20], [120, 30, '#FFFFFF', 45], [170, 14, '#7C3AED', 10], [40, 80, '#3B82F6', 60], [100, 96, '#F0287A', -35], [150, 76, '#FFFFFF', 20], [186, 100, '#22C55E', -50]].map((p) => '<rect x="' + (p[0] - 9) + '" y="' + (p[1] - 4) + '" width="18" height="8" rx="2" fill="' + p[2] + '" transform="rotate(' + p[3] + ' ' + p[0] + ' ' + p[1] + ')"/>').join('')) },
    xHeartO: { x: 1, l: '하트 선', svg: EVS('0 0 100 92', '<path d="M50 84S8 58 8 30C8 16 19 8 30 8c9 0 16 5 20 13 4-8 11-13 20-13 11 0 22 8 22 22 0 28-42 54-42 54Z" fill="none" stroke="#F0287A" stroke-width="8" stroke-linejoin="round"/>') },
    // 겨울: 눈 덮인 나무 · 눈송이
    xTree: { x: 1, l: '눈 덮인 나무', svg: EVS('0 0 100 140', '<rect x="44" y="118" width="12" height="20" fill="#6B4A2E"/><path d="M50 4 84 50H66L92 86H72L98 122H2L28 86H8L34 50H16Z" fill="#2F7D4E"/><path d="M50 4 70 31c-6 4-12-2-20 3-8-5-14 1-20-3ZM34 50h32l8 11c-8 4-14-3-24 2-10-5-16 2-24-2ZM28 86h44l8 11c-10 4-18-3-30 2-12-5-20 2-30-2Z" fill="#FFFFFF"/>') },
    xFlake: { x: 1, l: '눈송이', svg: EVS('0 0 100 100', '<g stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" fill="none">' + [0, 60, 120].map((a) => '<g transform="rotate(' + a + ' 50 50)"><path d="M50 6V94M50 20 40 10M50 20 60 10M50 80 40 90M50 80 60 90"/></g>').join('') + '</g>') }
  });
  const R = (L, r) => Object.assign(L, { _r: r });
  const ev = (n, gen) => { const L0 = gen(350); return { n, gen, bands: [120, 350, 600], c: { h: 350, bg: L0.bg, layers: L0 } }; };
  S.SAMPLES = [
    cream('시그니처 커피', '시그니처 커피', '매일 가장 많이 찾는 베스트 커피', 'btnOrder', 'cbBest', ['americano_ice', 'cafe_latte_ice', 'einspanner_ice']),
    cream('시원한 에이드', '시원한 에이드', '톡 쏘는 상큼함으로 기분 전환', 'btnOrder', 'cbFresh', ['lemon_ade', 'grapefruit_ade', 'green_grape_ade']),
    cream('과일 스무디', '과일 스무디', '진하고 시원한 과일 한 잔', 'btnOrder', 'cbBest', ['strawberry_smoothie', 'mango_smoothie', 'blueberry_smoothie'], { tw: 30 }),
    cream('달콤한 디저트', '달콤한 디저트', '커피와 함께 즐기는 인기 디저트', 'btnMenu', 'cbNew', ['strawberry_shortcake', 'cheesecake', 'chocolate_chip_cookie'], { a: '#F3CFCB', b: '#F7DCD6' }),
    cream('인기 브런치', '인기 브런치', '든든하게 즐기는 카페 브런치', 'btnMenu', 'cbHot', ['chicken_club_sandwich', 'eggs_benedict', 'berry_french_toast'], { tw: 30 }),
    cream('모닝 세트', '모닝 세트', '커피와 브레드로 가볍고 맛있게', 'btnSet', 'cbSet', ['americano_hot', 'croissant', 'ham_cheese_sandwich'], { tw: 27 }),
    cream('티 & 논커피', '티 & 논커피', '부드럽고 향긋한 인기 음료', 'btnMenu', 'cbRec', ['matcha_latte_ice', 'chocolate_latte_ice', 'chamomile_hot'], { a: '#DCE5CC', b: '#EAEBD6' }),
    cream('콜드브루 추천', '콜드브루 추천', '깊고 깔끔한 풍미를 시원하게', 'btnOrder', 'cbPrem', ['cold_brew_ice', 'cold_brew_latte_ice', 'einspanner_ice']),

    ev('1+1 이벤트', (b) => {
      const L = b <= 120 ? [
        R(PS('americano_ice', 9, 56, 11.5), 'p0'), R(K('xRayYL', 22, 36, 3.5), 'ray1'),
        R(POP('1+1', 47, 52, 78, '#FFE23A', '#A8101A', { al: 'r', r: -3 }), 't1'), R(POP('이벤트', 47.5, 54, 58, '#FFFFFF', '#A8101A', { al: 'l', r: -3 }), 't2'),
        R(K('xRayR', 77, 45, 3.5), 'ray2'), R(PS('cafe_latte_ice', 91, 54, 11.5), 'p1'), R(K('xRayWL', 83, 22, 2.5), 'ray3')
      ] : b <= 350 ? [
        R(K('xRayYL', 5, 18, 6), 'ray1'),
        R(POP('1+1', 37, 58, 48, '#FFE23A', '#A8101A', { al: 'r', r: -3 }), 't1'), R(POP('이벤트', 37.5, 58, 33, '#FFFFFF', '#A8101A', { al: 'l', r: -3 }), 't2'),
        R(PS('cafe_latte_ice', 89, 42, 22), 'p1'), R(PS('americano_ice', 76, 62, 23), 'p0'),
        R(K('xRayWL', 70, 20, 4), 'ray3'), R(K('xRayW', 97, 75, 4), 'ray2')
      ] : [
        R(K('xRayYL', 9, 14, 9), 'ray1'),
        R(POP('1+1', 28, 32, 33, '#FFE23A', '#A8101A', { al: 'c', r: -3 }), 't1'), R(POP('이벤트', 30, 66, 25, '#FFFFFF', '#A8101A', { al: 'c', r: -3 }), 't2'),
        R(PS('cafe_latte_ice', 83, 40, 32), 'p1'), R(PS('americano_ice', 66, 60, 35), 'p0'),
        R(K('xRayWL', 60, 25, 5), 'ray3'), R(K('xRayW', 95, 68, 5), 'ray2')
      ];
      L.bg = b <= 120 ? 'radial-gradient(90% 140% at 50% 0%, #FBF3E6 0 62%, transparent 63%), #D81B22'
        : b <= 350 ? 'radial-gradient(62% 95% at 28% 30%, #FBF3E6 0 70%, transparent 71%), linear-gradient(160deg, #E8282E 0%, #C9151C 100%)'
          : 'radial-gradient(58% 88% at 20% 18%, #FBF3E6 0 70%, transparent 71%), linear-gradient(160deg, #E8282E 0%, #C9151C 100%)';
      return L;
    }),
    ev('겨울 시즌', (b) => {
      const W1 = (x, y, s, o) => R(T('겨울', x, y, s, '#FFFFFF', Object.assign({ al: 'r' }, o)), 't1');
      const W2 = (x, y, s, o) => R(T('시즌', x + 0.3, y, s, '#FFE23A', Object.assign({ al: 'l' }, o)), 't2');
      const L = b <= 120 ? [
        R(K('xTree', 7, 66, 5), 'tr1'), R(K('xTree', 11, 72, 3.5), 'tr2'), R(K('snowman', 18, 60, 5.5), 'sm'), R(K('xFlake', 12, 24, 3), 'f1'),
        W1(50, 48, 74), W2(50, 48, 74), R(K('xRayY', 74, 22, 3), 'ray'),
        R(PS('grapefruit_tea_hot', 87, 50, 10.5), 'p1'), R(PS('cafe_mocha_hot', 80, 66, 10), 'p0'), R(K('xFlake', 93, 26, 3), 'f2'), R(K('swooshW', 50, 90, 26), 'sw')
      ] : b <= 350 ? [
        R(K('xFlake', 8, 16, 6), 'f1'), R(K('xFlake', 96, 12, 4.5), 'f2'),
        W1(39, 40, 37), W2(39, 40, 37), R(K('swooshW', 38, 60, 38), 'sw'), R(K('xRayY', 63, 12, 5), 'ray'),
        R(K('xTree', 5, 75, 9), 'tr1'), R(K('xTree', 11, 80, 6), 'tr2'),
        R(PS('grapefruit_tea_hot', 79, 48, 21), 'p1'), R(PS('cafe_mocha_hot', 66, 68, 21), 'p0'), R(K('snowman', 93, 78, 11), 'sm')
      ] : [
        R(K('xFlake', 8, 10, 7), 'f1'), R(K('xFlake', 92, 13, 6), 'f2'),
        W1(36, 21, 24), W2(36, 21, 24), R(K('swooshW', 33, 32, 40), 'sw'), R(K('xRayY', 61, 8, 7), 'ray'),
        R(K('xTree', 9, 63, 14), 'tr1'), R(K('xTree', 18, 68, 9), 'tr2'),
        R(PS('grapefruit_tea_hot', 76, 45, 31), 'p1'), R(PS('cafe_mocha_hot', 57, 66, 31), 'p0'), R(K('snowman', 90, 72, 15), 'sm')
      ];
      L.bg = 'radial-gradient(60% 30% at 18% 102%, #FFFFFF 0 70%, transparent 71%), radial-gradient(70% 26% at 76% 104%, #F1F5FF 0 70%, transparent 71%), radial-gradient(30% 16% at 45% 100%, #FFFFFF 0 70%, transparent 71%), linear-gradient(180deg, #1A3893 0%, #2550B8 100%)';
      return L;
    }),
    ev('생일 축하', (b) => {
      const B1 = (x, y, s) => R(POP('생일', x, y, s, '#1B2A6B', '#FFFFFF', { al: 'r' }), 't1');
      const B2 = (x, y, s) => R(POP('축하', x + 0.3, y, s, '#F0287A', '#FFFFFF', { al: 'l' }), 't2');
      const L = b <= 120 ? [
        R(K('xConf', 25, 30, 7), 'c1'), R(K('xConf', 65, 25, 6), 'c2'), R(K('xConf', 72, 75, 6), 'c3'),
        R(K('xCake', 12, 56, 12), 'cake'), R(K('xHat', 35, 18, 4, -14), 'hat'), B1(50, 54, 70), B2(50, 54, 70),
        R(K('xHeartO', 82, 22, 3, 10), 'heart'), R(K('xGiftB', 84, 72, 7.5, -4), 'g1'), R(K('xGiftP', 91, 56, 10, 4), 'g2')
      ] : b <= 350 ? [
        R(K('xConf', 22, 15, 14), 'c1'), R(K('xConf', 60, 10, 12), 'c2'), R(K('xConf', 48, 88, 10), 'c3'),
        R(K('xCake', 11, 62, 22), 'cake'), R(K('xHat', 30, 14, 8, -14), 'hat'), B1(52, 58, 40), B2(52, 58, 40),
        R(K('xHeartO', 87, 20, 6, 10), 'heart'), R(K('xGiftB', 83, 85, 15, -4), 'g1'), R(K('xGiftP', 95, 70, 20, 4), 'g2')
      ] : [
        R(K('xConf', 18, 14, 18), 'c1'), R(K('xConf', 60, 12, 16), 'c2'), R(K('xConf', 46, 64, 14), 'c3'),
        R(K('xCake', 16, 72, 32), 'cake'), R(K('xHat', 30, 9, 10, -14), 'hat'), B1(52, 32, 26), B2(52, 32, 26),
        R(K('xHeartO', 88, 12, 8, 10), 'heart'), R(K('xGiftB', 66, 82, 21, -4), 'g1'), R(K('xGiftP', 86, 72, 29, 4), 'g2')
      ];
      L.bg = 'radial-gradient(60% 80% at 50% 40%, #FFE14A 0 40%, transparent 100%), #FFD21E';
      return L;
    }),
    ev('스탬프 적립', (b) => {
      const S1 = (x, y, s) => R(POP('스탬프', x, y, s, '#4A2616', '#FFFFFF', { al: 'r' }), 't1');
      const S2 = (x, y, s) => R(POP('적립', x + 0.3, y, s, '#E0352B', '#FFFFFF', { al: 'l' }), 't2');
      const L = b <= 120 ? [
        R(K('xStamp2', 17, 50, 7.5, -12), 'stamp'), R(K('xRayRL', 25, 22, 3), 'r1'), S1(55, 48, 74), S2(55, 48, 74), R(K('xRayR', 72, 22, 3), 'r2'),
        R(K('xSwooshR', 47, 92, 30), 'sw'), R(K('xCard2', 80, 58, 13, -4), 'card'), R(PS('americano_ice', 91, 48, 9.5), 'p0')
      ] : b <= 350 ? [
        R(K('xStamp2', 10, 40, 16, -12), 'stamp'), R(K('xRayRL', 22, 16, 5), 'r1'), S1(55, 42, 36), S2(55, 42, 36), R(K('xRayR', 82, 14, 5), 'r2'),
        R(K('xSwooshR', 43, 74, 38), 'sw'), R(K('xCard2', 75, 88, 26, -6), 'card'), R(PS('americano_ice', 93, 56, 21), 'p0')
      ] : [
        R(K('xStamp2', 17, 70, 24, -12), 'stamp'), R(K('xRayRL', 20, 7, 8), 'r1'), S1(58, 21, 23), S2(58, 21, 23), R(K('xRayR', 89, 8, 8), 'r2'),
        R(K('xSwooshR', 45, 34, 44), 'sw'), R(K('xCard2', 50, 70, 38, -3), 'card'), R(PS('americano_ice', 84, 64, 32), 'p0')
      ];
      L.bg = 'radial-gradient(90% 45% at 30% 40%, #FFE27A 0 55%, transparent 56%), radial-gradient(70% 35% at 90% 20%, #FFE27A 0 55%, transparent 56%), #FFC81E';
      return L;
    }),
    ev('할인 쿠폰', (b) => {
      const C1 = (x, y, s) => R(T('할인', x, y, s, '#D9141B', { al: 'r' }), 't1');
      const C2 = (x, y, s) => R(T('쿠폰', x + 0.3, y, s, '#1A1A1A', { al: 'l' }), 't2');
      const L = b <= 120 ? [
        R(PS('americano_ice', 11, 46, 9), 'p0'), R(PS('cappuccino_hot', 17, 66, 9.5), 'p1'), R(K('xRayW', 23, 26, 3), 'ray'),
        R(K('xCouponT', 58, 50, 50), 'cp'), C1(51, 48, 62), C2(51, 48, 62), R(K('xSwooshY', 51, 86, 14), 'sw'), R(K('xHand', 76, 76, 3.2, -10), 'hand')
      ] : b <= 350 ? [
        R(K('xCoupon', 62, 47, 66), 'cp'), C1(53, 44, 33), C2(53, 44, 33), R(K('xSwooshY', 54, 72, 28), 'sw'), R(K('xHand', 76, 85, 7, -10), 'hand'),
        R(PS('americano_ice', 10, 38, 21), 'p0'), R(PS('cappuccino_hot', 17, 72, 22), 'p1'), R(K('xRayW', 21, 14, 6), 'ray')
      ] : [
        R(K('xCoupon', 59, 41, 72), 'cp'), C1(48, 36, 21), C2(48, 36, 21), R(K('xSwooshY', 48, 53, 30), 'sw'), R(K('xHand', 73, 67, 10, -10), 'hand'),
        R(PS('americano_ice', 11, 40, 27), 'p0'), R(PS('cappuccino_hot', 20, 70, 32), 'p1'), R(K('xRayW', 21, 15, 8), 'ray')
      ];
      L.bg = 'radial-gradient(95% 38% at 25% 110%, #FFD21E 0 62%, transparent 63%), linear-gradient(170deg, #E3141B 0%, #D10F16 100%)';
      return L;
    }),
    ev('해피아워', (b) => {
      const H1 = (x, y, s, r) => R(T('해피', x, y, s, '#D6121C', { al: 'r', r }), 't1');
      const H2 = (x, y, s, r) => R(T('아워', x + 0.3, y, s, '#4A1A0E', { al: 'l', r }), 't2');
      const L = b <= 120 ? [
        R(PS('americano_ice', 8, 54, 11.5), 'p0'), R(K('xRayYL', 22, 26, 3.5), 'r1'), R(K('xAlarm2', 29, 50, 9.5), 'alarm'),
        R(K('xRibbonT', 57, 50, 44), 'rb'), H1(57, 51, 64, -3), H2(57, 51, 64, -3), R(K('xRayY', 80, 40, 3.5), 'r2'),
        R(PS('cappuccino_hot', 90, 54, 11.5), 'p1')
      ] : b <= 350 ? [
        R(K('xRayYL', 28, 20, 6), 'r1'), R(K('xAlarm2', 50, 28, 17), 'alarm'), R(K('xRayY', 72, 18, 6), 'r2'),
        R(K('xRibbon', 53, 66, 66), 'rb'), H1(51, 67, 34, -4), H2(51, 67, 34, -4),
        R(PS('americano_ice', 11, 58, 25), 'p0'), R(PS('cappuccino_hot', 89, 68, 24), 'p1')
      ] : [
        R(K('xRayYL', 26, 18, 9), 'r1'), R(K('xAlarm2', 52, 20, 26), 'alarm'), R(K('xRayY', 78, 17, 9), 'r2'),
        R(K('xRibbon', 56, 50, 70), 'rb'), H1(55, 50, 23, -4), H2(55, 50, 23, -4),
        R(PS('americano_ice', 14, 55, 33), 'p0'), R(PS('cappuccino_hot', 88, 76, 28), 'p1')
      ];
      L.bg = 'radial-gradient(40% 60% at 100% 0%, #F0353A 0 60%, transparent 61%), linear-gradient(115deg, #D3141C 0%, #E41F26 55%, #C8121A 100%)';
      return L;
    }),
    { n: '오늘의 디저트 (얇은 띠)', c: { h: 150, bg: 'linear-gradient(90deg, #F46A1F 0%, #F7892F 100%)', layers: [
      PS('strawberry_shortcake', 25, 52, 11),
      T('오늘의 디저트', 50, 52, 42, '#FFFFFF', { fx: 'shadow' }),
      PS('cappuccino_hot', 75, 52, 11),
      K('dash3Y', 36, 30, 3, -30), K('dash3Y', 64, 30, 3, 30)
    ] } }
  ];
  // 견본을 띠 배너 설정으로 (id는 새로) — 놓을 자리 · 켜짐은 그대로
  S.fromSample = function (i, keep) {
    const sm = S.SAMPLES[i] && S.SAMPLES[i].c; if (!sm) return null;
    const out = Object.assign({}, keep || {}, { mode: 'make', h: sm.h || 220, rad: 28, bgImg: '', bg: sm.bg, tpl: i, h0: sm.h || 220, _bgT: sm.bg, layers: sm.layers.map((L) => Object.assign({}, L, { id: uid() })) });
    return out;
  };

  /* ── 높이 바꾸기 — 글자 · 사진 · 스티커를 다시 배치해요 ──
     h0 = 처음 만든 높이(템플릿 높이). 그보다 낮으면 왼쪽 · 가운데 · 오른쪽 무리별로 모아서 줄이고,
     높으면 크기는 그대로 두고 가운데 띠에 조금 넓게 펼쳐요. (높이를 다시 돌리면 원래대로 돌아와요) */
  const R3 = (v) => Math.round(v * 1000) / 1000;
  // 무리 나누기: 가운데 맞춘 글자(40~60%)는 가운데, 나머지는 반을 기준으로 왼쪽 · 오른쪽 끝에 모아요
  let ancL = null;
  const anc = (x) => (ancL && ancL.type === 'text' && (ancL.al || 'c') === 'c' && x > 40 && x < 60 ? 50 : x < 50 ? 4 : 96);
  const spr = (k) => Math.min(k, 1.35);
  function toDesign(L, k) {
    if (k <= 1) { L.x = R3(anc(L.x) + (L.x - anc(L.x)) / k); if (L.type !== 'text') L.w = R3(L.w / k); }
    else { if (L.type === 'text') L.s = R3(L.s * k); L.y = R3(50 + (L.y - 50) * k / spr(k)); }
  }
  function fromDesign(L, k) {
    if (k <= 1) { L.x = R3(anc(L.x) + (L.x - anc(L.x)) * k); if (L.type !== 'text') L.w = R3(L.w * k); }
    else { if (L.type === 'text') L.s = R3(L.s / k); L.y = R3(50 + (L.y - 50) * spr(k) / k); }
  }
  S.relayout = function (c, hOld, hNew) {
    if (!c || !c.layers || !hOld || !hNew || hOld === hNew) return;
    const h0 = c.h0 || (c.h0 = hOld);
    const k1 = hOld / h0, k2 = hNew / h0;
    c.layers.forEach((L) => { if (L.bgl) return; ancL = L; toDesign(L, k1); fromDesign(L, k2); });
    ancL = null;
    const sm = c.tpl != null && S.SAMPLES[c.tpl];
    if (sm && sm.gen) {
      const B = sm.bands || [100, 300, 560];
      const bH = hNew < (B[0] + B[1]) / 2 + 20 ? B[0] : hNew < (B[1] + B[2]) / 2 ? B[1] : B[2];
      const gl = sm.gen(bH), tmp = { layers: gl, h0: bH };
      // 바탕도 높이에 맞는 것으로 (사장님이 바탕을 바꿨으면 그대로)
      if (gl.bg) { if (!c._bgT || c.bg === c._bgT) c.bg = gl.bg; c._bgT = gl.bg; }
      if (bH !== hNew) S.relayout(tmp, bH, hNew);
      const by = {}; tmp.layers.forEach((L) => { by[L._r] = L; });
      c.layers.forEach((L) => {
        const N = L._r && by[L._r]; if (!N) return;
        ['x', 'y', 'w', 's', 'r', 'al'].forEach((k) => { if (N[k] !== undefined) L[k] = N[k]; });
        if (L.type === 'stk' && /^x/.test(L.k || '') && /^x/.test(N.k || '')) L.k = N.k; // 쿠폰 · 띠 그림도 높이에 맞는 모양으로
      });
    }
    // 메뉴 사진 뒤 둥근 판(바탕 그림)도 같이 — 동그란 모양이 찌그러지지 않게
    if (typeof c.bg === 'string') c.bg = c.bg.replace(/radial-gradient\(([\d.]+)% ([\d.]+)% at ([\d.]+)% ([\d.]+)%, #F8EFE7 0 96%/g, (m, a, b, x, y) => {
      const P = { type: 'img', x: +x, y: +y, w: +a }; let B = +b;
      toDesign(P, k1); if (k1 > 1) B *= k1;
      fromDesign(P, k2); if (k2 > 1) B /= k2;
      return 'radial-gradient(' + R3(P.w) + '% ' + R3(B) + '% at ' + R3(P.x) + '% ' + R3(P.y) + '%, #F8EFE7 0 96%';
    });
  };

  /* ── 그리기 ───────────────────────────────────────────── */
  function lstyle(L) {
    // 글자는 왼쪽 · 가운데 · 오른쪽 맞춤 — 줄 맞춤(오와 열)이 쉬워요
    const al = L.type === 'text' ? L.al || 'c' : 'c';
    const tx = al === 'l' ? '0' : al === 'r' ? '-100%' : '-50%';
    let st = 'left:' + L.x + '%;top:' + L.y + '%;transform:translate(' + tx + ',-50%) rotate(' + (L.r || 0) + 'deg);' + (al !== 'c' ? 'transform-origin:' + (al === 'l' ? 'left' : 'right') + ' center;' : '') + 'opacity:' + ((L.o == null ? 100 : L.o) / 100) + ';';
    if (L.type !== 'text') st += 'width:' + L.w + '%;';
    return st;
  }
  function tstyle(L) {
    const fx = L.fx === 'shadow' ? 'text-shadow:0 .06em .18em rgba(0,0,0,.45);' : L.fx === 'pop' ? '-webkit-text-stroke:.16em ' + (col(L.lc) || '#fff') + ';paint-order:stroke fill;filter:drop-shadow(0 .07em 0 rgba(0,0,0,.28));letter-spacing:-.04em;' : L.fx === 'line' ? '-webkit-text-stroke:.06em ' + (col(L.lc) || '#fff') + ';paint-order:stroke fill;' : '';
    return 'font-size:' + L.s + 'cqh;color:' + col(L.col, '#111') + ';font-weight:' + (L.fw || 800) + ';font-family:' + (FONTS[L.font || ''] || 'inherit') + ';' + fx;
  }
  // 그림자 진하기 (0~100) — 예전 '은은하게 · 진하게' 값도 읽어요
  const dsV = (L) => L.dsv != null ? Number(L.dsv) : ({ soft: 40, deep: 75 }[L.ds] || 0);
  const gsV = (L) => L.gsv != null ? Number(L.gsv) : ({ soft: 45, deep: 80 }[L.gs] || 0);
  // 사진 테두리: orig 원래 비율 · sq 정사각 · circle 원형 + 모서리 둥글기 · 테두리 선
  function imgStyle(L) {
    const fr = L.frame || 'orig';
    let st = fr === 'orig' ? '' : 'aspect-ratio:1;object-fit:cover;height:auto;';
    st += 'border-radius:' + (fr === 'circle' ? '50%' : (L.rad || 0) + '%') + ';';
    if (L.bw) st += 'border:' + L.bw + 'px solid ' + col(L.bc, '#fff') + ';';
    if (L.sh) st += 'box-shadow:0 10px 26px rgba(0,0,0,.28);';
    // 모양 그림자: 누끼 사진은 모양 그대로 그림자가 져요 (배너 높이 기준이라 크기가 바뀌어도 같은 느낌)
    // dsv 진하기(0 = 없음) · dsd 거리(가깝게 0 ↔ 멀게 100) · dsa 각도(0° = 바로 아래)
    const dv = dsV(L);
    if (dv > 0) {
      const d = L.dsd == null ? 30 : Number(L.dsd), ang = (Number(L.dsa) || 0) * Math.PI / 180, R2 = (v) => Math.round(v * 100) / 100;
      const off = 0.2 + d * 0.06, blur = 0.6 + d * 0.05, al = Math.min(0.9, dv / 100 * 0.75);
      st += 'filter:drop-shadow(' + R2(Math.sin(ang) * off) + 'cqh ' + R2(Math.cos(ang) * off) + 'cqh ' + R2(blur) + 'cqh rgba(40,20,5,' + R2(al) + '));';
    }
    // 가장자리를 흐리게 — 메뉴 사진의 바탕이 배너 바탕에 스며들어요
    if (L.soft) st += '-webkit-mask-image:radial-gradient(closest-side,#000 78%,transparent 100%);mask-image:radial-gradient(closest-side,#000 78%,transparent 100%);';
    return st;
  }
  // 바닥 그림자: 사진 아래 바닥에 깔리는 타원 그림자 (gs 진하기 · gsw 폭 % · gsy 위아래 %)
  function gsHtml(L) {
    // gsv 진하기(0 = 없음) · gsd 거리(사진에 붙게 0 ↔ 멀리 100) · gsr 각도
    const v = gsV(L); if (!v) return '';
    const d = L.gsd == null ? 20 : Number(L.gsd), A = Math.min(0.85, v / 100 * 0.6 * (1 - d / 250));
    const w = 70 + d * 0.5, th = 16 + d * 0.12, y = 5 - d * 0.25;
    const c = (a) => 'rgba(40,20,5,' + Math.round(a * 100) / 100 + ')';
    return '<i class="sb-gs" style="width:' + w + '%;aspect-ratio:100/' + th + ';transform:translate(-50%,50%) rotate(' + (Number(L.gsr) || 0) + 'deg);bottom:' + y + '%;background:radial-gradient(closest-side,' + c(A) + ',' + c(A * 0.45) + ' 55%,transparent)"></i>';
  }
  function layerHtml(L) {
    if (L.hid) return ''; // 숨김
    let inner = '';
    if (L.type === 'text') inner = '<span class="sb-t" style="' + tstyle(L) + '">' + esc(L.text || '') + '</span>';
    else if (L.type === 'img') inner = gsHtml(L) + '<img src="' + esc(L.src || '') + '" alt="" draggable="false" style="' + imgStyle(L) + '">';
    else inner = stkSvg(L);
    // go: 버튼 링크 ('item:메뉴id' · 'cat:카테고리id') — 손님 화면에서 누르면 이동해요
    const go = L.go && !L.bgl ? ' sb-go" data-go="' + esc(L.go) : '';
    return '<div class="sb-l sbt-' + L.type + (L.bgl ? ' bgl' : '') + (L.lock ? ' lk' : '') + go + '" data-id="' + L.id + '" style="' + lstyle(L) + '">' + inner + '</div>';
  }
  // 바탕 사진은 배너 밖으로 나간 부분이 잘려 보이도록 따로 한 번 더 그려요
  function bgLayersHtml(c) {
    const B = (c.layers || []).filter((L) => L.bgl && L.type === 'img' && !L.hid);
    return B.length ? '<div class="sb-bgc">' + B.map((L) => '<div class="sb-l sbt-img" data-bid="' + L.id + '" style="' + lstyle(L) + '"><img src="' + esc(L.src || '') + '" alt="" draggable="false" style="' + imgStyle(L) + '"></div>').join('') + '</div>' : '';
  }
  // cls: 편집 표시용 클래스 (pe-part 등)
  // key: 위젯 이름(data-w) — 여러 띠 배너를 구분해요 · null 이면 미리보기(편집 연결 없음)
  S.html = function (c, cls, key) {
    const dw = key === null ? '' : ' data-w="' + esc(key || 'strip') + '"';
    const base = 'height:' + (c.h || 220) + 'px;border-radius:' + (c.rad == null ? 28 : c.rad) + 'px;';
    if (c.mode === 'img') {
      return '<div class="mw-sb sb-img ' + (cls || '') + '"' + dw + ' style="' + base + '">' +
        (c.img ? '<img class="sb-full" src="' + esc(c.img) + '" alt="" style="object-fit:' + (c.fit || 'cover') + '">' : '<div class="sb-em">' + KX.ic('image') + '<b>배너 사진을 넣어 주세요</b></div>') + '</div>';
    }
    // 바탕: 사진 > 색(그라데이션도 돼요)
    const bg = 'background:' + (c.bgImg ? 'url(&quot;' + esc(c.bgImg) + '&quot;) center / cover no-repeat, ' : '') + col(c.bg, '#FFE7D1') + ';';
    return '<div class="mw-sb ' + (cls || '') + '"' + dw + ' style="' + base + bg + '">' + bgLayersHtml(c) + '<div class="sb-c">' + (c.layers || []).map(layerHtml).join('') + '</div></div>';
  };

  /* ── 편집: 끌어서 옮기기 · 크기 · 각도 ─────────────────
     o: { sel() 지금 고른 id, select(id), save() 저장, live(L) 움직이는 중 } */
  // 여러 개 고르기(묶음) — 배너 설정마다 따로 기억해요 (다시 그려도 묶음이 그대로)
  const GRP = new WeakMap();
  const grp = (c) => { let g = GRP.get(c); if (!g) { g = new Set(); GRP.set(c, g); } return g; };
  S.attach = function (box, c, o) {
    if (!box || c.mode === 'img') return;
    box.classList.add('sb-ed');
    const lay = $('.sb-c', box);
    box.querySelectorAll('.sb-l').forEach((n) => {
      n.insertAdjacentHTML('beforeend', '<i class="sb-h sb-rs" title="크기"></i><i class="sb-h sb-rt" title="각도"></i><i class="sb-h sb-x" title="빼기">' + KX.ic('x') + '</i>');
      n.classList.toggle('sel', n.dataset.id === o.sel());
    });
    let lastTap = { id: '', t: 0 };
    const G = grp(c);
    // 지워진 것은 묶음에서 빼요
    G.forEach((id) => { if (!(c.layers || []).some((l) => l.id === id)) G.delete(id); });
    const nodeOf = (id) => lay.querySelector('.sb-l[data-id="' + id + '"]');
    const markSel = (id) => box.querySelectorAll('.sb-l').forEach((x) => x.classList.toggle('sel', !!id && x.dataset.id === id));
    // 묶음 테두리 — 고른 것들을 감싸는 상자 + 크기 · 각도 · 빼기 손잡이
    function paintG() {
      lay.querySelectorAll('.sb-grp').forEach((x) => x.remove());
      box.querySelectorAll('.sb-l').forEach((n) => n.classList.toggle('gsel', G.size > 1 && G.has(n.dataset.id)));
      if (G.size < 2) return;
      const r = lay.getBoundingClientRect(); if (!r.width) return;
      let a = Infinity, b = Infinity, x2 = -Infinity, y2 = -Infinity;
      G.forEach((id) => { const n = nodeOf(id); if (!n) return; const q = n.getBoundingClientRect(); a = Math.min(a, q.left); b = Math.min(b, q.top); x2 = Math.max(x2, q.right); y2 = Math.max(y2, q.bottom); });
      if (a === Infinity) return;
      const P = (v, o0, w) => Math.round(((v - o0) / w) * 10000) / 100 + '%';
      const g = h('<div class="sb-grp" title="끌어서 같이 옮겨요"><i class="sb-h sb-rs" title="크기"></i><i class="sb-h sb-rt" title="각도"></i><i class="sb-h sb-x" title="고른 것 모두 빼기">' + KX.ic('x') + '</i><b class="sb-gn">' + G.size + '개</b></div>');
      Object.assign(g.style, { left: P(a, r.left, r.width), top: P(b, r.top, r.height), width: P(x2 - a + r.left, r.left, r.width), height: P(y2 - b + r.top, r.top, r.height) });
      lay.appendChild(g);
    }
    function clearG() { if (!G.size) return; G.clear(); paintG(); }
    // 고른 것 모두 빼기
    function delG() {
      c.layers = (c.layers || []).filter((l) => !G.has(l.id)); G.clear();
      o.select(null); o.save(); o.refresh(); if (o._paint) o._paint();
    }
    // 빈 곳을 끌면 네모가 그려지고, 그 안에 들어온 것들을 한꺼번에 골라요 (살짝 누르기만 하면 고른 것 풀기)
    function marquee(e, bg) {
      e.stopPropagation(); e.preventDefault();
      const r = lay.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      let mq = null, on = false, ids = [];
      const mv = (ev) => {
        if (!on && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
        on = true;
        if (!mq) { mq = h('<i class="sb-mq"></i>'); lay.appendChild(mq); markSel(null); }
        const a = Math.min(x0, ev.clientX), b = Math.min(y0, ev.clientY), a2 = Math.max(x0, ev.clientX), b2 = Math.max(y0, ev.clientY);
        Object.assign(mq.style, { left: ((a - r.left) / r.width) * 100 + '%', top: ((b - r.top) / r.height) * 100 + '%', width: ((a2 - a) / r.width) * 100 + '%', height: ((b2 - b) / r.height) * 100 + '%' });
        ids = [];
        lay.querySelectorAll('.sb-l:not(.bgl):not(.lk)').forEach((n) => {
          const q = n.getBoundingClientRect(), cx = (q.left + q.right) / 2, cy = (q.top + q.bottom) / 2;
          const inn = cx >= a && cx <= a2 && cy >= b && cy <= b2;
          n.classList.toggle('gsel', inn); if (inn) ids.push(n.dataset.id);
        });
      };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        if (mq) mq.remove();
        G.clear();
        if (!on) {
          // 살짝 누르기: 바탕 사진이 있으면 바탕 사진 고르기, 없으면 고른 것 풀기
          paintG();
          if (bg) { o.select(bg.dataset.id); markSel(bg.dataset.id); } else if (o.sel()) { o.select(null); markSel(null); }
          return;
        }
        if (ids.length > 1) { ids.forEach((id) => G.add(id)); o.select(null); markSel(null); paintG(); }
        else { paintG(); o.select(ids[0] || null); markSel(ids[0] || null); }
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    }
    // 묶음 통째로 옮기기 · 크기 · 각도 (묶음 가운데를 기준으로)
    function groupDrag(e) {
      e.stopPropagation(); e.preventDefault();
      if (e.target.closest('.sb-x')) return delG();
      const g = lay.querySelector('.sb-grp'); if (!g) return;
      const r = lay.getBoundingClientRect(), gr = g.getBoundingClientRect();
      const mode = e.target.classList.contains('sb-rs') ? 'rs' : e.target.classList.contains('sb-rt') ? 'rt' : 'mv';
      const cx = (gr.left + gr.right) / 2, cy = (gr.top + gr.bottom) / 2;
      const x0 = e.clientX, y0 = e.clientY, d0 = Math.hypot(x0 - cx, y0 - cy) || 1, a0 = Math.atan2(y0 - cy, x0 - cx);
      const items = (c.layers || []).filter((l) => G.has(l.id)).map((L) => ({ L, L0: Object.assign({}, L), n: nodeOf(L.id) }));
      let moved = false;
      const R1 = (v) => Math.round(v * 10) / 10;
      const mv = (ev) => {
        moved = true;
        let k = 1, da = 0;
        if (mode === 'rs') k = clamp(Math.hypot(ev.clientX - cx, ev.clientY - cy) / d0, 0.15, 8);
        if (mode === 'rt') { da = ((Math.atan2(ev.clientY - cy, ev.clientX - cx) - a0) * 180) / Math.PI; [-180, -90, 0, 90, 180].forEach((sn) => { if (Math.abs(da - sn) < 4) da = sn; }); }
        const cs = Math.cos((da * Math.PI) / 180), sn = Math.sin((da * Math.PI) / 180);
        items.forEach(({ L, L0, n }) => {
          // 자리(화면 점) → 묶음 가운데 기준으로 옮기고 · 키우고 · 돌려요
          let px = r.left + (L0.x / 100) * r.width - cx, py = r.top + (L0.y / 100) * r.height - cy;
          if (mode === 'mv') { px += ev.clientX - x0; py += ev.clientY - y0; }
          else if (mode === 'rs') { px *= k; py *= k; if (L.type === 'text') L.s = Math.round(clamp(L0.s * k, 3, 150) * 10) / 10; else L.w = R1(clamp(L0.w * k, 1, 150)); }
          else { const nx = px * cs - py * sn, ny = px * sn + py * cs; px = nx; py = ny; L.r = Math.round(((((L0.r || 0) + da + 180) % 360) + 360) % 360 - 180); }
          L.x = R1(clamp(((cx + px - r.left) / r.width) * 100, -30, 130)); L.y = R1(clamp(((cy + py - r.top) / r.height) * 100, -40, 140));
          if (n) { n.setAttribute('style', lstyle(L)); const t = $('.sb-t', n); if (t) t.setAttribute('style', tstyle(L)); }
          if (o.live) o.live(L);
        });
        // 테두리 상자도 같이 따라와요
        g.style.transformOrigin = 'center'; g.style.transform = mode === 'mv' ? 'translate(' + (ev.clientX - x0) / (r.width / lay.offsetWidth) + 'px,' + (ev.clientY - y0) / (r.height / lay.offsetHeight) + 'px)' : mode === 'rs' ? 'scale(' + k + ')' : 'rotate(' + da + 'deg)';
      };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        if (moved) { o.save(); paintG(); }
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    }
    // 배너 밖 아무 데나 누르면 묶음 풀기
    const offG = (ev) => {
      if (!box.isConnected) return document.removeEventListener('pointerdown', offG, true);
      // 같은 배너가 두 군데(실제 화면 · 편집창 위)에 그려져 있어도, 배너 위를 누른 건 풀지 않아요
      if (G.size && !ev.target.closest('.sb-ed, .ed-cpop, .sheet .sb-sel')) clearG();
    };
    document.addEventListener('pointerdown', offG, true);
    // 지우기 키로 고른 것 모두 빼기
    const keyG = (ev) => {
      if (!box.isConnected) return document.removeEventListener('keydown', keyG);
      if (G.size > 1 && (ev.key === 'Delete' || ev.key === 'Backspace') && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) { ev.preventDefault(); delG(); }
    };
    document.addEventListener('keydown', keyG);
    requestAnimationFrame(paintG);
    lay.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.sb-ie')) return; // 고치는 중인 글칸은 그대로
      // 묶음 상자나 묶음 안의 것을 잡으면 묶음 통째로
      let hit = e.target.closest('.sb-l');
      if (hit && hit.classList.contains('lk')) hit = null;
      if (e.target.closest('.sb-grp') || (hit && G.size > 1 && G.has(hit.dataset.id))) return groupDrag(e);
      // 빈 곳(바탕 사진 위 포함)을 끌면 여러 개 고르기 — 바탕 사진을 골라 둔 때만 바탕 사진을 옮겨요
      if (!hit || hit.classList.contains('bgl')) {
        const bg = lay.querySelector('.sb-l.bgl');
        if (!(bg && o.sel() === bg.dataset.id)) return marquee(e, bg);
      }
      clearG();
      // 빈 곳을 누르면 바탕 사진을 잡아요 (바탕 사진이 있을 때)
      const n = hit || lay.querySelector('.sb-l.bgl'); if (!n) return;
      // 같은 글자를 빨리 두 번 누르면 바로 고치기
      const now = Date.now();
      if (n.classList.contains('sbt-text') && lastTap.id === n.dataset.id && now - lastTap.t < 380 && !e.target.classList.contains('sb-h')) {
        e.stopPropagation(); e.preventDefault(); lastTap = { id: '', t: 0 };
        return inlineEdit(n, (c.layers || []).find((l) => l.id === n.dataset.id));
      }
      // ✕ 를 누르면 이 요소를 빼요
      if (e.target.closest('.sb-x')) {
        e.stopPropagation(); e.preventDefault();
        const i = (c.layers || []).findIndex((l) => l.id === n.dataset.id);
        if (i >= 0) { c.layers.splice(i, 1); o.select(null); o.save(); o.refresh(); if (o._paint) o._paint(); }
        return;
      }
      lastTap = { id: n.dataset.id, t: now };
      e.stopPropagation(); e.preventDefault(); // 위젯 자리 옮기기와 겹치지 않게
      const L = (c.layers || []).find((l) => l.id === n.dataset.id); if (!L) return;
      if (o.sel() !== L.id) { o.select(L.id); box.querySelectorAll('.sb-l').forEach((x) => x.classList.toggle('sel', x === n)); }
      const r = box.getBoundingClientRect();
      const mode = e.target.classList.contains('sb-rs') ? 'rs' : e.target.classList.contains('sb-rt') ? 'rt' : 'mv';
      const cx = r.left + (L.x / 100) * r.width, cy = r.top + (L.y / 100) * r.height;
      const x0 = e.clientX, y0 = e.clientY, L0 = Object.assign({}, L);
      const d0 = Math.hypot(x0 - cx, y0 - cy) || 1, a0 = Math.atan2(y0 - cy, x0 - cx);
      let moved = false;
      const mv = (ev) => {
        moved = true;
        if (mode === 'mv') {
          L.x = Math.round(clamp(L0.x + ((ev.clientX - x0) / r.width) * 100, -10, 110) * 10) / 10;
          L.y = Math.round(clamp(L0.y + ((ev.clientY - y0) / r.height) * 100, -20, 120) * 10) / 10;
        } else if (mode === 'rs') {
          const k = Math.hypot(ev.clientX - cx, ev.clientY - cy) / d0;
          if (L.type === 'text') L.s = Math.round(clamp(L0.s * k, 5, 150)); else L.w = Math.round(clamp(L0.w * k, 2, L.bgl ? 400 : 150) * 10) / 10;
        } else {
          let a = (L0.r || 0) + ((Math.atan2(ev.clientY - cy, ev.clientX - cx) - a0) * 180) / Math.PI;
          a = ((((a + 180) % 360) + 360) % 360) - 180;
          [-180, -90, 0, 90, 180].forEach((sn) => { if (Math.abs(a - sn) < 4) a = sn; }); // 반듯한 각도에 착 붙어요
          L.r = Math.round(a);
        }
        n.setAttribute('style', lstyle(L));
        if (L.bgl) { const tw = box.querySelector('.sb-bgc [data-bid="' + L.id + '"]'); if (tw) tw.setAttribute('style', lstyle(L)); }
        const t = $('.sb-t', n); if (t) t.setAttribute('style', tstyle(L));
        if (o.live) o.live(L);
      };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        if (moved) o.save();
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    function inlineEdit(n, L) {
      if (!L) return;
      const sp = $('.sb-t', n);
      const ta = h('<textarea class="sb-ie" rows="1"></textarea>');
      ta.setAttribute('style', tstyle(L));
      ta.style.width = Math.max(sp.offsetWidth + 40, 120) + 'px'; ta.style.height = sp.offsetHeight + 'px';
      ta.value = L.text || '';
      sp.style.visibility = 'hidden'; n.appendChild(ta); n.classList.add('editing-t');
      const fit = () => { sp.textContent = ta.value || ' '; ta.style.width = Math.max(sp.offsetWidth + 40, 120) + 'px'; ta.style.height = Math.max(sp.offsetHeight, 20) + 'px'; };
      ta.oninput = () => { L.text = ta.value; fit(); if (o.live) o.live(L); };
      let done = false;
      const end = () => { if (done) return; done = true; L.text = ta.value; o.save(); o.refresh(); };
      ta.onblur = end;
      ta.onkeydown = (ev) => { if (ev.key === 'Escape' || (ev.key === 'Enter' && !ev.shiftKey)) { ev.preventDefault(); ta.blur(); } };
      setTimeout(() => { ta.focus({ preventScroll: true }); ta.select(); }, 0);
    }
    // 빈 곳을 누르면 고른 것 풀기
    lay.addEventListener('click', (e) => { if (!e.target.closest('.sb-l, .sb-grp') && !lay.querySelector('.bgl') && o.sel()) { o.select(null); box.querySelectorAll('.sb-l.sel').forEach((x) => x.classList.remove('sel')); } });
  };

  /* ── 편집창 아래 '꾸미기' 칸 ─────────────────────────────
     o: { sel(), select(id), refresh() 배너 다시 그리기, pick() 사진 고르기 → src } */
  S.panel = function (c, o) {
    const el = h('<div class="sb-p"><div class="sb-hd"></div>' +
      '<div class="sb-add"><button type="button" class="kb soft" data-a="t">' + KX.ic('edit') + '글자 넣기</button><button type="button" class="kb soft" data-a="i">' + KX.ic('image') + '사진 넣기</button><button type="button" class="kb soft" data-a="b">' + KX.ic('image') + '바탕 사진</button><button type="button" class="kb soft" data-a="s">' + KX.ic('spark') + '스티커</button>' +
      '<div class="sb-lk"></div><label class="sb-q">' + KX.ic('search') + '<input type="search" placeholder="아이콘 찾기 · 하트, 커피, 세일"></label></div>' +
      '<div class="sb-stk"><div class="sb-tabs"><button type="button" data-t="b" class="on">글자 배지</button><button type="button" data-t="e">그림</button><button type="button" data-t="s">도형</button><span class="sb-qn"></span></div><div class="sb-row"></div></div>' +
      '<button type="button" class="sb-lh"><b>레이어</b><small></small><em>접기</em>' + KX.ic('down') + '</button><div class="sb-ls"></div><div class="sb-sel"></div></div>');
    // 견본으로 시작 — 눌러서 바꾸고, 그 위에서 고쳐 써요
    const SM = o.samples || S.SAMPLES, FROM = o.fromSample || S.fromSample;
    const smp = h('<div class="sb-smp' + (o.samples ? ' sb-smp-w' : '') + (o.sar && o.sar < 1.2 ? ' sb-smp-t' : '') + '" style="--sar:' + (o.sar || 1.78) + '"><p class="sb-sh">템플릿</p><div class="sb-sg"></div></div>');
    SM.forEach((sm, i) => {
      const b = h('<button type="button" class="sb-sp">' + S.html(Object.assign({}, FROM(i), { h: 64, rad: 10 }), '', null) + '<span></span></button>');
      $('span', b).textContent = sm.n;
      if (!o.samples) $('.mw-sb', b).style.aspectRatio = (1000 / (FROM(i).h || 220)).toFixed(2);
      b.onclick = async () => {
        if (((c.layers || []).length || (o.samples && c.bgImg)) && !(await ui.ask({ title: '견본으로 바꿀까요?', msg: '“' + sm.n + '” 견본으로 바뀌어요. 지금 꾸민 ' + (o.samples ? '사진 · ' : '') + '글자 · 스티커는 없어져요.', ok: '바꾸기', cancel: '취소' }))) return;
        const hCur = c.h, n = FROM(i); Object.keys(n).forEach((k) => { c[k] = n[k]; });
        c.h0 = n.h;
        if (!o.samples && hCur && hCur !== n.h) { S.relayout(c, n.h, hCur); c.h = hCur; }
        o.select(null); o.reopen ? o.reopen() : (o.refresh(), paint());
      };
      $('.sb-sg', smp).appendChild(b);
    });
    $('.sb-hd', el).after(smp);
    // 템플릿은 4개만 보이고 아래로 넘겨 봐요
    const sg = $('.sb-sg', smp), fit4 = () => { const it = sg.children; if (it.length <= 4 || !it[3].offsetHeight) return; sg.style.maxHeight = (it[3].offsetTop + it[3].offsetHeight - it[0].offsetTop + 4) + 'px'; };
    if (window.ResizeObserver) new ResizeObserver(fit4).observe(sg); else requestAnimationFrame(fit4);
    const stk = $('.sb-stk', el), ls = $('.sb-ls', el), selBox = $('.sb-sel', el);
    c.layers = c.layers || [];
    const add = (L) => { L.id = uid(); L.o = 100; L.r = L.r || 0; c.layers.push(L); o.select(L.id); o.refresh(); paint(); };
    // 스티커: '글자 배지' · '그림' 탭 — 한 줄만 보이고 좌우로 밀어서 골라요 (마우스 휠도 옆으로)
    const row = $('.sb-row', stk), qIn = $('.sb-q input', el), qn = $('.sb-qn', stk);
    let tab = 'b';
    const bBtn = (k) => { const b = h('<button type="button" title="' + STK[k].l + '">' + STK[k].svg + '</button>'); b.onclick = () => add({ type: 'stk', k, x: 50 + (Math.random() * 30 - 15), y: 50, w: 14 }); return b; };
    const eBtn = (e) => { const b = h('<button type="button" class="emo" title="' + (EMN[e] || '') + '"></button>'); b.textContent = e; b.onclick = () => add({ type: 'stk', e, x: 50 + (Math.random() * 30 - 15), y: 50, w: 9 }); return b; };
    const BK = Object.keys(STK).filter((k) => !STK[k].x && !STK[k].sh), SK = Object.keys(STK).filter((k) => STK[k].sh);
    const sBtn = (k) => { const b = h('<button type="button" class="shp" title="' + STK[k].l.split(' ')[0] + '">' + STK[k].svg + '</button>'); b.onclick = () => add({ type: 'stk', k, x: 50 + (Math.random() * 20 - 10), y: 50, w: k === 'shLine' ? 30 : 20 }); return b; };
    function paintStk() {
      const q = qIn.value.trim().replace(/\s+/g, '').toLowerCase();
      row.innerHTML = ''; row.scrollLeft = 0;
      stk.classList.toggle('q-on', !!q);
      if (q) {
        // 찾기: 이름 · 뜻으로 두 탭 모두에서 찾아요
        const hit = (t) => String(t || '').replace(/\s+/g, '').toLowerCase().indexOf(q) > -1;
        const bs = BK.filter((k) => hit(STK[k].l) || hit(k)), es = S.EMO.filter((e) => hit(EMN[e]) || e === qIn.value.trim()), ss = SK.filter((k) => hit(STK[k].l) || hit('도형'));
        bs.forEach((k) => row.appendChild(bBtn(k))); es.forEach((e) => row.appendChild(eBtn(e))); ss.forEach((k) => row.appendChild(sBtn(k)));
        const n = bs.length + es.length + ss.length;
        qn.textContent = n ? '찾은 아이콘 ' + n + '개' : '';
        if (!n) row.innerHTML = '<p class="sb-none">“' + esc(qIn.value.trim()) + '”(으)로 찾은 아이콘이 없어요</p>';
        return;
      }
      qn.textContent = '';
      $$('.sb-tabs [data-t]', stk).forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
      if (tab === 'b') BK.forEach((k) => row.appendChild(bBtn(k))); else if (tab === 's') SK.forEach((k) => row.appendChild(sBtn(k))); else S.EMO.forEach((e) => row.appendChild(eBtn(e)));
    }
    $$('.sb-tabs [data-t]', stk).forEach((b) => { b.onclick = () => { tab = b.dataset.t; qIn.value = ''; paintStk(); }; });
    qIn.oninput = () => { el.classList.add('stk-on'); paintStk(); };
    row.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { row.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    paintStk();
    $('[data-a=t]', el).onclick = () => add({ type: 'text', text: '글자를 입력해요', x: 50, y: 50, s: 26, col: '#15171C', fw: 800, font: '', fx: 'none' });
    // 배너 가로:세로 (띠 배너는 메뉴판 폭 약 1000px 기준)
    const boxAr = () => o.sar || 1000 / (c.h || 220);
    const coverW = (src) => new Promise((res) => { const im = new Image(); im.onload = () => { const ar = im.naturalWidth / im.naturalHeight || 1; res(Math.round(Math.max(100, (100 * ar) / boxAr()) * 10) / 10); }; im.onerror = () => res(100); im.src = src; });
    const addBg = async (src) => {
      const old = c.layers.findIndex((L) => L.bgl); if (old >= 0) c.layers.splice(old, 1); // 바탕 사진은 하나만
      const L = { id: uid(), type: 'img', src, x: 50, y: 50, w: await coverW(src), r: 0, o: 100, frame: 'orig', rad: 0, bw: 0, sh: false, bgl: true };
      c.layers.unshift(L); o.select(L.id); o.refresh(); paint();
    };
    // 예전 방식(배너에 고정으로 깔린 바탕 사진)은 옮기고 크기를 바꿀 수 있는 바탕 사진으로 바꿔요
    if (!o.samples && c.bgImg) { const src = c.bgImg; c.bgImg = ''; addBg(src).then(() => o.save && o.save()); }
    const bgb = $('[data-a=b]', el);
    if (o.samples) bgb.remove(); else bgb.onclick = async () => { const src = await o.pick(); if (src) addBg(src); };
    $('[data-a=i]', el).onclick = async () => { const src = await o.pick({ cut: true }); if (!src) return; add(KX.editor.isCut(src) ? { type: 'img', src, x: 50, y: 50, w: 26, frame: 'orig', rad: 0, bw: 0, sh: false, ds: 'soft' } : { type: 'img', src, x: 50, y: 50, w: 22 }); };
    $('[data-a=s]', el).onclick = () => el.classList.toggle('stk-on');

    const NAME = (L) => (L.type === 'text' ? '글자 · ' + (L.text || '').slice(0, 14) : L.type === 'img' ? (L.bgl ? '바탕 사진' : '사진') : '스티커 · ' + (L.e || (STK[L.k] || {}).l));
    o._paint = () => paint(); // 배너 위 ✕ 로 뺐을 때 목록도 다시 그려요
    const lh = $('.sb-lh', el);
    el.classList.add('ls-on'); // 처음부터 펼쳐서 보여줘요
    lh.onclick = () => { el.classList.toggle('ls-on'); $('em', lh).textContent = el.classList.contains('ls-on') ? '접기' : '펼치기'; };
    function paint() {
      el.style.display = c.mode === 'img' ? 'none' : '';
      $('small', lh).textContent = c.layers.length ? c.layers.length + '개' : '';
      ls.innerHTML = '';
      if (!c.layers.length) ls.innerHTML = '<p class="sb-none">아직 올린 게 없어요 · 위 버튼으로 글자 · 사진 · 스티커를 넣어요</p>';
      // 위에 보이는 것(나중에 넣은 것)이 목록 위로
      c.layers.slice().reverse().forEach((L) => {
        const i = c.layers.indexOf(L);
        const thumb = L.type === 'text' ? '<i class="sb-tx">가</i>' : L.type === 'img' ? '<i style="background-image:url(&quot;' + esc(L.src) + '&quot;)"></i>' : '<i>' + stkSvg(L) + '</i>';
        const r = h('<div class="sb-li' + (L.id === o.sel() ? ' on' : '') + (L.hid ? ' hid' : '') + (L.lock ? ' lkd' : '') + '">' + thumb + '<span></span>' +
          '<button type="button" class="ib' + (L.hid ? ' off' : '') + '" data-a="vis" title="' + (L.hid ? '보이기' : '숨기기') + '">' + KX.ic('eye') + '</button>' +
          '<button type="button" class="ib' + (L.lock ? ' act' : '') + '" data-a="lk" title="' + (L.lock ? '잠금 풀기' : '잠그기 (배너 위에서 안 움직여요)') + '">' + KX.ic('lock') + '</button>' +
          '<button type="button" class="ib" data-a="up" title="앞으로">' + KX.ic('up') + '</button><button type="button" class="ib" data-a="dn" title="뒤로">' + KX.ic('down') + '</button>' +
          '<button type="button" class="ib" data-a="cp" title="복사">' + KX.ic('layers') + '</button><button type="button" class="ib danger" data-a="rm" title="지우기">' + KX.ic('trash') + '</button></div>');
        $('span', r).textContent = NAME(L);
        r.onclick = (e) => { if (e.target.closest('button')) return; o.select(L.id); o.refresh(); paint(); };
        const swap = (j) => { if (j < 0 || j >= c.layers.length) return; c.layers.splice(i, 1); c.layers.splice(j, 0, L); o.refresh(); paint(); };
        $('[data-a=vis]', r).onclick = () => { L.hid = !L.hid; if (L.hid && o.sel() === L.id) o.select(null); o.save && o.save(); o.refresh(); paint(); };
        $('[data-a=lk]', r).onclick = () => { L.lock = !L.lock; o.save && o.save(); o.refresh(); paint(); };
        $('[data-a=up]', r).onclick = () => swap(i + 1);
        $('[data-a=dn]', r).onclick = () => swap(i - 1);
        $('[data-a=cp]', r).onclick = () => { const n = Object.assign({}, L, { id: uid(), x: L.x + 4, y: L.y + 6 }); c.layers.splice(i + 1, 0, n); o.select(n.id); o.refresh(); paint(); };
        $('[data-a=rm]', r).onclick = () => { c.layers.splice(i, 1); if (o.sel() === L.id) o.select(null); o.refresh(); paint(); };
        ls.appendChild(r);
      });
      paintSel();
    }
    // 버튼 링크 고르기 (없음 · 카테고리 · 메뉴)
    function linkRow(L) {
      const m = KX.state.menu;
      const opts = [{ v: '', l: '없음 (누르지 않아요)' }]
        .concat(m.categories.map((x) => ({ v: 'cat:' + x.id, l: '카테고리 · ' + KX.tx(x.name) })))
        .concat(m.items.filter((i) => !i.hidden).map((i) => ({ v: 'item:' + i.id, l: '메뉴 · ' + KX.tx(i.name) })));
      if (L.go && !opts.some((x) => x.v === L.go)) opts.push({ v: L.go, l: '(지워진 메뉴 · 카테고리)' });
      const r = h('<div class="ef full sb-link"><div class="ef-l"><span>버튼 링크</span></div><div class="ef-c"></div></div>');
      $('.ef-c', r).appendChild(ui.ddBtn(opts, L.go || '', (v) => { L.go = v; o.refresh(); paint(); }));
      return r;
    }
    // 고른 것 자세히 (숫자로도 맞출 수 있게)
    const det = {}; // 그림자 '자세히' 펼침 상태
    // 위 줄 '버튼 링크' — 고른 꾸밈(글자 · 사진 · 스티커)을 누르면 갈 곳
    function paintLink(L) {
      const box = $('.sb-lk', el); box.innerHTML = '';
      const ok = L && !L.bgl;
      if (!ok) { const b = h('<button type="button" class="dd-btn sb-lk-off" title="배너 위에서 먼저 하나를 골라요">' + KX.ic('link') + '<span>버튼 링크</span></button>'); b.onclick = () => ui.toast('배너 위의 글자 · 사진 · 스티커를 먼저 골라요'); box.appendChild(b); return; }
      const m = KX.state.menu;
      const opts = [{ v: '', l: '링크 없음' }]
        .concat(m.categories.map((x) => ({ v: 'cat:' + x.id, l: '카테고리 · ' + KX.tx(x.name) })))
        .concat(m.items.filter((i) => !i.hidden).map((i) => ({ v: 'item:' + i.id, l: '메뉴 · ' + KX.tx(i.name) })));
      if (L.go && !opts.some((x) => x.v === L.go)) opts.push({ v: L.go, l: '(지워진 메뉴 · 카테고리)' });
      const b = ui.ddBtn(opts, L.go || '', (v) => { L.go = v; o.refresh(); paint(); });
      b.title = '버튼 링크 — 손님이 누르면 이동해요'; b.insertAdjacentHTML('afterbegin', KX.ic('link'));
      if (!L.go) b.querySelector('span').textContent = '버튼 링크';
      box.appendChild(b);
    }
    function paintSel() {
      selBox.innerHTML = '';
      const L = c.layers.find((l) => l.id === o.sel()); paintLink(L); if (!L) return;
      const ch = () => o.refresh(true);
      const F = [];
      if (L.type === 'text') {
        const ta = h('<div class="ef full"><div class="ef-l"><span>글 내용</span></div><div class="ef-c"><textarea class="input sb-ta" rows="2"></textarea></div></div>');
        const t = $('textarea', ta); t.value = L.text || '';
        t.oninput = () => { L.text = t.value; ch(); const sp = ls.querySelector('.sb-li.on span'); if (sp) sp.textContent = NAME(L); };
        selBox.appendChild(ta);
        F.push({ type: 'colors', items: [{ k: 'col', l: '글자색' }].concat(L.fx === 'line' || L.fx === 'pop' ? [{ k: 'lc', l: '외곽선 색' }] : []) });
        F.push({ k: 'font', type: 'seg', l: '글꼴', opts: [{ v: '', l: '기본' }, { v: 'round', l: '둥근' }, { v: 'serif', l: '명조' }, { v: 'hand', l: '손글씨' }] });
        F.push({ k: 'fw', type: 'seg', l: '굵기', opts: [{ v: 500, l: '보통' }, { v: 700, l: '굵게' }, { v: 900, l: '아주 굵게' }] });
        F.push({ k: 'fx', type: 'seg', l: '꾸밈', opts: [{ v: 'none', l: '없음' }, { v: 'shadow', l: '그림자' }, { v: 'line', l: '외곽선' }, { v: 'pop', l: '굵은 테두리' }] });
        F.push({ k: 'al', type: 'seg', l: '맞춤', opts: [{ v: 'l', l: '왼쪽' }, { v: 'c', l: '가운데' }, { v: 'r', l: '오른쪽' }] });
        if (!L.al) L.al = 'c';
        F.push({ k: 's', type: 'range', l: '글자 크기', min: 5, max: 150, step: 1, unit: '%' });
      } else {
        if (L.type === 'img') {
          const b = h('<div class="ef full sb-imgb"><div class="ef-l"><span>사진</span></div><div class="ef-c sb-ib"><button type="button" class="kb soft sm" data-a="ch">' + KX.ic('image') + '다른 사진</button><button type="button" class="kb soft sm" data-a="cut">' + KX.ic('spark') + '누끼 따기</button><button type="button" class="kb soft sm" data-a="ai">' + KX.ic('edit') + 'AI 이미지 편집</button></div></div>');
          $('[data-a=ch]', b).onclick = async () => { const src = await o.pick({ cut: true }); if (src) { L.src = src; if (KX.editor.isCut(src)) Object.assign(L, { frame: 'orig', rad: 0, bw: 0, sh: false, ds: L.ds || 'soft', dsv: L.dsv || 40 }); o.refresh(); paint(); } };
          // 누끼: 배경을 지워 메뉴만 남겨요 (처음엔 모델을 받느라 조금 걸려요)
          $('[data-a=cut]', b).onclick = async (e) => {
            const btn = e.currentTarget; if (btn.disabled) return; btn.disabled = true; const t0 = btn.innerHTML; btn.innerHTML = '배경 지우는 중…';
            try { L.src = await o.cut(L.src); L.frame = 'orig'; L.rad = 0; o.refresh(); paintSel(); ui.toast('배경을 지웠어요'); }
            catch (er) { ui.toast('배경을 지우지 못했어요 · ' + (er.message || ''), 'warn'); btn.innerHTML = t0; btn.disabled = false; }
          };
          $('[data-a=ai]', b).onclick = async () => { const r = await o.ai(L.src); if (r) { L.src = r; o.refresh(); paintSel(); ui.toast('AI로 다듬은 사진을 넣었어요'); } };
          selBox.appendChild(b);
          // 예전 네모 그림자(sh)는 모양 그림자(ds)로 바꿔요 — 누끼 사진에도 모양대로 져요
          if (L.ds === undefined) L.ds = L.sh ? 'soft' : '';
          L.sh = false;
          if (!L.frame) L.frame = 'orig'; // 처음엔 '원래 비율'
          F.push({ full: true, k: 'frame', type: 'seg', l: '사진 모양', opts: [{ v: 'orig', l: '원래 비율' }, { v: 'sq', l: '정사각' }, { v: 'circle', l: '원형' }], cls: 'sb-frame' });
          // 한 줄: 테두리(왼쪽 색 + 두께) | 모서리 둥글기
          if (L.bw == null) L.bw = 0; if (L.rad == null) L.rad = 0;
          F.push({ k: 'bw', type: 'range', l: '테두리', min: 0, max: 20, step: 1, unit: 'px', bd: 1 });
          F.push({ k: 'rad', type: 'range', l: '모서리 둥글기', min: 0, max: 50, step: 1, unit: '%', when: (p) => p.frame !== 'circle' });
        }
        const isShp = L.type === 'stk' && !L.e && STK[L.k] && STK[L.k].fn;
        if (isShp) F.push({ type: 'colors', l: '도형 색', items: [{ k: 'fc', l: '도형 색', grad: false }], g3: 1 });
        F.push({ k: 'w', type: 'range', l: L.type === 'img' || isShp ? '크기' : '크기 (배너 폭 대비)', min: 2, max: L.bgl ? 400 : 150, step: 1, unit: '%', g3: isShp ? 1 : 0 });
      }
      // 크기 | 각도 · 가로 | 세로 · 투명도 | 그림자 · (모서리 둥글기) — 숨는 칸은 맨 끝이라 줄이 밀리지 않아요
      // 각도 · 위치는 칸 대신 화면에서 끌어 옮기고 위 ● 로 돌려요
      F.push({ k: 'o', type: 'range', l: '투명도', min: 10, max: 100, step: 5, unit: '%', g3: STK[L.k] && STK[L.k].fn && !L.e ? 1 : 0 });
      // 도형: 테두리(왼쪽 색 + 두께) | 모서리 둥글기 — 되는 도형에만
      const shp = L.type === 'stk' && !L.e && STK[L.k] && STK[L.k].fn ? STK[L.k] : null;
      if (shp && shp.bd) { if (L.bw == null) L.bw = 0; F.push({ k: 'bw', type: 'range', l: '테두리', min: 0, max: 12, step: 1, unit: '', bd: 1 }); }
      if (shp && shp.rd) { if (L.rad == null) L.rad = shp.r0; F.push({ k: 'rad', type: 'range', l: '모서리 둥글기', min: 0, max: 50, step: 1, unit: '' }); }
      if (L.type === 'img') {
        if (L.soft === undefined) L.soft = false;
        // 그림자 · 바닥 그림자 — 각각 '진하기 | 거리 | 각도' 게이지 한 줄 (진하기 0 = 그림자 없음)
        if (L.dsv == null) L.dsv = dsV(L); if (L.dsd == null) L.dsd = 30; if (L.dsa == null) L.dsa = 0;
        if (L.gsv == null) L.gsv = gsV(L); if (L.gsd == null) L.gsd = 20; if (L.gsr == null) L.gsr = 0;
        F.push({ type: 'head', l: '그림자', cls: 'sb-shh' });
        F.push({ k: 'dsv', type: 'range', l: '진하기', min: 0, max: 100, step: 1, unit: '', g3: 'ds' });
        F.push({ k: 'dsd', type: 'range', l: '거리 (가깝게↔멀게)', min: 0, max: 100, step: 1, unit: '', g3: 'ds' });
        F.push({ k: 'dsa', type: 'range', l: '각도', min: -180, max: 180, step: 1, unit: '°', g3: 'ds' });
        F.push({ type: 'head', l: '바닥 그림자', cls: 'sb-shh' });
        F.push({ k: 'gsv', type: 'range', l: '진하기', min: 0, max: 100, step: 1, unit: '', g3: 'gs' });
        F.push({ k: 'gsd', type: 'range', l: '거리 (가깝게↔멀게)', min: 0, max: 100, step: 1, unit: '', g3: 'gs' });
        F.push({ k: 'gsr', type: 'range', l: '각도', min: -90, max: 90, step: 1, unit: '°', g3: 'gs' });
        F.push({ k: 'soft', type: 'seg', l: '가장자리', opts: [{ v: false, l: '그대로' }, { v: true, l: '흐리게' }] });
      }
      F.forEach((f) => {
        const e = KX.editor.field(f, L, () => { if (f.k === 'fx' || f.k === 'frame' || f.k === 'sh' || f.k === 'al' || f.k === 'soft' || f.k === 'gs' || f.k === 'ds') { o.refresh(); paintSel(); } else if (/^(gsv|gsd|gsr|dsv|dsd|dsa)$/.test(f.k)) o.refresh(); else ch(); });
        if (f.full) e.classList.add('full'); if (f.sub) e.classList.add('sb-det'); if (f.cls) e.classList.add(f.cls);
        // 테두리: 두께 줄 왼쪽에 색 동그라미 (누르면 색 고르기)
        if (f.bd) {
          const cf = KX.editor.field({ type: 'colors', l: '테두리 색', items: [{ k: 'bc', l: '테두리 색', grad: false }] }, L, () => { if (!L.bw) { L.bw = 4; paintSel(); } ch(); });
          const cb = $('.cpc', cf); cb.title = '테두리 색';
          e.classList.add('sb-bd'); $('.ef-c', e).insertBefore(cb, $('.ef-c', e).firstChild);
        }
        if (f.when && !f.when(L)) e.style.display = 'none';
        // 자세히 버튼 — 그림자를 켰을 때만 보여요 (펼침 상태는 저장하지 않아요)
        if (f.det && L[f.k]) {
          const fb = h('<button type="button" class="ef-fold sb-dbtn' + (det[f.det] ? ' on' : '') + '"><span>자세히</span>' + KX.ic('down') + '</button>');
          fb.onclick = () => { det[f.det] = !det[f.det]; paintSel(); };
          $('.ef-l', e).appendChild(fb);
        }
        // 세 칸 한 줄로 묶기
        if (f.g3) { const g = String(f.g3); let r3 = $('.sb-r3[data-g="' + g + '"]', selBox); if (!r3) { r3 = h('<div class="sb-r3" data-g="' + g + '"></div>'); selBox.appendChild(r3); } r3.appendChild(e); return; }
        selBox.appendChild(e);
      });
      // 버튼 링크: 메뉴 하나 · 카테고리 — 버튼 스티커뿐 아니라 글자 · 사진에도 걸 수 있어요
      paintLink(L);
      KX.editor.pairs(selBox);
    }
    paint();
    // 배너에서 끌어 바꾼 숫자를 칸에도 맞춰요
    return { el, paint, paintSel };
  };

  /* ── 사진 슬라이드 꾸미기 ─────────────────────────────────
     슬라이드 한 장 = 바탕 사진(또는 바탕색) + 그 위에 글자 · 사진 · 스티커 (띠 배너와 같은 도구) */
  // 슬라이드 위에 얹는 꾸미기 (사진 위에 겹쳐요)
  S.decoHtml = function (d) {
    if (!d || !(d.layers || []).length) return '';
    return '<div class="rs-deco"><div class="sb-c">' + d.layers.map(layerHtml).join('') + '</div></div>';
  };
  const PK = (n, x, y, w, o) => Object.assign({ type: 'img', src: P(n), x, y, w, r: 0, o: 100, frame: 'orig', rad: 0, bw: 0, sh: false, ds: 'soft' }, o || {});
  const CI = (n, x, y, w, o) => IM(P(n), x, y, w, Object.assign({ bw: 8 }, o || {}));
  /* 견본 전용 모양 — 아치 · 둥근 판 · 받침대 · 원 배지 · 아이콘 줄 · 원두 · 잎 · 구름 …
     스티커 목록에는 안 나오고(x), 견본에서 놓인 뒤엔 다른 스티커처럼 옮기고 크기를 바꿀 수 있어요 */
  const SV = (vb, body) => '<svg viewBox="' + vb + '">' + body + '</svg>';
  const arch = (id, c1, c2, line, tall) => { const H = tall ? 165 : 125; return SV('0 0 100 ' + H, '<path d="M0 ' + H + 'V50A50 50 0 0 1 100 50V' + H + 'Z" fill="' + c1 + '"' + (line ? ' stroke="' + line + '" stroke-width=".5"' : '') + '/>'); };
  const archLine = (c) => SV('0 0 100 125', '<path d="M1 125V50A49 49 0 0 1 99 50V125" fill="none" stroke="' + c + '" stroke-width=".7"/>');
  const badge = (t, bg, fg, fs, ring) => SV('0 0 100 100', '<circle cx="50" cy="52" r="46" fill="#000" opacity=".12"/><circle cx="50" cy="50" r="46" fill="' + bg + '"/><circle cx="50" cy="50" r="40" fill="none" stroke="' + (ring || fg) + '" stroke-opacity=".55" stroke-width="1.6"/><text x="50" y="52" text-anchor="middle" dominant-baseline="middle" font-size="' + (fs || 24) + '" font-weight="800" fill="' + fg + '" letter-spacing="-.5">' + t + '</text>');
  const IC = {
    heart: 'M12 20.5s-7.8-4.7-9.4-9.6C1.5 7.6 3.6 4.5 6.9 4.5c2.1 0 3.6 1.1 5.1 3 1.5-1.9 3-3 5.1-3 3.3 0 5.4 3.1 4.3 6.4-1.6 4.9-9.4 9.6-9.4 9.6z',
    fire: 'M12 2.5c.8 3.2 4.8 5.2 4.8 10.3a4.8 4.8 0 0 1-9.6 0c0-2.5 1.3-3.9 2.2-5 .3 1.7 1 2.6 1.9 2.9-.5-3.1.1-5.6.7-8.2z',
    thumb: 'M3 10h3.5v10H3zM8.5 20h8.3a2 2 0 0 0 2-1.6l1.4-6.6a2 2 0 0 0-2-2.4h-4.6l.7-3.4a1.9 1.9 0 0 0-3.5-1.3L8.5 9.6z'
  };
  // 아이콘 줄: cf 원 색(none 이면 원 없음) · cs 원 테두리 · ic 아이콘 색 · fill 아이콘을 채울지
  const ibar = (cf, cs, ic, fill) => SV('0 0 300 84', ['heart', 'fire', 'thumb'].map((k, i) => {
    const cx = 50 + i * 100;
    return (cf === 'none' && !cs ? '' : '<circle cx="' + cx + '" cy="42" r="34" fill="' + (cf === 'none' ? 'none' : cf) + '"' + (cs ? ' stroke="' + cs + '" stroke-width="1.6"' : '') + '/>') +
      '<path transform="translate(' + (cx - 15) + ' 27) scale(1.25)" d="' + IC[k] + '" ' + (fill ? 'fill="' + ic + '"' : 'fill="none" stroke="' + ic + '" stroke-width="1.5" stroke-linejoin="round"') + '/>';
  }).join(''));
  const bean = (x, y, r, k) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + (k || 1) + ')"><ellipse rx="9" ry="12.5" fill="#4E2D18"/><ellipse cx="-2.5" cy="-3" rx="5" ry="7" fill="#7A4A2A" opacity=".55"/><path d="M0-11C-4.5-4 4.5 4 0 11" stroke="#24120A" stroke-width="2" fill="none" stroke-linecap="round"/></g>';
  const leaf = (x, y, r, k, c, line) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + k + ')">' + (line
    ? '<path d="M0 0C8-9 24-9 34 0C24 9 8 9 0 0Z" fill="none" stroke="' + c + '" stroke-width="1.3"/><path d="M2 0H31M10 0l5-4M18 0l5-4M10 0l5 4M18 0l5 4" stroke="' + c + '" stroke-width=".9" fill="none"/>'
    : '<path d="M0 0C8-9 24-9 34 0C24 9 8 9 0 0Z" fill="' + c + '"/><path d="M2 0H30" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>') + '</g>';
  const branch = (c1, c2, line) => SV('0 0 100 100', '<path d="M6 96C30 70 52 46 94 8" fill="none" stroke="' + (line ? c1 : '#5E7F45') + '" stroke-width="' + (line ? 1.3 : 2) + '"/>' +
    leaf(22, 79, -100, 1, c1, line) + leaf(24, 77, -10, 1, c2, line) + leaf(44, 57, -105, .95, c2, line) + leaf(46, 55, -15, .95, c1, line) + leaf(66, 36, -110, .85, c1, line) + leaf(68, 34, -20, .85, c2, line) + leaf(86, 16, -60, .7, c2, line));
  const sprig = (c) => SV('0 0 100 100', '<path d="M10 92C30 70 50 50 88 14" fill="none" stroke="' + c + '" stroke-width="1.2"/>' + leaf(30, 71, -120, .7, c, true) + leaf(50, 51, -10, .7, c, true) + '<g fill="none" stroke="' + c + '" stroke-width="1.2"><circle cx="88" cy="14" r="5"/><circle cx="80" cy="8" r="3.5"/><circle cx="94" cy="22" r="3.5"/></g>');
  const cloud = (op) => SV('0 0 160 72', '<g fill="#fff" opacity="' + op + '"><circle cx="40" cy="46" r="24"/><circle cx="74" cy="32" r="30"/><circle cx="110" cy="42" r="24"/><circle cx="134" cy="54" r="16"/><rect x="22" y="46" width="124" height="26" rx="13"/></g>');
  const spark = (c) => SV('0 0 60 60', '<path d="M30 4C32 22 38 28 56 30 38 32 32 38 30 56 28 38 22 32 4 30 22 28 28 22 30 4z" fill="' + c + '"/><circle cx="52" cy="10" r="2.5" fill="' + c + '"/><circle cx="8" cy="50" r="2" fill="' + c + '"/>');
  Object.assign(STK, {
    xArchW: { x: 1, l: '아치', svg: arch('gaw', '#FAF9F7', '', '#E4E0DA') },
    xArchP: { x: 1, l: '아치', svg: arch('gap', '#F9CFD1', '') },
    xArchS: { x: 1, l: '아치', svg: arch('gas', 'rgba(255,255,255,.55)', '', '', true) },
    xArchL: { x: 1, l: '아치 선', svg: archLine('#5E5E5E') },
    xPlate: { x: 1, l: '둥근 판', svg: SV('0 0 100 100', '<circle cx="50" cy="52" r="48" fill="#5E7F45" opacity=".10"/><circle cx="50" cy="50" r="47" fill="#FFFFFF"/><circle cx="50" cy="50" r="42" fill="#F6F9F1"/>') },
    xPed: { x: 1, l: '받침대', svg: SV('0 0 100 52', '<rect x="2" y="12" width="96" height="27" fill="#141D36"/><ellipse cx="50" cy="39" rx="48" ry="11" fill="#101830"/><ellipse cx="50" cy="12" rx="48" ry="10" fill="#2A3966"/><ellipse cx="50" cy="12" rx="44" ry="8" fill="#22305A"/>') },
    xBoard: { x: 1, l: '나무 판', svg: SV('0 0 200 50', '<polygon points="16,8 184,8 200,34 0,34" fill="#6E4527"/><polygon points="16,8 184,8 188,14 12,14" fill="#8A5A34"/><rect x="0" y="34" width="200" height="12" fill="#3E2414"/>') },
    xBest1: { x: 1, l: 'BEST', svg: badge('BEST', '#B29A7E', '#FFFFFF', 22) },
    xBest3: { x: 1, l: 'BEST', svg: badge('BEST', '#D9B574', '#4A2E14', 22) },
    xBest4: { x: 1, l: 'BEST', svg: badge('BEST', '#8C5D36', '#FFFFFF', 22) },
    xBest6: { x: 1, l: 'BEST', svg: badge('BEST', '#E2C489', '#1E2A4A', 22, '#1E2A4A') },
    xBest8: { x: 1, l: 'BEST', svg: badge('BEST', '#A26E49', '#FFFFFF', 22) },
    xNew2: { x: 1, l: '신메뉴', svg: badge('신메뉴', '#6E9B6C', '#FFFFFF', 21) },
    xNew5: { x: 1, l: '신메뉴', svg: badge('신메뉴', '#EE6E6E', '#FFFFFF', 21) },
    xNew7: { x: 1, l: '신메뉴', svg: badge('신메뉴', '#6FA6DD', '#FFFFFF', 21) },
    xSeal: { x: 1, l: '도장', svg: SV('0 0 100 100', '<g fill="none" stroke="#C9A06B" stroke-opacity=".55"><circle cx="50" cy="50" r="46" stroke-width="2"/><circle cx="50" cy="50" r="36" stroke-width="1.2" stroke-dasharray="3 3"/></g><text x="50" y="53" text-anchor="middle" dominant-baseline="middle" font-size="22" font-weight="800" fill="#C9A06B" fill-opacity=".55">BEST</text>') },
    xBar1: { x: 1, l: '아이콘 줄', svg: ibar('none', '', '#3A3A3A', false) },
    xBar2: { x: 1, l: '아이콘 줄', svg: ibar('#FFFFFF', '#CFDCC2', '#6C8F5E', false) },
    xBar3: { x: 1, l: '아이콘 줄', svg: ibar('#2E1B0F', '#CFAE7F', '#FFFFFF', true) },
    xBar4: { x: 1, l: '아이콘 줄', svg: ibar('#1A1A1A', '#555555', '#FFFFFF', false) },
    xBar5: { x: 1, l: '아이콘 줄', svg: ibar('#F7A9AA', '', '#FFFFFF', true) },
    xBar6: { x: 1, l: '아이콘 줄', svg: ibar('#1A2544', '#D9B877', '#FFFFFF', true) },
    xBar7: { x: 1, l: '아이콘 줄', svg: ibar('#FFFFFF', '', '#4E8FD6', true) },
    xBar8: { x: 1, l: '아이콘 줄', svg: ibar('#EBDCC6', '', '#8A5A3C', true) },
    xBeans: { x: 1, l: '원두', svg: SV('0 0 100 60', bean(18, 40, -30) + bean(40, 22, 20, .9) + bean(62, 42, 70) + bean(84, 26, -10, .85) + bean(74, 52, 40, .7)) },
    xBeans2: { x: 1, l: '원두', svg: SV('0 0 60 40', bean(18, 22, -40) + bean(42, 20, 30, .9)) },
    xLeafG: { x: 1, l: '잎', svg: branch('#6E9A4E', '#8DB866') },
    xLeafB: { x: 1, l: '선 잎', svg: branch('#B48E66', '#B48E66', true) },
    xSprig: { x: 1, l: '꽃가지', svg: sprig('#9DB08B') },
    xCloud: { x: 1, l: '구름', svg: cloud(.92) },
    xSpark: { x: 1, l: '반짝 선', svg: spark('#D9B877') },
    xPill: { x: 1, l: '글자 테', svg: SV('0 0 120 28', '<rect x="1" y="1" width="118" height="26" rx="13" fill="#FFFFFF" fill-opacity=".55" stroke="#F0A9A9" stroke-width="1.2"/>') },
    xDots: { x: 1, l: '꽃잎', svg: SV('0 0 100 60', '<g fill="#FFFFFF"><ellipse cx="14" cy="40" rx="5" ry="2.6" transform="rotate(-30 14 40)"/><ellipse cx="70" cy="12" rx="4" ry="2.2" transform="rotate(20 70 12)"/><circle cx="92" cy="34" r="2"/><circle cx="40" cy="8" r="1.6"/></g><g fill="#F6A8AA"><ellipse cx="52" cy="48" rx="4" ry="2" transform="rotate(40 52 48)"/><circle cx="86" cy="54" r="1.8"/></g>') }
  });
  // 빈티지 테두리 — 바탕에 그려서 어떤 크기에서도 가장자리에 붙어요
  const frame = (c, o) => { const L = (p, z) => 'linear-gradient(' + c + ',' + c + ') ' + p + ' / ' + z + ' no-repeat'; o = o || 3; const i = o + 1.4; return [L('50% ' + o + '%', (100 - o * 2) + '% 1.5px'), L('50% ' + (100 - o) + '%', (100 - o * 2) + '% 1.5px'), L(o + '% 50%', '1.5px ' + (100 - o * 2) + '%'), L((100 - o) + '% 50%', '1.5px ' + (100 - o * 2) + '%'), L('50% ' + i + '%', (100 - i * 2) + '% 1px'), L('50% ' + (100 - i) + '%', (100 - i * 2) + '% 1px'), L(i + '% 50%', '1px ' + (100 - i * 2) + '%'), L((100 - i) + '% 50%', '1px ' + (100 - i * 2) + '%')].join(', '); };
  // g: 무리 (t 글자 · v 사진과 그 둘레 · b 아이콘 줄 · d 가장자리 꾸밈) — 화면 비율이 바뀔 때 같이 움직여요
  const G = (g, L) => Object.assign(L, { _g: g });
  const PKV = (n, x, y, w, o) => G('v', Object.assign({ type: 'img', src: P(n), x, y, w, r: 0, o: 100, frame: 'orig', rad: 0, bw: 0, sh: false, ds: 'soft' }, o || {}));
  const KV = (k, x, y, w, r) => G('v', K(k, x, y, w, r));
  const KD = (k, x, y, w, r) => G('d', K(k, x, y, w, r));
  const EV = (e, x, y, w, r) => G('v', EM(e, x, y, w, r));
  // 글자 세 줄: 작은 영문 · 큰 이름 · 설명 (세로 카드 기준 위치)
  const TX = (y0, lab, title, sub, c1, c2, c3, o) => { o = o || {}; return [
    G('t', T(lab, 50, y0, 2.1, c1, { fw: 600 })),
    G('t', T(title, 50, y0 + 8, o.ts || 6.6, c2, { fw: o.fw || 800 })),
    G('t', T(sub, 50, y0 + 15.4, 2.3, c3, { fw: 500 }))
  ]; };
  S.SLIDES = [
    { n: '모던 화이트', c: { bg: 'linear-gradient(180deg, #F3F2F0 0%, #ECEAE6 83%, #FFFFFF 83%)', layers: [
      KV('xArchW', 50, 56.5, 70), ...TX(9.2, 'SIGNATURE', '바닐라 라떼', '부드러운 바닐라와 진한 에스프레소의 만남', '#7D6B58', '#2B1D14', '#6B5E52'),
      PKV('vanilla_latte_ice', 50, 60.5, 70), KV('xBest1', 17, 51, 15), KV('xBeans', 86, 77, 24), KV('xBeans2', 22, 81.5, 13),
      G('b', K('xBar1', 50, 91.5, 70))] } },
    { n: '네이처 그린', c: { bg: 'linear-gradient(180deg, #EEF4E7 0%, #E2ECD6 86%, #F7FAF2 86%)', layers: [
      KD('xLeafG', 10, 8, 34, 95), KD('xLeafG', 93, 9, 26, 190), KD('xLeafG', 98, 42, 14, 230), KD('xSprig', 14, 49, 20, 0),
      ...TX(15, 'NATURE BLEND', '말차라떼', '진한 말차의 향긋함을 그대로', '#6E7F5E', '#2F5A33', '#4E6247', { ts: 7 }),
      KV('xPlate', 50, 60, 66), PKV('matcha_latte_ice', 50, 59.5, 56), KV('xNew2', 76, 74, 15),
      G('b', K('xBar2', 50, 93, 68))] } },
    { n: '브라운 빈티지', c: { bg: frame('#C9A06B') + ', radial-gradient(60% 40% at 50% 55%, rgba(255,214,160,.20), transparent 70%), linear-gradient(180deg, #5C3B22 0%, #3B2414 100%)', layers: [
      ...TX(10.5, 'PREMIUM COFFEE', '카라멜 마끼아또', '달콤한 카라멜과 깊은 풍미', '#E9D3B0', '#F6E7CF', '#D9C2A0', { ts: 6, fw: 600 }),
      KV('xBoard', 50, 79, 92), KV('xSeal', 73, 58, 22), PKV('caramel_macchiato_ice', 50, 59, 70), KV('xBest3', 79, 70, 15),
      KV('xBeans2', 17, 66, 14), KV('xBeans', 83, 84, 16),
      G('b', K('xBar3', 50, 91.5, 64))] } },
    { n: '미니멀 블랙', c: { bg: 'radial-gradient(55% 30% at 50% 64%, rgba(255,255,255,.10), transparent 70%), linear-gradient(180deg, #161616 0%, #050505 100%)', layers: [
      ...TX(10.5, 'DAILY SPECIAL', '아메리카노', '매일 마셔도 질리지 않는 깔끔한 커피', '#CFCFCF', '#FFFFFF', '#D6D6D6', { ts: 6.8 }),
      KV('xArchL', 50, 60, 64), PKV('americano_ice', 50, 61, 68), KV('xBest4', 78, 65, 15),
      G('b', K('xBar4', 50, 91.5, 64))] } },
    { n: '파스텔 핑크', c: { bg: 'radial-gradient(64% 16% at 50% 17%, rgba(255,246,246,.75) 0 50%, transparent 72%), linear-gradient(180deg, #FCE4E4 0%, #F8D4D5 100%)', layers: [
      KD('xDots', 84, 12, 22), KV('xArchP', 50, 67, 80), G('t', K('xPill', 50, 9.5, 22)),
      ...TX(9.5, 'HOT & ICE', '딸기 라떼', '상큼 달콤한 딸기의 부드러운 라떼', '#E07A7A', '#3A2326', '#6E5052'),
      PKV('strawberry_latte_ice', 50, 63, 70), KV('xNew5', 77, 40, 14),
      EV('🍓', 12, 79, 22, -15), EV('🍓', 89, 80, 18, 12), EV('🍓', 93, 54, 6, 20),
      G('b', K('xBar5', 50, 92.5, 68))] } },
    { n: '시크 네이비', c: { bg: 'radial-gradient(38% 22% at 8% 12%, rgba(255,255,255,.05) 0 60%, transparent 61%), linear-gradient(180deg, #1F2B4C 0%, #131B33 100%)', layers: [
      ...TX(10.5, 'PREMIUM QUALITY', '돌체 라떼', '연유의 달콤함이 가득', '#D9B877', '#FFFFFF', '#C6CCDA', { fw: 600 }),
      KV('xSpark', 82, 34, 9, 0), KV('xSpark', 17, 57, 7, 0), KV('xPed', 50, 81, 64),
      PKV('condensed_milk_latte_ice', 50, 59, 62), KV('xBest6', 81, 69, 15),
      G('b', K('xBar6', 50, 92, 64))] } },
    { n: '스카이 블루', c: { bg: 'linear-gradient(180deg, #CDE5F7 0%, #E7F2FB 100%)', layers: [
      KV('xArchS', 50, 46, 76), KD('xCloud', 14, 87, 44), KD('xCloud', 88, 89, 40), KD('xCloud', 10, 64, 26),
      ...TX(13.5, 'REFRESHING', '블루 레몬 에이드', '상큼한 레몬과 블루의 청량함', '#5A9BD0', '#2F6DB0', '#4B79A8', { ts: 6, fw: 700 }),
      PKV('blue_lemon_ade', 50, 62, 66), KV('xNew7', 78, 40, 14),
      G('b', K('xBar7', 50, 91.5, 70))] } },
    { n: '일러스트 베이지', c: { bg: 'radial-gradient(80% 20% at 50% 100%, #EADBC4 0 60%, transparent 62%), linear-gradient(180deg, #F7EFE4 0%, #F1E6D5 100%)', layers: [
      KD('xLeafB', 11, 9, 26, 95), KD('xLeafB', 92, 8, 16, 200), KD('xLeafB', 93, 39, 16, 230), KD('xLeafB', 7, 53, 14, 80),
      ...TX(10, 'SPECIAL DRINK', '초코 쿠키 프라페', '진한 초코와 바삭한 쿠키의 조화', '#9A7A5A', '#3B2516', '#6E5440', { ts: 6.2 }),
      PKV('cookies_and_cream_frappe', 50, 61, 70), KV('xBest8', 80, 42, 14),
      EV('🍪', 15, 81, 16, -10), EV('🍪', 86, 83, 15, 12),
      G('b', K('xBar8', 50, 92, 66))] } }
  ];
  // ar: 슬라이드 가로:세로 — 견본은 세로 카드(약 0.63) 기준
  //  · 세로 화면: 그대로 · 정사각: 가운데로 모아 좌우만 좁혀요 · 가로 화면: 왼쪽 글자 · 오른쪽 사진으로 나눠요
  S.fromSlide = function (i, ar) {
    const sm = S.SLIDES[i] && S.SLIDES[i].c; if (!sm) return null;
    ar = ar || 16 / 9;
    const P0 = 0.63, f = Math.min(1, P0 / ar), r1 = (v) => Math.round(v * 10) / 10;
    const layers = sm.layers.map((L0) => {
      const L = Object.assign({}, L0, { id: uid() }), g = L._g; delete L._g;
      if (ar < 0.85) return L;
      if (L.type !== 'text') L.w = r1(L.w * f);
      if (ar < 1.3) { L.x = r1(50 + (L.x - 50) * f); return L; }
      // 가로 화면
      // 가로 화면은 세로가 낮아서 글자 · 사진을 조금 더 키워요
      if (g === 't') { L.x = 30; L.y = r1(26 + (L.y - 9) * 1.7); L.s = r1(L.s * 1.55); }
      else if (g === 'b') { L.x = 30; L.y = 82; L.w = r1(L.w * 1.5); }
      else if (g === 'd') { L.x = r1(L.x < 50 ? L.x * f : 100 - (100 - L.x) * f); }
      else { L.w = r1(L.w * 1.2); L.x = r1(70 + (L.x - 50) * f * 1.2); L.y = r1(50 + (L.y - 58) * 1.15); }
      return L;
    });
    return { mode: 'make', bg: sm.bg, bgImg: '', layers };
  };
  // 꾸미기 창 — slide 는 슬라이드 한 장 ({src|bannerId|banner, bg, deco}) · ar 은 화면 비율 · 넣으면 true
  // so (선택): { title, sub, ok: 버튼 글자, sizes: [{ v: 비율, l: 이름 }] } — 관리자 배너 만들기에서 크기를 고를 때 써요 (고른 비율은 slide.ar)
  S.studio = async function (slide, ar, so) {
    so = so || {};
    const src0 = slide && (slide.src || slide.bannerId || slide.banner) ? await KX.banner.resolve(slide) : '';
    const c = { mode: 'make', bg: slide.bg || (src0 ? '#222222' : '#F8EFE7'), bgImg: src0, layers: KX.clone(((slide.deco || {}).layers) || []) };
    let sel = null;
    return new Promise((res) => {
      const body = h('<div class="sbs"><div class="sbs-top"><div class="sbs-stage"></div></div><div class="sbs-opt"><div class="sbs-bg"><div class="ef sbs-bbf"><div class="ef-l"><span>바탕 사진</span></div><div class="ef-c sbs-bb"><button type="button" class="kb soft" data-a="ph">' + KX.ic('image') + '바탕 사진 고르기</button><button type="button" class="kb ghost" data-a="nph">바탕 사진 빼기</button></div></div></div><div class="sbs-p"></div></div></div>');
      const stage = $('.sbs-stage', body);
      stage.style.aspectRatio = String(ar || 16 / 9);
      // 무대 최대 높이 — 아래 옵션을 밀면서도 사진이 늘 보이게 창 위쪽 절반 남짓만 써요
      const SH = so.stageH || 640;
      stage.style.width = 'min(100%, ' + Math.round(SH * (ar || 16 / 9)) + 'px)'; // 세로로 긴 화면도 창 안에 다 보이게
      let panel = null;
      const o = {
        sel: () => sel,
        select: (id) => { sel = id; if (panel) panel.paint(); },
        save: () => { if (panel) panel.paintSel(); },
        refresh: () => draw(),
        redraw: () => draw(),
        reopen: () => { draw(); paintBg(); if (panel) panel.paint(); },
        pick: async (po) => { const r = await KX.editor.pickSource(false, po); return r && r[0] ? KX.banner.resolve(r[0]) : null; },
        ai: (x) => KX.editor.aiStudio(x),
        cut: (x) => KX.editor.makeCut(x),
        samples: S.SLIDES, fromSample: (i) => S.fromSlide(i, ar), sar: ar
      };
      // 크기 고르기 (관리자 배너) — 바꾸면 무대 비율 · 견본 배치가 같이 바뀌어요
      if (so.sizes) {
        const sz = h('<div class="sbs-sz"><span>크기</span></div>');
        sz.appendChild(ui.seg(so.sizes, ar, (v) => {
          ar = v; o.sar = v;
          stage.style.aspectRatio = String(ar); stage.style.width = 'min(100%, ' + Math.round(SH * ar) + 'px)';
          draw(); if (panel) { panel.el.remove(); panel = S.panel(c, o); $('.sbs-p', body).appendChild(panel.el); }
        }));
        $('.sbs-top', body).insertBefore(sz, stage);
      }
      function draw() {
        stage.innerHTML = S.html(Object.assign({}, c, { h: 10, rad: 18 }), 'sbs-box', null);
        const box = stage.firstChild; box.style.height = '100%';
        S.attach(box, c, o);
      }
      // 바탕색 (사진을 빼면 이 색이 보여요)
      const bgWrap = $('.sbs-bg', body);
      let bgField = null;
      function paintBg() {
        if (bgField) bgField.remove();
        bgField = KX.editor.field({ type: 'colors', l: '바탕색', items: [{ k: 'bg', l: '바탕색' }] }, c, () => draw());
        bgWrap.insertBefore(bgField, bgWrap.firstChild);
        $('[data-a=nph]', body).style.display = c.bgImg ? '' : 'none';
      }
      $('[data-a=ph]', body).onclick = async () => { const x = await o.pick(); if (x) { c.bgImg = x; draw(); paintBg(); } };
      $('[data-a=nph]', body).onclick = () => { c.bgImg = ''; draw(); paintBg(); };
      const sh = ui.sheet({ title: so.title || '사진 꾸미기', sub: so.sub || '바탕 사진 위에 글자 · 사진 · 스티커를 올려요 · 끌어서 옮기고 모서리 ●로 크기를 바꿔요', mode: 'center', cls: 'sb-studio', lock: true, body,
        foot: '<button class="kb ghost lg" data-a="no">취소</button><button class="kb pri lg" data-a="ok">' + KX.ic('check') + (so.ok || '이대로 넣기') + '</button>', onClose: (v) => res(v === true) });
      panel = S.panel(c, o);
      $('.sbs-p', body).appendChild(panel.el);
      draw(); paintBg();
      $('[data-a=no]', sh.foot).onclick = () => sh.close(false);
      $('[data-a=ok]', sh.foot).onclick = () => {
        slide.deco = { layers: c.layers };
        slide.bg = c.bg; slide.ar = ar;
        if (c.bgImg !== src0) { delete slide.bannerId; delete slide.banner; if (c.bgImg) slide.src = c.bgImg; else delete slide.src; }
        sh.close(true);
      };
    });
  };
})();
