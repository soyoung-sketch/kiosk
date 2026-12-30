/* =========================================================
   admin.js — 관리자 페이지 (PC · 태블릿 · 휴대폰)
   대시보드 · 주문 · 메뉴 · 화면 디자인 · 배너 · 리젠이 AI · 매장 설정
   ========================================================= */
(function () {
  'use strict';
  const KX = window.KX, { $, $$, h, esc, won, ui } = KX;
  const S = () => KX.DATA.sales;
  const W = (n) => won(n) + '원';
  const NAV = [
    ['dash', 'chart', '대시보드'], ['orders', 'doc', '주문'], ['menu', 'menu', '메뉴 관리'], ['design', 'template', '화면 디자인'],
    ['banner', 'banner', '배너'], ['notice', 'note', '공지사항'], ['faq', 'mic', '자주 묻는 질문'], ['members', 'users', '회원 · 포인트'], ['ai', 'spark', '리젠이 AI'], ['store', 'store', '매장 설정']
  ];
  let page = (location.hash || '#dash').slice(1), app, main;

  /* ---------- 관리자 화면 모드: 화이트 · 다크 · 기기 설정 따라가기 ----------
     이 기기에만 저장돼요 (localStorage 'kx-adm-mode'). 키오스크 화면에는 영향 없어요 */
  const ADM_DARK = { '--bg': '#111317', '--card': '#1B1E24', '--ink': '#F1F3F6', '--ink-2': '#D3D7DE', '--gray': '#9CA3AF', '--gray-2': '#6F7682', '--line': '#2B2F37', '--line-2': '#23262D', '--glass': 'rgba(27,30,36,.72)', '--ac-soft': 'rgba(255,255,255,.08)',
    '--shadow-s': '0 .4em 1.25em -.6em rgba(0,0,0,.6)', '--shadow': '0 1.1em 3.1em -1.25em rgba(0,0,0,.65)', '--shadow-l': '0 2em 5em -1.5em rgba(0,0,0,.75)' };
  const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>';
  const MODES = [{ v: 'light', l: '화이트 모드' }, { v: 'dark', l: '다크 모드' }, { v: 'auto', l: '기기 설정 따라가기' }];
  const admMode = () => { try { return localStorage.getItem('kx-adm-mode') || 'auto'; } catch (e) { return 'light'; } };
  const darkMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function themeAll() {
    const root = document.documentElement, st = root.style, m = admMode(), dark = m === 'dark' || (m === 'auto' && darkMq && darkMq.matches);
    Object.keys(ADM_DARK).forEach((k) => st.removeProperty(k));
    KX.applyTheme(root, KX.state.theme);
    if (dark) Object.keys(ADM_DARK).forEach((k) => st.setProperty(k, ADM_DARK[k]));
    root.classList.toggle('adm-dark', dark);
    st.colorScheme = dark ? 'dark' : 'light';
    $$('.ph-mode button', document).forEach((x) => { x.classList.toggle('on', x.dataset.v === m); x.setAttribute('aria-pressed', x.dataset.v === m); });
  }
  if (darkMq && darkMq.addEventListener) darkMq.addEventListener('change', () => { if (admMode() === 'auto') themeAll(); });
  function setMode(v) {
    try { localStorage.setItem('kx-adm-mode', v); } catch (e) {}
    themeAll();
    ui.toast(v === 'auto' ? '기기 화면 설정을 따라가요' : MODES.find((x) => x.v === v).l + '로 바꿨어요');
  }
  async function pickMode(anchor) {
    const v = await ui.dd(anchor, MODES.map((x) => ({ v: x.v, l: (x.v === admMode() ? '✓ ' : '') + x.l })));
    if (!v) return;
    try { localStorage.setItem('kx-adm-mode', v); } catch (e) {}
    themeAll(); if (page === 'dash') render();
    ui.toast(MODES.find((x) => x.v === v).l + '로 바꿨어요');
  }
  async function boot() {
    app = $('#app');
    await KX.load();
    themeAll();
    KX.onRemote((what) => {
      if (!KX.auth.ok() || !main) return; // 로그인 전 · 로그아웃 뒤에는 알림 · 소리 없이
      themeAll();
      KX.DATA.sales.clearCache();
      if (what === 'orders') { const o = KX.state.orders[0]; if (o && o.id !== lastOrdA && Date.now() - o.ts < 8000) { lastOrdA = o.id; ui.toast('새 주문 #' + o.no + ' · ' + W(o.total)); chime(); } }
      if (what === 'calls') callAlert();
      badge();
      // 대시보드를 편집 · 끄는 중이면 다시 그리지 않아요 / 화면 디자인은 미리보기 안 편집이 날아가지 않게 그대로 둬요
      if (page === 'dash') { if (!dEdit && !document.body.matches('.dw-dragging, .dw-resizing, .dw-resizing-v')) dash(true); }
      else if (page === 'orders' || (what === 'design' && page !== 'design')) render();
    });
    if (!KX.auth.ok()) return login();
    shell();
  }
  // 직원 호출 알림 — 소리 · 알림창 · 브라우저 알림 (매장 설정 > 직원 호출 알림에서 켜고 꺼요)
  let lastCall = '';
  function callAlert() {
    const c = (KX.state.calls || []).find((v) => !v.done && Date.now() - v.ts < 60000); if (!c || c.id === lastCall) return;
    lastCall = c.id;
    const a = KX.state.store.alert || {};
    const when = new Date(c.ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    const msg = (c.msg ? '손님이 전해 달래요\n“' + c.msg + '”\n\n' : '손님이 직원을 불렀어요.\n\n') + when + (c.type ? ' · ' + (c.type === 'take' ? '포장' : '매장') : '') + (c.cart ? ' · 장바구니 ' + c.cart + '개' : '');
    if (a.sound !== false) { chime(); setTimeout(chime, 700); setTimeout(chime, 1400); }
    ui.toast('🔔 ' + (c.msg ? '손님 말: ' + c.msg : '키오스크에서 직원을 호출했어요'), 'warn');
    if (a.popup !== false) ui.ask({ title: '🔔 직원 호출', msg, char: 'c20_support', cancel: '나중에', ok: '확인했어요' }).then(async (ok) => { if (ok) { const x = (KX.state.calls || []).find((v) => v.id === c.id); if (x) { x.done = true; await KX.save('calls-done'); } badge(); render(); } });
    // 다른 창을 보고 있어도 보이게 (브라우저 알림 — 처음 한 번 허용해야 해요)
    try { if (a.desk !== false && 'Notification' in window && Notification.permission === 'granted') new Notification('직원 호출 · ' + KX.state.store.name, { body: c.msg ? '손님 말: ' + c.msg : '키오스크에서 직원을 불렀어요', tag: c.id, requireInteraction: true }); } catch (e) { /* 안 되는 브라우저 */ }
  }
  function chime() { try { const c = new (window.AudioContext || window.webkitAudioContext)(); [880, 1320].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.0001, c.currentTime + i * 0.15); g.gain.exponentialRampToValueAtTime(0.15, c.currentTime + i * 0.15 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + i * 0.15 + 0.4); o.start(c.currentTime + i * 0.15); o.stop(c.currentTime + i * 0.15 + 0.45); }); } catch (e) {} }

  /* ---------- 로그인 ---------- */
  function login() {
    app.innerHTML = '<div class="lgn"><div class="lgn-card"><img src="' + KX.char('c02_wave') + '" alt=""><h1>키오스크 관리자</h1><p>' + esc(KX.state.store.name) + '</p>' +
      '<form><label class="fld"><span>아이디</span><input class="inp" name="id" autocomplete="username"></label><label class="fld"><span>비밀번호</span><input class="inp" name="pw" type="password" autocomplete="current-password"></label><button class="kb pri lg block">로그인</button>' + ((KX.state.store.adminId === 'admin' && KX.state.store.adminPw === '1234') ? '<small>처음 계정 · admin / 1234 (매장 설정에서 꼭 바꿔 주세요)</small>' : '') + '</form></div></div>';
    $('form', app).onsubmit = (e) => {
      e.preventDefault();
      const f = e.target;
      if (KX.auth.login(f.id.value, f.pw.value)) { shell(); ui.toast('어서 오세요, 사장님!'); }
      else { ui.shake($('.lgn-card', app)); ui.toast('아이디 또는 비밀번호가 달라요', 'err'); }
    };
  }

  /* ---------- 뼈대 ---------- */
  function shell() {
    const st = KX.state.store;
    app.innerHTML = '<div class="adm-wrap"><aside class="side"><div class="brand">' + (st.logo ? '<img src="' + KX.logoSrc(st.logo, 'mark') + '" alt=""' + (st.logo === KX.LOGO ? ' style="background:#fff;padding:5px;box-sizing:border-box"' : '') + '>' : '<span class="mk">' + esc(st.name.charAt(0)) + '</span>') + '<div><b>' + esc(st.name) + '</b><small>커스텀 키오스크</small></div></div><nav class="nav"></nav>' +
      '<div class="side-foot"><a class="kb soft block" href="index.html">' + KX.ic('monitor') + '키오스크 열기</a><a class="kb soft block" href="pos.html">' + KX.ic('card') + '포스 열기</a><button class="kb ghost block" data-a="out">' + KX.ic('logout') + '로그아웃</button></div></aside>' +
      '<main class="main"></main><nav class="tabbar"></nav></div>';
    main = $('.main', app);
    const nav = $('.nav', app), tb = $('.tabbar', app);
    NAV.forEach((n) => {
      const a = h('<button data-p="' + n[0] + '">' + KX.ic(n[1]) + '<span>' + n[2] + '</span><em class="nb"></em></button>');
      a.onclick = () => go(n[0]); nav.appendChild(a);
      if (n[0] !== 'banner' && n[0] !== 'store' && n[0] !== 'notice' && n[0] !== 'members' && n[0] !== 'faq') { const b = a.cloneNode(true); b.onclick = () => go(n[0]); tb.appendChild(b); }
    });
    const more = h('<button data-p="more">' + KX.ic('gear') + '<span>더보기</span></button>');
    more.onclick = async () => { const v = await ui.dd(more, [{ v: 'banner', l: '배너' }, { v: 'notice', l: '공지사항' }, { v: 'faq', l: '자주 묻는 질문' }, { v: 'members', l: '회원 · 포인트' }, { v: 'store', l: '매장 설정' }, { v: 'kiosk', l: '키오스크 열기' }, { v: 'pos', l: '포스 열기' }, { v: 'mode', l: '화이트 · 다크 모드' }, { v: 'out', l: '로그아웃' }]); if (v === 'mode') pickMode(more); else if (v === 'kiosk') location.href = 'index.html'; else if (v === 'pos') location.href = 'pos.html'; else if (v === 'out') logout(); else if (v) go(v); };
    tb.appendChild(more);
    $('[data-a=out]', app).onclick = logout;
    themeAll();
    window.onhashchange = () => { const p = location.hash.slice(1); if (p && p !== page) { page = p; render(); } };
    render(); badge();
  }
  // 지운 배너를 쓰던 슬라이드 칸도 함께 빼요 (화면 설정 어디에 있든)
  function dropBannerUse(id) {
    const walk = (o) => {
      if (Array.isArray(o)) { for (let i = o.length - 1; i >= 0; i--) { const v = o[i]; if (v && typeof v === 'object' && v.bannerId === id) o.splice(i, 1); else walk(v); } }
      else if (o && typeof o === 'object') Object.keys(o).forEach((k) => walk(o[k]));
    };
    ['pages', 'layout', 'home', 'design', 'theme'].forEach((k) => KX.state[k] && walk(KX.state[k]));
  }
  function logout() { KX.auth.logout(); location.hash = ''; login(); }
  function go(p) { page = p; location.hash = p; render(); main.scrollTop = 0; window.scrollTo(0, 0); }
  function badge() {
    const n = KX.state.orders.filter((o) => o.status === 'new').length + (KX.state.calls || []).filter((c) => !c.done).length;
    $$('[data-p=orders] .nb', app).forEach((b) => { b.textContent = n || ''; b.classList.toggle('on', n > 0); });
  }
  function head(title, sub, acts) {
    return '<header class="ph"><div><h1>' + (title.indexOf('t-code') > -1 ? title : '<span class="t-code">' + esc(String(page).toUpperCase()) + '</span>' + title) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="ph-a">' + (acts || '') + '</div></header>';
  }
  function render() {
    $$('[data-p]', app).forEach((b) => b.classList.toggle('on', b.dataset.p === page));
    KX.cleanupWidgets(main);
    main.className = 'main pg-' + page;
    ({ dash, orders, menu, design, banner, notice, faq, members, ai, store }[page] || dash)();
  }

  /* =========================================================
     대시보드 (홈) — IRM 홈 방식으로 꾸며요
     · 평소에는 카드만 보여요. 위쪽 '화면 편집'을 눌러야 고칠 수 있어요
     · 편집 중: 위쪽 줄이 기본 배치로 · 카드 추가 · 완료 로 바뀌어요
       카드를 잡고 끌면 순서가 바뀌고, 오른쪽 손잡이를 끌면 작게 · 중간 · 크게 · 한 줄 로 크기가 바뀌고,
       오른쪽 위 X 로 홈에서 빼요 (카드 추가에서 다시 넣을 수 있어요)
     · '완료'(또는 Esc)를 누르면 편집이 끝나요
     배치는 store.dash = [{ id, w(4·6·8·12칸), sk(색), t(이름) }] 에 저장돼요
     ========================================================= */
  let range = 14;
  const DEF_LAYOUT = [['hero', 8], ['regen', 4], ['orders', 4], ['avg', 4], ['month', 4], ['trend', 8], ['top', 4], ['hours', 8], ['live', 4]];
  const DSIZE = [{ v: 4, l: '작게', s: '1/3' }, { v: 6, l: '중간', s: '절반' }, { v: 8, l: '크게', s: '2/3' }, { v: 12, l: '한 줄', s: '전체' }];
  const DSKIN = [{ v: 'white', l: '흰색' }, { v: 'dark', l: '어두운 색' }, { v: 'acc', l: '포인트 색' }];
  const DIC = {
    grip: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7.5" y="4.5" width="3" height="3" rx="1"/><rect x="13.5" y="4.5" width="3" height="3" rx="1"/><rect x="7.5" y="10.5" width="3" height="3" rx="1"/><rect x="13.5" y="10.5" width="3" height="3" rx="1"/><rect x="7.5" y="16.5" width="3" height="3" rx="1"/><rect x="13.5" y="16.5" width="3" height="3" rx="1"/></svg>',
    dots: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3.5" y="10.5" width="3.4" height="3.4" rx="1.7"/><rect x="10.3" y="10.5" width="3.4" height="3.4" rx="1.7"/><rect x="17.1" y="10.5" width="3.4" height="3.4" rx="1.7"/></svg>'
  };
  // 카드 추가 창 왼쪽 아이콘 (리젠 3D 아이콘 PNG · assets/dash) — [그림 파일, 바탕 색]
  const DICO = {"hero":["assets/dash/01_daily_sales.png","#1FA971"],"pay":["assets/dash/02_payment_methods.png","#EC4899"],"orders":["assets/dash/03_today_orders.png","#FF8A3D"],"avg":["assets/dash/04_average_order_value.png","#13A8A8"],"month":["assets/dash/05_monthly_sales.png","#8B5CF6"],"week":["assets/dash/06_weekly_sales.png","#4F6BFF"],"trend":["assets/dash/07_sales_trend.png","#2B7BFF"],"hours":["assets/dash/08_hourly_sales.png","#0EA5E9"],"mix":["assets/dash/09_dine_in_takeout.png","#E8772E"],"live":["assets/dash/10_incoming_orders.png","#FF5A5F"],"top":["assets/dash/11_popular_menu.png","#F5A400"],"soldout":["assets/dash/12_sold_out.png","#F0506E"],"regen":["assets/dash/13_ai_assistant.png","#7C5CFF"]};
  let lastOrdA = ''; // 같은 주문으로 알림이 두 번 울리지 않게
  const PAYN = { card: '카드', cash: '현금', simple: '간편결제', coupon: '쿠폰 · 포인트', counter: '카운터 결제', pay: '간편결제' };
  // 이름: 바꾼 이름이 있으면 그걸, 없으면 기본 이름
  const dT = (x, def) => (x.t ? esc(x.t) : def);
  const dKpi = (ic, x, def, hint, v, sub) => dvHead(ic, dT(x, def), hint) + '<b class="tnum">' + v + '</b><span>' + sub + '</span>';
  // 카드 목록 — g: 고르는 칸의 묶음, d: 설명, w: 기본 크기, sk: 기본 색, cls: 모양 클래스
  const DW = {
    hero: { n: '오늘 매출', g: '매출', d: '오늘 매출 · 어제 대비 · 시간대 막대', w: 8, sk: 'dark', cls: 'hero',
      html: (c, x) => dvHead('01_daily_sales', dT(x, '오늘 매출'), '지금까지') + '<b class="big tnum" data-v="' + Math.round(c.td.total) + '">0원</b><div class="feat"><span>' + c.dl(c.td.total, c.yd.total) + ' 어제 같은 시간 대비</span><span>주문 ' + c.td.count + '건</span><span>매장 ' + c.td.dine + ' · 포장 ' + c.td.take + '</span></div>' +
        '<div class="hbars">' + c.hrs.map((v, i) => '<i style="--h:' + Math.max(3, (v / c.hmx) * 100) + '%;--d:' + i * 0.03 + 's" class="' + (i + 8 === c.hr ? 'now' : '') + '" title="' + (i + 8) + '시 · ' + W(v) + '"></i>').join('') + '</div><div class="hax"><span>08시</span><span>15시</span><span>22시</span></div>',
      init: (el) => { const big = $('.big', el); KX.countUp(big, Number(big.dataset.v), (v) => W(v), 1200); } },
    regen: { n: '리젠이 비서', g: '도우미', d: '말로 물어보면 매출 · 세무 자료를 알려줘요', w: 4, sk: 'acc', cls: 'regen-card', noSkin: true,
      html: (c, x) => dvHead('13_ai_assistant', '리젠이 비서', 'AI') + '<h3>' + dT(x, '말로 물어보면<br>바로 알려드려요') + '</h3><p>매출 · 세무 자료 · 품절 처리까지</p><div class="qs"></div><img src="' + KX.char('c11_laptop') + '" alt="">',
      init: (el) => {
        el.onclick = (e) => { if (!dEdit && !e.target.closest('.chip')) go('ai'); };
        const qs = $('.qs', el);
        ['오늘 매출 얼마야?', '한 달 매출 얼마야?', '매출 데이터 세무서에 보내줘'].forEach((q) => { const b = h('<button class="chip"></button>'); b.textContent = q; b.onclick = () => { go('ai'); setTimeout(() => A && A.ask(q), 300); }; qs.appendChild(b); });
      } },
    orders: { n: '오늘 주문', g: '숫자', d: '오늘 주문 건수 · 어제 대비', w: 4, sk: 'white', cls: 'kpi',
      html: (c, x) => dKpi('03_today_orders', x, '오늘 주문', '오늘', c.td.count.toLocaleString() + '건', c.dl(c.td.count, c.yd.count) + ' 어제 대비') },
    avg: { n: '객단가', g: '숫자', d: '주문 1건 평균 금액', w: 4, sk: 'white', cls: 'kpi',
      html: (c, x) => dKpi('04_average_order_value', x, '객단가', '오늘', W(c.td.count ? c.td.total / c.td.count : 0), '주문 1건 평균') },
    month: { n: '이번 달 누적', g: '숫자', d: '이번 달 매출 · 지난달 같은 기간 대비', w: 4, sk: 'white', cls: 'kpi',
      html: (c, x) => dKpi('05_monthly_sales', x, (c.now.getMonth() + 1) + '월 누적', '이번 달', W(c.mon.total), c.dl(c.mon.total, c.lm.total) + ' 지난달 같은 기간') },
    week: { n: '이번 주 매출', g: '숫자', d: '월요일부터 오늘까지 · 지난주 같은 기간 대비', w: 4, sk: 'white', cls: 'kpi',
      html: (c, x) => dKpi('06_weekly_sales', x, '이번 주 매출', '월요일부터', W(c.wk.total), c.dl(c.wk.total, c.lw.total) + ' 지난주 같은 기간') },
    trend: { n: '매출 추이', g: '그래프', d: '2주 · 30일 · 90일 매출 선 그래프', w: 8, sk: 'white', cls: 'dv',
      html: (c, x) => '<div class="dv-top">' + dvHead('07_sales_trend', dT(x, '매출 추이'), '<span class="dw-rg"></span>') + '<div class="seg" data-k="range"></div></div><div class="dv-stat dw-tst"></div><div class="chart dv-chart dw-trend"></div>',
      init: (el) => { $('[data-k=range]', el).appendChild(ui.seg([{ v: 14, l: '2주' }, { v: 30, l: '30일' }, { v: 90, l: '90일' }], range, (v) => { range = v; trend(); })); trend(); } },
    hours: { n: '시간대별 평균 매출', g: '그래프', d: '최근 30일 시간대별 평균', w: 8, sk: 'white', cls: 'dv',
      html: (c, x) => '<div class="dv-top">' + dvHead('08_hourly_sales', dT(x, '시간대별 평균 매출'), '최근 30일') + '</div><div class="dv-stat dw-hst"></div><div class="chart dv-chart dw-hours"></div>',
      init: (el, c) => {
        const d30 = new Date(); d30.setDate(d30.getDate() - 29);
        const r30 = S().range(d30, c.now), data = r30.hours.slice(8, 23).map((v, i) => ({ h: i + 8, v: v / 30 }));
        const pk = data.reduce((a, d) => (d.v > a.v ? d : a), data[0]);
        const p2 = (n) => String(n).padStart(2, '0');
        $('.dw-hst', el).innerHTML = pk && pk.v > 0 ? '<span class="dv-p"><span>매출이 가장 높은 시간</span><b class="tnum">' + p2(pk.h) + ':00–' + p2(pk.h + 1) + ':00</b></span><i></i><span class="dv-p"><span>평균</span><b class="tnum dv-c">' + W(Math.round(pk.v / 100) * 100) + '</b></span>' : '<span>아직 쌓인 매출이 없어요</span>';
        hourBars($('.dw-hours', el), data);
      } },
    top: { n: '인기 메뉴', g: '메뉴', d: '이번 달 많이 팔린 메뉴 5개', w: 4, sk: 'white', cls: 'dv',
      html: (c, x) => {
        const top = S().top(c.mon, 5), mx = top.length ? top[0].qty : 1;
        return '<div class="dv-top">' + dvHead('11_popular_menu', dT(x, '인기 메뉴'), '이번 달') + '</div>' +
          (top.length ? '<ol class="dv-top5">' + top.map((t, i) => '<li style="--d:' + i * 0.06 + 's"><em>' + (i + 1) + '</em>' + KX.thumb(t.item) + '<div><b>' + esc(t.item.name.ko) + '</b><span class="bar"><i style="width:' + (t.qty / mx) * 100 + '%"></i></span></div><strong class="tnum">' + t.qty.toLocaleString() + '<small>개</small></strong></li>').join('') + '</ol>' : '<p class="dw-none">이번 달 판매가 아직 없어요</p>');
      } },
    soldout: { n: '품절 메뉴', g: '메뉴', d: '지금 품절로 막아 둔 메뉴', w: 4, sk: 'white',
      html: (c, x) => { const so = KX.state.menu.items.filter((i) => i.soldOut); return '<div class="c-h">' + dvHead('12_sold_out', dT(x, '품절 메뉴'), so.length + '개') + '<button class="kb sm" data-a="menu">메뉴 관리</button></div>' + (so.length ? '<ul class="dw-so">' + so.slice(0, 6).map((i) => '<li>' + KX.thumb(i) + '<b>' + esc(i.name.ko) + '</b></li>').join('') + '</ul>' + (so.length > 6 ? '<p class="dw-more-n">외 ' + (so.length - 6) + '개</p>' : '') : '<p class="dw-none">품절된 메뉴가 없어요</p>'); },
      init: (el) => { $('[data-a=menu]', el).onclick = () => go('menu'); } },
    pay: { n: '결제 수단', g: '매출', d: '오늘 카드 · 간편결제 · 쿠폰 · 카운터 비율', w: 4, sk: 'white',
      html: (c, x) => { const ks = ['card', 'cash', 'simple', 'coupon', 'counter'].filter((k) => k !== 'cash' || c.td.pay.cash), tot = ks.reduce((a, k) => a + (c.td.pay[k] || 0), 0) || 1; return '<div class="c-h">' + dvHead('02_payment_methods', dT(x, '결제 수단'), '오늘') + '</div><ul class="dw-bars">' + ks.map((k, i) => { const v = c.td.pay[k] || 0, p = Math.round((v / tot) * 100); return '<li style="--d:' + i * 0.06 + 's"><span>' + PAYN[k] + '<small class="tnum">' + W(v) + '</small></span><i><em style="width:' + p + '%"></em></i><b class="tnum">' + p + '%</b></li>'; }).join('') + '</ul>'; } },
    mix: { n: '매장 · 포장', g: '주문', d: '오늘 매장에서 먹기와 포장 비율', w: 4, sk: 'white',
      html: (c, x) => { const a = c.td.dine, b = c.td.take, t = a + b || 1, pa = Math.round((a / t) * 100); return '<div class="c-h">' + dvHead('09_dine_in_takeout', dT(x, '매장 · 포장'), '오늘') + '</div><div class="dw-mix"><i style="width:' + pa + '%"></i><i style="width:' + (100 - pa) + '%"></i></div><div class="dw-mixl"><span><em></em>매장 <b class="tnum">' + a + '건</b> ' + pa + '%</span><span><em></em>포장 <b class="tnum">' + b + '건</b> ' + (100 - pa) + '%</span></div>'; } },
    live: { n: '들어온 주문', g: '주문', d: '실시간 주문 · 직원 호출', w: 4, sk: 'dark', cls: 'live-t',
      html: (c, x) => '<div class="c-h">' + dvHead('10_incoming_orders', dT(x, '들어온 주문'), '실시간') + '<button class="kb sm" data-a="orders">전체 보기</button></div><div class="lv-wrap"><div id="live"></div><div class="lv-more" hidden><i></i><span></span></div></div>',
      init: (el) => { $('[data-a=orders]', el).onclick = () => go('orders'); const b = $('#live', el); b.onscroll = liveMore; $('.lv-more', el).onclick = () => b.scrollBy({ top: b.clientHeight * 0.8, behavior: 'smooth' }); live(); } }
  };
  const DGROUPS = ['매출', '숫자', '그래프', '주문', '메뉴', '도우미'];

  function dLayout() {
    const st = KX.state.store;
    if (!Array.isArray(st.dash)) st.dash = DEF_LAYOUT.map(([id, w]) => ({ id, w }));
    st.dash = st.dash.filter((x) => DW[x.id]);
    return st.dash;
  }
  const dSave = KX.debounce(() => KX.save('store'), 250);
  let dctx = null;
  function dCtx() {
    const now = new Date(), y = new Date(); y.setDate(y.getDate() - 1);
    const td = S().dayFull(now), ydAll = S().dayFull(y);
    // 어제 같은 시각까지만 비교
    const hNow = now.getHours(), fr = now.getMinutes() / 60;
    const ydT = ydAll.hours.reduce((a, v, i) => a + (i < hNow ? v : i === hNow ? v * fr : 0), 0);
    const yd = { total: ydT, count: ydAll.total ? Math.round(ydAll.count * ydT / ydAll.total) : 0 };
    const cut = (r, day) => { // 마지막 날은 지금 시각까지만
      const d = S().range(day, day), part = d.hours.reduce((a, v, i) => a + (i < hNow ? v : i === hNow ? v * fr : 0), 0), k = d.total ? part / d.total : 1;
      return Object.assign({}, r, { total: r.total - d.total + part, count: r.count - d.count + Math.round(d.count * k) });
    };
    const mStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const mon = S().range(mStart, now);
    const lmS = new Date(now.getFullYear(), now.getMonth() - 1, 1), lmE = new Date(now.getFullYear(), now.getMonth() - 1, Math.min(now.getDate(), new Date(now.getFullYear(), now.getMonth(), 0).getDate()));
    const lm = cut(S().range(lmS, lmE), lmE);
    // 이번 주(월요일부터) · 지난주 같은 기간
    const wS = new Date(now); wS.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    const lwS = new Date(wS); lwS.setDate(wS.getDate() - 7); const lwE = new Date(now); lwE.setDate(now.getDate() - 7);
    const wk = S().range(wS, now), lw = cut(S().range(lwS, lwE), lwE);
    const dl = (a, b) => { if (!b) return '<span class="dl">— 비교할 기록 없음</span>'; const p = Math.round(((a - b) / b) * 1000) / 10; return '<span class="dl ' + (p >= 0 ? 'up' : 'dn') + '">' + (p >= 0 ? '▲' : '▼') + ' ' + Math.abs(p) + '%</span>'; };
    const hrs = td.hours.slice(8, 23);
    return { now, td, yd, mon, lm, wk, lw, dl, hr: now.getHours(), hrs, hmx: Math.max(1, ...hrs) };
  }
  // 카드 한 장 만들기
  // · 편집 중에만: 오른쪽 위 X(홈에서 빼기) · 오른쪽 가장자리 손잡이(끌어서 크기 바꾸기)
  // · 사장님이 크기를 직접 바꾼 카드(r)는 태블릿에서도 그 크기 그대로, 아니면 태블릿 맞춤 배치(dw-auto)
  function dTile(x) {
    const w = DW[x.id], sk = (!w.noSkin && x.sk) || w.sk;
    const el = h('<div class="tile sk-' + sk + ' b-' + (x.w || w.w) + ' dw ' + (x.r ? '' : 'dw-auto ') + (x.hh && w.cls !== 'kpi' ? 'dw-half ' : '') + (w.cls || '') + '" data-id="' + x.id + '"></div>');
    el.innerHTML = w.html(dctx, x) + '<button class="dw-x" type="button" aria-label="홈에서 빼기" title="홈에서 빼기"></button><span class="dw-rs" aria-hidden="true" title="끌어서 크기 바꾸기"><i></i></span>' + (w.cls === 'kpi' ? '' : '<span class="dw-rv" aria-hidden="true" title="위아래로 끌어서 높이 바꾸기 (보통 · 반)"><i></i></span>') + '<span class="dw-szt"></span>';
    return el;
  }
  function dMount(el, x) {
    const w = DW[x.id];
    if (w.init) w.init(el, dctx, x);
    $('.dw-x', el).onclick = (e) => { e.stopPropagation(); dRemove(el); };
    $('.dw-rs', el).onpointerdown = (e) => dResize(e, el);
    const rv = $('.dw-rv', el); if (rv) rv.onpointerdown = (e) => dResizeV(e, el);
    // 카드 자체를 잡고 끌어 옮기기 — 마우스는 조금 움직이면, 손가락은 살짝 길게 누르면 시작
    el.onpointerdown = (e) => {
      if (!dEdit || e.button > 0 || e.target.closest('.dw-x, .dw-rs, .dw-rv')) return;
      const sx = e.clientX, sy = e.clientY, touch = e.pointerType === 'touch';
      let t = 0, done = false;
      const stop = () => { clearTimeout(t); document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', stop); document.removeEventListener('pointercancel', stop); };
      const go = (ev) => { if (done) return; done = true; stop(); dDrag(ev, el, sx, sy); };
      const mv = (ev) => {
        const d = Math.hypot(ev.clientX - sx, ev.clientY - sy);
        if (touch) { if (d > 8) stop(); } // 손가락이 바로 움직이면 화면 스크롤
        else if (d > 5) go(ev);
      };
      if (touch) t = setTimeout(() => { if (navigator.vibrate) navigator.vibrate(12); go({ clientX: sx, clientY: sy, button: 0, preventDefault() {}, stopPropagation() {} }); }, 260);
      else e.preventDefault();
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', stop); document.addEventListener('pointercancel', stop);
    };
    el.oncontextmenu = (e) => { if (dEdit) e.preventDefault(); };
  }
  // 화면 편집 중인지 (다른 메뉴로 갔다 오면 꺼져요)
  let dEdit = false;
  function dEditSet(on) {
    dEdit = on;
    const grid = $('.dw-grid', main);
    if (!grid) return;
    grid.classList.toggle('editing', on);
    // 위쪽 버튼 줄: 평소 = 화면 편집 · 화이트/다크 모드 아이콘 (키오스크 열기는 왼쪽 메뉴에만) / 편집 중 = 기본 배치로 · 카드 추가 · 완료
    $$('.ph-a [data-m]', main).forEach((b) => (b.hidden = (b.dataset.m === 'edit') !== on));
    $$('.dw-hint', main).forEach((b) => (b.hidden = !on));
  }
  // Esc 로 편집 끝내기 (열린 창이 없을 때만)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !dEdit || !$('.dw-grid', main) || $('body > .sheet')) return;
    dEditSet(false); ui.toast('화면 편집을 마쳤어요');
  });
  // 손가락으로 끄는 동안에는 화면이 같이 스크롤되지 않게
  document.addEventListener('touchmove', (e) => { if (document.body.matches('.dw-dragging, .dw-resizing, .dw-resizing-v')) e.preventDefault(); }, { passive: false });
  function dash(keep) {
    dEdit = keep === true && dEdit;
    dctx = dCtx();
    const now = dctx.now, hr = dctx.hr;
    const greet = hr < 11 ? '좋은 아침이에요' : hr < 17 ? '오늘도 힘내세요' : '오늘 하루 수고 많으셨어요';
    main.innerHTML = head('<span class="t-code">DASHBOARD · ' + esc(KX.state.store.name) + '</span>' + greet + ', <span class="hl">사장님</span>',
      now.getFullYear() + '년 ' + (now.getMonth() + 1) + '월 ' + now.getDate() + '일<span class="dw-hint" hidden>화면 편집 중 · 카드를 잡고 끌어 옮기고, 오른쪽 손잡이를 끌어 크기를 바꿔요</span>',
      '<button class="kb soft" data-a="dedit" data-m="view">' + KX.ic('edit') + '화면 편집</button><div class="ph-mode" data-m="view" role="group" aria-label="화이트 · 다크 모드"><button type="button" data-v="light" title="화이트 모드 (한 번 더 누르면 기기 설정 따라가기)">' + KX.ic('sun') + '</button><button type="button" data-v="dark" title="다크 모드 (한 번 더 누르면 기기 설정 따라가기)">' + MOON + '</button></div>' +
      '<button class="kb ghost" data-a="dcolor" data-m="edit" hidden><i class="dvc-sw"></i>그래프 색</button><button class="kb ghost" data-a="dreset" data-m="edit" hidden>' + KX.ic('reset') + '기본 배치로</button><button class="kb soft" data-a="dadd" data-m="edit" hidden>' + KX.ic('plus') + '카드 추가</button><button class="kb pri" data-a="ddone" data-m="edit" hidden>' + KX.ic('check') + '완료</button>') +
      '<section class="bento dw-grid" data-dvc="' + dvColor() + '"><button class="dw-add" type="button" data-a="dadd">' + KX.ic('plus') + '<span>카드 추가</span><small>뺀 카드나 새 카드를 골라 넣어요</small></button></section>';
    const grid = $('.dw-grid', main), addB = $('.dw-add', grid);
    dLayout().forEach((x) => { const el = dTile(x); grid.insertBefore(el, addB); dMount(el, x); });
    $$('[data-a=dadd]', main).forEach((b) => (b.onclick = dAddPanel));
    $('[data-a=dreset]', main).onclick = async () => {
      if (!(await ui.ask({ title: '기본 배치로 되돌릴까요?', msg: '카드 순서 · 크기가 처음 모습으로 돌아가요.', ok: '되돌리기' }))) return;
      delete KX.state.store.dash; KX.save('store'); dash(true); ui.toast('기본 배치로 되돌렸어요');
    };
    $('[data-a=dedit]', main).onclick = () => dEditSet(true);
    $('[data-a=dcolor]', main).onclick = (e) => dvColorMenu(e.currentTarget);
    // 해 · 달 중 하나를 고르고, 고른 걸 다시 누르면 풀려서 기기 설정을 따라가요
    $$('.ph-mode button', main).forEach((b) => (b.onclick = () => setMode(admMode() === b.dataset.v ? 'auto' : b.dataset.v)));
    themeAll();
    $('[data-a=ddone]', main).onclick = () => { dEditSet(false); ui.toast('화면 편집을 마쳤어요'); };
    dEditSet(dEdit);
    // 처음 나타나는 움직임이 끝나면 꺼요 (크기 바꿀 때마다 다시 움직이지 않게)
    setTimeout(() => grid.classList.add('ready'), 1100);
  }
  // 카드 다시 그리기 (크기 바꾼 뒤 그래프를 새 폭에 맞게)
  function dRedraw(el, x) { dctx = dctx || dCtx(); const n = dTile(x); n.classList.add('dw-flash'); el.replaceWith(n); dMount(n, x); return n; }
  // X: 홈에서 빼기 (카드 추가에서 다시 넣을 수 있어요)
  function dRemove(el) {
    const L = dLayout(), i = L.findIndex((v) => v.id === el.dataset.id);
    if (i < 0) return;
    const x = L[i]; L.splice(i, 1); dSave();
    el.classList.add('dw-out'); setTimeout(() => el.remove(), 260);
    ui.toast('「' + (x.t || DW[x.id].n) + '」 카드를 뺐어요 · 카드 추가에서 다시 넣을 수 있어요');
  }
  // 오른쪽 손잡이를 끌어 크기 바꾸기 — 작게(1/3) · 중간(절반) · 크게(2/3) · 한 줄(전체) 네 가지로만 딱딱 맞춰져요
  function dResize(e, el) {
    if (e.button > 0) return;
    e.preventDefault(); e.stopPropagation();
    const grid = el.parentNode, x = dLayout().find((v) => v.id === el.dataset.id);
    if (!x) return;
    const gs = getComputedStyle(grid), gap = parseFloat(gs.columnGap) || 20, gw = grid.clientWidth - (parseFloat(gs.paddingLeft) || 0) - (parseFloat(gs.paddingRight) || 0);
    const colW = (gw - gap * 11) / 12, sx0 = e.clientX;
    const tip = $('.dw-szt', el), start = x.w || DW[x.id].w;
    let cur = start;
    const show = (v) => { const z = DSIZE.find((d) => d.v === v); tip.innerHTML = '<b>' + z.l + '</b> ' + z.s; };
    el.classList.add('dw-rsz'); document.body.classList.add('dw-resizing'); show(cur);
    try { e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId); } catch (er) {}
    const move = (ev) => {
      // 원하는 칸 수 = 처음 크기 + 끈 거리 · 카드 영역 오른쪽 밖으로 끈 거리는 6배로 쳐요 (오른쪽 끝 카드도 키울 수 있게)
      const gr = grid.getBoundingClientRect(), edge = Math.max(gr.right, sx0), px = Math.min(ev.clientX, edge) - sx0 + Math.max(0, ev.clientX - edge) * 6;
      const want = start + px / (colW + gap);
      let best = 4, bd = 99;
      DSIZE.forEach((d) => { const dd = Math.abs(d.v - want); if (dd < bd) { bd = dd; best = d.v; } });
      if (best === cur) return;
      el.classList.remove('b-' + cur); el.classList.add('b-' + best); el.classList.remove('dw-auto');
      cur = best; show(cur);
    };
    const up = () => {
      document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      el.classList.remove('dw-rsz'); document.body.classList.remove('dw-resizing');
      if (cur === start && x.r) return;
      if (cur !== start) { x.w = cur; x.r = 1; dSave(); dRedraw(el, x); }
    };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  }
  // 아래쪽 손잡이를 위아래로 끌어 높이 바꾸기 — 보통 · 반(세로 절반) 두 가지
  function dResizeV(e, el) {
    if (e.button > 0) return;
    e.preventDefault(); e.stopPropagation();
    const x = dLayout().find((v) => v.id === el.dataset.id);
    if (!x) return;
    const sy = e.clientY, start = !!x.hh;
    let cur = start;
    el.classList.add('dw-rsz'); document.body.classList.add('dw-resizing-v');
    try { e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId); } catch (er) {}
    const move = (ev) => {
      const dy = ev.clientY - sy, want = start ? dy < 50 : dy < -50; // 50px 넘게 끌면 바뀌어요
      if (want === cur) return;
      cur = want; el.classList.toggle('dw-half', cur);
    };
    const up = () => {
      document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      el.classList.remove('dw-rsz'); document.body.classList.remove('dw-resizing-v');
      if (cur === start) return;
      if (cur) x.hh = 1; else delete x.hh;
      dSave(); dRedraw(el, x);
    };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  }
  // 카드를 잡고 끌어서 순서 바꾸기 (sx, sy = 처음 누른 곳)
  function dDrag(e, el, sx, sy) {
    const grid = el.parentNode, r = el.getBoundingClientRect(), ox = (sx == null ? e.clientX : sx) - r.left, oy = (sy == null ? e.clientY : sy) - r.top;
    const ph = h('<div class="dw-ph ' + (el.className.match(/\bb-\d+/) || ['b-4'])[0] + (el.classList.contains('dw-auto') ? ' dw-auto' : '') + (el.classList.contains('dw-half') ? ' dw-half' : '') + (el.classList.contains('kpi') ? ' kpi' : '') + '"></div>');
    ph.style.height = r.height + 'px';
    grid.insertBefore(ph, el);
    el.classList.add('dw-drag');
    Object.assign(el.style, { width: r.width + 'px', height: r.height + 'px', left: r.left + 'px', top: r.top + 'px' });
    document.body.classList.add('dw-dragging');
    let lx = e.clientX, ly = e.clientY, raf = 0;
    const move = (ev) => {
      lx = ev.clientX; ly = ev.clientY;
      el.style.left = lx - ox + 'px'; el.style.top = ly - oy + 'px';
      const t = document.elementFromPoint(lx, ly), tile = t && t.closest('.dw-grid > .tile, .dw-grid > .dw-add');
      if (!tile || tile === el) return;
      if (tile.classList.contains('dw-add')) { grid.insertBefore(ph, tile); return; }
      const tr = tile.getBoundingClientRect(), after = lx > tr.left + tr.width / 2;
      grid.insertBefore(ph, after ? tile.nextSibling : tile);
    };
    move(e);
    // 화면 끝에 가까이 가면 저절로 스크롤
    const auto = () => { const m = 70, sp = ly < m ? -14 : ly > window.innerHeight - m ? 14 : 0; if (sp) { window.scrollBy(0, sp); main.scrollTop += sp; } raf = requestAnimationFrame(auto); };
    raf = requestAnimationFrame(auto);
    const up = () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      el.classList.remove('dw-drag'); el.style.cssText = ''; document.body.classList.remove('dw-dragging');
      grid.insertBefore(el, ph); ph.remove();
      const L = dLayout(), ids = $$('.dw-grid > .tile[data-id]', main).map((t) => t.dataset.id);
      L.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); dSave();
      el.classList.remove('dw-flash'); void el.offsetWidth; el.classList.add('dw-flash');
    };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  }
  // 카드 추가 창 (오른쪽에서 열려요) — 넣으면 홈 맨 끝에 붙어요
  function dAddPanel() {
    const body = h('<div class="dw-addp"><label class="dw-q">' + KX.ic('search') + '<input class="inp" placeholder="카드 이름으로 찾기"></label><div class="dw-list"></div></div>');
    const s = ui.sheet({ mode: 'side', cls: 'dw-sheet', title: '카드 추가', sub: '누르면 홈 맨 끝에 붙어요', body, foot: '<p class="dw-tip">카드를 잡고 끌어 옮기고, 오른쪽 손잡이를 끌어 크기를 바꾸고, <b>X</b> 로 빼요</p>' });
    const list = $('.dw-list', body), q = $('input', body);
    const paint = () => {
      const has = dLayout().map((x) => x.id), k = q.value.trim();
      list.innerHTML = DGROUPS.map((g) => {
        const ids = Object.keys(DW).filter((id) => DW[id].g === g && (!k || (DW[id].n + DW[id].d).indexOf(k) > -1));
        return ids.length ? '<div class="dw-g">' + g + '</div>' + ids.map((id) => { const w = DW[id], on = has.indexOf(id) > -1; return '<div class="dw-it"><span class="dw-ico" style="--c:' + DICO[id][1] + '"><img src="' + DICO[id][0] + '" alt="" draggable="false"></span><div><b>' + w.n + ' <small>' + (DSIZE.find((s) => s.v === w.w) || {}).l + '</small></b><p>' + w.d + '</p></div>' + (on ? '<span class="dw-in">' + KX.ic('check') + '추가됨</span>' : '<button type="button" class="kb sm soft" data-id="' + id + '">' + KX.ic('plus') + '추가</button>') + '</div>'; }).join('') : '';
      }).join('') || '<p class="dw-none">맞는 카드가 없어요</p>';
      $$('[data-id]', list).forEach((b) => (b.onclick = () => {
        const id = b.dataset.id, x = { id, w: DW[id].w };
        dLayout().push(x); dSave();
        const grid = $('.dw-grid', main);
        if (grid) { dctx = dCtx(); const el = dTile(x); el.classList.add('dw-flash'); grid.insertBefore(el, $('.dw-add', grid)); dMount(el, x); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        paint();
      }));
    };
    q.oninput = paint; paint();
  }
  // 그래프 카드 제목줄: 3D 아이콘 + 제목 + 회색 작은 글씨
  // 그래프 색 — 기본(청록 · 파랑) · 그레이 · 포인트 색 따라가기. store.dashColor 에 저장
  const DVC = [{ v: 'blue', l: '기본', s: '청록 · 파랑', sw: 'linear-gradient(135deg,#17C2D6,#2F6BFF)' }, { v: 'gray', l: '그레이', s: '차분한 회색', sw: 'linear-gradient(135deg,#B4B8BF,#2A2B30)' }, { v: 'accent', l: '포인트 색', s: '화면 디자인 색 따라가기', sw: 'var(--ac)' }];
  function dvColor() {
    const st = KX.state.store;
    if (!st.dashColorSet) { st.dashColor = 'gray'; st.dashColorSet = 1; KX.save('store'); } // 2026-12 그레이로 시작
    return DVC.some((c) => c.v === st.dashColor) ? st.dashColor : 'blue';
  }
  function dvColorMenu(btn) {
    $$('.dd-pop').forEach((p) => p.remove());
    const cur = dvColor();
    const pop = h('<div class="dd-pop dvc-pop"><div class="dw-pl">그래프 색</div>' + DVC.map((c) => '<button type="button" data-c="' + c.v + '" class="' + (c.v === cur ? 'on' : '') + '"><i style="background:' + c.sw + '"></i><span><b>' + c.l + '</b><small>' + c.s + '</small></span>' + (c.v === cur ? KX.ic('check') : '') + '</button>').join('') + '</div>');
    document.body.appendChild(pop);
    const r = btn.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(r.right - pop.offsetWidth, window.innerWidth - pop.offsetWidth - 8)) + 'px';
    pop.style.top = r.bottom + 6 + 'px';
    const close = () => { document.removeEventListener('pointerdown', off, true); pop.remove(); };
    const off = (e) => { if (!pop.contains(e.target) && e.target !== btn) close(); };
    setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
    $$('[data-c]', pop).forEach((b) => (b.onclick = () => {
      KX.state.store.dashColor = b.dataset.c; KX.save('store'); close();
      const g = $('.dw-grid', main); if (g) g.dataset.dvc = b.dataset.c;
      ui.toast('그래프 색을 「' + DVC.find((c) => c.v === b.dataset.c).l + '」으로 바꿨어요');
    }));
  }
  function dvHead(ic, title, sub) {
    return '<div class="dv-h"><img class="dv-ic" src="assets/dash/' + ic + '.png" alt="" draggable="false"><h3 class="dv-t">' + title + '</h3>' + (sub ? '<span class="dv-sub">' + sub + '</span>' : '') + '</div>';
  }
  function kpi(l, v, sub) { return '<div class="tile sk-white b-4 kpi"><span class="t-code">' + l + '</span><b class="tnum">' + v + '</b><span>' + sub + '</span></div>'; }
  function trend() {
    const now = new Date(), from = new Date(); from.setDate(from.getDate() - range + 1);
    const r = S().range(from, now);
    const box = $('.dw-trend', main); if (!box) return;
    const days = r.days, td = days[days.length - 1], closed = days.slice(0, -1).filter((d) => d.total > 0);
    const md = (k) => k.slice(5).replace('-', '.');
    const card = box.closest('.tile');
    const rg = card && $('.dw-rg', card); if (rg) rg.textContent = md(days[0].date) + ' – ' + md(td.date);
    const st = card && $('.dw-tst', card);
    if (st) st.innerHTML = '<span class="dv-p"><span>마감일 평균</span><b class="tnum">' + W(closed.length ? Math.round(closed.reduce((a, d) => a + d.total, 0) / closed.length) : 0) + '</b></span><i></i><span class="dv-p"><span class="dv-live"><em></em>오늘 집계 중</span><b class="tnum">' + W(td.total) + '</b></span>';
    smoothChart(box, days.map((d) => ({ k: d.date, l: d.date.slice(5).replace('-', '/'), m: md(d.date), v: d.total, c: d.count })));
  }
  const callMsgs = (calls) => calls.filter((c) => c.msg).slice(0, 3).map((c) => '<em class="call-m">“' + esc(c.msg) + '” <i>' + new Date(c.ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) + '</i></em>').join('');
  function live() {
    const box = $('#live', main); if (!box) return;
    const calls = (KX.state.calls || []).filter((c) => !c.done);
    // 카드 높이는 인기 메뉴와 같게 고정 — 주문은 카드 안에서 위아래로 밀어서 봐요 (최근 30건)
    const os = KX.state.orders.slice(0, 30);
    box.innerHTML = (calls.length ? '<div class="call-al"><span>🔔 직원 호출 ' + calls.length + '건' + callMsgs(calls) + '</span><button class="kb sm pri">확인</button></div>' : '') +
      (os.length ? '<ul class="lv">' + os.map((o) => '<li><em class="tnum">#' + o.no + '</em><div><b>' + esc(o.lines.map((l) => l.name + (l.qty > 1 ? '×' + l.qty : '')).join(', ')) + '</b><small>' + new Date(o.ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) + ' · ' + (o.type === 'take' ? '포장' : '매장') + '</small></div><strong class="tnum">' + won(o.total) + '</strong></li>').join('') + '</ul>' : '<div class="empty"><img src="' + KX.char('c10_sleep') + '" alt=""><p>아직 키오스크 주문이 없어요<br><small>키오스크에서 주문하면 여기에 바로 떠요</small></p></div>');
    const cb = $('.call-al button', box);
    if (cb) cb.onclick = async () => { KX.state.calls.forEach((c) => (c.done = true)); await KX.save('calls-done'); live(); badge(); };
    liveMore();
  }
  // 아래에 주문이 더 있으면 카드 아래쪽에 '아래로 N건 더' 표시
  function liveMore() {
    const box = $('#live', main), m = box && $('.lv-more', box.parentNode);
    if (!m) return;
    const rest = box.scrollHeight - box.clientHeight - box.scrollTop;
    const hid = $$('.lv li', box).filter((li) => li.offsetTop + li.offsetHeight / 2 > box.scrollTop + box.clientHeight).length;
    const more = rest >= 6 && hid > 0; // 주문이 없을 때(빈 안내)는 표시하지 않아요
    m.hidden = !more;
    box.parentNode.classList.toggle('more', more);
    $('span', m).textContent = hid > 0 ? '아래로 ' + hid + '건 더' : '아래로 더 보기';
  }

  /* =========================================================
     회원 · 포인트 (휴대폰 번호로 가입)
     ========================================================= */
  let mq = '';
  function members() {
    const P = KX.pts, c = P.cfg(), ms = P.list();
    const totPts = ms.reduce((a, m) => a + m.pts, 0), today = new Date().toDateString();
    main.innerHTML = head('회원 · 포인트', '키오스크 · 포스에서 휴대폰 번호만 넣으면 가입되고 포인트가 쌓여요') +
      '<div class="mb-kpi"><div class="card"><span>회원</span><b class="tnum">' + ms.length.toLocaleString('ko-KR') + '명</b></div><div class="card"><span>오늘 새 회원</span><b class="tnum">' + ms.filter((m) => new Date(m.joined).toDateString() === today).length + '명</b></div><div class="card"><span>쌓인 포인트 합계</span><b class="tnum">' + totPts.toLocaleString('ko-KR') + 'P</b></div></div>' +
      '<div class="card mb-set"><h4>포인트 규칙</h4><div class="ps-row"><div><b>포인트 쓰기 · 쌓기</b><small>끄면 키오스크 · 포스에서 포인트 칸이 사라져요</small></div><span data-k="on"></span></div>' +
      '<div class="mb-g"><label class="fld"><span>적립률 (결제 금액의 %)</span><input class="inp tnum" data-n="rate" inputmode="decimal"></label><label class="fld"><span>가입 축하 포인트</span><input class="inp tnum" data-n="welcome" inputmode="numeric"></label><label class="fld"><span>몇 P부터 쓸 수 있어요</span><input class="inp tnum" data-n="minUse" inputmode="numeric"></label><label class="fld"><span>쓰는 단위 (P)</span><input class="inp tnum" data-n="unit" inputmode="numeric"></label></div>' +
      '<div class="ps-row"><div><b>키오스크에서 번호 넣을 때 동의 받기</b><small>개인정보 보호를 위해 켜 두기를 권해요</small></div><span data-k="consent"></span></div></div>' +
      '<div class="card mb-l"><div class="mb-h"><h4>회원 목록</h4><input class="inp" placeholder="번호 뒷자리로 찾기" inputmode="numeric" data-q></div><div class="mb-rows"></div></div>';
    const save = KX.debounce(() => KX.save('store'), 300);
    $('[data-k=on]', main).appendChild(ui.sw(c.on !== false, (v) => { c.on = v; save(); }));
    $('[data-k=consent]', main).appendChild(ui.sw(c.consent !== false, (v) => { c.consent = v; save(); }));
    $$('[data-n]', main).forEach((i) => { i.value = c[i.dataset.n]; i.oninput = () => { const v = Number(i.value); if (!isNaN(v) && v >= 0) { c[i.dataset.n] = v; save(); } }; });
    const q = $('[data-q]', main); q.value = mq;
    const paint = () => {
      const box = $('.mb-rows', main), d = P.norm(mq);
      const list = ms.filter((m) => !d || m.phone.indexOf(d) > -1).slice(0, 200);
      box.innerHTML = list.length ? '' : '<p class="muted" style="padding:20px 0;text-align:center">' + (ms.length ? '찾는 회원이 없어요' : '아직 회원이 없어요 · 손님이 결제할 때 번호를 넣으면 생겨요') + '</p>';
      list.forEach((m) => {
        const r = h('<div class="mb-r"><b class="tnum"></b><span class="tnum"></span><small></small><div class="mb-ac"><button class="kb sm ghost" data-a="h">내역</button><button class="kb sm ghost" data-a="p">+ / −</button></div></div>');
        $('b', r).textContent = P.mask(m.phone); $('span', r).textContent = m.pts.toLocaleString('ko-KR') + 'P';
        $('small', r).textContent = '방문 ' + m.visits + '번 · 쓴 돈 ' + W(m.spent) + (m.last ? ' · 최근 ' + new Date(m.last).toLocaleDateString('ko-KR') : '');
        $('[data-a=h]', r).onclick = () => {
          const el = h('<div class="mb-hist"></div>');
          (m.hist.length ? m.hist : []).forEach((x) => { const row = h('<div><span></span><b class="tnum"></b></div>'); row.firstChild.textContent = new Date(x.ts).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' · ' + x.why + (x.no ? ' #' + x.no : '') + (x.src ? ' · ' + (x.src === 'pos' ? '포스' : '키오스크') : ''); row.lastChild.textContent = (x.d > 0 ? '+' : '') + x.d.toLocaleString('ko-KR') + 'P'; row.lastChild.className = 'tnum ' + (x.d > 0 ? 'up' : 'dn'); el.appendChild(row); });
          if (!m.hist.length) el.innerHTML = '<p class="muted">내역이 없어요</p>';
          const sh = ui.sheet({ title: P.mask(m.phone), sub: '포인트 ' + m.pts.toLocaleString('ko-KR') + 'P · 가입 ' + new Date(m.joined).toLocaleDateString('ko-KR'), mode: 'side', body: el, foot: '<button class="kb danger" data-a="del">회원 지우기</button><button class="kb pri" data-a="x">닫기</button>' });
          $('[data-a=x]', sh.foot).onclick = () => sh.close();
          $('[data-a=del]', sh.foot).onclick = async () => { if (!(await ui.ask({ title: '이 회원을 지울까요?', msg: '번호와 포인트 ' + m.pts.toLocaleString('ko-KR') + 'P가 함께 지워져요. 되돌릴 수 없어요.', danger: true, ok: '지우기' }))) return; ms.splice(ms.indexOf(m), 1); await KX.save('members'); sh.close(); members(); };
        };
        $('[data-a=p]', r).onclick = async () => {
          const v = await ui.ask({ title: '포인트 더하기 · 빼기', msg: '더하려면 숫자, 빼려면 앞에 − 를 붙여요 (예: 500, -300)', input: '', placeholder: '500', ok: '적용' });
          const raw = String(v || '').replace(/[−–—]/g, '-'), n = Math.round(Number(raw.replace(/[^0-9-]/g, ''))); if (!n) return;
          await P.adjust(m.phone, n, '관리자 조정'); members();
        };
        box.appendChild(r);
      });
    };
    q.oninput = () => { mq = q.value; paint(); };
    paint();
  }

  /* ---------- 차트 (단일 시리즈 · 마우스 올리면 값) ---------- */
  function lineChart(box, data) {
    const Wd = 720, Hd = 260, pl = 54, pr = 12, pt = 16, pb = 30;
    const mx = Math.max(1, ...data.map((d) => d.v)) * 1.1;
    const nice = Math.pow(10, Math.floor(Math.log10(mx))); const top = Math.ceil(mx / nice) * nice;
    const x = (i) => pl + (i * (Wd - pl - pr)) / Math.max(1, data.length - 1);
    const y = (v) => pt + (1 - v / top) * (Hd - pt - pb);
    const pts = data.map((d, i) => [x(i), y(d.v)]);
    const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => top * t);
    const step = Math.ceil(data.length / 7);
    box.innerHTML = '<svg viewBox="0 0 ' + Wd + ' ' + Hd + '" preserveAspectRatio="none" class="lc"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ac)" stop-opacity=".22"/><stop offset="1" stop-color="var(--ac)" stop-opacity="0"/></linearGradient></defs>' +
      ticks.map((t) => '<line x1="' + pl + '" x2="' + (Wd - pr) + '" y1="' + y(t) + '" y2="' + y(t) + '" class="gl"/><text x="' + (pl - 8) + '" y="' + (y(t) + 4) + '" class="ax" text-anchor="end">' + (t >= 1e6 ? Math.round(t / 1e5) / 10 + 'M' : Math.round(t / 1000) + 'k') + '</text>').join('') +
      data.map((d, i) => (i % step === 0 || i === data.length - 1 ? '<text x="' + x(i) + '" y="' + (Hd - 8) + '" class="ax" text-anchor="middle">' + d.l + '</text>' : '')).join('') +
      '<path d="' + path + 'L' + x(data.length - 1) + ',' + y(0) + 'L' + pl + ',' + y(0) + 'Z" fill="url(#lg)"/><path d="' + path + '" class="ln"/>' +
      '<line class="xh" y1="' + pt + '" y2="' + (Hd - pb) + '"/><circle class="dot" r="5"/><circle class="end" cx="' + pts[pts.length - 1][0] + '" cy="' + pts[pts.length - 1][1] + '" r="5"/></svg><div class="tip"></div>';
    const svg = $('svg', box), tip = $('.tip', box), xh = $('.xh', box), dot = $('.dot', box);
    const move = (e) => {
      const r = svg.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * Wd;
      const i = KX.clamp(Math.round(((px - pl) / (Wd - pl - pr)) * (data.length - 1)), 0, data.length - 1);
      xh.setAttribute('x1', pts[i][0]); xh.setAttribute('x2', pts[i][0]); dot.setAttribute('cx', pts[i][0]); dot.setAttribute('cy', pts[i][1]);
      box.classList.add('hov');
      tip.innerHTML = '<small>' + data[i].l + '</small><b class="tnum">' + W(data[i].v) + '</b><span>' + data[i].c + '건</span>';
      const lx = (pts[i][0] / Wd) * r.width;
      tip.style.left = KX.clamp(lx, 60, r.width - 60) + 'px'; tip.style.top = (pts[i][1] / Hd) * r.height - 12 + 'px';
    };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', () => box.classList.remove('hov'));
  }
  /* ---------- 부드러운 선 그래프 (매출 추이) ----------
     · 칸 폭에 맞춰 그려요 (글자 · 점이 찌그러지지 않게) · 폭이 바뀌면 다시 그려요
     · 가장 높은 날에 점선 + '최고' 말풍선, 마우스를 올리면 그 날 값 */
  function smoothChart(box, data) {
    if (box._ro) box._ro.disconnect();
    const draw = () => {
      box.classList.remove('hov');
      const ch = box.clientHeight, Wd = Math.max(280, box.clientWidth || 700), Hd = ch > 70 ? ch : 236, sm = Hd < 170, pl = 44, pr = 14, pt = sm ? 12 : 30, pb = sm ? 26 : 34; // sm = 세로 반 카드: 여백 · 눈금을 줄여요
      const mxv = Math.max(1, ...data.map((d) => d.v));
      const unit = (() => { const raw = (mxv * 1.05) / (sm ? 2 : 4), p = Math.pow(10, Math.floor(Math.log10(raw))); return [1, 2, 5, 10].map((k) => k * p).find((u) => u >= raw); })();
      const top = Math.max(unit, Math.ceil((mxv * 1.05) / unit) * unit);
      const nT = Math.round(top / unit), ticks = Array.from({ length: nT + 1 }, (_, i) => i * unit);
      const x = (i) => pl + (i * (Wd - pl - pr)) / Math.max(1, data.length - 1);
      const y = (v) => pt + (1 - v / top) * (Hd - pt - pb);
      const P = data.map((d, i) => [x(i), y(d.v)]);
      // 넘치지 않는 부드러운 곡선 (단조 3차)
      const n = P.length, dx = [], m = [], t = [];
      for (let i = 0; i < n - 1; i++) { dx[i] = P[i + 1][0] - P[i][0]; m[i] = (P[i + 1][1] - P[i][1]) / dx[i]; }
      t[0] = m[0] || 0; t[n - 1] = m[n - 2] || 0;
      for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
      let path = 'M' + P[0][0].toFixed(1) + ',' + P[0][1].toFixed(1);
      for (let i = 0; i < n - 1; i++) { const h3 = dx[i] / 3; path += 'C' + (P[i][0] + h3).toFixed(1) + ',' + (P[i][1] + t[i] * h3).toFixed(1) + ' ' + (P[i + 1][0] - h3).toFixed(1) + ',' + (P[i + 1][1] - t[i + 1] * h3).toFixed(1) + ' ' + P[i + 1][0].toFixed(1) + ',' + P[i + 1][1].toFixed(1); }
      const lab = (v) => (v === 0 ? '0' : v >= 1e8 ? Math.round(v / 1e7) / 10 + '억' : Math.round(v / 1e4).toLocaleString() + '만');
      const step = Math.max(1, Math.ceil((data.length - 1) / Math.min(7, Math.floor((Wd - pl - pr) / 70))));
      const pk = data.reduce((a, d, i) => (d.v > data[a].v ? i : a), 0), uid = 'dv' + Math.random().toString(36).slice(2, 7);
      box.innerHTML = '<svg class="dvl" width="' + Wd + '" height="' + Hd + '" viewBox="0 0 ' + Wd + ' ' + Hd + '"><defs>' +
        '<linearGradient id="' + uid + 's" x1="0" x2="1" y1="0" y2="0"><stop offset="0" style="stop-color:var(--dv1)"/><stop offset="1" style="stop-color:var(--dv2)"/></linearGradient>' +
        '<linearGradient id="' + uid + 'a" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--dva)" stop-opacity=".2"/><stop offset="1" style="stop-color:var(--dva)" stop-opacity="0"/></linearGradient></defs>' +
        ticks.map((v) => '<line class="gl" x1="' + pl + '" x2="' + (Wd - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="ax" x="' + (pl - 10) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + lab(v) + '</text>').join('') +
        data.map((d, i) => ((i % step === 0 && (data.length - 1 - i >= step / 2 || i === data.length - 1)) || i === data.length - 1 ? '<text class="ax" x="' + x(i) + '" y="' + (Hd - 8) + '" text-anchor="middle">' + d.l + '</text>' : '')).join('') +
        '<path d="' + path + 'L' + P[n - 1][0] + ',' + y(0) + 'L' + P[0][0] + ',' + y(0) + 'Z" fill="url(#' + uid + 'a)"/>' +
        '<path class="ln" d="' + path + '" stroke="url(#' + uid + 's)"/>' +
        (data[pk].v > 0 ? '<line class="pkl" x1="' + P[pk][0] + '" x2="' + P[pk][0] + '" y1="' + P[pk][1] + '" y2="' + y(0) + '"/><circle class="pkd" cx="' + P[pk][0] + '" cy="' + P[pk][1] + '" r="6"/>' : '') +
        '<circle class="end" cx="' + P[n - 1][0] + '" cy="' + P[n - 1][1] + '" r="5"/>' +
        '<line class="xh" y1="' + pt + '" y2="' + y(0) + '"/><circle class="dot" r="6"/></svg>' +
        (data[pk].v > 0 && !sm ? '<div class="dv-tip pk" style="left:' + KX.clamp(P[pk][0], 80, Wd - 80) + 'px;top:' + P[pk][1] + 'px"><small>최고 ' + data[pk].m + '</small><b class="tnum">' + W(data[pk].v) + '</b></div>' : '') +
        '<div class="dv-tip hv"></div>';
      const svg = $('svg', box), tip = $('.dv-tip.hv', box), xh = $('.xh', box), dot = $('.dot', box);
      const move = (e) => {
        const r = svg.getBoundingClientRect(), px = e.clientX - r.left;
        const i = KX.clamp(Math.round(((px - pl) / (Wd - pl - pr)) * (n - 1)), 0, n - 1);
        xh.setAttribute('x1', P[i][0]); xh.setAttribute('x2', P[i][0]); dot.setAttribute('cx', P[i][0]); dot.setAttribute('cy', P[i][1]);
        box.classList.add('hov');
        tip.innerHTML = '<small>' + data[i].m + (i === n - 1 ? ' 오늘' : '') + '</small><b class="tnum">' + W(data[i].v) + '</b><span>' + data[i].c + '건</span>';
        tip.style.left = KX.clamp(P[i][0], 80, Wd - 80) + 'px'; tip.style.top = P[i][1] + 'px';
      };
      svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move);
      svg.addEventListener('pointerleave', () => box.classList.remove('hov'));
    };
    draw();
    let lw = box.clientWidth, lh = box.clientHeight;
    box._ro = new ResizeObserver(() => { if (Math.abs(box.clientWidth - lw) > 2 || Math.abs(box.clientHeight - lh) > 2) { lw = box.clientWidth; lh = box.clientHeight; draw(); } });
    box._ro.observe(box);
  }
  /* ---------- 시간대 막대 (시간대별 평균 매출) ----------
     · 왼쪽에 0 · 5만 · 10만 … 눈금, 값이 클수록 진한 파랑, 가장 높은 시간은 청록 */
  function hourBars(box, data) {
    const mxv = Math.max(1, ...data.map((d) => d.v));
    // 눈금은 4~5칸이 되도록 1 · 2 · 5 단위로 골라요
    const unit = (() => { const raw = (mxv * 1.05) / 4, p = Math.pow(10, Math.floor(Math.log10(raw))); return [1, 2, 5, 10].map((k) => k * p).find((u) => u >= raw); })();
    const top = Math.max(unit, Math.ceil((mxv * 1.05) / unit) * unit), nT = Math.round(top / unit);
    const pk = data.reduce((a, d, i) => (d.v > data[a].v ? i : a), 0);
    const lab = (v) => (v === 0 ? '0' : Math.round(v / 1e4).toLocaleString() + '만');
    box.innerHTML = '<div class="hb"><div class="hb-y">' + Array.from({ length: nT + 1 }, (_, i) => '<span style="bottom:' + (i / nT) * 100 + '%">' + lab(i * unit) + '</span>').join('') + '</div>' +
      '<div class="hb-g">' + Array.from({ length: nT + 1 }, (_, i) => '<i style="bottom:' + (i / nT) * 100 + '%"></i>').join('') +
      data.map((d, i) => '<div class="hb-c' + (i === pk && d.v > 0 ? ' pk' : '') + '" style="--k:' + (d.v / mxv).toFixed(3) + ';--d:' + i * 0.03 + 's"><i style="height:' + Math.max(1.2, (d.v / top) * 100) + '%"></i></div>').join('') + '</div>' +
      '<div class="hb-x">' + data.map((d, i) => '<span class="' + (i === pk && d.v > 0 ? 'pk' : '') + '">' + String(d.h).padStart(2, '0') + '시</span>').join('') + '</div></div><div class="dv-tip hv"></div>';
    const tip = $('.dv-tip.hv', box), g = $('.hb-g', box);
    $$('.hb-c', box).forEach((c, i) => {
      c.onpointerenter = () => {
        box.classList.add('hov');
        tip.innerHTML = '<small>' + data[i].h + ':00–' + (data[i].h + 1) + ':00</small><b class="tnum">' + W(Math.round(data[i].v / 100) * 100) + '</b><span>하루 평균</span>';
        const bar = $('i', c), br = bar.getBoundingClientRect(), bx = box.getBoundingClientRect();
        tip.style.left = br.left - bx.left + br.width / 2 + 'px'; tip.style.top = br.top - bx.top + 'px';
      };
      c.onpointerleave = () => box.classList.remove('hov');
    });
  }
  function barChart(box, data) {
    const mx = Math.max(1, ...data.map((d) => d.v));
    const pk = data.reduce((a, d, i) => (d.v > data[a].v ? i : a), 0);
    box.innerHTML = '<div class="bc">' + data.map((d, i) => '<div class="bcol" title="' + d.l + ' · ' + W(d.v) + '"><span class="bv tnum">' + (i === pk ? Math.round(d.v / 1000) + 'k' : '') + '</span><i style="height:' + Math.max(2, (d.v / mx) * 100) + '%;animation-delay:' + i * 0.03 + 's" class="' + (i === pk ? 'pk' : '') + '"></i><small>' + (i % 2 ? '' : d.l.replace('시', '')) + '</small></div>').join('') + '</div><div class="tip"></div>';
    const tip = $('.tip', box);
    $$('.bcol', box).forEach((c, i) => {
      c.onpointerenter = () => { box.classList.add('hov'); tip.innerHTML = '<small>' + data[i].l + '</small><b class="tnum">' + W(data[i].v) + '</b><span>하루 평균</span>'; tip.style.left = c.offsetLeft + c.offsetWidth / 2 + 'px'; tip.style.top = c.offsetTop + 10 + 'px'; };
      c.onpointerleave = () => box.classList.remove('hov');
    });
  }

  /* =========================================================
     주문
     ========================================================= */
  let ofilter = 'all';
  function orders() {
    const calls = (KX.state.calls || []).filter((c) => !c.done);
    main.innerHTML = head('주문', '키오스크 주문이 실시간으로 들어와요', '<div class="seg" data-k="f"></div>') +
      (calls.length ? '<div class="call-al big"><img src="' + KX.char('c20_support') + '" alt=""><span><b>직원 호출 ' + calls.length + '건</b><small>' + new Date(calls[0].ts).toLocaleTimeString('ko-KR') + '</small>' + callMsgs(calls) + '</span><button class="kb pri">확인했어요</button></div>' : '') +
      '<div class="olist"></div>';
    $('[data-k=f]', main).appendChild(ui.seg([{ v: 'all', l: '전체' }, { v: 'new', l: '새 주문' }, { v: 'done', l: '완료' }], ofilter, (v) => { ofilter = v; paint(); }));
    const cb = $('.call-al button', main); if (cb) cb.onclick = async () => { KX.state.calls.forEach((c) => (c.done = true)); await KX.save('calls-done'); badge(); orders(); };
    const pm = PAYN; // 결제수단 이름은 한 곳(PAYN)에서 — 포스 현금 결제도 제대로 보여요
    function paint() {
      const box = $('.olist', main);
      const os = KX.state.orders.filter((o) => ofilter === 'all' || o.status === ofilter);
      if (!os.length) { box.innerHTML = '<div class="empty card"><img src="' + KX.char('c10_sleep') + '" alt=""><p>' + (KX.state.orders.length ? '해당하는 주문이 없어요' : '아직 키오스크 주문이 없어요<br><small>키오스크 화면을 다른 탭에서 열고 주문해 보세요</small>') + '</p></div>'; return; }
      box.innerHTML = '';
      os.forEach((o) => {
        const c = h('<div class="ocard ' + o.status + '"><div class="oc-h"><em class="tnum">#' + o.no + '</em><span class="tag ' + (o.type === 'take' ? 'take' : '') + '">' + (o.type === 'take' ? '포장' : '매장') + '</span><small>' + new Date(o.ts).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' · ' + (pm[o.pay] || o.pay || '') + (o.lang !== 'ko' ? ' · ' + o.lang.toUpperCase() : '') + '</small><b class="tnum">' + W(o.total) + '</b></div>' +
          '<ul>' + o.lines.map((l) => '<li><span>' + esc(l.name) + (l.opts.length ? '<small>' + esc(l.opts.join(' · ')) + '</small>' : '') + '</span><b>×' + l.qty + '</b></li>').join('') + '</ul>' +
          '<div class="oc-a">' + (o.status === 'new' ? '<button class="kb pri sm" data-a="done">' + KX.ic('check') + '완료 (호출)</button><button class="kb ghost sm" data-a="cancel">취소</button>' : '<span class="st">' + (o.status === 'done' ? '✅ 완료' : '취소됨') + '</span>') + '</div></div>');
        const d = $('[data-a=done]', c); if (d) d.onclick = async () => { o.status = 'done'; await KX.save('order-status'); badge(); paint(); ui.toast('#' + o.no + ' 완료 처리했어요'); };
        const x = $('[data-a=cancel]', c); if (x) x.onclick = async () => { if (!(await ui.ask({ title: '#' + o.no + ' 주문을 취소할까요?', msg: '매출에서 빠져요. [API] 실제 결제 취소는 결제 단말에서 함께 해 주세요.', danger: true, ok: '주문 취소' }))) return; o.status = 'cancel'; await KX.save('order-status'); badge(); paint(); };
        box.appendChild(c);
      });
    }
    paint();
  }

  /* ---------- 메뉴 ---------- */
  function menu() {
    main.innerHTML = head('메뉴 관리', '사진·가격·옵션·품절을 바꾸면 키오스크에 바로 반영돼요') + '<div class="card mwrap"></div>';
    KX.menuAdmin.mount($('.mwrap', main));
  }

  /* ---------- 화면 디자인 ---------- */
  function design() {
    const tp = KX.DATA.templates.find((t) => t.id === KX.state.templateId);
    main.innerHTML = head('화면 디자인', '키오스크 첫 화면을 휴대폰 바탕화면처럼 꾸며요') +
      '<div class="dz"><div class="dev"><div class="dev-in"><iframe title="키오스크 미리보기" src="index.html#embed"></iframe></div></div>' +
      '<div class="dz-side"><div class="card"><h3>지금 쓰는 디자인</h3><div class="cur-tp"><span class="sw-ac" style="background:' + KX.state.theme.accent + '"></span><div><b>' + esc(tp ? tp.name : '나만의 디자인') + '</b><small>' + KX.state.pages.home.widgets.length + '개 위젯 · ' + (KX.DATA.tones[KX.state.theme.tone] || {}).name + '</small></div></div>' +
      '<button class="kb pri lg block" data-a="edit">' + KX.ic('edit') + '첫 화면 편집하기</button><p class="hint">미리보기 화면 안에서 위젯을 끌어 옮기고, 모서리로 크기를 조절할 수 있어요. 마우스·손가락 모두 돼요.</p></div>' +
      '<div class="card"><h3>빠른 색 바꾸기</h3><div class="qcol"></div></div>' +
      '<div class="card"><h3>다른 화면</h3><div class="row wrap"><button class="kb ghost sm" data-a="menupg">메뉴 화면 보기</button><button class="kb ghost sm" data-a="homepg">첫 화면 보기</button></div><p class="hint">키오스크 화면에서 관리자로 로그인하면 각 화면의 ⚙ 버튼으로 그 자리에서 고칠 수 있어요.</p></div></div></div>';
    const fr = $('iframe', main);
    $('[data-a=edit]', main).onclick = () => { fr.contentWindow.KX && fr.contentWindow.KX.editor.open(); fr.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    const fk = () => { const w = fr.contentWindow; if (w && w.KX && w.KX.kiosk) return w.KX.kiosk; ui.toast('미리보기를 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요'); return null; };
    $('[data-a=menupg]', main).onclick = () => { const k = fk(); if (k) k.go('menu'); };
    $('[data-a=homepg]', main).onclick = () => { const k = fk(); if (k) k.go('home'); };
    const qc = $('.qcol', main);
    KX.DATA.palette.slice(0, 10).forEach((p) => { const b = h('<button title="' + p.name + '"><i style="background:' + p.hex + '"></i><span>' + p.name + '</span></button>'); b.classList.toggle('on', p.hex === KX.state.theme.accent); b.onclick = async () => { KX.state.theme.accent = p.hex; await KX.save('design'); themeAll(); $$('button', qc).forEach((x) => x.classList.toggle('on', x === b)); }; qc.appendChild(b); });
    const cu = h('<button><i class="cc-custom"></i><span>직접</span></button>'); cu.onclick = async () => { const c = await ui.colorPick(KX.state.theme.accent); if (c) { KX.state.theme.accent = c; await KX.save('design'); themeAll(); } }; qc.appendChild(cu);
  }

  /* ---------- 배너 ---------- */
  // 배너 꾸미기 창 — 키오스크 편집의 꾸미기 도구(studio.html)를 이 화면 위에 띄워요 · 저장하면 배너 id, 취소면 null
  function openStudio(id) {
    return new Promise((res) => {
      const fr = h('<iframe class="ad-studio" title="배너 꾸미기"></iframe>');
      fr.src = 'studio.html' + (id ? '?id=' + encodeURIComponent(id) : '');
      const on = async (e) => {
        if (!e.data || e.data.kx !== 'studio') return;
        removeEventListener('message', on); fr.remove();
        if (e.data.id) { await KX.load(); ui.toast('배너를 저장했어요'); }
        res(e.data.id || null);
      };
      addEventListener('message', on);
      document.body.appendChild(fr);
    });
  }
  function banner() {
    main.innerHTML = head('배너', '행사·신메뉴 배너를 직접 만들고, 첫 화면 사진 슬라이드에 넣어 보세요', '<button class="kb ghost" data-a="simple">' + KX.ic('edit') + '글자만 간단히</button><button class="kb pri" data-a="new">' + KX.ic('plus') + '새 배너 만들기</button>') + '<div class="bnr"></div>';
    // 새 배너: 견본 · 글자 · 사진 · 스티커 · 그림자 · 링크까지 — 키오스크 편집과 같은 꾸미기 도구
    $('[data-a=new]', main).onclick = async () => { if (await openStudio()) banner(); };
    $('[data-a=simple]', main).onclick = async () => { const b = await KX.banner.open(); if (b) banner(); };
    const g = $('.bnr', main);
    const ideas = [
      { t: '크리스마스 시즌', s: { eyebrow: 'MERRY CHRISTMAS', title: '따뜻한 연말,\n함께해요', sub: '12월 한정 시즌 메뉴', bg: Object.assign({ type: 'grad' }, KX.banner.presets()[3]), char: 'c16_party' } },
      { t: '할인 이벤트', s: { eyebrow: 'EVENT', title: '20% 할인\n이벤트', sub: '평일 오후 3시–5시', bg: Object.assign({ type: 'grad' }, KX.banner.presets()[4]), char: 'c05_jump' } },
      { t: '신메뉴 출시', s: { eyebrow: 'NEW MENU', title: '새로 나온\n대표 메뉴', sub: '오늘부터 만나보세요', bg: Object.assign({ type: 'grad' }, KX.banner.presets()[0]), layout: 'left', photo: (KX.state.menu.items.find((i) => i.img && i.img.indexOf('emoji:') < 0) || {}).img } }
    ];
    if (!KX.state.banners.length) g.appendChild(h('<div class="empty card wide"><img src="' + KX.char('c15_idea') + '" alt=""><p>아직 만든 배너가 없어요. 아래 아이디어로 1분 만에 시작해 보세요!</p></div>'));
    KX.state.banners.forEach((b) => {
      const deco = b.kind === 'deco';
      const c = h('<div class="bn-c"><div class="bn-img">' + (deco ? '' : '<img src="' + b.src + '" alt="">') + '</div><div class="bn-tx"><b></b><small>' + new Date(b.ts).toLocaleDateString('ko-KR') + ' · ' + b.spec.w + '×' + b.spec.h + '</small></div><div class="bn-a"><button class="ib" data-a="ed" title="고치기">' + KX.ic('edit') + '</button><button class="ib" data-a="dl" title="내려받기">' + KX.ic('download') + '</button><button class="ib" data-a="rm" title="지우기">' + KX.ic('trash') + '</button></div></div>');
      $('b', c).textContent = b.name;
      // 꾸민 배너: 바탕 + 글자 · 사진 · 스티커를 그대로 그려 보여줘요 (사진 파일이 아니라서 내려받기는 없어요)
      if (deco) {
        const dv = h('<div class="bn-dv"></div>');
        dv.style.aspectRatio = String(b.ar || 9 / 16);
        // 칸(3:4)보다 넓으면 폭에, 좁으면 높이에 맞춰요 — 비율이 찌그러지지 않게
        if ((b.ar || 9 / 16) >= 0.75) { dv.style.width = '100%'; dv.style.height = 'auto'; } else { dv.style.height = '100%'; dv.style.width = 'auto'; }
        if (b.bg) dv.style.background = KX.colOf(b.bg) || b.bg;
        if (b.src) { dv.style.backgroundImage = 'url("' + b.src + '")'; dv.style.backgroundSize = 'cover'; dv.style.backgroundPosition = 'center'; }
        if (KX.strip) dv.innerHTML = KX.strip.decoHtml(b.deco);
        $('.bn-img', c).appendChild(dv);
        $('[data-a=dl]', c).remove();
      }
      $('[data-a=ed]', c).onclick = async () => { if (deco) { if (await openStudio(b.id)) banner(); return; } const nb = await KX.banner.open(b.spec, b.id); if (nb) banner(); };
      if (!deco) $('[data-a=dl]', c).onclick = () => { const a = document.createElement('a'); a.href = b.src; a.download = b.name + '.jpg'; a.click(); };
      $('[data-a=rm]', c).onclick = async () => { if (!(await ui.ask({ title: '배너를 지울까요?', msg: '슬라이드에 쓰고 있다면 그 자리에서도 빠져요.', danger: true, ok: '지우기' }))) return; KX.state.banners = KX.state.banners.filter((x) => x.id !== b.id); dropBannerUse(b.id); await KX.save('banners'); banner(); };
      g.appendChild(c);
    });
    const ib = h('<div class="ideas"><h3>이런 배너는 어때요?</h3><div class="row wrap"></div></div>');
    ideas.forEach((i) => { const b = h('<button class="chip"></button>'); b.textContent = '✨ ' + i.t; b.onclick = async () => { const nb = await KX.banner.open(i.s); if (nb) banner(); }; $('.row', ib).appendChild(b); });
    main.appendChild(ib);
  }

  /* ---------- 공지사항 ---------- */
  // 키오스크 첫 화면의 '공지 카드' 위젯에 보여요 (흐르는 공지는 위젯 안에서 따로 써요)
  function notice() {
    const N = KX.notices();
    main.innerHTML = head('공지사항', '여기에 쓴 글이 키오스크 첫 화면의 ‘공지 카드’에 보여요', '<button class="kb pri" data-a="new">' + KX.ic('plus') + '새 공지 쓰기</button>') + '<div class="ntl"></div>';
    $('[data-a=new]', main).onclick = () => editNotice(null);
    const box = $('.ntl', main);
    const list = N.slice().sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.ts - a.ts);
    if (!list.length) box.appendChild(h('<div class="empty card wide"><img src="' + KX.char('c15_idea') + '" alt=""><p>아직 공지가 없어요. ‘새 공지 쓰기’로 첫 공지를 올려 보세요.</p></div>'));
    list.forEach((n) => {
      const d = new Date(n.ts);
      const c = h('<div class="card nt-c' + (n.on === false ? ' off' : '') + '"><div class="nt-top"><em class="nt-tag t-' + (n.tag || 'notice') + '">' + esc(KX.NOTICE_TAGS[n.tag] || '공지') + '</em>' + (n.pin ? '<span class="nt-pinb">' + KX.ic('pin') + '맨 위 고정</span>' : '') + '<small class="tnum">' + d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate() + '</small></div>' +
        '<h3></h3><p></p><div class="nt-a"><label class="nt-sw"><span>키오스크에 보이기</span></label><button class="ib" data-a="pin" title="맨 위 고정">' + KX.ic('pin') + '</button><button class="ib" data-a="ed" title="고치기">' + KX.ic('edit') + '</button><button class="ib" data-a="rm" title="지우기">' + KX.ic('trash') + '</button></div></div>');
      $('h3', c).textContent = KX.tx(n.title); $('p', c).textContent = KX.tx(n.body);
      $('.nt-sw', c).appendChild(ui.sw(n.on !== false, async (v) => { n.on = v; await KX.save('notices'); notice(); ui.toast(v ? '키오스크에 보여요' : '키오스크에서 숨겼어요'); }));
      $('[data-a=pin]', c).classList.toggle('on', !!n.pin);
      $('[data-a=pin]', c).onclick = async () => { n.pin = !n.pin; await KX.save('notices'); notice(); ui.toast(n.pin ? '맨 위에 고정했어요' : '고정을 풀었어요'); };
      $('[data-a=ed]', c).onclick = () => editNotice(n);
      $('[data-a=rm]', c).onclick = async () => {
        if (!(await ui.ask({ title: '공지를 지울까요?', msg: '“' + KX.tx(n.title) + '” 공지를 지워요. 되돌릴 수 없어요.', danger: true, ok: '지우기' }))) return;
        KX.state.notices = N.filter((x) => x.id !== n.id); await KX.save('notices'); notice(); ui.toast('지웠어요');
      };
      box.appendChild(c);
    });
  }
  function editNotice(src) {
    const n = src ? KX.clone(src) : { id: KX.uid('nt'), tag: 'notice', pin: false, on: true, ts: Date.now(), title: { ko: '' }, body: { ko: '' } };
    const el = h('<div class="nt-ed"><div class="fld"><span>종류</span><div data-k="tag"></div></div><label class="fld"><span>제목</span><input class="inp" data-k="title" maxlength="60" placeholder="예) 평일 오후 음료 20% 할인"></label>' +
      '<label class="fld"><span>내용</span><textarea class="inp" data-k="body" rows="6" placeholder="손님이 공지를 누르면 보이는 자세한 내용"></textarea></label>' +
      '<div class="ps-row"><div><b>맨 위에 고정</b><small>공지 카드에서 가장 먼저 보여요</small></div><span data-k="pin"></span></div>' +
      '<div class="ps-row"><div><b>키오스크에 보이기</b><small>끄면 저장만 하고 손님에게는 안 보여요</small></div><span data-k="on"></span></div></div>');
    $('[data-k=tag]', el).appendChild(ui.seg(Object.keys(KX.NOTICE_TAGS).map((k) => ({ v: k, l: KX.NOTICE_TAGS[k] })), n.tag, (v) => (n.tag = v)));
    const ti = $('[data-k=title]', el), bo = $('[data-k=body]', el);
    ti.value = n.title.ko || ''; bo.value = n.body.ko || '';
    $('[data-k=pin]', el).appendChild(ui.sw(!!n.pin, (v) => (n.pin = v)));
    $('[data-k=on]', el).appendChild(ui.sw(n.on !== false, (v) => (n.on = v)));
    const s = ui.sheet({ title: src ? '공지 고치기' : '새 공지 쓰기', mode: 'center', cls: 'nt-edit', body: el, foot: '<button class="kb ghost" data-a="no">취소</button><button class="kb pri" data-a="ok">' + (src ? '저장' : '올리기') + '</button>' });
    $('[data-a=no]', s.foot).onclick = () => s.close();
    $('[data-a=ok]', s.foot).onclick = async () => {
      if (!ti.value.trim()) { ui.shake(ti); return ui.toast('제목을 써 주세요', 'warn'); }
      // 한국어만 고치면 다른 언어 번역은 지워서 한국어로 보이게
      if (ti.value !== (n.title.ko || '')) n.title = { ko: ti.value.trim() };
      if (bo.value !== (n.body.ko || '')) n.body = { ko: bo.value };
      if (src) Object.assign(src, n); else KX.notices().unshift(n);
      await KX.save('notices'); s.close(); notice(); ui.toast(src ? '저장했어요' : '공지를 올렸어요');
    };
    setTimeout(() => ti.focus(), 300);
  }

  /* ---------- 자주 묻는 질문 (손님용 '말로 주문하기'가 이 답으로 대답해요) ----------
     · 알아들을 말: 쉼표로 여러 개 — 띄어쓰기는 무시하고, 세 글자 넘는 말은 오타 · 발음이 조금 달라도 알아들어요
     · 못 알아들은 말: 키오스크에서 손님이 한 말 중 알아듣지 못한 말이 모여요 → 질문에 붙이거나 새 질문으로 */
  let fqCat = '전체';
  const FQ_ACT = [{ v: '', l: '추천 메뉴' }, { v: 'staff', l: '직원에게 전하기' }, { v: 'pay', l: '결제' }, { v: 'reco', l: '추천 메뉴 (인사)' }];
  function faq() {
    const L = KX.faq.own(), misses = KX.state.faqMiss || [];
    main.innerHTML = head('자주 묻는 질문', '손님이 ‘말로 주문하기’에서 물으면 여기 적은 답으로 대답해요. 띄어쓰기 · 오타 · 발음이 조금 달라도 알아들어요',
      '<button class="kb soft" data-a="def">' + KX.ic('reset') + '기본으로</button><button class="kb pri" data-a="new">' + KX.ic('plus') + '새 질문</button>') +
      '<div class="fq-top"><div class="card fq-try"><h3>' + KX.ic('mic') + '시험해 보기</h3><p>손님이 할 말을 써 보세요. 틀리게 써도 돼요.</p><form><input class="inp" placeholder="예) 하장실 어디에요"><button class="kb pri">확인</button></form><div class="fq-res"></div></div>' +
      '<div class="card fq-tip"><h3>' + KX.ic('info') + '답에 쓸 수 있는 칸</h3><p>답에 아래 글자를 넣으면 매장 정보로 바뀌어요.</p><div class="fq-ph"><code>{가게이름}</code><code>{영업시간}</code><code>{전화번호}</code><code>{주소}</code><code>{대기}</code><code>{결제수단}</code></div><small>맵기 · 칼로리 · 알레르기 · 옵션 질문은 메뉴 관리에 적은 정보로 알아서 답해요.</small></div></div>' +
      (misses.length ? '<div class="card fq-miss"><div class="fq-mh"><h3>못 알아들은 말 <em class="tnum">' + misses.length + '</em></h3><button class="kb ghost" data-a="mclr">모두 지우기</button></div><div class="fq-ml"></div></div>' : '') +
      '<div class="fq-cats"></div><div class="ntl fq-l"></div>';
    $('[data-a=new]', main).onclick = () => editFaq(null);
    $('[data-a=def]', main).onclick = async () => {
      if (!(await ui.ask({ title: '기본 질문으로 되돌릴까요?', msg: '고친 질문과 답이 모두 처음 상태로 돌아가요. 되돌릴 수 없어요.', danger: true, ok: '되돌리기' }))) return;
      KX.faq.reset(); await KX.save('faq'); faq(); ui.toast('기본 질문으로 되돌렸어요');
    };
    // 시험해 보기
    const fm = $('.fq-try form', main), res = $('.fq-res', main);
    fm.onsubmit = (e) => {
      e.preventDefault(); const t = $('input', fm).value.trim(); if (!t) return;
      const m = KX.faq.match(t);
      if (!m) { res.innerHTML = '<p class="no">알아듣지 못해요. 이 말을 질문의 ‘알아들을 말’에 넣어 주세요.</p>'; return; }
      const pct = Math.round(m.s * 100);
      res.innerHTML = '<p><b></b><em class="' + (m.s >= 0.85 ? 'ok' : 'mid') + '">' + (m.s >= 0.85 ? '바로 답해요' : '“혹시 이거 물어보신 거예요?” 되물어요') + ' · ' + pct + '%</em></p><p class="a"></p>';
      $('b', res).textContent = m.f.q; $('.a', res).textContent = KX.faq.answer(m.f, 'ko', { wait: 5, methods: '카드, 간편결제' });
    };
    // 못 알아들은 말
    if (misses.length) {
      $('[data-a=mclr]', main).onclick = async () => { KX.state.faqMiss = []; await KX.save('faq-miss'); faq(); };
      const ml = $('.fq-ml', main);
      misses.slice(0, 20).forEach((m) => {
        const r = h('<div class="fq-mr"><span></span><small class="tnum"></small><button class="kb soft" data-a="add">질문에 붙이기</button><button class="kb soft" data-a="mk">새 질문으로</button><button class="ib" data-a="rm" title="지우기">' + KX.ic('trash') + '</button></div>');
        $('span', r).textContent = '“' + m.t + '”';
        const d = new Date(m.ts); $('small', r).textContent = (d.getMonth() + 1) + '.' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
        const drop = async () => { KX.state.faqMiss = (KX.state.faqMiss || []).filter((x) => x.t !== m.t); };
        $('[data-a=rm]', r).onclick = async () => { await drop(); await KX.save('faq-miss'); faq(); };
        $('[data-a=add]', r).onclick = async (e) => {
          const v = await ui.dd(e.currentTarget, L.map((f) => ({ v: f.id, l: f.q }))); if (!v) return;
          const f = L.find((x) => x.id === v); if (!f) return;
          const k = KX.faq.keysOf(f); if (k.indexOf(m.t) < 0) k.push(m.t); f.keys = k.join(', ');
          await drop(); await KX.save('faq'); faq(); ui.toast('“' + f.q + '”에 붙였어요');
        };
        $('[data-a=mk]', r).onclick = () => editFaq(null, m);
        ml.appendChild(r);
      });
    }
    // 분류
    const cats = ['전체'].concat(KX.faq.CATS);
    $('.fq-cats', main).appendChild(ui.seg(cats.map((c) => ({ v: c, l: c + ' ' + (c === '전체' ? L.length : L.filter((f) => f.cat === c).length) })), fqCat, (v) => { fqCat = v; faq(); }));
    const box = $('.fq-l', main);
    const list = L.filter((f) => fqCat === '전체' || f.cat === fqCat);
    if (!list.length) box.appendChild(h('<div class="empty card wide"><img src="' + KX.char('c15_idea') + '" alt=""><p>이 분류에는 질문이 없어요. ‘새 질문’으로 만들어 보세요.</p></div>'));
    list.forEach((f) => {
      const keys = KX.faq.keysOf(f);
      const c = h('<div class="card nt-c fq-c' + (f.on === false ? ' off' : '') + '"><div class="nt-top"><em class="nt-tag">' + esc(f.cat || '기타') + '</em>' + (f.act === 'staff' ? '<span class="fq-act">직원 연결</span>' : f.act === 'pay' ? '<span class="fq-act">결제 버튼</span>' : '') + '<small class="tnum">' + (f.hits ? '물어본 횟수 ' + f.hits : '') + '</small></div>' +
        '<h3></h3><p class="fq-a"></p><div class="fq-k"></div><div class="nt-a"><label class="nt-sw"><span>답하기</span></label><button class="ib" data-a="ed" title="고치기">' + KX.ic('edit') + '</button><button class="ib" data-a="rm" title="지우기">' + KX.ic('trash') + '</button></div></div>');
      $('h3', c).textContent = f.q; $('.fq-a', c).textContent = (f.a && f.a.ko) || '';
      const kb = $('.fq-k', c); keys.slice(0, 8).forEach((k) => { const i = document.createElement('i'); i.textContent = k; kb.appendChild(i); });
      if (keys.length > 8) kb.appendChild(h('<i class="more">+' + (keys.length - 8) + '</i>'));
      $('.nt-sw', c).appendChild(ui.sw(f.on !== false, async (v) => { f.on = v; await KX.save('faq'); faq(); ui.toast(v ? '이 질문에 답해요' : '이 질문에는 답하지 않아요'); }));
      $('[data-a=ed]', c).onclick = () => editFaq(f);
      $('[data-a=rm]', c).onclick = async () => {
        if (!(await ui.ask({ title: '질문을 지울까요?', msg: '“' + f.q + '” 질문을 지워요. 되돌릴 수 없어요.', danger: true, ok: '지우기' }))) return;
        KX.state.faq = L.filter((x) => x.id !== f.id); await KX.save('faq'); faq(); ui.toast('지웠어요');
      };
      box.appendChild(c);
    });
  }
  function editFaq(src, fromMiss) {
    const f = src ? KX.clone(src) : { id: KX.uid('fq'), on: true, cat: fqCat === '전체' ? '매장' : fqCat, q: fromMiss ? fromMiss.t : '', keys: fromMiss ? fromMiss.t : '', a: { ko: '' }, act: '' };
    const el = h('<div class="nt-ed fq-ed"><div class="fld"><span>분류</span><div data-k="cat"></div></div>' +
      '<label class="fld"><span>대표 질문</span><input class="inp" data-k="q" maxlength="60" placeholder="예) 화장실은 어디예요?"></label>' +
      '<label class="fld"><span>알아들을 말 <small>쉼표로 여러 개 · 틀리게 말하는 모양도 넣으면 좋아요</small></span><textarea class="inp" data-k="keys" rows="3" placeholder="예) 화장실, 화장시, 토일렛, toilet"></textarea></label>' +
      '<label class="fld"><span>답</span><textarea class="inp" data-k="a" rows="4" placeholder="예) 화장실은 나가셔서 오른쪽에 있어요. 비밀번호는 1234예요."></textarea></label>' +
      '<label class="fld"><span>영어 답 <small>비워 두면 외국인 손님에게도 한국어 답을 보여 줘요</small></span><input class="inp" data-k="en" placeholder="예) The restroom is to the right outside."></label>' +
      '<div class="fld"><span>답 아래 버튼</span><div data-k="act"></div></div>' +
      '<div class="ps-row"><div><b>답하기</b><small>끄면 저장만 하고 손님에게는 답하지 않아요</small></div><span data-k="on"></span></div></div>');
    $('[data-k=cat]', el).appendChild(ui.seg(KX.faq.CATS.map((c) => ({ v: c, l: c })), f.cat, (v) => (f.cat = v)));
    $('[data-k=act]', el).appendChild(ui.seg(FQ_ACT.slice(0, 3), f.act === 'reco' ? '' : f.act || '', (v) => (f.act = v)));
    const qi = $('[data-k=q]', el), ki = $('[data-k=keys]', el), ai = $('[data-k=a]', el), ei = $('[data-k=en]', el);
    qi.value = f.q || ''; ki.value = f.keys || ''; ai.value = (f.a && f.a.ko) || ''; ei.value = (f.a && f.a.en) || '';
    $('[data-k=on]', el).appendChild(ui.sw(f.on !== false, (v) => (f.on = v)));
    const s = ui.sheet({ title: src ? '질문 고치기' : '새 질문', mode: 'center', cls: 'nt-edit', body: el, foot: '<button class="kb ghost" data-a="no">취소</button><button class="kb pri" data-a="ok">저장</button>' });
    $('[data-a=no]', s.foot).onclick = () => s.close();
    $('[data-a=ok]', s.foot).onclick = async () => {
      if (!qi.value.trim()) { ui.shake(qi); return ui.toast('대표 질문을 써 주세요', 'warn'); }
      if (!ai.value.trim()) { ui.shake(ai); return ui.toast('답을 써 주세요', 'warn'); }
      f.q = qi.value.trim(); f.keys = ki.value.split(/[,\n]/).map((x) => x.trim()).filter(Boolean).join(', ');
      // 한국어 답을 고치면 일본어 · 중국어 번역은 지워요 (예전 답이 나오지 않게)
      const ko = ai.value.trim(), en = ei.value.trim();
      if (!f.a || ko !== f.a.ko) f.a = { ko }; if (en) f.a.en = en; else delete f.a.en;
      if (src) Object.assign(src, f); else KX.faq.own().unshift(f);
      if (fromMiss) KX.state.faqMiss = (KX.state.faqMiss || []).filter((x) => x.t !== fromMiss.t);
      await KX.save('faq'); s.close(); faq(); ui.toast('저장했어요');
    };
    setTimeout(() => qi.focus(), 300);
  }

  /* ---------- 리젠이 AI ---------- */
  let A = null;
  function ai() {
    main.innerHTML = head('리젠이 AI 비서', '매출 질문, 세무 자료, 품절·가격 변경, 배너 만들기를 말로 시켜 보세요') +
      '<div class="aiw"><div class="card chatbox"></div><div class="ai-side"><div class="card"><img src="' + KX.char('c11_laptop') + '" alt="" class="ai-ch"><h3>이렇게 물어보세요</h3><div class="ex"></div></div>' +
      '<div class="card note"><b>AI 연결 안내</b><p>지금은 매장 데이터를 직접 계산해서 답해요. 서버에 Claude API를 연결하면(<code>js/config.js</code>의 <code>aiUrl</code>) 더 자유로운 질문에도 답할 수 있어요.</p></div></div></div>';
    A = KX.ai.chat($('.chatbox', main), { engine: KX.ai.adminEngine({ refresh: () => {} }), greeting: KX.ai.adminGreeting(), sug: KX.ai.adminSug.slice(0, 4), pose: 'c11_laptop' });
    const ex = $('.ex', main);
    KX.ai.adminSug.concat(['어제 몇 건 팔았어?', '11월 매출', '결제 수단 비율', '덜 팔린 메뉴']).forEach((q) => { const b = h('<button class="chip"></button>'); b.textContent = q; b.onclick = () => A.ask(q); ex.appendChild(b); });
  }

  /* ---------- 매장 설정 ---------- */
  function store() {
    main.innerHTML = head('매장 설정', '바꾸는 즉시 키오스크에 반영돼요') + '<div class="card ssw"></div>';
    KX.storeSettings.mount($('.ssw', main), () => { const b = $('.brand b', app); if (b) b.textContent = KX.state.store.name; });
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
