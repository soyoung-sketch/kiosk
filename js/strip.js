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
  S.STK = STK;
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
    const tw = o.tw || 34; // 제목 끝(밑줄 · 강조 선 자리)
    return { n, c: { h: 300, bg: creamBg(o.a, o.b), layers: [
      K('dash3', 6 + tw + 1, 17, 4.2, 8),
      TL(title, 6, 36, 23, '#4A2616'),
      K('swoosh', 6 + tw * 0.72, 53, tw * 0.55),
      TL(sub, 6.2, 66, 9, '#5C3B28', { fw: 600 }),
      K(bt, 6 + (bt === 'btnMenu' ? 8.6 : 10.6), 86, bt === 'btnMenu' ? 17.2 : 21.2),
      PS(imgs[0], 55, 55, 22), PS(imgs[1], 70, 59, 22), PS(imgs[2], 85, 55, 22),
      K(badge, 93.5, 20, 8.2, 8)
    ] } };
  };
  // 색이 큰 이벤트 띠: 메뉴 사진 뒤에 크림색 둥근 판
  // r: 배너 폭 대비 반지름(%) — 1000×300 띠에서 동그랗게 보이도록 세로는 3.3배
  const plate = (x, y, r, k) => 'radial-gradient(' + r * (k || 1) + '% ' + (r * 3.3).toFixed(1) + '% at ' + x + '% ' + y + '%, ' + CREAM + ' 0 96%, transparent 100%)';
  S.SAMPLES = [
    cream('시그니처 커피', '시그니처 커피', '매일 가장 많이 찾는 베스트 커피', 'btnOrder', 'cbBest', ['americano_ice', 'cafe_latte_ice', 'einspanner_ice']),
    cream('시원한 에이드', '시원한 에이드', '톡 쏘는 상큼함으로 기분 전환', 'btnOrder', 'cbFresh', ['lemon_ade', 'grapefruit_ade', 'green_grape_ade']),
    cream('과일 스무디', '과일 스무디', '진하고 시원한 과일 한 잔', 'btnOrder', 'cbBest', ['strawberry_smoothie', 'mango_smoothie', 'blueberry_smoothie'], { tw: 30 }),
    cream('달콤한 디저트', '달콤한 디저트', '커피와 함께 즐기는 인기 디저트', 'btnMenu', 'cbNew', ['strawberry_shortcake', 'cheesecake', 'chocolate_chip_cookie'], { a: '#F3CFCB', b: '#F7DCD6' }),
    cream('인기 브런치', '인기 브런치', '든든하게 즐기는 카페 브런치', 'btnMenu', 'cbHot', ['chicken_club_sandwich', 'eggs_benedict', 'berry_french_toast'], { tw: 30 }),
    cream('모닝 세트', '모닝 세트', '커피와 브레드로 가볍고 맛있게', 'btnSet', 'cbSet', ['americano_hot', 'croissant', 'ham_cheese_sandwich'], { tw: 27 }),
    cream('티 & 논커피', '티 & 논커피', '부드럽고 향긋한 인기 음료', 'btnMenu', 'cbRec', ['matcha_latte_ice', 'chocolate_latte_ice', 'chamomile_hot'], { a: '#DCE5CC', b: '#EAEBD6' }),
    cream('콜드브루 추천', '콜드브루 추천', '깊고 깔끔한 풍미를 시원하게', 'btnOrder', 'cbPrem', ['cold_brew_ice', 'cold_brew_latte_ice', 'einspanner_ice']),
    { n: '1+1 이벤트', c: { h: 300, bg: plate(81, 54, 15, 1.35) + ', linear-gradient(100deg, #E3262B 0%, #F0433A 100%)', layers: [
      K('dash3Y', 6, 18, 6, -20),
      POP('1+1', 9, 52, 52, '#FFE23A', '#B8121A', { al: 'l', r: -4 }),
      POP('이벤트', 37, 52, 34, '#FFFFFF', '#B8121A', { al: 'l', r: -4 }),
      PS('americano_ice', 75, 56, 20), PS('cafe_latte_ice', 87, 50, 20),
      K('spark', 66, 22, 5)
    ] } },
    { n: '겨울 시즌', c: { h: 300, bg: plate(78, 54, 13, 1.25) + ', radial-gradient(60% 40% at 30% 112%, #FFFFFF 0 70%, transparent 72%), linear-gradient(180deg, #1D3F9E 0%, #2C59C8 100%)', layers: [
      EM('❄️', 6, 22, 6, -10), EM('❄️', 58, 16, 4.5, 15), EM('❄️', 95, 16, 4, 0),
      POP('겨울', 44, 48, 38, '#FFFFFF', '#14306F', { al: 'r', r: -3 }),
      POP('시즌', 45, 46, 38, '#FFE23A', '#14306F', { al: 'l', r: -3 }),
      K('swooshW', 33, 74, 34, -3),
      PS('cafe_mocha_hot', 72, 54, 18), PS('yuzu_tea_hot', 84, 54, 18),
      K('snowman', 95, 70, 7, 6)
    ] } },
    { n: '생일 축하', c: { h: 300, bg: plate(14, 54, 13) + ', linear-gradient(120deg, #FFD53A 0%, #FFE680 100%)', layers: [
      PS('strawberry_shortcake', 14, 56, 18),
      POP('생일', 50, 50, 38, '#1E2A78', '#FFFFFF', { al: 'r', r: -3 }),
      POP('축하', 51, 48, 38, '#F0287A', '#FFFFFF', { al: 'l', r: -3 }),
      T('생일 고객님께 케이크 한 조각 선물!', 51, 84, 9, '#3A2A00', { fw: 800 }),
      EM('🎁', 88, 58, 13, 8), EM('🎉', 75, 22, 8, -10), EM('🎈', 95, 18, 6, 10), K('dash3', 30, 18, 4.5, -30)
    ] } },
    { n: '스탬프 적립', c: { h: 300, bg: plate(89, 50, 12) + ', radial-gradient(90% 60% at 50% 120%, #FFE680 0 60%, transparent 62%), #FFD23A', layers: [
      K('stamp', 11, 46, 13, -14),
      POP('스탬프', 46, 44, 34, '#4A2616', '#FFFFFF', { al: 'r' }),
      POP('적립', 47, 44, 34, '#E0352B', '#FFFFFF', { al: 'l' }),
      T('10개 모으면 음료 한 잔 무료', 45, 78, 9.5, '#4A2616', { fw: 800 }),
      K('card', 74, 64, 16, -6), PS('americano_ice', 89, 50, 17), K('dash3', 26, 16, 4.5, -30)
    ] } },
    { n: '할인 쿠폰', c: { h: 300, bg: plate(16, 56, 13, 1.2) + ', linear-gradient(160deg, #E3262B 0%, #E3262B 70%, #FFD23A 70.5%, #FFD23A 100%)', layers: [
      PS('americano_ice', 11, 50, 17), PS('cafe_latte_hot', 22, 66, 15),
      K('ticket', 60, 50, 56, -2),
      T('할인쿠폰', 51, 46, 34, '#C4121B', { r: -2, fw: 900 }),
      T('지금 바로 받기!', 51, 76, 9, '#4A2616', { r: -2, fw: 800 }),
      K('dash3Y', 34, 16, 5, -30)
    ] } },
    { n: '해피아워', c: { h: 300, bg: plate(13, 58, 12) + ', ' + plate(87, 58, 12) + ', linear-gradient(100deg, #E3262B 0%, #E3262B 62%, #FFD23A 62.4%, #FFD23A 66%, #E3262B 66.4%)', layers: [
      PS('americano_ice', 13, 60, 17),
      K('alarm', 50, 22, 10, -6),
      POP('해피아워', 50, 58, 34, '#FFE23A', '#5A0A0E', { r: -4 }),
      T('매일 오후 2시 ~ 4시 · 전 음료 500원 할인', 50, 86, 8.5, '#FFFFFF', { fw: 800 }),
      PS('cappuccino_hot', 87, 58, 17), K('dash3Y', 34, 22, 5, -30)
    ] } },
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
    const out = Object.assign({}, keep || {}, { mode: 'make', h: sm.h || 220, rad: 28, bgImg: '', bg: sm.bg, layers: sm.layers.map((L) => Object.assign({}, L, { id: uid() })) });
    return out;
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
  // 사진 테두리: orig 원래 비율 · sq 정사각 · circle 원형 + 모서리 둥글기 · 테두리 선
  function imgStyle(L) {
    const fr = L.frame || 'orig';
    let st = fr === 'orig' ? '' : 'aspect-ratio:1;object-fit:cover;height:auto;';
    st += 'border-radius:' + (fr === 'circle' ? '50%' : (L.rad || 0) + '%') + ';';
    if (L.bw) st += 'border:' + L.bw + 'px solid ' + col(L.bc, '#fff') + ';';
    if (L.sh) st += 'box-shadow:0 10px 26px rgba(0,0,0,.28);';
    // 모양 그림자: 누끼 사진은 모양 그대로 그림자가 져요 (배너 높이 기준이라 크기가 바뀌어도 같은 느낌)
    // dsz 크기(배) · dso 진하기(%) — 그림자가 얼마나 퍼지고 진한지 따로 조절해요
    const k = L.dsz == null ? 1 : Number(L.dsz), a = (L.dso == null ? 100 : Number(L.dso)) / 100;
    // dsa 방향(°) — 0 은 바로 아래, 오른쪽으로 돌리면 그림자가 오른쪽 아래로 져요
    const ang = (Number(L.dsa) || 0) * Math.PI / 180, R2 = (v) => Math.round(v * 100) / 100;
    const D = (y, b, c, al) => 'drop-shadow(' + R2(Math.sin(ang) * y * k) + 'cqh ' + R2(Math.cos(ang) * y * k) + 'cqh ' + Math.round(b * k * 100) / 100 + 'cqh rgba(' + c + ',' + Math.round(Math.min(1, al * a) * 100) / 100 + '))';
    const DS = { soft: D(1.8, 2.4, '60,30,10', 0.32), deep: D(0.8, 0.9, '40,20,5', 0.22) + ' ' + D(3, 3.4, '40,20,5', 0.32) };
    if (DS[L.ds]) st += 'filter:' + DS[L.ds] + ';';
    // 가장자리를 흐리게 — 메뉴 사진의 바탕이 배너 바탕에 스며들어요
    if (L.soft) st += '-webkit-mask-image:radial-gradient(closest-side,#000 78%,transparent 100%);mask-image:radial-gradient(closest-side,#000 78%,transparent 100%);';
    return st;
  }
  // 바닥 그림자: 사진 아래 바닥에 깔리는 타원 그림자 (gs 진하기 · gsw 폭 % · gsy 위아래 %)
  function gsHtml(L) {
    const A0 = { soft: 0.26, deep: 0.48 }[L.gs]; if (!A0) return '';
    // gsh 두께(폭 대비 %) · gso 진하기(%)
    const A = Math.min(1, A0 * (L.gso == null ? 100 : L.gso) / 100), th = L.gsh == null ? 20 : L.gsh;
    const w = L.gsw == null ? 80 : L.gsw, y = L.gsy == null ? 3 : L.gsy;
    const c = (a) => 'rgba(40,20,5,' + Math.round(a * 100) / 100 + ')';
    return '<i class="sb-gs" style="width:' + w + '%;aspect-ratio:100/' + th + ';transform:translate(-50%,50%) rotate(' + (Number(L.gsr) || 0) + 'deg);bottom:' + y + '%;background:radial-gradient(closest-side,' + c(A) + ',' + c(A * 0.45) + ' 55%,transparent)"></i>';
  }
  function layerHtml(L) {
    let inner = '';
    if (L.type === 'text') inner = '<span class="sb-t" style="' + tstyle(L) + '">' + esc(L.text || '') + '</span>';
    else if (L.type === 'img') inner = gsHtml(L) + '<img src="' + esc(L.src || '') + '" alt="" draggable="false" style="' + imgStyle(L) + '">';
    else inner = L.e ? emoSvg(L.e) : (STK[L.k] || STK.star).svg;
    // go: 버튼 링크 ('item:메뉴id' · 'cat:카테고리id') — 손님 화면에서 누르면 이동해요
    const go = L.go && !L.bgl ? ' sb-go" data-go="' + esc(L.go) : '';
    return '<div class="sb-l sbt-' + L.type + (L.bgl ? ' bgl' : '') + go + '" data-id="' + L.id + '" style="' + lstyle(L) + '">' + inner + '</div>';
  }
  // 바탕 사진은 배너 밖으로 나간 부분이 잘려 보이도록 따로 한 번 더 그려요
  function bgLayersHtml(c) {
    const B = (c.layers || []).filter((L) => L.bgl && L.type === 'img');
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
  S.attach = function (box, c, o) {
    if (!box || c.mode === 'img') return;
    box.classList.add('sb-ed');
    const lay = $('.sb-c', box);
    box.querySelectorAll('.sb-l').forEach((n) => {
      n.insertAdjacentHTML('beforeend', '<i class="sb-h sb-rs" title="크기"></i><i class="sb-h sb-rt" title="각도"></i><i class="sb-h sb-x" title="빼기">' + KX.ic('x') + '</i>');
      n.classList.toggle('sel', n.dataset.id === o.sel());
    });
    let lastTap = { id: '', t: 0 };
    lay.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.sb-ie')) return; // 고치는 중인 글칸은 그대로
      // 빈 곳을 누르면 바탕 사진을 잡아요 (바탕 사진이 있을 때)
      const n = e.target.closest('.sb-l') || lay.querySelector('.sb-l.bgl'); if (!n) return;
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
    lay.addEventListener('click', (e) => { if (!e.target.closest('.sb-l') && !lay.querySelector('.bgl') && o.sel()) { o.select(null); box.querySelectorAll('.sb-l.sel').forEach((x) => x.classList.remove('sel')); } });
  };

  /* ── 편집창 아래 '꾸미기' 칸 ─────────────────────────────
     o: { sel(), select(id), refresh() 배너 다시 그리기, pick() 사진 고르기 → src } */
  S.panel = function (c, o) {
    const el = h('<div class="sb-p"><div class="sb-hd"><b>꾸미기</b><small>배너 위의 것을 끌어서 옮기고, 모서리 ●로 크기 · 위 ●로 각도를 바꿔요</small></div>' +
      '<div class="sb-add"><button type="button" class="kb soft" data-a="t">' + KX.ic('edit') + '글자 넣기</button><button type="button" class="kb soft" data-a="i">' + KX.ic('image') + '사진 넣기</button><button type="button" class="kb soft" data-a="b">' + KX.ic('image') + '바탕 사진</button><button type="button" class="kb soft" data-a="s">' + KX.ic('spark') + '스티커</button></div>' +
      '<div class="sb-stk"></div><div class="sb-ls"></div><div class="sb-sel"></div></div>');
    // 견본으로 시작 — 눌러서 바꾸고, 그 위에서 고쳐 써요
    const SM = o.samples || S.SAMPLES, FROM = o.fromSample || S.fromSample;
    const smp = h('<div class="sb-smp' + (o.samples ? ' sb-smp-w' : '') + (o.sar && o.sar < 1.2 ? ' sb-smp-t' : '') + '" style="--sar:' + (o.sar || 1.78) + '"><p class="sb-sh">견본으로 시작 <small>눌러서 바로 바꾸고, 글자 · 스티커를 고쳐 써요</small></p><div class="sb-sg"></div></div>');
    SM.forEach((sm, i) => {
      const b = h('<button type="button" class="sb-sp">' + S.html(Object.assign({}, FROM(i), { h: 64, rad: 10 }), '', null) + '<span></span></button>');
      $('span', b).textContent = sm.n;
      if (!o.samples) $('.mw-sb', b).style.aspectRatio = (1000 / (FROM(i).h || 220)).toFixed(2);
      b.onclick = async () => {
        if (((c.layers || []).length || (o.samples && c.bgImg)) && !(await ui.ask({ title: '견본으로 바꿀까요?', msg: '“' + sm.n + '” 견본으로 바뀌어요. 지금 꾸민 ' + (o.samples ? '사진 · ' : '') + '글자 · 스티커는 없어져요.', ok: '바꾸기', cancel: '취소' }))) return;
        const n = FROM(i); Object.keys(n).forEach((k) => { c[k] = n[k]; });
        o.select(null); o.reopen ? o.reopen() : (o.refresh(), paint());
      };
      $('.sb-sg', smp).appendChild(b);
    });
    $('.sb-hd', el).after(smp);
    const stk = $('.sb-stk', el), ls = $('.sb-ls', el), selBox = $('.sb-sel', el);
    c.layers = c.layers || [];
    const add = (L) => { L.id = uid(); L.o = 100; L.r = L.r || 0; c.layers.push(L); o.select(L.id); o.refresh(); paint(); };
    stk.appendChild(h('<p class="sb-sh">글자 배지</p>'));
    Object.keys(STK).forEach((k) => {
      const b = h('<button type="button" title="' + STK[k].l + '">' + STK[k].svg + '</button>');
      b.onclick = () => add({ type: 'stk', k, x: 50 + (Math.random() * 30 - 15), y: 50, w: 14 });
      stk.appendChild(b);
    });
    stk.appendChild(h('<p class="sb-sh">그림</p>'));
    S.EMO.forEach((e) => {
      const b = h('<button type="button" class="emo"></button>'); b.textContent = e;
      b.onclick = () => add({ type: 'stk', e, x: 50 + (Math.random() * 30 - 15), y: 50, w: 9 });
      stk.appendChild(b);
    });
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
    function paint() {
      el.style.display = c.mode === 'img' ? 'none' : '';
      ls.innerHTML = '';
      if (!c.layers.length) ls.innerHTML = '<p class="sb-none">아직 올린 게 없어요 · 위 버튼으로 글자 · 사진 · 스티커를 넣어요</p>';
      // 위에 보이는 것(나중에 넣은 것)이 목록 위로
      c.layers.slice().reverse().forEach((L) => {
        const i = c.layers.indexOf(L);
        const thumb = L.type === 'text' ? '<i class="sb-tx">가</i>' : L.type === 'img' ? '<i style="background-image:url(&quot;' + esc(L.src) + '&quot;)"></i>' : '<i>' + (L.e ? emoSvg(L.e) : (STK[L.k] || STK.star).svg) + '</i>';
        const r = h('<div class="sb-li' + (L.id === o.sel() ? ' on' : '') + '">' + thumb + '<span></span>' +
          '<button type="button" class="ib" data-a="up" title="앞으로">' + KX.ic('up') + '</button><button type="button" class="ib" data-a="dn" title="뒤로">' + KX.ic('down') + '</button>' +
          '<button type="button" class="ib" data-a="cp" title="복사">' + KX.ic('layers') + '</button><button type="button" class="ib danger" data-a="rm" title="지우기">' + KX.ic('trash') + '</button></div>');
        $('span', r).textContent = NAME(L);
        r.onclick = (e) => { if (e.target.closest('button')) return; o.select(L.id); o.refresh(); paint(); };
        const swap = (j) => { if (j < 0 || j >= c.layers.length) return; c.layers.splice(i, 1); c.layers.splice(j, 0, L); o.refresh(); paint(); };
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
    function paintSel() {
      selBox.innerHTML = '';
      const L = c.layers.find((l) => l.id === o.sel()); if (!L) return;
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
          const b = h('<div class="ef full"><div class="ef-l"><span>사진</span></div><div class="ef-c sb-ib"><button type="button" class="kb soft sm" data-a="ch">' + KX.ic('image') + '다른 사진</button><button type="button" class="kb soft sm" data-a="cut">' + KX.ic('spark') + '누끼 따기</button><button type="button" class="kb soft sm" data-a="ai">' + KX.ic('edit') + 'AI 이미지 편집</button></div></div>');
          $('[data-a=ch]', b).onclick = async () => { const src = await o.pick({ cut: true }); if (src) { L.src = src; if (KX.editor.isCut(src)) Object.assign(L, { frame: 'orig', rad: 0, bw: 0, sh: false, ds: L.ds || 'soft' }); o.refresh(); paint(); } };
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
          F.push({ full: true, k: 'frame', type: 'seg', l: '사진 모양', opts: [{ v: 'orig', l: '원래 비율' }, { v: 'sq', l: '정사각' }, { v: 'circle', l: '원형' }] });
          // 두 칸씩 나란히: 테두리 두께 | 테두리 색
          F.push({ k: 'bw', type: 'range', l: '테두리 두께', min: 0, max: 20, step: 1, unit: 'px' });
          F.push({ type: 'colors', l: '테두리 색', items: [{ k: 'bc', l: '테두리 색' }] });
        }
        F.push({ k: 'w', type: 'range', l: '크기 (배너 폭 대비)', min: 2, max: L.bgl ? 400 : 150, step: 1, unit: '%' });
      }
      // 크기 | 각도 · 가로 | 세로 · 투명도 | 그림자 · (모서리 둥글기) — 숨는 칸은 맨 끝이라 줄이 밀리지 않아요
      F.push({ k: 'r', type: 'range', l: '각도', min: -180, max: 180, step: 1, unit: '°' });
      F.push({ k: 'x', type: 'range', l: '가로 위치', min: -10, max: 110, step: 1, unit: '%' });
      F.push({ k: 'y', type: 'range', l: '세로 위치', min: -20, max: 120, step: 1, unit: '%' });
      F.push({ k: 'o', type: 'range', l: '투명도', min: 10, max: 100, step: 5, unit: '%' });
      if (L.type === 'img') {
        if (L.soft === undefined) L.soft = false;
        F.push({ k: 'soft', type: 'seg', l: '가장자리', opts: [{ v: false, l: '그대로' }, { v: true, l: '흐리게' }] });
        F.push({ k: 'rad', type: 'range', l: '모서리 둥글기', min: 0, max: 50, step: 1, unit: '%', when: (p) => p.frame !== 'circle' });
        // 그림자 · 바닥 그림자 — 이름 오른쪽 '자세히' 를 누르면 크기 · 진하기 · 각도 칸이 바로 아래에 펼쳐져요
        if (L.dsz == null) L.dsz = 1; if (L.dso == null) L.dso = 100; if (L.dsa == null) L.dsa = 0;
        if (L.gsw == null) L.gsw = 80; if (L.gsh == null) L.gsh = 20; if (L.gsy == null) L.gsy = 3; if (L.gso == null) L.gso = 100; if (L.gsr == null) L.gsr = 0;
        const SH = [{ v: '', l: '없음' }, { v: 'soft', l: '은은하게' }, { v: 'deep', l: '진하게' }];
        const dOn = (k) => (p) => !!p[k] && !!det[k];
        F.push({ full: true, k: 'ds', type: 'seg', l: '그림자', opts: SH, det: 'ds' });
        F.push({ k: 'dsz', type: 'range', l: '크기', min: 0.2, max: 3, step: 0.05, when: dOn('ds'), sub: 1 });
        F.push({ k: 'dso', type: 'range', l: '진하기', min: 10, max: 300, step: 5, unit: '%', when: dOn('ds'), sub: 1 });
        F.push({ k: 'dsa', type: 'range', l: '방향 (0° = 바로 아래)', min: -180, max: 180, step: 1, unit: '°', when: dOn('ds'), sub: 1 });
        F.push({ full: true, k: 'gs', type: 'seg', l: '바닥 그림자', opts: SH, det: 'gs' });
        F.push({ k: 'gsw', type: 'range', l: '폭', min: 20, max: 160, step: 1, unit: '%', when: dOn('gs'), sub: 1 });
        F.push({ k: 'gsh', type: 'range', l: '두께', min: 5, max: 60, step: 1, unit: '%', when: dOn('gs'), sub: 1 });
        F.push({ k: 'gsy', type: 'range', l: '위아래 위치', min: -20, max: 40, step: 1, unit: '%', when: dOn('gs'), sub: 1 });
        F.push({ k: 'gso', type: 'range', l: '진하기', min: 10, max: 250, step: 5, unit: '%', when: dOn('gs'), sub: 1 });
        F.push({ k: 'gsr', type: 'range', l: '기울기', min: -90, max: 90, step: 1, unit: '°', when: dOn('gs'), sub: 1 });
      }
      F.forEach((f) => {
        const e = KX.editor.field(f, L, () => { if (f.k === 'fx' || f.k === 'frame' || f.k === 'sh' || f.k === 'al' || f.k === 'soft' || f.k === 'gs' || f.k === 'ds') { o.refresh(); paintSel(); } else if (/^(gsw|gsh|gsy|gso|gsr|dsz|dso|dsa)$/.test(f.k)) o.refresh(); else ch(); });
        if (f.full) e.classList.add('full'); if (f.sub) e.classList.add('sb-det');
        if (f.when && !f.when(L)) e.style.display = 'none';
        // 자세히 버튼 — 그림자를 켰을 때만 보여요 (펼침 상태는 저장하지 않아요)
        if (f.det && L[f.k]) {
          const fb = h('<button type="button" class="ef-fold sb-dbtn' + (det[f.det] ? ' on' : '') + '"><span>자세히</span>' + KX.ic('down') + '</button>');
          fb.onclick = () => { det[f.det] = !det[f.det]; paintSel(); };
          $('.ef-l', e).appendChild(fb);
        }
        selBox.appendChild(e);
      });
      // 버튼 링크: 메뉴 하나 · 카테고리 — 버튼 스티커뿐 아니라 글자 · 사진에도 걸 수 있어요
      if (!L.bgl) selBox.appendChild(linkRow(L));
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
  S.SLIDES = [
    { n: '시그니처 커피', c: { bg: '#F8EFE7', layers: [T('SIGNATURE', 30, 26, 6, '#A0703C', { fw: 800 }), T('아메리카노', 30, 42, 15, '#2A1A10'), T('고소하고 깔끔한 기본 커피', 30, 57, 5.5, '#6B5443', { fw: 600 }), T('4,000원', 30, 72, 9, '#2A1A10'), PK('americano_ice', 72, 52, 44), K('best', 88, 22, 11, 12)] } },
    { n: '신메뉴 출시', c: { bg: 'linear-gradient(135deg, #1F3B2C 0%, #4C7A57 100%)', layers: [K('newm', 22, 22, 18, -6), T('말차라떼', 30, 44, 15, '#FFFFFF', { fx: 'shadow' }), T('진한 말차를 곱게 풀어낸 봄 한정 음료', 30, 60, 5, '#D9F2DF', { fw: 600 }), CI('matcha_latte_ice', 73, 52, 40), EM('✨', 54, 24, 7), EM('🍃', 90, 82, 7, 20)] } },
    { n: '커피 + 디저트', c: { bg: '#2B1D16', layers: [T('오늘의 세트', 28, 26, 6, '#E8C9A6', { fw: 700 }), T('커피 + 디저트', 28, 42, 12, '#FFFFFF'), T('아메리카노 + 티라미수', 28, 58, 5.5, '#E8C9A6', { fw: 600 }), T('9,500원', 28, 74, 10, '#FFD27A'), CI('tiramisu', 66, 58, 30, { bc: '#E8C9A6' }), CI('americano_hot', 86, 36, 22, { bc: '#E8C9A6' }), K('pct', 86, 78, 13, 10)] } },
    { n: '딸기 시즌', c: { bg: 'linear-gradient(135deg, #FFD6E0 0%, #FFF1F4 100%)', layers: [T('딸기 시즌 시작!', 30, 38, 12, '#C2185B'), T('딸기라떼 · 딸기 스무디 · 생크림 케이크', 30, 54, 5, '#7A1F3D', { fw: 700 }), K('lim', 30, 70, 14, -4), CI('strawberry_latte_ice', 68, 50, 32), CI('strawberry_shortcake', 88, 70, 22), EM('🍓', 88, 22, 8, 14), EM('🍓', 52, 84, 6, -12)] } },
    { n: '브런치 타임', c: { bg: 'linear-gradient(135deg, #FFE9B8 0%, #FFF6E2 100%)', layers: [T('BRUNCH TIME', 30, 26, 6, '#B26A00', { fw: 800 }), T('든든한 브런치', 30, 42, 13, '#3B2A10'), T('오전 9시 ~ 오후 2시', 30, 58, 6, '#6B4E16', { fw: 700 }), CI('breakfast_platter', 72, 52, 42), EM('☀️', 92, 18, 8)] } },
    { n: '여름 에이드', c: { bg: 'linear-gradient(160deg, #BFEAFF 0%, #E9FFF4 100%)', layers: [T('시원한 에이드', 50, 22, 12, '#0B4F6C'), T('톡 쏘는 탄산으로 더위 끝!', 50, 36, 5.5, '#1F7A8C', { fw: 700 }), CI('lemon_ade', 24, 68, 24), CI('blue_lemon_ade', 50, 66, 26), CI('grapefruit_ade', 76, 68, 24), EM('🧊', 92, 20, 7, 12)] } },
    { n: '해피아워', c: { bg: 'linear-gradient(120deg, #5B2BD9 0%, #C04BE0 100%)', layers: [K('time', 18, 50, 18, -8), T('해피아워', 54, 30, 13, '#FFFFFF'), T('매일 오후 2시 ~ 4시', 54, 48, 7, '#F3E8FF', { fw: 700 }), T('모든 음료 500원 할인', 54, 66, 9, '#FFE86B'), EM('☕', 88, 80, 10, 8)] } },
    { n: '스탬프 적립', c: { bg: '#E7F7EF', layers: [T('스탬프 10개 모으면', 50, 30, 8, '#2E7A57', { fw: 800 }), T('음료 한 잔 무료', 50, 48, 14, '#0F4D33'), T('주문할 때 전화번호만 누르면 쌓여요', 50, 66, 5, '#2E7A57', { fw: 700 }), K('thumb', 14, 70, 13, -8), K('free', 86, 26, 14, 10)] } }
  ];
  // ar: 슬라이드 가로:세로 — 견본은 가로 화면(16:9) 기준이라, 세로로 긴 화면이면 위에 글자 · 아래에 사진으로 다시 놓아요
  S.fromSlide = function (i, ar) {
    const sm = S.SLIDES[i] && S.SLIDES[i].c; if (!sm) return null;
    ar = ar || 16 / 9;
    const nImg = sm.layers.filter((L) => L.type === 'img').length;
    const layers = sm.layers.map((L0) => {
      const L = Object.assign({}, L0, { id: uid() });
      if (ar >= 1.2) return L;
      const r1 = Math.round, k = ar / (16 / 9);
      // 세로 화면은 맨 위는 로고 · 아래쪽은 주문 버튼 · 추천 메뉴가 가리기 쉬워서 가운데 위쪽(12~58%)에 모아요
      if (L.type === 'text') { L.x = 50; L.y = Math.round((8 + L.y * 0.36) * 10) / 10; L.s = Math.round(L.s * k * 10) / 10; }
      else if (L.type === 'img') { L.x = nImg === 1 ? 50 : r1(Math.max(14, Math.min(86, 50 + (L.x - 60) * 1.1))); L.y = r1(51 + (L.y - 52) * 0.2); L.w = r1(Math.min(40, L.w * 0.9)); }
      else { L.w = r1(L.w * 0.9); if (L.x < 50) { L.x = r1(10 + L.x * 0.5); L.y = r1(8 + L.y * 0.36); } else { L.x = r1(22 + L.x * 0.7); L.y = r1(40 + L.y * 0.2); } }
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
      const body = h('<div class="sbs"><div class="sbs-stage"></div><div class="sbs-bg"><div class="sbs-bb"><button type="button" class="kb soft" data-a="ph">' + KX.ic('image') + '바탕 사진 고르기</button><button type="button" class="kb ghost" data-a="nph">바탕 사진 빼기</button></div></div><div class="sbs-p"></div></div>');
      const stage = $('.sbs-stage', body);
      stage.style.aspectRatio = String(ar || 16 / 9);
      const SH = so.stageH || 820; // 무대 최대 높이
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
        body.insertBefore(sz, body.firstChild);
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
