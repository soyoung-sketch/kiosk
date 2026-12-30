/* =========================================================
   kiosk.js — 고객용 키오스크 화면
   첫 화면(위젯) → 메뉴 → 옵션 → 장바구니 → 결제 → 완료
   관리자 로그인 → 오른쪽 관리 레일의 ⚙ 로 '지금 보이는 화면'을 그 자리에서 편집
     · 첫 화면: 휴대폰 바탕화면처럼 위젯 편집 (빈 곳을 길게 눌러도 들어가요)
     · 메뉴 화면: 카드가 흔들리며 바로 고치기 · 끌어서 순서 바꾸기 · 품절 토글
     · 결제/완료 화면: 설정 시트
   ========================================================= */
(function () {
  'use strict';
  const KX = window.KX, { $, $$, h, esc, won, ui } = KX;
  const t = (k, v) => KX.t(k, v);
  const K = (KX.kiosk = {});
  const qs = new URLSearchParams(location.search);
  const EMBED = qs.has('embed') || location.hash === '#embed';
  const WON = (n) => won(n) + (KX.lang === 'ko' ? '원' : '');

  let memb = '', usePts = 0; // 포인트: 넣은 휴대폰 번호 · 이번에 쓰는 포인트
  let stage, scr, fx = null, cur = 'home', cart = [], orderType = 'dine', idleT = 0, easy = false;
  let homeTimer = 0, booted = false, menuEdit = false;

  /* ---------- 무대: 가로 1080 고정, 세로는 화면 비율에 맞춰(휴대폰이면 길게) ---------- */
  function fit() {
    const vp = $('#vp'), vw = vp.clientWidth, vh = vp.clientHeight;
    let H = 1920;
    if (vh / vw > 1.25) H = Math.round(KX.clamp((1080 * vh) / vw, 1700, 2400));
    const changed = H !== KX.stageH;
    KX.stageH = H; KX.GRID.rh = H / 40;
    stage.style.height = H + 'px';
    stage.style.setProperty('--rh', H / 40 + 'px'); // 한 줄 높이 (자물쇠 등 줄 맞춤용)
    const s = Math.min(vw / 1080, vh / H);
    KX.stageScale = s;
    stage.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
    if (changed && booted) {
      if (KX.editor && KX.editor.active) KX.editor.relayout && KX.editor.relayout();
      else if (cur === 'home') renderHome();
    }
  }

  async function boot() {
    stage = $('#stage'); scr = $('#scr');
    KX.uiRoot = stage;
    await KX.load();
    KX.lang = 'ko';
    applyTheme();
    fit(); window.addEventListener('resize', KX.debounce(fit, 120));
    booted = true;
    if (EMBED) document.body.classList.add('embed');
    go('home');
    adminBar();
    // 다른 탭(관리자 화면)에서 바꾸면 바로 반영
    KX.onRemote((what) => {
      if ((KX.editor && KX.editor.active) || menuEdit || payEdit || cartEdit) return;
      applyTheme();
      if (what === 'orders' || what === 'calls' || what === 'calls-done') { if (cur === 'home') renderHome(); return; }
      KX.DATA.sales.clearCache();
      if (cur === 'home') renderHome(); else if (cur === 'menu') renderMenu(true);
      adminBar();
    });
    ['pointerdown', 'keydown'].forEach((e) => stage.addEventListener(e, bumpIdle, true));
    mouseSwipe();
    // 배너(띠 배너 · 슬라이드 꾸미기)의 링크 — 편집 중엔 움직이지 않아요
    stage.addEventListener('click', (e) => {
      const g = e.target.closest('.sb-go'); if (!g || menuEdit || g.closest('.pe-part, .sb-ed, .ed-w')) return;
      e.stopPropagation(); e.preventDefault(); goLink(g.dataset.go);
    }, true);
    if (qs.has('edit') && KX.auth.ok()) setTimeout(() => KX.editor.open(), 300);
  }

  function applyTheme() {
    KX.applyTheme(stage, KX.state.theme);
    KX.applyTheme(document.documentElement, KX.state.theme);
  }
  K.applyTheme = applyTheme;

  /* ---------- 화면 이동 ---------- */
  function swap(cls, build, dir) {
    const old = scr.firstElementChild;
    const el = h('<section class="scr ' + cls + '"></section>');
    build(el);
    if (old) {
      KX.cleanupWidgets(old);
      old.classList.add('leave'); el.classList.add('enter', dir === 'back' ? 'from-l' : 'from-r');
      setTimeout(() => old.remove(), 560);
    }
    scr.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter')));
    return el;
  }

  function go(where, arg) {
    const prev = cur;
    if (where !== 'menu') menuEdit = false;
    if (where !== 'pay') payEdit = false;
    if (where !== 'done') doneEdit = false;
    cur = where;
    if (where === 'home') {
      cart = []; memb = ''; usePts = 0; closeSheets();
      if (prev !== 'home') { // 다음 손님을 위해 처음 상태로
        const ot0 = KX.state.store.orderTypes || {}; orderType = ot0.dine === false ? 'take' : 'dine';
        if (easy) { easy = false; stage.classList.remove('easy'); }
        const L0 = (KX.state.store.langs || ['ko'])[0] || 'ko'; if (KX.lang !== L0 && !(KX.editor && KX.editor.active)) { KX.lang = L0; stage.setAttribute('lang', L0); }
      }
      renderHome(prev !== 'home' ? 'back' : '');
    }
    else if (where === 'menu') {
      if (arg === 'dine' || arg === 'take') orderType = arg;
      const ot1 = KX.state.store.orderTypes || {}; if (ot1[orderType] === false) orderType = orderType === 'dine' ? 'take' : 'dine'; // 꺼 둔 방식으로는 주문되지 않게
      renderMenu(false, prev === 'pay' ? 'back' : ''); }
    else if (where === 'pay') renderPay();
    else if (where === 'done') renderDone(arg);
    if (where !== 'home') { if (fx && fx.stop) fx.stop(); fx = null; clearInterval(homeTimer); } // 첫 화면을 떠나면 날씨 효과 멈추기
    adminBar();
    bumpIdle();
  }
  K.go = go;
  K.cur = () => cur;
  // 열린 창을 닫을 때 onClose 까지 불러요 (말로 주문하기 등이 다시 열리게)
  function closeSheets() { $$('.sheet', stage).forEach((n) => { try { if (n._close) n._close(); } catch (e) { /* 무시 */ } }); $$('.sheet, .ov', stage).forEach((n) => n.remove()); }

  /* 위젯이 부르는 동작 */
  const ctx = {
    mode: 'live',
    go(a, arg) {
      if (a === 'start') return askType();
      if (a === 'menu') return go('menu', arg);
      if (a === 'item') { if (cur !== 'menu') { go('menu'); setTimeout(() => openItem(arg), 420); } else openItem(arg); return; }
      if (a === 'lang') return setLang(arg);
      if (a === 'langs') return langSheet();
      if (a === 'assistant') return KX.ai && KX.ai.openCustomer({ openItem: (id) => { if (cur !== 'menu') go('menu'); setTimeout(() => openItem(id), 420); }, go });
      if (a === 'call') return callStaff();
      if (a === 'a11y') return toggleEasy();
      if (a === 'voice') return KX.voice && KX.voice.open();
    }
  };
  K.ctx = ctx;

  function setLang(code) {
    KX.lang = code;
    stage.setAttribute('lang', code);
    if (cur === 'home') renderHome(); else if (cur === 'menu') renderMenu(true); else if (cur === 'pay') renderPay();
    adminBar();
  }
  function langSheet() {
    const langs = KX.LANGS.filter((l) => KX.state.store.langs.indexOf(l.code) > -1);
    const s = ui.sheet({ mode: 'center', cls: 'k-lang', body: '<span class="t-code">LANGUAGE</span><h2>' + esc(t('lang')) + '</h2><div class="lang-grid">' + langs.map((l) => '<button data-l="' + l.code + '" class="tile ' + (l.code === KX.lang ? 'sk-acc on' : 'sk-white') + '"><small>' + l.short + '</small><b>' + esc(l.label) + '</b></button>').join('') + '</div>' });
    $$('button[data-l]', s.body).forEach((b) => (b.onclick = () => { s.close(); setLang(b.dataset.l); }));
  }
  function askType() {
    const ot = KX.state.store.orderTypes;
    if (!(ot.dine && ot.take)) return go('menu', ot.take ? 'take' : 'dine');
    const s = ui.sheet({ mode: 'center', cls: 'k-type', body: '<span class="t-code">ORDER TYPE</span><h2>' + esc(t('where')) + '</h2><div class="w-ot s-tiles">' +
      '<button class="tile sk-dark" data-t="dine"><span class="t-code">DINE-IN</span><b>' + esc(t('dine')) + '</b><small>' + esc(t('dineS')) + '</small><span class="ic">' + KX.ICON_DINE + '</span><i class="go">' + KX.ic('arrow', 2.4) + '</i></button>' +
      '<button class="tile sk-acc" data-t="take"><span class="t-code">TAKE-OUT</span><b>' + esc(t('take')) + '</b><small>' + esc(t('takeS')) + '</small><span class="ic">' + KX.ICON_TAKE + '</span><i class="go">' + KX.ic('arrow', 2.4) + '</i></button></div>' });
    $$('button[data-t]', s.body).forEach((b) => (b.onclick = () => { s.close(); go('menu', b.dataset.t); }));
  }
  // 직원 호출 — msg 가 있으면 손님이 전해 달라고 한 말 (quiet: 말로 주문하기 창이 직접 대답해요)
  async function callStaff(msg, quiet) {
    KX.state.calls = KX.state.calls || [];
    const c = { id: KX.uid('c'), ts: Date.now(), done: false, msg: msg || '', lang: KX.lang, type: orderType, cart: cart.reduce((a, x) => a + x.qty, 0) };
    KX.state.calls.unshift(c);
    KX.state.calls = KX.state.calls.slice(0, 30);
    await KX.save('calls');
    KX.alertPhone && KX.alertPhone(c);
    if (quiet) return c;
    ui.ask({ title: t('call'), msg: t('called'), char: 'c20_support', cancel: false, ok: t('okb') });
  }
  function toggleEasy() {
    easy = !easy;
    stage.classList.toggle('easy', easy);
    if (easy) { ui.toast(t('a11yOn')); speak(t('a11yOn')); }
    if (cur === 'menu') renderMenu(true);
  }
  function speak(text) {
    if (!(easy || KX.state.store.voice) || !('speechSynthesis' in window)) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' }[KX.lang]; u.rate = 1; speechSynthesis.speak(u); } catch (e) {}
  }

  /* =========================================================
     첫 화면
     ========================================================= */
  function homeBg(el, bg) {
    bg = bg || { type: 'tone' };
    el.style.background = '';
    if (bg.type === 'color') el.style.background = bg.value;
    else if (bg.type === 'gradient') el.style.background = 'linear-gradient(' + (bg.angle || 160) + 'deg,' + bg.from + ',' + bg.to + ')';
    else if (bg.type === 'image') el.style.background = 'linear-gradient(rgba(0,0,0,' + (bg.dim || 0) + '),rgba(0,0,0,' + (bg.dim || 0) + ')),url("' + bg.value + '") center/cover';
    else el.style.background = 'var(--bg)';
  }
  KX.homeBg = homeBg;

  // '말로 주문하기' 버튼을 쉬운 모드 왼쪽에 한 번만 넣어 줘요 (지운 뒤엔 다시 안 넣어요)
  function ensureVoiceBtn(page) {
    if (page.voiceAdded) return;
    page.voiceAdded = true;
    const ws = page.widgets, a = ws.find((w) => w.type === 'a11y');
    if (!a || ws.some((w) => w.type === 'voice')) return;
    const bgW = (w) => w.w >= 24 && w.h >= 20; // 화면 전체 배경 사진은 빼고
    const hit = (x, y, w, hh) => ws.some((o) => o !== a && !bgW(o) && x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + hh > o.y);
    let x = a.x - a.w; while (x >= 0 && hit(x, a.y, a.w, a.h)) x--;
    if (x < 0) x = Math.max(0, a.x - a.w);
    ws.push({ id: KX.uid('w'), type: 'voice', x, y: a.y, w: a.w, h: a.h, props: {} });
    KX.save('design');
  }
  function renderHome(dir) {
    const page = KX.state.pages.home;
    ensureVoiceBtn(page);
    const el = swap('scr-home', (el) => {
      el.innerHTML = '<div class="home-bg"></div><div class="home-canvas"></div><button class="corner-tap" aria-label=""></button><button class="lock-tap" aria-label="관리자">' + KX.ic('lock') + '</button>' +
        '<div class="easy-top"><img src="' + KX.char('c06_sit') + '" alt=""><b>' + esc(t('a11y')) + '</b><button class="kb ghost">' + KX.ic('x') + esc(t('a11y')) + ' OFF</button></div>';
      homeBg($('.home-bg', el), page.bg);
      const cv = $('.home-canvas', el);
      page.widgets.forEach((w, i) => { const n = KX.renderWidget(w, ctx); n.style.setProperty('--d', Math.min(i, 10) * 0.05 + 's'); n.classList.add('rv'); cv.appendChild(n); });
      cv.addEventListener('click', (e) => { if (e.target === cv) askType(); });
      longPress(cv);
      $('.easy-top .kb', el).onclick = toggleEasy;
      cornerTaps($('.corner-tap', el));
      $('.lock-tap', el).onclick = loginSheet;
    }, dir);
    if (fx && fx.stop) fx.stop(); // 전에 그리던 효과가 계속 쌓여 느려지지 않게
    fx = KX.fx.attach(el);
    weatherFx();
    clearInterval(homeTimer);
    homeTimer = setInterval(weatherFx, 10 * 60e3);
    return el;
  }
  K.renderHome = () => { if (cur === 'home') renderHome(); };
  async function weatherFx() {
    if (!fx) return;
    if (KX.state.store.weatherMode === 'off') return fx.set('off');
    const w = await KX.weather.get();
    if (fx) fx.set(w.kind, w.isDay); // 날씨를 받는 사이 첫 화면을 떠났을 수 있어요
  }
  K.weatherFx = () => { KX.weather.reset(); weatherFx(); };

  /* 관리자일 때 화면을 길게 누르면 → 휴대폰처럼 편집 모드 */
  function longPress(cv) {
    let tm = 0, sx = 0, sy = 0, fired = false;
    cv.addEventListener('pointerdown', (e) => {
      if (!KX.auth.ok()) return;
      fired = false; sx = e.clientX; sy = e.clientY;
      const ring = h('<i class="lp-ring"></i>');
      const r = stage.getBoundingClientRect(), s = KX.stageScale;
      ring.style.left = (e.clientX - r.left) / s + 'px'; ring.style.top = (e.clientY - r.top) / s + 'px';
      stage.appendChild(ring);
      const kill = () => { clearTimeout(tm); ring.remove(); window.removeEventListener('pointerup', kill); window.removeEventListener('pointermove', mv); };
      const mv = (ev) => { if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 14) kill(); };
      window.addEventListener('pointerup', kill); window.addEventListener('pointermove', mv);
      tm = setTimeout(() => { fired = true; kill(); if (navigator.vibrate) try { navigator.vibrate(30); } catch (er) {} KX.editor.open(); }, 650);
    });
    cv.addEventListener('click', (e) => { if (fired) { e.stopPropagation(); e.preventDefault(); fired = false; } }, true);
  }

  /* 관리자 숨은 입구: 왼쪽 위 모서리 5번 빠르게 */
  function cornerTaps(btn) {
    let n = 0, tm = 0;
    btn.onclick = () => { n++; clearTimeout(tm); tm = setTimeout(() => (n = 0), 2500); if (n >= 5) { n = 0; loginSheet(); } };
  }

  /* =========================================================
     관리자 로그인 (화면 키보드 — 키오스크엔 키보드가 없으니까)
     ========================================================= */
  function loginSheet() {
    if (KX.auth.ok()) return adminMenu();
    const el = h('<div class="login"><div class="lg-head"><div><span class="t-code">ADMIN · 관리자</span><h3>이 화면을 바로<br><span class="hl">편집할 수 있어요</span></h3><p>아이디와 비밀번호를 입력해 주세요</p></div><img src="' + KX.char('c19_shield') + '" alt=""></div>' +
      '<div class="lg-f"><button class="lg-in on" data-f="id"><small>아이디</small><span></span></button><button class="lg-in" data-f="pw"><small>비밀번호</small><span></span></button></div>' +
      '<div class="osk"></div>' + ((KX.state.store.adminId === 'admin' && KX.state.store.adminPw === '1234') ? '<p class="lg-hint">처음 계정 · admin / 1234</p>' : '') + '</div>');
    const val = { id: '', pw: '' };
    let f = 'id';
    const paint = () => { $('[data-f=id] span', el).textContent = val.id || ' '; $('[data-f=pw] span', el).textContent = val.pw.replace(/./g, '●') || ' '; $$('.lg-in', el).forEach((b) => b.classList.toggle('on', b.dataset.f === f)); };
    $$('.lg-in', el).forEach((b) => (b.onclick = () => { f = b.dataset.f; paint(); }));
    const rows = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
    const osk = $('.osk', el);
    rows.forEach((r, i) => { const row = h('<div class="osk-r"></div>'); r.split('').forEach((c) => { const b = h('<button></button>'); b.textContent = c; b.onclick = () => { val[f] += c; paint(); }; row.appendChild(b); }); if (i === 3) { const bs = h('<button class="wide">⌫</button>'); bs.onclick = () => { val[f] = val[f].slice(0, -1); paint(); }; row.appendChild(bs); } osk.appendChild(row); });
    const s = ui.sheet({ mode: 'bottom', cls: 'k-login', body: el, onClose: () => document.removeEventListener('keydown', onKey, true), foot: '<button class="kb ghost lg" data-a="no">닫기</button><button class="kb pri lg" data-a="ok">' + KX.ic('lock') + '로그인</button>' });
    paint();
    // 실물 키보드도 받아요 — 한글 자판 상태여도 자판 위치(code)로 영문·숫자를 넣어요
    const press = (c) => { const k = $$('.osk button', el).find((b) => b.textContent === c); if (k) { k.classList.add('hit'); setTimeout(() => k.classList.remove('hit'), 140); } };
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') { e.preventDefault(); if (f === 'id') { f = 'pw'; paint(); } else s.foot.querySelector('[data-a=ok]').click(); return; }
      if (e.key === 'Tab') { e.preventDefault(); f = f === 'id' ? 'pw' : 'id'; paint(); return; }
      if (e.key === 'Backspace') { e.preventDefault(); val[f] = val[f].slice(0, -1); press('⌫'); paint(); return; }
      if (e.key === 'Escape') return;
      let c = /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : /^(Digit|Numpad)[0-9]$/.test(e.code) ? e.code.slice(-1) : '';
      if (c && e.key.length === 1 && /^[\x21-\x7e]$/.test(e.key)) c = e.key; // 대문자 · 기호는 그대로
      if (!c) return;
      e.preventDefault(); val[f] += c; press(c.toLowerCase()); paint();
    }
    document.addEventListener('keydown', onKey, true);
    s.foot.querySelector('[data-a=no]').onclick = () => s.close();
    s.foot.querySelector('[data-a=ok]').onclick = () => {
      if (KX.auth.login(val.id, val.pw)) { s.close(); ui.toast('관리자 모드 · 오른쪽 ⚙ 로 이 화면을 고쳐요'); adminBar(); }
      else { ui.shake($('.lg-f', el)); ui.toast('아이디 또는 비밀번호가 달라요', 'err'); val.pw = ''; f = 'pw'; paint(); }
    };
  }
  K.loginSheet = loginSheet;

  /* 관리 레일 — 오른쪽 가장자리에 붙는 세로 캡슐 (어느 화면에서든 그 화면 편집) */
  function adminBar() {
    const bar = $('#adminbar');
    if (!KX.auth.ok() || (KX.editor && KX.editor.active) || menuEdit || payEdit || doneEdit) { bar.innerHTML = ''; bar.className = ''; return; }
    const names = { home: '첫 화면', menu: '메뉴 화면', pay: '결제 화면', done: '완료 화면' };
    bar.className = 'on';
    bar.innerHTML = '<div class="rail"><span class="rl-tag">ADMIN</span>' +
      '<button class="rl-b pri" data-a="edit">' + KX.ic('gear') + '<span>' + names[cur] + '<br>편집</span></button>' +
      (cur === 'menu' ? '<button class="rl-b" data-a="addw">' + KX.ic('plus') + '<span>위젯<br>추가</span></button>' : '') +
      '<button class="rl-b" data-a="more">' + KX.ic('grid') + '<span>관리</span></button>' +
      '<button class="rl-b" data-a="out">' + KX.ic('logout') + '<span>나가기</span></button></div>';
    $('[data-a=edit]', bar).onclick = editThisPage;
    $('[data-a=more]', bar).onclick = adminMenu;
    const aw = $('[data-a=addw]', bar); if (aw) aw.onclick = addWidgetSheet;
    $('[data-a=out]', bar).onclick = () => { KX.auth.logout(); adminBar(); ui.toast('고객 화면으로 돌아왔어요'); };
  }
  K.adminBar = adminBar;

  function editThisPage() {
    if (cur === 'home') return KX.editor.open();
    if (cur === 'menu') return enterMenuEdit();
    if (cur === 'pay') return enterPayEdit();
    return enterDoneEdit();
  }
  K.editThisPage = editThisPage;

  function adminMenu() {
    const names = { home: '첫 화면', menu: '메뉴 화면', pay: '결제 화면', done: '완료 화면' };
    const body = '<div class="adm-bento">' +
      '<button class="tile sk-dark c-7" data-a="edit"><span class="t-code">EDIT · 지금 화면</span><b>' + names[cur] + ' 편집</b><small>보이는 화면을 그 자리에서 고쳐요</small><span class="bic">' + KX.ic('gear') + '</span></button>' +
      '<button class="tile sk-acc c-5" data-a="ai"><span class="t-code">AI · 리젠이</span><b>리젠이 비서</b><small>“오늘 매출 얼마야?”</small><img src="' + KX.char('c11_laptop') + '" alt=""></button>' +
      '<button class="tile sk-white c-4" data-a="menuadm"><span class="t-code">MENU</span><b>메뉴 관리</b><small>사진·가격·옵션·품절</small></button>' +
      '<button class="tile sk-white c-4" data-a="banner"><span class="t-code">BANNER</span><b>배너 만들기</b><small>행사 배너 직접 디자인</small></button>' +
      '<button class="tile sk-white c-4" data-a="store"><span class="t-code">STORE</span><b>매장 설정</b><small>이름·시간·날씨·비번</small></button>' +
      '<button class="tile sk-white c-4" data-a="admin"><span class="t-code">CONSOLE</span><b>관리자 페이지</b><small>매출 대시보드 · PC·휴대폰</small></button>' +
      '<button class="tile sk-white c-4" data-a="pos"><span class="t-code">POS</span><b>포스 열기</b><small>직원용 계산 화면 · 태블릿</small></button>' +
      '<button class="tile sk-white c-4" data-a="logout"><span class="t-code">EXIT</span><b>관리자 모드 끝내기</b><small>고객 화면으로 돌아가요</small></button></div>';
    const s = ui.sheet({ title: '관리자 메뉴', sub: KX.state.store.name, mode: 'bottom', cls: 'k-adm', body });
    $$('[data-a]', s.body).forEach((b) => (b.onclick = async () => {
      s.close(); const a = b.dataset.a;
      if (a === 'edit') editThisPage();
      else if (a === 'pos') location.href = 'pos.html';
      else if (a === 'menuadm') KX.menuAdmin.openSheet(() => { if (cur === 'menu') renderMenu(true); });
      else if (a === 'banner') { await KX.banner.open(); }
      else if (a === 'ai') KX.ai.openAdmin();
      else if (a === 'store') KX.storeSettings.open(() => { applyTheme(); K.weatherFx(); if (cur === 'home') renderHome(); });
      else if (a === 'admin') location.href = 'admin.html';
      else if (a === 'logout') { KX.auth.logout(); adminBar(); ui.toast('고객 화면으로 돌아왔어요'); }
    }));
  }

  /* =========================================================
     메뉴 화면
     ========================================================= */
  function visibleItems() { return KX.state.menu.items.filter((i) => menuEdit || !i.hidden).sort((a, b) => (a.order || 0) - (b.order || 0)); }
  /* 분류별 카드 모양 · 배치 (pg.cat[분류 id]) — 비워 두면 기본 */
  const CS_DEF = { layout: 'grid', cols: 0, rad: 40, ratio: 'base', photo: 'inset', gap: 20, showDesc: true, showPrice: true, showAdd: true, showBadge: true, border: true, shadow: true, zN: 1, zP: 1, zi: 80 };
  const RATIO = { base: 1.12, square: 1, wide: 1.5, tall: 0.8 };
  function catStyle(ml, key, sec) {
    const pg = KX.state.pages.menu, cs = Object.assign({}, CS_DEF, (pg.cat || {})[key]);
    if (menuEdit) { const pen = h('<span class="ms-pen" title="이 분류 편집">' + KX.ic('edit') + '</span>'); $('h3', sec).appendChild(pen); }
    const st = ml.style;
    if (cs.cols) st.setProperty('--cols', cs.layout === 'list' ? Math.min(cs.cols, 2) : cs.cols);
    else if (cs.layout === 'list') st.setProperty('--cols', 1);
    st.setProperty('--mc-rad', cs.rad + 'px'); st.setProperty('--mc-ar', RATIO[cs.ratio] || 1.12); st.setProperty('--mc-gap', cs.gap + 'px'); st.setProperty('--mc-zi', (cs.zi || 80) / 100);
    st.setProperty('--zN', cs.zN || 1); st.setProperty('--zP', cs.zP || 1);
    if (cs.bg && KX.colOf(cs.bg)) st.setProperty('--mc-bg', KX.colOf(cs.bg));
    if (cs.fg && KX.colOf(cs.fg)) st.setProperty('--mc-fg', KX.colOf(cs.fg));
    if (cs.pc && KX.colOf(cs.pc)) st.setProperty('--mc-pc', KX.colOf(cs.pc));
    ml.classList.add('cs', 'ly-' + cs.layout);
    [['ph-full', cs.photo === 'full'], ['no-ds', !cs.showDesc], ['no-pr', !cs.showPrice], ['no-add', !cs.showAdd], ['no-bdg', !cs.showBadge], ['no-bdr', !cs.border], ['no-shd', !cs.shadow]].forEach(([c, on]) => on && ml.classList.add(c));
  }
  /* 위쪽 분류 탭 모양 (pg.tabs) */
  const tabsCls = () => { const T = KX.state.pages.menu.tabs || {}; return ' tb-' + (T.style || 'pill') + (T.star === false ? ' no-star' : ''); };
  const tabsVars = () => {
    const T = KX.state.pages.menu.tabs || {}, C = (v) => v && KX.colOf(v), v = [];
    if (C(T.bg)) v.push('--tb-bg:' + C(T.bg)); if (C(T.fg)) v.push('--tb-fg:' + C(T.fg)); if (C(T.on)) v.push('--tb-on:' + C(T.on)); if (C(T.onFg)) v.push('--tb-onfg:' + C(T.onFg));
    v.push('--tb-z:' + (T.z || 1)); v.push('--tb-gap:' + (T.gap == null ? 6 : T.gap) + 'px');
    return v.join(';');
  };
  /* 메뉴 화면 위젯 (pg.mw) — 공지 띠 · 예상 대기 시간 · 원산지 안내 · 말로 주문하기 · 직원 호출 */
  function mw() {
    const pg = KX.state.pages.menu, m = (pg.mw = pg.mw || {});
    m.notice = m.notice || { on: false, t: { ko: '오늘 오후 2시까지 아메리카노 1+1 이벤트!' }, speed: 18, bg: '', fg: '', z: 1, icOn: true };
    m.wait = m.wait || { on: false, t: { ko: '지금 주문하면 약 {n}분' }, n: 5, auto: true, bg: '', fg: '', z: 1 };
    m.origin = m.origin || { on: false, t: { ko: '원산지 · 알레르기 안내' }, body: { ko: '쌀: 국내산 / 돼지고기: 국내산 / 소고기: 호주산\n우유 · 대두 · 밀 · 계란이 들어간 메뉴가 있어요.' }, fg: '', z: 1 };
    m.strip = m.strip || KX.strip.def();
    // 띠 배너는 여러 개 — 둘째부터는 strip2, strip3 … (m.sbx 에 이름 목록)
    m.sbx = m.sbx || []; m.sbx.forEach((k) => { m[k] = m[k] || KX.strip.def(); });
    m.voice = m.voice || { on: true };
    m.call = m.call || { on: false, t: { ko: '직원 호출' } };
    return m;
  }
  const isSB = (k) => k === 'strip' || /^strip\d+$/.test(k || '');
  const sbKeys = () => ['strip'].concat(mw().sbx);
  const sbName = (k) => (k === 'strip' ? '띠 배너' : '띠 배너 ' + (mw().sbx.indexOf(k) + 2));
  const esc2 = (x) => esc(x == null ? '' : String(x));
  function waitMin() { const w = mw().wait; if (!w.auto) return w.n; const d0 = new Date().setHours(0, 0, 0, 0), q = (KX.state.orders || []).filter((o) => o.status === 'new' && o.ts >= d0).length; return Math.max(w.n, Math.round(w.n + q * 1.5)); }
  const C0 = (v) => (v && KX.colOf(v)) || '';
  function ntHtml() {
    const m = mw(), C = C0;
    const tx = esc2(ltx(m.notice.t, '')); return '<div class="mw-nt' + (menuEdit ? ' pe-part' : '') + '" data-w="notice" style="--nt-bg:' + (C(m.notice.bg) || 'var(--ink)') + ';--nt-fg:' + (C(m.notice.fg) || '#fff') + ';--nt-sp:' + (m.notice.speed || 18) + 's;border-radius:' + (m.notice.rad == null ? 999 : m.notice.rad) + 'px;font-size:' + Math.round(22 * (m.notice.z || 1)) + 'px">' + (m.notice.icOn !== false ? '<i>' + KX.ic('bell') + '</i>' : '') + '<div class="mw-nt-v"><span>' + tx + '</span><span aria-hidden="true">' + tx + '</span></div></div>';
  }
  function wtHtml() {
    const m = mw(), C = C0;
    return '<div class="mw-wt' + (menuEdit ? ' pe-part' : '') + '" data-w="wait" style="' + (C(m.wait.bg) ? 'background:' + C(m.wait.bg) + ';' : '') + (C(m.wait.fg) ? 'color:' + C(m.wait.fg) + ';' : '') + 'border-radius:' + (m.wait.rad == null ? 999 : m.wait.rad) + 'px;font-size:' + Math.round(21 * (m.wait.z || 1)) + 'px">' + KX.ic('clock') + '<span>' + esc2(ltx(m.wait.t, '').split('{n}').join(waitMin())) + '</span></div>';
  }
  const posOf = (k) => (k === 'origin' ? mw().origin.pos || 'bottom' : (k === 'promo' ? (KX.state.pages.menu.promo || {}).pos : mw()[k].pos) || 'head');
  function mwBar() {
    const m = mw(), n = m.notice.on && posOf('notice') === 'head', w = m.wait.on && posOf('wait') === 'head'; if (!n && !w) return '';
    return '<div class="mwbar">' + (n ? ntHtml() : '') + (w ? wtHtml() : '') + '</div>';
  }
  // 원산지 · 알레르기 안내 — 기본은 내용이 그대로 보이는 카드 (show: 'card' | 'btn')
  function mwOrigin() {
    const m = mw(), o = m.origin; if (!o.on) return '';
    const C = (v) => (v && KX.colOf(v)) || '', z = o.z || 1;
    const st = (o.rad == null ? '' : 'border-radius:' + o.rad + 'px;') + (C(o.bg) ? 'background:' + C(o.bg) + ';' : '') + (C(o.fg) ? 'color:' + C(o.fg) + ';' : '');
    if (o.show === 'btn') return '<button type="button" class="mw-og' + (menuEdit ? ' pe-part' : '') + '" data-w="origin" style="' + st + 'font-size:' + Math.round(19 * z) + 'px">' + KX.ic('info') + '<span>' + esc2(ltx(o.t, '')) + '</span></button>';
    return '<div class="mw-ogc' + (menuEdit ? ' pe-part' : '') + '" data-w="origin" style="' + st + '"><div class="ogc-h" style="font-size:' + Math.round(24 * z) + 'px' + (C(o.tc) ? ';color:' + C(o.tc) : '') + '">' + KX.ic('info') + '<b>' + esc2(ltx(o.t, '')) + '</b></div><p style="font-size:' + Math.round(20 * (o.zB || 1)) + 'px">' + esc2(ltx(o.body, '')) + '</p></div>';
  }
  function mwBind(el) {
    (el.matches && el.matches('[data-w]') ? [el] : el.querySelectorAll('[data-w]')).forEach((n) => {
      n.addEventListener('click', (e) => { e.stopPropagation(); if (wDragged) return; if (sbOpen && n.dataset.w === sbOpen) return; openMwInsp(n.dataset.w); }, true);
      n.addEventListener('pointerdown', (e) => wDrag(e, n, n.dataset.w));
    });
    const pr = $('.mpromo', el); if (pr) pr.addEventListener('pointerdown', (e) => wDrag(e, pr, 'promo'));
    if (sbOpen) { const sb = el.matches && el.matches('[data-w="' + sbOpen + '"]') ? el : $('[data-w="' + sbOpen + '"]', el); if (sb) KX.strip.attach(sb, mw()[sbOpen], sbApi); }
  }
  /* 띠 배너 꾸미기 — 편집창이 열려 있는 동안 배너 위에서 바로 옮기고 키우고 돌려요 */
  let sbOpen = false, sbSel = null, sbPanel = null, sbPrev = null;
  // 편집창 위쪽에 띠 배너를 고정해서 보여줘요 (아래 옵션만 넘기며 보면서 고쳐요)
  function sbPrevDraw() {
    if (!sbPrev || !sbPrev.isConnected || !sbOpen) return;
    const w = mw()[sbOpen];
    sbPrev.innerHTML = KX.strip.html(w, 'sbi-pv', 'pv');
    sbPrev.closest('.ed-insp').style.setProperty('--sbpv', (w.h || 220) + 'px');
    KX.strip.attach(sbPrev.firstElementChild, w, sbApi);
  }
  const sbApi = {
    sel: () => sbSel,
    select: (id) => { sbSel = id; if (sbPanel) sbPanel.paint(); },
    save: () => { menuSave(); KX.editor.saved(); stripRedraw(); if (sbPanel) sbPanel.paintSel(); },
    refresh: () => { menuSave(); KX.editor.saved(); stripRedraw(); },
    redraw: () => stripRedraw(),
    reopen: () => { if (sbOpen) openMwInsp(sbOpen); },
    pick: async (po) => { const r = await KX.editor.pickSource(false, po); return r && r[0] ? KX.banner.resolve(r[0]) : null; },
    ai: (src) => KX.editor.aiStudio(src),
    cut: (src) => KX.editor.makeCut(src)
  };
  // 공지 띠 · 대기 시간 · 원산지 — 위젯 하나만 바꿔 끼워요 (못 찾으면 false → 화면 전체)
  function mwRedraw(k) {
    const old = $('[data-w="' + k + '"]', scr);
    const html = k === 'notice' ? ntHtml() : k === 'wait' ? wtHtml() : k === 'origin' ? mwOrigin() : '';
    if (!old || !html || !mw()[k].on) return false;
    const n = h(html);
    if (n.dataset.w !== k) return false;
    if (old.classList.contains('pe-sel')) n.classList.add('pe-sel');
    old.replaceWith(n);
    mwBind(n); // 새로 끼운 것만 (옆 위젯에 같은 동작이 두 번 붙지 않게)
    return true;
  }
  // 화면 전체를 다시 그리지 않고 띠 배너 하나만 바꿔요 → 스크롤이 움직이지 않아요
  function stripRedraw() {
    sbPrevDraw();
    const old = sbOpen && $('.mw-sb[data-w="' + sbOpen + '"]', scr); if (!old) return renderMenu(true);
    const n = h(KX.strip.html(mw()[sbOpen], menuEdit ? 'pe-part pe-sel' : '', sbOpen));
    old.replaceWith(n);
    mwBind(n.parentElement || n);
  }
  /* 편집 중 위젯 끌어서 옮기기 — 놓을 수 있는 자리(맨 위 고정 · 메뉴 맨 위 · 분류 아래 · 맨 아래)에 선이 보여요 */
  let wDragged = false;
  function wDrag(e, node, key) {
    if (!menuEdit || e.button > 0) return;
    const x0 = e.clientX, y0 = e.clientY; let on = false, ghost = null, line = null, best = null, auto = 0;
    const grid = $('.mgrid', scr);
    const slots = () => {
      const out = [], tabs = $('.mtabs', scr), gr = grid.getBoundingClientRect();
      const add = (pos, y, l) => out.push({ pos, y, l });
      if (key !== 'origin') add('head', tabs.getBoundingClientRect().top - 6, '맨 위 고정');
      const first = grid.firstElementChild; if (first) add('top', Math.max(gr.top, first.getBoundingClientRect().top - 4), '메뉴 맨 위');
      grid.querySelectorAll('.msec').forEach((sec) => { const b = sec.getBoundingClientRect().bottom + 4; if (b > gr.top && b < gr.bottom) add(sec.classList.contains('pick') ? 'pick' : sec.dataset.c, b, ($('h3', sec) || {}).textContent + ' 아래'); });
      const end = $('.mgrid-end', grid); if (end) { const b = end.getBoundingClientRect().top; if (b < gr.bottom) add('bottom', b, '메뉴 맨 아래'); }
      return out;
    };
    const mv = (ev) => {
      if (!on) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 12) return;
        on = true; wDragged = true; node.classList.add('w-drag-src');
        const r = node.getBoundingClientRect();
        ghost = node.cloneNode(true); ghost.className += ' w-ghost'; ghost.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + Math.min(r.height, 220) + 'px;z-index:9999;pointer-events:none;opacity:.85;overflow:hidden';
        ghost.dataset.dy = y0 - r.top; document.body.appendChild(ghost);
        line = h('<div class="w-drop"><span></span></div>'); document.body.appendChild(line);
      }
      ev.preventDefault();
      ghost.style.top = ev.clientY - Number(ghost.dataset.dy) + 'px';
      const gr = grid.getBoundingClientRect();
      // 가장자리에 가면 메뉴 판을 스르륵 굴려요
      cancelAnimationFrame(auto);
      const edge = ev.clientY < gr.top + 60 ? -1 : ev.clientY > gr.bottom - 80 ? 1 : 0;
      if (edge) { const roll = () => { grid.scrollTop += edge * 14; pick(ev.clientY); auto = requestAnimationFrame(roll); }; auto = requestAnimationFrame(roll); }
      pick(ev.clientY);
    };
    const pick = (y) => {
      const ss = slots(); if (!ss.length) return;
      best = ss.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a));
      const gr = grid.getBoundingClientRect();
      line.style.cssText = 'position:fixed;z-index:9998;left:' + (gr.left + 20) + 'px;width:' + (gr.width - 40) + 'px;top:' + (best.y - 3) + 'px';
      $('span', line).textContent = best.l;
    };
    const up = () => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      cancelAnimationFrame(auto);
      if (!on) return;
      ghost.remove(); line.remove(); node.classList.remove('w-drag-src');
      setTimeout(() => (wDragged = false), 50);
      if (!best) return;
      if (key === 'promo') { const pg = KX.state.pages.menu; pg.promo = pg.promo || {}; pg.promo.pos = best.pos; }
      else mw()[key].pos = best.pos;
      menuSave(); renderMenu(true); ui.toast('“' + best.l + '”에 놓았어요'); showSel(key === 'promo' ? $('.mpromo', scr) : $('[data-w=' + key + ']', scr));
    };
    window.addEventListener('pointermove', mv, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  function showOrigin() {
    const m = mw(), b = h('<div class="mw-og-b"></div>'); b.textContent = ltx(m.origin.body, '');
    const s0 = ui.sheet({ title: ltx(m.origin.t, ''), mode: 'center', cls: 'k-og', body: b });
  }
  const MW_META = {
    notice: { ic: 'bell', l: '공지 띠', sub: '메뉴 위에 한 줄 공지가 흘러가요 (이벤트 · 품절 · 영업 안내)' },
    wait: { ic: 'clock', l: '예상 대기 시간', sub: '“지금 주문하면 약 5분” — 밀린 주문 수에 맞춰 늘어나요' },
    origin: { ic: 'info', l: '원산지 · 알레르기 안내', sub: '원산지 · 알레르기 내용을 메뉴 사이에 보여줘요 · 놓을 자리를 골라요 (음식점 원산지 표시용)' },
    strip: { ic: 'image', l: '띠 배너', sub: '가로로 긴 배너 · 사진을 넣거나, 바탕 위에 글자 · 사진 · 스티커로 직접 꾸며요' },
    voice: { ic: 'mic', l: '말로 주문하기 버튼', sub: '위쪽에 마이크 버튼 · 말이나 글로 주문 (한 · 영 · 일 · 중)', bar: true },
    call: { ic: 'bell', l: '직원 호출 버튼', sub: '위쪽에 직원 호출 버튼 · 관리 화면에 알림이 가요', bar: true }
  };
  // 놓을 자리 고르기 (모든 메뉴 화면 위젯 공통)
  const POSF = (def) => ({ k: 'pos', type: 'dd', l: '놓을 자리', opts: () => [{ v: 'head', l: '맨 위 고정 (분류 탭 위)', badge: def === 'head' ? '기본' : '' }, { v: 'top', l: '메뉴 맨 위 (분류 탭 바로 아래)' }]
    .concat(KX.state.pages.menu.showPick !== false ? [{ v: 'pick', l: '“오늘의 추천” 아래' }] : [], KX.state.menu.categories.map((c) => ({ v: c.id, l: '“' + KX.tx(c.name) + '” 아래' })), [{ v: 'bottom', l: '메뉴 맨 아래', badge: def === 'bottom' ? '기본' : '' }]).map((o) => (o.badge ? o : { v: o.v, l: o.l })) });
  // 편집창에 가리지 않게 — 고르는 위젯이 편집창 위쪽 빈 곳에 보이도록 메뉴 판을 굴려요
  function showSel(node) {
    // 기다리는 사이 화면이 다시 그려지면 같은 위젯을 다시 찾아요
    const sel = node && (node.dataset.w ? '[data-w=' + node.dataset.w + ']' : node.classList.contains('mpromo') ? '.mpromo' : '');
    setTimeout(() => {
      if (node && !node.isConnected && sel) node = $(sel, scr);
      if (!node || !node.isConnected) return;
      const grid = node.closest('.mgrid'); if (!grid) return; // 맨 위 고정 줄은 늘 보여요
      const insp = $('.ed-insp.pe', scr) || $('.ed-insp.pe');
      const k0 = grid.offsetHeight / (grid.getBoundingClientRect().height || 1);
      // 맨 아래 위젯도 편집창 위로 올라올 수 있게 아래 여백을 줘요
      if (insp) grid.style.paddingBottom = Math.round(insp.getBoundingClientRect().height * k0 + 40) + 'px';
      const gr = grid.getBoundingClientRect(), r = node.getBoundingClientRect();
      const bottom = insp ? Math.min(gr.bottom, insp.getBoundingClientRect().top) : gr.bottom;
      const room = bottom - gr.top;
      const want = gr.top + Math.max(16, (room - Math.min(r.height, room)) / 2);
      const k = grid.offsetHeight / (gr.height || 1); // 화면이 줄어 보여도 실제 거리로
      const target = grid.scrollTop + (r.top - want) * k;
      grid.scrollBy({ top: (r.top - want) * k, behavior: 'smooth' });
      setTimeout(() => { if (Math.abs(grid.scrollTop - target) > 30) grid.scrollTo({ top: target, behavior: 'instant' }); }, 700); // 부드럽게 못 움직였으면 바로
    }, 420); // 편집창이 다 올라온 뒤에 재요
  }
  function openMwInsp(k) {
    const base = isSB(k) ? 'strip' : k;
    const m = mw(), w = m[k], meta = Object.assign({}, MW_META[base], isSB(k) ? { l: sbName(k) } : {}), sel = () => $('[data-w=' + k + ']', scr);
    markSel(sel());
    const F = {
      // 두 칸씩 짝지어 놓아요 (놓을 자리 | 바탕 → 글 → 나머지 둘씩)
      notice: [POSF('head'), { type: 'colors', l: '띠 바탕', items: [{ k: 'bg', l: '띠 바탕' }] }, { k: 't', type: 'ltext', l: '공지 글', col: 'fg' }, { k: 'icOn', type: 'switch', l: '종 아이콘' }, { k: 'rad', type: 'range', l: '모서리 둥글기', min: 0, max: 40, step: 2, unit: 'px' }, { k: 'speed', type: 'range', l: '흐르는 속도 (작을수록 빨라요)', min: 6, max: 40, step: 1, unit: '초' }, SZ('z', '글자 크기', 22)],
      wait: [POSF('head'), { type: 'colors', l: '바탕', items: [{ k: 'bg', l: '바탕' }] }, { k: 't', type: 'ltext', l: '안내 글 ({n} 자리에 분이 들어가요)', col: 'fg' }, { k: 'n', type: 'range', l: '기본 대기 시간', min: 1, max: 40, step: 1, unit: '분' }, { k: 'auto', type: 'switch', l: '밀린 주문만큼 자동으로 늘리기' }, { k: 'rad', type: 'range', l: '모서리 둥글기', min: 0, max: 40, step: 2, unit: 'px' }, SZ('z', '글자 크기', 21)],
      strip: [
        POSF('head'),
        { k: 'mode', type: 'seg', l: '만드는 방법', opts: [{ v: 'make', l: '직접 만들기', badge: '기본' }, { v: 'img', l: '사진 한 장' }] },
        { k: 'img', type: 'image', l: '배너 사진', when: (p) => p.mode === 'img' },
        { k: 'fit', type: 'seg', l: '사진 맞추기', opts: [{ v: 'cover', l: '꽉 채우기' }, { v: 'contain', l: '다 보이기' }], when: (p) => p.mode === 'img' },
        { type: 'colors', l: '바탕색', items: [{ k: 'bg', l: '바탕색' }], when: (p) => p.mode !== 'img' },
        { k: 'h', type: 'range', l: '높이', min: 100, max: 600, step: 10, unit: 'px' },
        { k: 'rad', type: 'range', l: '모서리 둥글기', min: 0, max: 80, step: 2, unit: 'px' }
      ],
      origin: [
        { k: 'show', type: 'seg', l: '보이는 방식', opts: [{ v: 'card', l: '내용 다 보이기', badge: '기본' }, { v: 'btn', l: '버튼만 (누르면 창)' }] },
        POSF('bottom'), { type: 'colors', l: '바탕', items: [{ k: 'bg', l: '바탕' }] },
        { k: 't', type: 'ltext', l: '제목', col: 'tc' }, { k: 'body', type: 'ltext', l: '안내 내용', multi: true, col: 'fg' }, { k: 'rad', type: 'range', l: '모서리 둥글기', min: 0, max: 60, step: 2, unit: 'px' },
        SZ('z', '제목 크기', 24), SZ('zB', '내용 크기', 20, (p) => p.show !== 'btn')
      ]
    }[base];
    if (isSB(k)) { sbOpen = k; sbSel = null; renderMenu(true); markSel(sel()); }
    const pi = KX.editor.partInsp({
      code: 'WIDGET', title: meta.l, icon: meta.ic, props: Object.assign({ rad: k === 'origin' ? 32 : isSB(k) ? 28 : 40, pos: k === 'origin' ? 'bottom' : 'head' }, w), target: sel(), top: false,
      actions: [{ ic: 'trash', title: '이 위젯 빼기', danger: true, fn: (close) => { close(); if (isSB(k) && k !== 'strip') { m.sbx = m.sbx.filter((x) => x !== k); delete m[k]; } else w.on = false; menuSave(); renderMenu(true); ui.toast(meta.l + '을(를) 뺐어요 · 오른쪽 “위젯 추가”로 다시 넣어요'); } }],
      fields: F,
      onChange: (p) => {
        // 처음엔 pos 가 비어 있어도(기본 자리) 옮긴 게 아니에요
        const pos0 = posOf(k), h0 = w.h; Object.assign(w, p);
        // 띠 배너 높이를 바꾸면 안의 글자 · 사진을 높이에 맞게 다시 배치해요
        if (isSB(k) && p.h !== h0) KX.strip.relayout(w, h0, p.h);
        menuSave(); const moved = posOf(k) !== pos0;
        if (isSB(k) && !moved) { stripRedraw(); if (sbPanel) sbPanel.paint(); return; }
        // 색 · 글 · 크기만 바꿨으면 그 위젯 하나만 다시 그려요 (화면 전체를 다시 그리면 분류 탭이 움직여 보여요)
        if (!moved && mwRedraw(k)) { markSel(sel()); return; }
        renderMenu(true); markSel(sel()); if (moved) showSel(sel()); if (sbPanel) sbPanel.paint();
      },
      onClose: () => { markSel(null); if (isSB(k) && sbOpen === k) { sbOpen = false; sbSel = null; sbPanel = null; renderMenu(true); } }
    });
    if (isSB(k)) {
      pi.el.classList.add('pe-sb');
      sbPrev = h('<div class="sbi-top"></div>'); pi.el.insertBefore(sbPrev, pi.body); sbPrevDraw();
      // 그림이나 레이어가 아닌 다른 칸(바탕색 · 높이 등)을 누르면 배너 밖으로 나간 부분을 감춰요
      pi.el.addEventListener('pointerdown', (e) => pi.el.classList.toggle('sb-cut', !e.target.closest('.sbi-pv, .sb-ls, .sb-sel')), true);
      sbPanel = KX.strip.panel(w, sbApi); pi.body.appendChild(sbPanel.el);
    }
    showSel(sel());
  }
  function renderMenu(keep, dir) {
    const m = KX.state.menu, pg = KX.state.pages.menu, st = KX.state.store;
    let scrollTop = 0;
    const oldGrid = keep && $('.mgrid', scr);
    let padB = ''; // 편집창 때문에 준 아래 여백도 그대로 (없어지면 화면이 튀어요)
    if (oldGrid) { scrollTop = oldGrid.scrollTop; padB = oldGrid.style.paddingBottom; }
    const build = (el) => {
      el.classList.toggle('editing', menuEdit);
      const cols = easy ? 2 : pg.cols || 3;
      const head = menuEdit
        ? '<header class="mh medit"><div class="me-t"></div><button class="kb pri" data-a="done">' + KX.ic('check') + '완료</button></header>'
        // 홈은 왼쪽, 로고 대신 '포장하기 / 매장에서 먹기' (둘 다 켜져 있으면 눌러서 바꾸기)
        : '<header class="mh"><button class="chipb dark" data-a="home" aria-label="' + esc(t('home')) + '">' + KX.ic('home') + '</button>' +
          '<button class="mh-type" data-a="type">' + (orderType === 'take' ? KX.ICON_TAKE : KX.ICON_DINE) + '<b>' + esc(t(orderType + 'T')) + '</b>' + (st.orderTypes.dine && st.orderTypes.take ? '<i class="sw-ic">' + KX.ic('swap') + '</i>' : '') + '</button>' +
          '<div class="mh-r">' +
          '<button class="chipb" data-a="lang">' + KX.ic('globe') + '<span>' + KX.LANGS.find((l) => l.code === KX.lang).short + '</span></button>' +
          (mw().voice.on ? '<button class="chipb vo-chip" data-a="voice">' + KX.ic('mic') + '<span>' + esc(t('voiceBtn')) + '</span></button>' : '') +
          (mw().call.on ? '<button class="chipb" data-a="call">' + KX.ic('bell') + '<span>' + esc(ltx(mw().call.t, 'call')) + '</span></button>' : '') +
          '<button class="chipb help" data-a="help"><img src="' + KX.char('c09_think') + '" alt=""><span>' + esc(t('help')) + '</span></button></div></header>';
      el.innerHTML = head + sbKeys().filter((k) => mw()[k].on && posOf(k) === 'head').map((k) => '<div class="mw-sbw">' + KX.strip.html(mw()[k], menuEdit ? 'pe-part' : '', k) + '</div>').join('') + mwBar() +
        (pg.showPromo && pg.promo && (pg.promo.slides.length || menuEdit) ? '<div class="mpromo' + (menuEdit ? ' pe-part' : '') + '">' + (menuEdit && !pg.promo.slides.length ? '<div class="mpromo-em">' + KX.ic('image') + '<b>행사 슬라이드</b><small>눌러서 사진을 넣어요</small></div>' : '') + '</div>' : '') +
        '<nav class="mtabs' + tabsCls() + '" style="' + tabsVars() + '"><div class="mtabs-in"><i class="ind"></i></div></nav>' +
        '<div class="mgrid" style="--cols:' + cols + '"></div>' +
        ('<footer class="dock' + (menuEdit ? ' dk-ed' : '') + '"><button class="dock-cart">' + KX.ic('cart') + '<em class="tnum">0</em></button><div class="dock-sum"><span class="t-code">MY ORDER</span><b class="tnum"></b></div><button class="dock-go"></button></footer>');
      const pr = $('.mpromo', el);
      if (pr && pg.promo.slides.length) pr.appendChild(KX.renderWidget({ id: 'promo', type: 'rotator', x: 0, y: 0, w: 24, h: 5, props: Object.assign({ radius: 40, dots: true, caption: true }, pg.promo) }, ctx)).style.cssText = 'position:relative;width:100%;height:100%';
      const tabs = $('.mtabs-in', el), grid = $('.mgrid', el);
      const items = visibleItems();
      let first = true, secNo = 0;
      // 맨 위 '오늘의 추천' (홈 화면의 추천 메뉴와 같은 목록)
      const pickOn = pg.showPick !== false;
      // 넓은 카드가 있으면 칸이 딱 맞게 (3칸이면 5개 = 넓은 카드 1 + 4)
      const picks = pickOn || menuEdit ? KX.todayPicks(pg.pickCount || (pg.feature !== false && cols >= 2 ? cols * 2 - 1 : cols), true) : [];
      // 고른 메뉴가 있으면 넓은 카드(맨 앞)로
      const fItem = pg.feature !== false && (pg.feat || {}).item && items.find((i) => i.id === pg.feat.item);
      if (fItem && picks.length && !Array.isArray(m.picks)) { const ix = picks.indexOf(fItem); if (ix > 0) picks.splice(ix, 1); else if (ix < 0) picks.pop(); if (ix !== 0) picks.unshift(fItem); }
      if (picks.length || menuEdit) {
        const tb = h('<button data-c="pick" class="pk"></button>'); tb.textContent = ltx(pg.pickT, 'pickTab'); if (pickOn) tabs.appendChild(tb);
        const sec = h('<section class="msec pick' + (pickOn ? '' : ' off') + '" data-c="pick"><div class="ms-h"><div><span class="t-code"></span><h3></h3></div>' +
          '</div><div class="mlist"></div></section>');
        $('.t-code', sec).textContent = 'PICK · ' + t('count', { n: picks.length });
        $('h3', sec).textContent = ltx(pg.pickT, 'pickTab');
        const ml = $('.mlist', sec); catStyle(ml, 'pick', sec);
        // 편집 화면도 손님 화면과 똑같이 (같은 개수 · 첫 메뉴는 큰 카드)
        const wide = pg.feature !== false && cols >= 2;
        picks.forEach((it, k) => {
          const c = card(it, k, wide && k === 0); const hd = $('.mc-ed .hd', c); if (hd) hd.remove();
          ml.appendChild(c);
        });
        if (menuEdit) {
          const nb = h('<button class="mc-new"><span>' + KX.ic('plus', 2.4) + '</span><b>메뉴 추가</b><small>오늘의 추천</small></button>');
          nb.onclick = () => pickChooser(picks.length);
          ml.appendChild(nb);
          const mh = $('.ms-h', sec); mh.classList.add('pe-part'); mh.onclick = () => openCatInsp(null, mh);
        }
        grid.appendChild(sec);
        if (pickOn) first = false;
      }
      m.categories.forEach((c, ci) => {
        const list = items.filter((i) => i.cat === c.id);
        if (!list.length && !menuEdit) return;
        const tb = h('<button data-c="' + c.id + '"></button>'); tb.textContent = KX.tx(c.name); tabs.appendChild(tb);
        const sec = h('<section class="msec" data-c="' + c.id + '"><div class="ms-h"><div><span class="t-code"></span><h3></h3></div>' + '</div><div class="mlist"></div></section>');
        secNo++;
        $('.t-code', sec).textContent = (secNo < 10 ? '0' : '') + secNo + ' · ' + t('count', { n: list.length });
        $('h3', sec).textContent = KX.tx(c.name);
        const ml = $('.mlist', sec); catStyle(ml, c.id, sec);
        // 첫 분류의 인기 메뉴 하나는 넓은 '시그니처' 카드로 (벤토 리듬)
        const featId = first && pg.feature !== false && cols >= 2 && !menuEdit ? (list.find((i) => fItem && i === fItem) || list.find((i) => (i.badges || []).indexOf('best') > -1 && !i.soldOut) || {}).id : null;
        list.forEach((it, k) => ml.appendChild(card(it, k, it.id === featId)));
        if (menuEdit) {
          const nb = h('<button class="mc-new"><span>' + KX.ic('plus', 2.4) + '</span><b>메뉴 추가</b><small>' + esc(KX.tx(c.name)) + '</small></button>');
          nb.onclick = () => addChoice(c);
          ml.appendChild(nb);
          const mh = $('.ms-h', sec); mh.classList.add('pe-part'); mh.onclick = () => openCatInsp(c, mh);
        }
        grid.appendChild(sec);
        first = false;
      });
      if (menuEdit) {
        const ac = h('<button class="msec-add">' + KX.ic('plus', 2.4) + '<span>분류 추가</span></button>');
        ac.onclick = () => KX.menuAdmin.editCat(null, () => renderMenu(true));
        grid.appendChild(ac);
      }
      // 위젯을 고른 자리에 (맨 위 고정 줄 · 메뉴 맨 위 · 분류 아래 · 맨 아래)
      const place = (node, ps) => {
        const after = ps === 'pick' ? $('.msec.pick', grid) : ps !== 'top' && ps !== 'bottom' ? $('.msec[data-c="' + ps + '"]', grid) : null;
        if (ps === 'top') grid.insertBefore(node, grid.firstChild); else if (after) after.after(node); else grid.appendChild(node);
      };
      const mm = mw();
      if (mm.notice.on && posOf('notice') !== 'head') place(h('<div class="mw-og-w mw-in">' + ntHtml() + '</div>'), posOf('notice'));
      if (mm.wait.on && posOf('wait') !== 'head') place(h('<div class="mw-og-w mw-in">' + wtHtml() + '</div>'), posOf('wait'));
      sbKeys().forEach((k) => { if (mm[k].on && posOf(k) !== 'head') place(h('<div class="mw-og-w mw-in">' + KX.strip.html(mm[k], menuEdit ? 'pe-part' : '', k) + '</div>'), posOf(k)); });
      if (mm.origin.on) place(h('<div class="mw-og-w">' + mwOrigin() + '</div>'), posOf('origin'));
      const prm = $('.mpromo', el);
      if (prm && posOf('promo') !== 'head') { const pw = h('<div class="mw-og-w mw-in mw-pr"></div>'); pw.appendChild(prm); place(pw, posOf('promo')); }
      grid.appendChild(h('<div class="mgrid-end"></div>'));
      tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const sec = $('.msec[data-c="' + b.dataset.c + '"]', grid); grid.scrollTo({ top: sec.offsetTop - 10, behavior: 'smooth' }); });
      const spy = () => {
        let active = null;
        $$('.msec', grid).forEach((s) => { if (s.offsetTop - grid.scrollTop < 160) active = s.dataset.c; });
        active = active || (($('.msec', grid) || {}).dataset || {}).c;
        $$('button', tabs).forEach((b) => b.classList.toggle('on', b.dataset.c === active));
        const on = $('button.on', tabs), ind = $('.ind', tabs);
        if (on) { ind.style.width = on.offsetWidth + 'px'; ind.style.transform = 'translateX(' + on.offsetLeft + 'px)'; if (on.offsetLeft < tabs.scrollLeft || on.offsetLeft + on.offsetWidth > tabs.scrollLeft + tabs.clientWidth) tabs.scrollTo({ left: on.offsetLeft - 40, behavior: 'smooth' }); }
      };
      grid.addEventListener('scroll', spy, { passive: true });
      setTimeout(spy, 60);
      if (menuEdit) {
        $('[data-a=done]', el).onclick = exitMenuEdit;
        // 행사 슬라이드(위젯) — 누르면 편집 창
        const tbE = $('.mtabs', el); tbE.classList.add('pe-part'); tbE.addEventListener('click', (e) => { e.stopPropagation(); openTabsInsp(); }, true);
        mwBind(el);
        const prE = $('.mpromo', el); if (prE) prE.onclick = (e) => { e.stopPropagation(); if (wDragged) return; openPromoInsp(); };
        $('.dock', el).onclick = (e) => { e.stopPropagation(); openDockInsp(); };
        return;
      }
      $('[data-a=home]', el).onclick = async () => { if (cart.length && !(await ui.ask({ title: t('reset') + '?', msg: t('items', { n: count() }) + ' · ' + WON(total()), char: 'c09_think', ok: t('reset'), cancel: t('cont') }))) return; go('home'); };
      $('[data-a=type]', el).onclick = (e) => { const ot = st.orderTypes; if (ot.dine && ot.take) { orderType = orderType === 'dine' ? 'take' : 'dine'; renderMenu(true); } else ui.shake(e.currentTarget); };
      $('[data-a=lang]', el).onclick = langSheet;
      $('[data-a=help]', el).onclick = () => ctx.go('assistant');
      const ogB = $('button.mw-og', el); if (ogB && !menuEdit) ogB.onclick = showOrigin;
      const vB = $('[data-a=voice]', el); if (vB) vB.onclick = () => ctx.go('voice');
      const cB = $('[data-a=call]', el); if (cB) cB.onclick = () => { callStaff(); };
      $('.dock-cart', el).onclick = openCart;
      $('.dock-sum', el).onclick = openCart;
      $('.dock-go', el).onclick = (e) => { if (!cart.length) { ui.shake(e.currentTarget); ui.shake($('.dock-cart', scr), 'buzz'); ui.toast(t('placeEmpty'), 'warn'); return; } openCart(); };
    };
    let el;
    if (keep && $('.scr-menu', scr)) { el = $('.scr-menu', scr); KX.cleanupWidgets(el); el.innerHTML = ''; build(el); }
    else el = swap('scr-menu', build, dir);
    if (padB && menuEdit) $('.mgrid', el).style.paddingBottom = padB;
    if (scrollTop) $('.mgrid', el).scrollTop = scrollTop;
    updateDock();
  }

  /* 분류 순서 바꾸기 · 지우기 (메뉴 화면 편집 모드) */
  async function moveCat(i, d) {
    const cs = KX.state.menu.categories, j = i + d;
    if (j < 0 || j >= cs.length) return;
    [cs[i], cs[j]] = [cs[j], cs[i]];
    await KX.save('menu'); renderMenu(true);
  }
  async function delCat(c) {
    const m = KX.state.menu, others = m.categories.filter((x) => x !== c);
    if (!others.length) { ui.toast('분류는 하나 이상 있어야 해요', 'warn'); return; }
    const inside = m.items.filter((i) => i.cat === c.id);
    const ok = await ui.ask({ title: '“' + KX.tx(c.name) + '” 분류를 지울까요?', msg: inside.length ? '안에 있는 메뉴 ' + inside.length + '개는 “' + KX.tx(others[0].name) + '” 분류로 옮겨져요.' : '비어 있는 분류예요.', danger: true, ok: '지우기', cancel: '취소' });
    if (!ok) return;
    inside.forEach((i) => (i.cat = others[0].id));
    m.categories = others;
    await KX.save('menu'); ui.toast('분류를 지웠어요'); renderMenu(true);
  }

  /* 메뉴 추가: 새로 만들기 / 다른 분류의 메뉴 가져오기 */
  function addChoice(c) {
    const s = ui.sheet({ mode: 'center', cls: 'addc', title: '메뉴 추가', sub: KX.tx(c.name) + '에 넣을 메뉴',
      body: '<div class="ac-pick"><button data-a="new"><span>' + KX.ic('plus', 2.4) + '</span><b>새 메뉴 만들기</b><small>이름 · 가격 · 사진을 새로 넣어요</small></button>' +
        '<button data-a="old"><span>' + KX.ic('copy', 2.2) + '</span><b>기존 메뉴 가져오기</b><small>다른 분류에 있는 메뉴를 골라 넣어요</small></button></div>' });
    $('[data-a=new]', s.body).onclick = () => { s.close(); KX.menuAdmin.editItem(null, { cat: c.id, onDone: () => renderMenu(true) }); };
    $('[data-a=old]', s.body).onclick = () => { s.close(); importItems(c); };
  }

  /* 오늘의 추천에 넣을 메뉴 고르기 — 이미 들어 있는 메뉴는 체크돼 있고, 눌러서 빼거나 넣어요 */
  function pickChooser() {
    const m = KX.state.menu;
    const cur = $$('.msec.pick .mc', document).map((x) => x.dataset.id);
    const sel = new Set(cur);
    let q = '';
    const s = ui.sheet({ mode: 'center', cls: 'imp', title: '오늘의 추천 고르기', sub: '눌러서 넣고 빼요 · 메뉴판의 메뉴는 그대로 있어요',
      body: '<div class="imp-top"><input class="inp" placeholder="메뉴 이름 검색"></div><div class="imp-list"></div>',
      foot: '<button class="kb ghost lg" data-a="no">취소</button><button class="kb pri lg" data-a="ok"></button>' });
    const list = $('.imp-list', s.body), ok = $('[data-a=ok]', s.foot);
    $('input', s.body).oninput = (e) => { q = e.target.value.trim().toLowerCase(); paint(); };
    $('[data-a=no]', s.foot).onclick = () => s.close();
    const upd = () => { ok.textContent = sel.size + '개로 정하기'; };
    function paint() {
      list.innerHTML = '';
      m.categories.forEach((cat) => {
        const its = m.items.filter((i) => i.cat === cat.id && !i.hidden && (!q || KX.tx(i.name).toLowerCase().indexOf(q) > -1)).sort((a, b) => (a.order || 0) - (b.order || 0));
        if (!its.length) return;
        const g = h('<div class="imp-g"><h4></h4><div class="imp-grid"></div></div>');
        $('h4', g).textContent = KX.tx(cat.name);
        its.forEach((it) => {
          const b = h('<button class="imp-it' + (sel.has(it.id) ? ' on' : '') + '"><div class="ph">' + KX.thumb(it) + '<i class="ck">' + KX.ic('check', 3) + '</i></div><b></b><small class="tnum"></small></button>');
          $('b', b).textContent = KX.tx(it.name); $('small', b).textContent = won(it.price) + '원' + (it.soldOut ? ' · 품절' : '');
          b.onclick = () => { sel.has(it.id) ? sel.delete(it.id) : sel.add(it.id); b.classList.toggle('on', sel.has(it.id)); upd(); };
          $('.imp-grid', g).appendChild(b);
        });
        list.appendChild(g);
      });
      if (!list.children.length) list.innerHTML = '<p class="imp-none">찾는 메뉴가 없어요</p>';
    }
    ok.onclick = async () => {
      // 원래 있던 순서는 그대로, 새로 고른 메뉴는 뒤에
      m.picks = cur.filter((id) => sel.has(id)).concat(m.items.filter((i) => sel.has(i.id) && cur.indexOf(i.id) < 0).map((i) => i.id));
      await KX.save('menu'); s.close(); renderMenu(true);
      ui.toast('오늘의 추천을 ' + m.picks.length + '개로 정했어요');
    };
    paint(); upd();
  }

  function importItems(c) {
    const m = KX.state.menu;
    const pool = m.items.filter((i) => i.cat !== c.id);
    if (!pool.length) return ui.toast('가져올 메뉴가 없어요', 'warn');
    const sel = new Set();
    let mode = 'copy', q = '';
    const s = ui.sheet({ mode: 'center', cls: 'imp', title: '기존 메뉴 가져오기', sub: KX.tx(c.name) + '에 넣을 메뉴를 골라 주세요',
      body: '<div class="imp-top"><input class="inp" placeholder="메뉴 이름 검색"><div class="imp-mode"></div></div><div class="imp-list"></div>',
      foot: '<button class="kb ghost lg" data-a="no">취소</button><button class="kb pri lg" data-a="ok" disabled>골라 주세요</button>' });
    const list = $('.imp-list', s.body), ok = $('[data-a=ok]', s.foot);
    $('.imp-mode', s.body).appendChild(ui.seg([{ v: 'copy', l: '복사해서 넣기' }, { v: 'move', l: '이 분류로 옮기기' }], mode, (v) => { mode = v; upd(); }));
    $('input', s.body).oninput = (e) => { q = e.target.value.trim().toLowerCase(); paint(); };
    $('[data-a=no]', s.foot).onclick = () => s.close();
    function upd() {
      ok.disabled = !sel.size;
      ok.textContent = sel.size ? sel.size + '개 ' + (mode === 'copy' ? '복사해서 넣기' : '옮기기') : '골라 주세요';
    }
    function paint() {
      list.innerHTML = '';
      m.categories.filter((x) => x.id !== c.id).forEach((cat) => {
        const its = pool.filter((i) => i.cat === cat.id && (!q || KX.tx(i.name).toLowerCase().indexOf(q) > -1));
        if (!its.length) return;
        const g = h('<div class="imp-g"><h4></h4><div class="imp-grid"></div></div>');
        $('h4', g).textContent = KX.tx(cat.name);
        its.forEach((it) => {
          const b = h('<button class="imp-it' + (sel.has(it.id) ? ' on' : '') + '"><div class="ph">' + KX.thumb(it) + '<i class="ck">' + KX.ic('check', 3) + '</i></div><b></b><small class="tnum"></small></button>');
          $('b', b).textContent = KX.tx(it.name); $('small', b).textContent = won(it.price) + '원';
          b.onclick = () => { sel.has(it.id) ? sel.delete(it.id) : sel.add(it.id); b.classList.toggle('on', sel.has(it.id)); upd(); };
          $('.imp-grid', g).appendChild(b);
        });
        list.appendChild(g);
      });
      if (!list.children.length) list.innerHTML = '<p class="imp-none">찾는 메뉴가 없어요</p>';
    }
    ok.onclick = async () => {
      if (!sel.size) return;
      let ord = Math.max(0, ...m.items.filter((i) => i.cat === c.id).map((i) => i.order || 0));
      pool.filter((i) => sel.has(i.id)).forEach((it) => {
        if (mode === 'move') { it.cat = c.id; it.order = ++ord; return; }
        // 복사본은 새 메뉴 (오늘의 추천에 직접 넣은 표시는 빼요)
        const cp = KX.clone(it); cp.id = KX.uid('m'); cp.cat = c.id; cp.order = ++ord; delete cp.pickAt;
        m.items.push(cp);
      });
      const n = sel.size;
      await KX.save('menu'); s.close(); renderMenu(true);
      ui.toast(n + '개 메뉴를 ' + (mode === 'copy' ? '복사해서 넣었어요' : '옮겼어요'));
    };
    paint(); upd();
  }

  function card(it, k, wide) {
    const pg = KX.state.pages.menu, fe = pg.feat || {};
    const b = h('<div role="button" tabindex="0" class="mc' + (wide ? ' wide' : '') + (it.soldOut ? ' so' : '') + (it.hidden ? ' hid' : '') + '" style="--d:' + Math.min(k, 9) * 0.045 + 's" data-id="' + it.id + '"></div>');
    const badges = (it.badges || []).map((x) => '<em class="bd bd-' + x + '">' + esc(t(x === 'new' ? 'newb' : x)) + '</em>').join('');
    const desc = KX.txo(it.desc);
    const cat = KX.state.menu.categories.find((c) => c.id === it.cat);
    const groups = (it.groups || []).length;
    b.innerHTML = '<div class="mc-ph">' + KX.thumb(it) + '<div class="bds">' + badges + '</div>' + (it.soldOut ? '<div class="so-cover"><span>' + esc(t('soldout')) + '</span></div>' : '') + '</div>' +
      '<div class="mc-tx">' + (wide && fe.showC !== false ? '<span class="t-code"></span>' : '') + '<b></b>' +
      (desc && (wide ? fe.desc !== false : pg.showDesc !== false) ? '<small class="ds"></small>' : '') +
      (wide && fe.opt !== false ? '<div class="feat">' + (pg.showKcal && it.kcal ? '<span>' + it.kcal + ' kcal</span>' : '') + (groups ? '<span>' + (KX.lang === 'ko' ? '옵션 ' + groups : groups + ' options') + '</span>' : '') + '</div>' : '') +
      '<div class="mc-f"><span class="pr tnum">' + won(it.price) + '<small>' + (KX.lang === 'ko' ? '원' : ' KRW') + '</small></span>' + (!wide && pg.showKcal && it.kcal ? '<small class="kc">' + it.kcal + ' kcal</small>' : '') + '<span class="mc-add">' + KX.ic('plus', 2.6) + '</span></div></div>';
    $('.mc-tx b', b).textContent = KX.tx(it.name) + (it.hidden ? ' · 숨김' : '');
    // 매운 메뉴는 이름 옆에 고추 표시
    if (it.spicy) $('.mc-tx b', b).appendChild(h('<i class="mc-sp" title="' + esc((KX.I18N[KX.lang] || KX.I18N.ko).spicyL[it.spicy]) + '">' + '🌶️'.repeat(it.spicy) + '</i>'));
    const ds = $('.ds', b); if (ds) ds.textContent = desc;
    // 시그니처 넓은 카드 — 메뉴 화면 설정의 '자세히'에서 고친 값
    if (wide) {
      const cd = $('.t-code', b); if (cd) cd.textContent = (fe.codeT && KX.tx(fe.codeT).trim()) || 'SIGNATURE · ' + (cat ? KX.tx(cat.name) : '');
      const C = (v) => v && KX.colOf(v);
      if (cd && C(fe.cc)) cd.style.color = C(fe.cc);
      if (C(fe.bg1) || C(fe.bg2)) b.style.background = 'linear-gradient(160deg, ' + (C(fe.bg1) || 'var(--dk1)') + ', ' + (C(fe.bg2) || C(fe.bg1) || 'var(--dk2)') + ')';
      if (fe.glow === false) b.classList.add('nog');
      if (fe.side === 'left') b.classList.add('ph-l');
      const nm = $('.mc-tx > b', b), pr = $('.mc-f .pr', b);
      if (C(fe.tc)) nm.style.color = C(fe.tc); if (ds && C(fe.dc)) ds.style.color = C(fe.dc); if (C(fe.pc)) pr.style.color = C(fe.pc);
      b.style.setProperty('--zt', fe.zT || 1); b.style.setProperty('--zd', fe.zD || 1); b.style.setProperty('--zp', fe.zP || 1);
    }
    if (menuEdit) {
      // 오른쪽 위: 지우기(X) · 카드 아무 데나 끌면 순서 바꾸기  /  사진 아래: 판매중 | 품절  /  오른쪽 아래: 고치기
      const ov = h('<div class="mc-ed"><button class="del" title="지우기">' + KX.ic('x', 2.6) + '</button></div>');
      b.appendChild(ov);
      // 오른쪽 아래 + 자리는 고치기(연필)로
      const add = $('.mc-add', b); if (add) { add.classList.add('ed-pen'); add.innerHTML = KX.ic('edit', 2.4); add.title = '고치기'; }
      // 넓은 시그니처 카드 — 꾸미기 버튼
      if (wide) { const wb = h('<button type="button" class="mc-wd">' + KX.ic('edit') + '<span>넓은 카드 꾸미기</span></button>'); wb.onclick = (e) => { e.stopPropagation(); openFeatInsp(b); }; b.appendChild(wb); }
      const so = h('<div class="mc-so"><button data-v="0">판매중</button><button data-v="1">품절</button></div>');
      $$('button', so).forEach((x) => x.classList.toggle('on', (x.dataset.v === '1') === !!it.soldOut));
      $('.mc-ph', b).appendChild(so);
      $$('button', so).forEach((x) => (x.onclick = async (e) => {
        e.stopPropagation();
        const v = x.dataset.v === '1';
        if (!!it.soldOut === v) return;
        it.soldOut = v; await KX.save('menu'); ui.toast(KX.tx(it.name) + (v ? ' 품절 처리' : ' 판매 재개'));
        // 다시 그리지 않고 그 자리에서 — 같은 메뉴 카드(추천 줄 포함)만 바꿔요
        $$('.mc[data-id="' + it.id + '"]').forEach((c) => {
          c.classList.toggle('so', v);
          const ph = $('.mc-ph', c), cv = $('.so-cover', c);
          if (v && !cv) ph.insertBefore(h('<div class="so-cover"><span>' + esc(t('soldout')) + '</span></div>'), $('.mc-so', ph));
          if (!v && cv) cv.remove();
          $$('.mc-so button', c).forEach((y) => y.classList.toggle('on', (y.dataset.v === '1') === v));
        });
      }));
      $('.del', ov).onclick = async (e) => {
        e.stopPropagation();
        if (b.closest('.msec.pick')) {
          const m0 = KX.state.menu; m0.picks = $$('.msec.pick .mc', document).map((x) => x.dataset.id).filter((id) => id !== it.id);
          await KX.save('menu'); ui.toast('오늘의 추천에서 뺐어요 · 메뉴는 그대로 있어요'); renderMenu(true); return;
        }
        if (!(await ui.ask({ title: '메뉴를 지울까요?', msg: '“' + KX.tx(it.name) + '”을(를) 메뉴판에서 완전히 지워요.', danger: true, ok: '지우기', cancel: '취소', char: 'c08_surprise' }))) return;
        KX.state.menu.items = KX.state.menu.items.filter((x) => x.id !== it.id);
        await KX.save('menu'); ui.toast('지웠어요'); renderMenu(true);
      };
      // 카드를 끌면 순서 바꾸기 — 마우스는 바로, 터치는 살짝 꾹 누른 뒤 (그냥 밀면 화면 스크롤)
      b.addEventListener('pointerdown', (e) => {
        if (e.button > 0 || e.target.closest('button, .mc-so')) return;
        const x0 = e.clientX, y0 = e.clientY, touch = e.pointerType === 'touch';
        let timer = 0, done = false;
        const clean = () => { clearTimeout(timer); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', clean); window.removeEventListener('pointercancel', clean); };
        const start = (x, y) => {
          if (done) return; done = true; clean();
          b._dragged = true;
          const off = () => { setTimeout(() => (b._dragged = false), 60); window.removeEventListener('pointerup', off); window.removeEventListener('pointercancel', off); };
          window.addEventListener('pointerup', off); window.addEventListener('pointercancel', off);
          dragCard({ clientX: x, clientY: y, preventDefault() {}, stopPropagation() {} }, b);
        };
        const mv = (ev) => {
          const d = Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0);
          if (touch) { if (d > 10) clean(); } else if (d > 8) start(ev.clientX, ev.clientY);
        };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', clean); window.addEventListener('pointercancel', clean);
        if (touch) timer = setTimeout(() => { if (navigator.vibrate) navigator.vibrate(15); start(x0, y0); }, 380);
      });
      // 터치로 끄는 동안에는 화면이 스크롤되지 않게
      b.addEventListener('touchmove', (ev) => { if (b.classList.contains('mc-hole')) ev.preventDefault(); }, { passive: false });
      b.onclick = () => { if (b._dragged) return; KX.menuAdmin.editItem(it, { onDone: () => renderMenu(true) }); };
      b.style.setProperty('--jd', (Math.random() * -0.3).toFixed(2) + 's');
    } else b.onclick = () => openItem(it.id, b);
    return b;
  }

  /* ---------- 메뉴 화면 편집 모드 ---------- */
  function enterMenuEdit() {
    if (cur !== 'menu') go('menu');
    menuEdit = true; adminBar();
    renderMenu(true);
    ui.toast('메뉴 편집 · 카드를 누르면 바로 고쳐요');
  }
  function exitMenuEdit() {
    if (KX.editor.closePart) KX.editor.closePart();
    menuEdit = false;
    renderMenu(true); adminBar();
    ui.toast('저장했어요 · 고객 화면에 바로 반영돼요');
    setTimeout(() => ui.burst(540, 300, null, stage), 120);
  }
  /* 손잡이를 끌어 같은 분류 안에서 순서 바꾸기 */
  function dragCard(e, b) {
    e.preventDefault(); e.stopPropagation();
    let list = b.parentElement; const s = KX.stageScale;
    const r0 = b.getBoundingClientRect();
    const ox = e.clientX - r0.left, oy = e.clientY - r0.top;
    const sr = stage.getBoundingClientRect();
    const ghost = b.cloneNode(true); ghost.classList.add('mc-ghost');
    Object.assign(ghost.style, { width: r0.width / s + 'px', height: r0.height / s + 'px' });
    stage.appendChild(ghost);
    b.classList.add('mc-hole');
    const place = (cx, cy) => { ghost.style.left = (cx - sr.left - ox) / s + 'px'; ghost.style.top = (cy - sr.top - oy) / s + 'px'; };
    place(e.clientX, e.clientY);
    const grid = $('.mgrid', scr);
    let scrollT = 0;
    // 다른 분류 위로 끌면 그 분류로 옮기고, '오늘의 추천' 위에 놓으면 추천에 넣어요
    const pickSec = $('.msec.pick', grid);
    // 오늘의 추천 안의 카드는 추천 안에서만 순서 바꾸기
    const inPick = !!b.closest('.msec.pick');
    let pickHot = false;
    const mv = (ev) => {
      place(ev.clientX, ev.clientY);
      const gr = grid.getBoundingClientRect();
      cancelAnimationFrame(scrollT);
      const edge = ev.clientY < gr.top + 120 ? -1 : ev.clientY > gr.bottom - 120 ? 1 : 0;
      if (edge) { const loop = () => { grid.scrollTop += edge * 14; scrollT = requestAnimationFrame(loop); }; loop(); }
      if (!inPick) {
        const pr = pickSec && pickSec.getBoundingClientRect();
        pickHot = !!(pr && ev.clientY > pr.top && ev.clientY < pr.bottom);
        if (pickSec) pickSec.classList.toggle('drop-on', pickHot);
        ghost.classList.toggle('to-pick', pickHot);
        if (pickHot) return;
        const sec = $$('.msec:not(.pick)', grid).find((x) => { const r = x.getBoundingClientRect(); return ev.clientY > r.top && ev.clientY < r.bottom; });
        if (sec) {
          const ml = $('.mlist', sec);
          if (ml !== list) { ml.insertBefore(b, $('.mc-new', ml) || null); list = ml; }
        }
      }
      const sibs = $$('.mc:not(.mc-hole)', list);
      for (const o of sibs) {
        const r = o.getBoundingClientRect();
        if (ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom) {
          const first = Array.prototype.indexOf.call(list.children, b) < Array.prototype.indexOf.call(list.children, o);
          const before = $$('.mc', list).map((x) => [x, x.getBoundingClientRect()]);
          list.insertBefore(b, first ? o.nextSibling : o);
          before.forEach(([x, rr]) => { const n = x.getBoundingClientRect(); const dx = (rr.left - n.left) / s, dy = (rr.top - n.top) / s; if (dx || dy) x.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
          break;
        }
      }
    };
    const up = async () => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      cancelAnimationFrame(scrollT);
      if (pickSec) pickSec.classList.remove('drop-on');
      const r = b.getBoundingClientRect();
      ghost.animate([{ left: ghost.style.left, top: ghost.style.top, opacity: 1 }, { left: (r.left - sr.left) / s + 'px', top: (r.top - sr.top) / s + 'px', opacity: pickHot ? 0 : 1 }], { duration: 220, easing: 'ease-out' }).onfinish = () => { ghost.remove(); b.classList.remove('mc-hole'); };
      const items = KX.state.menu.items;
      const it = items.find((y) => y.id === b.dataset.id);
      let redraw = false;
      if (inPick) {
        // 보이는 순서대로 고정 (앞 카드일수록 최근 시각 → 맨 앞)
        const now = Date.now();
        const ids = $$('.mc', list).map((x) => x.dataset.id);
        const was = KX.todayPicks(ids.length).map((x) => x.id).join();
        ids.forEach((id, i) => { const y = items.find((z) => z.id === id); if (y) y.pickAt = now - i; });
        KX.state.menu.picks = ids.slice();
        await KX.save('menu');
        if (ids.join() !== was) { ui.toast('오늘의 추천 순서를 바꿨어요'); setTimeout(() => renderMenu(true), 240); }
        return;
      }
      if (pickHot && it) {
        const had = (it.badges || []).indexOf('best') > -1 && it.pickAt;
        it.badges = (it.badges || []).filter((x) => x !== 'best').concat('best');
        it.pickAt = Date.now();
        { const cur = $$('.msec.pick .mc', document).map((x) => x.dataset.id).filter((id) => id !== it.id); KX.state.menu.picks = [it.id].concat(cur); }
        ui.toast(had ? '이미 오늘의 추천에 있어요 · 맨 앞으로 옮겼어요' : '“' + KX.tx(it.name) + '”을(를) 오늘의 추천에 넣었어요');
        redraw = true;
      }
      const sec = list.closest('.msec');
      if (!pickHot && it && sec && it.cat !== sec.dataset.c) {
        it.cat = sec.dataset.c;
        const c = KX.state.menu.categories.find((x) => x.id === it.cat);
        ui.toast('“' + KX.tx(it.name) + '”을(를) ' + (c ? KX.tx(c.name) : '다른') + ' 분류로 옮겼어요');
        redraw = true;
      }
      $$('.mc', list).forEach((x, i) => { const y = items.find((z) => z.id === x.dataset.id); if (y) y.order = i; });
      // 다른 분류 순서는 그대로 두도록 전체 다시 번호 매기기
      const cats = KX.state.menu.categories.map((c) => c.id);
      items.sort((a, z) => cats.indexOf(a.cat) - cats.indexOf(z.cat) || (a.order || 0) - (z.order || 0)).forEach((x, i) => (x.order = i));
      await KX.save('menu');
      if (redraw) setTimeout(() => renderMenu(true), 240);
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }

  /* ---------- 메뉴 상세 · 옵션 ---------- */
  // 'item:id' → 그 메뉴 창 · 'cat:id' → 메뉴 화면의 그 카테고리로
  function goLink(v) {
    const i = (v || '').indexOf(':'); if (i < 0) return;
    const t = v.slice(0, i), id = v.slice(i + 1);
    if (t === 'item') { if (KX.state.menu.items.some((x) => x.id === id)) ctx.go('item', id); return; }
    if (t === 'cat') {
      if (!KX.state.menu.categories.some((x) => x.id === id)) return;
      const jump = () => { const b = scr && $('.mtabs button[data-c="' + id + '"]', scr); if (b) b.click(); };
      if (cur !== 'menu') { go('menu'); setTimeout(jump, 450); } else jump();
    }
  }
  K.goLink = goLink;
  function openItem(id, srcEl) {
    const it = KX.state.menu.items.find((i) => i.id === id);
    if (!it) return;
    if (it.soldOut) {
      if (srcEl) ui.shake(srcEl);
      ui.ask({ title: t('soldout'), msg: t('soldoutMsg'), char: 'c08_surprise', cancel: false, ok: t('okb') });
      return;
    }
    speak(KX.tx(it.name) + ', ' + WON(it.price));
    const groups = (it.groups || []).map((gid) => KX.state.menu.groups.find((g) => g.id === gid)).filter(Boolean);
    const sel = {}; groups.forEach((g) => (sel[g.id] = []));
    let qty = 1;
    const cat = KX.state.menu.categories.find((c) => c.id === it.cat);
    const el = h('<div class="it"><div class="it-hero">' + KX.thumb(it, 'big') + '<div class="bds">' + (it.badges || []).map((x) => '<em class="bd bd-' + x + '">' + esc(t(x === 'new' ? 'newb' : x)) + '</em>').join('') + '</div></div>' +
      '<div class="it-info"><span class="t-code">' + esc((cat ? KX.tx(cat.name) : '') + (it.kcal ? ' · ' + it.kcal + ' KCAL' : '')) + '</span><h2></h2><p class="ds"></p><b class="it-pr tnum">' + WON(it.price) + '</b></div><div class="it-groups"></div>' +
      '<div class="it-qty"><div><span class="t-code">QUANTITY</span><b>' + esc(t('qty')) + '</b></div><div class="stp"><button data-q="-1" aria-label="' + esc(t('minus')) + '">' + KX.ic('minus', 2.6) + '</button><b class="tnum">1</b><button data-q="1" aria-label="' + esc(t('plus')) + '">' + KX.ic('plus', 2.6) + '</button></div></div></div>');
    // 사진 전체가 보이게 — 가운데는 사진 그대로(잘림 없이), 양옆은 같은 사진을 흐리게 깔아 빈 곳을 채워요
    { const th = $('.it-hero .thumb', el); if (th && !th.classList.contains('emo') && !th.classList.contains('th')) { th.classList.add('fit'); const bg = document.createElement('i'); bg.className = 'it-bg'; bg.style.backgroundImage = th.style.backgroundImage; th.before(bg); } }
    $('h2', el).textContent = KX.tx(it.name);
    const dsx = KX.txo(it.desc); if (dsx) $('.ds', el).textContent = dsx; else $('.ds', el).remove();
    // 매운 정도 · 알레르기 (있을 때만)
    const I = (KX.I18N[KX.lang] || KX.I18N.ko);
    const als = (it.allergens || []).map((v) => KX.ALLERGENS.find((a) => a.v === v)).filter(Boolean);
    const an = it.anote && KX.tx(it.anote).trim();
    if (it.spicy || als.length || an) {
      const fx = h('<div class="it-fx"></div>');
      if (it.spicy) fx.appendChild(h('<div class="fx-sp"><span class="t-code">' + esc(I.spicy) + '</span><b>' + '<i class="chili">🌶️</i>'.repeat(it.spicy) + '<span>' + esc(I.spicyL[it.spicy]) + '</span></b></div>'));
      if (als.length || an) {
        const a = h('<div class="fx-al"><span class="t-code">' + esc(I.allergy) + '</span><div class="al-l"></div><small></small></div>');
        als.forEach((x) => { const c = h('<em></em>'); c.textContent = KX.tx(x.l); $('.al-l', a).appendChild(c); });
        if (an) $('small', a).textContent = an; else $('small', a).remove();
        fx.appendChild(a);
      }
      $('.it-info', el).appendChild(fx);
    }
    const gbox = $('.it-groups', el);
    groups.forEach((g, gi) => {
      const multi = g.max > 1;
      const box = h('<div class="og" data-g="' + g.id + '" style="--d:' + (0.1 + gi * 0.06) + 's"><div class="og-h"><b></b><em class="' + (g.required ? 'req' : '') + '">' + esc(t(g.required ? 'required' : 'optional')) + '</em>' + (multi ? '<small>' + esc(t('chooseUpTo', { n: g.max })) + '</small>' : '') + '</div><div class="og-l"></div></div>');
      $('b', box).textContent = KX.tx(g.name);
      g.options.forEach((o) => {
        const ob = h('<button class="op' + (o.soldOut ? ' so' : '') + (multi ? ' multi' : '') + '"><i class="ck">' + KX.ic('check', 3) + '</i><span></span><small class="tnum">' + (o.price ? '+' + won(o.price) : '') + '</small></button>');
        $('span', ob).textContent = KX.tx(o.name) + (o.soldOut ? ' · ' + t('soldout') : '');
        ob.onclick = () => {
          if (o.soldOut) { ui.shake(ob); return; }
          const arr = sel[g.id], i = arr.indexOf(o.id);
          if (multi) { if (i > -1) arr.splice(i, 1); else { if (arr.length >= g.max) { ui.shake($('.og-h small', box) || ob); ui.toast(t('chooseUpTo', { n: g.max }), 'warn'); return; } arr.push(o.id); } }
          else { sel[g.id] = [o.id]; }
          $$('.op', box).forEach((x, k) => x.classList.toggle('on', sel[g.id].indexOf(g.options[k].id) > -1));
          box.classList.remove('need');
          swapImg();
          paint();
        };
        $('.og-l', box).appendChild(ob);
      });
      gbox.appendChild(box);
    });
    // 온도(HOT/ICE)처럼 고른 옵션마다 사진이 따로 있으면 그 사진으로 바꿔 보여줘요
    const curImg = () => { if (!it.imgs) return it.img; let v = it.img; Object.keys(sel).forEach((g) => sel[g].forEach((oid) => { if (it.imgs[oid]) v = it.imgs[oid]; })); return v; };
    function swapImg() { if (!it.imgs) return; const u = 'url("' + curImg() + '")'; $$('.it-hero .thumb, .it-hero .it-bg', el).forEach((n) => { n.style.backgroundImage = u; }); }
    const unit = () => it.price + groups.reduce((a, g) => a + sel[g.id].reduce((b, oid) => b + (g.options.find((o) => o.id === oid).price || 0), 0), 0);
    const s = ui.sheet({ mode: 'bottom', cls: 'k-item', body: el, foot: '<div class="if-sum"><span class="t-code">TOTAL</span><b class="tnum"></b></div><button class="kb pri lg it-add"></button>' });
    const addBtn = $('.it-add', s.foot);
    function paint() { $('.it-qty .stp b', el).textContent = qty; $('.if-sum b', s.foot).textContent = WON(unit() * qty); addBtn.innerHTML = KX.ic('cart') + '<span>' + esc(t('add')) + '</span>'; }
    $$('.stp button', el).forEach((b) => (b.onclick = () => { const nq = qty + Number(b.dataset.q); if (nq < 1 || nq > 50) { ui.shake($('.it-qty .stp b', el)); return; } qty = nq; paint(); }));
    addBtn.onclick = () => {
      const miss = groups.find((g) => g.required && sel[g.id].length < Math.max(1, g.min || 1));
      if (miss) {
        const box = $('.og[data-g="' + miss.id + '"]', el);
        box.classList.add('need'); ui.shake(box); box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        ui.toast(t('needOpt', { g: KX.tx(miss.name) }), 'warn'); return;
      }
      const opts = [];
      groups.forEach((g) => sel[g.id].forEach((oid) => { const o = g.options.find((x) => x.id === oid); opts.push({ g: g.id, id: o.id, name: o.name, price: o.price || 0 }); }));
      const key = it.id + '|' + opts.map((o) => o.id).join(',');
      const ex = cart.find((c) => c.key === key);
      if (ex) ex.qty += qty; else cart.push({ key, id: it.id, name: it.name, img: curImg(), unit: unit(), qty, opts });
      flyToCart($('.it-hero .thumb', el));
      s.close();
      updateDock(true);
    };
    paint();
  }
  K.openItem = openItem;

  function flyToCart(src) {
    const target = $('.dock-cart', scr);
    if (!src || !target) return;
    const sr = stage.getBoundingClientRect(), s = KX.stageScale;
    const a = src.getBoundingClientRect(), b = target.getBoundingClientRect();
    const f = src.cloneNode(true); f.classList.add('fly');
    const size = 240;
    Object.assign(f.style, { left: (a.left - sr.left) / s + a.width / s / 2 - size / 2 + 'px', top: (a.top - sr.top) / s + a.height / s / 2 - size / 2 + 'px', width: size + 'px', height: size + 'px' });
    stage.appendChild(f);
    const dx = (b.left - a.left) / s + (b.width - a.width) / s / 2, dy = (b.top - a.top) / s + (b.height - a.height) / s / 2;
    f.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 280) + 'px) scale(.6)', opacity: 1, offset: 0.5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.12)', opacity: 0.4 }], { duration: 760, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => { f.remove(); ui.shake(target, 'buzz'); };
  }

  /* 말로 주문하기(voice.js)가 쓰는 창구 — 장바구니 · 매장/포장 · 결제 */
  K.vo = {
    ensureMenu: () => { if (cur !== 'menu') go('menu'); },
    cart: () => cart, total: () => total(),
    picks: () => KX.todayPicks(3),
    add(it, opts, qty) {
      const key = it.id + '|' + opts.map((o) => o.id).join(',');
      const unitP = it.price + opts.reduce((a, o) => a + (o.price || 0), 0);
      const ex = cart.find((c) => c.key === key);
      if (ex) ex.qty += qty; else cart.push({ key, id: it.id, name: it.name, img: it.img, unit: unitP, qty, opts });
      updateDock(true);
    },
    // 그 메뉴 빼기 (n 을 말하면 그만큼만) → 뺀 게 있으면 true
    remove(id, n) {
      const ls = cart.filter((c) => c.id === id); if (!ls.length) return false;
      if (n) { let left = n; for (let i = ls.length - 1; i >= 0 && left > 0; i--) { const d = Math.min(left, ls[i].qty); ls[i].qty -= d; left -= d; } }
      else ls.forEach((c) => (c.qty = 0));
      cart = cart.filter((c) => c.qty > 0); updateDock(true); return true;
    },
    clear: () => { cart = []; updateDock(true); },
    removeKey: (k) => { cart = cart.filter((c) => c.key !== k); updateDock(true); },
    orderTypes: () => KX.state.store.orderTypes || { dine: true, take: true },
    type: () => orderType, setType: (v) => { orderType = v; if (cur === 'menu') renderMenu(true); },
    methods: () => payPg().methods.slice(),
    methodName: (m, l) => ((KX.I18N[l] || KX.I18N.ko)[m] || m),
    pay: (m) => { if (!cart.length) return; go('pay'); setTimeout(() => { if (cart.length) payWith(m); }, 700); },
    call: (msg) => callStaff(msg, true),
    wait: () => waitMin()
  };
  function total() { return cart.reduce((a, c) => a + c.unit * c.qty, 0); }
  function count() { return cart.reduce((a, c) => a + c.qty, 0); }
  let shownTotal = 0;
  /* 장바구니 꾸미기 값 — dock: 접힌 모습(아래 막대) · sheet: 펼친 모습 */
  function cartPg() {
    const p = (KX.state.pages.cart = KX.state.pages.cart || {});
    p.dock = p.dock || {}; p.sheet = p.sheet || {};
    return p;
  }
  const DOCK_DEF = { showC: true, shape: 'pill', rad: 40, h: 150, zT: 1 };
  const SHEET_DEF = { showThumb: true, showOpt: true, showClear: true, upN: 3 };
  function styleDock(d) {
    const D = Object.assign({}, DOCK_DEF, cartPg().dock);
    d.removeAttribute('style'); $$('.dock-cart, .dock-cart em, .dock-go, .dock-sum b, .dock-sum .t-code', d).forEach((x) => x.removeAttribute('style'));
    paintEl(d, D.bg, D.fg);
    if (D.shape !== 'pill') d.style.setProperty('--dr', (D.shape === 'square' ? 0 : D.rad) + 'px');
    if (D.h !== 150) { d.style.height = D.h + 'px'; d.style.setProperty('--dh', (D.h - 32) + 'px'); }
    const code = $('.dock-sum .t-code', d); code.style.display = D.showC ? '' : 'none'; paintEl(code, null, D.cc);
    paintEl($('.dock-cart', d), D.ib, D.ic); paintEl($('.dock-cart em', d), D.nb, D.nf);
    paintEl($('.dock-go', d), D.bb, D.bf); paintEl($('.dock-sum b', d), null, D.tc);
    zoomEl($('.dock-sum b', d), D.zT, 46);
    fontEl(code, D.ccF); fontEl($('.dock-go', d), D.bfF);
    zoomRel(code, D.zC); zoomRel($('.dock-go span', d), D.zB); zoomRel($('.dock-cart em', d), D.zN);
  }
  function updateDock(bump) {
    const d = $('.dock', scr); if (!d) return;
    const D = cartPg().dock;
    // 메뉴 편집 중에는 예시 담긴 모습으로 보여줘요
    const list = cart.length || !menuEdit ? cart : sampleCart();
    const n = list.reduce((a, c) => a + c.qty, 0), sum = list.reduce((a, c) => a + c.unit * c.qty, 0);
    $('.dock-cart em', d).textContent = n;
    d.classList.toggle('has', list.length > 0);
    const b = $('.dock-sum b', d);
    if (list.length) {
      const from = shownTotal, to = sum;
      const t0 = performance.now();
      const step = (now) => { const k = Math.min(1, (now - t0) / 500), e = 1 - Math.pow(1 - k, 3); b.textContent = WON(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step); shownTotal = to;
    } else { b.textContent = t('empty'); shownTotal = 0; }
    const cd = ltr(D.codeT, 'MY ORDER');
    $('.dock-sum .t-code', d).textContent = list.length ? cd + ' · ' + t('items', { n }) : cd;
    $('.dock-go', d).innerHTML = '<span></span>' + KX.ic('arrow', 2.4);
    $('.dock-go span', d).textContent = ltx(D.btnT, 'order');
    $('.dock-go', d).classList.toggle('dim', !list.length);
    styleDock(d);
    if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  }
  /* 접힌 장바구니(아래 막대) 고치기 */
  function openDockInsp() {
    const P = cartPg();
    const props = Object.assign({}, DOCK_DEF, P.dock);
    const d = $('.dock', scr);
    markSel(d);
    KX.editor.partInsp({
      code: 'CART · 접힌 모습', title: '장바구니 막대', icon: 'cart', props, target: d, top: true,
      actions: [{ ic: 'layers', title: '펼친 모습 고치기', label: '펼친 모습 고치기', fn: (close) => { close(); openCart(true); } }],
      fields: [
        { type: 'head', l: '문구' },
        { k: 'codeT', type: 'ltext', l: '작은 코드', phRaw: 'MY ORDER', col: 'cc', tog: 'showC' },
        { k: 'btnT', type: 'ltext', l: '버튼 문구', ph: 'order', col: 'bf' },
        SZ('zT', '금액 글자 크기', 46),
        { type: 'head', l: '모양 · 크기' },
        { k: 'shape', type: 'seg', l: '모양', opts: [{ v: 'pill', l: '알약형', badge: '추천' }, { v: 'round', l: '라운드 사각형' }, { v: 'square', l: '사각형' }] },
        { k: 'rad', type: 'range', l: '모서리 둥글기', min: 0, max: 70, step: 2, unit: 'px', when: (p) => p.shape === 'round' },
        { k: 'h', type: 'range', l: '막대 높이', min: 110, max: 200, step: 2, unit: 'px' },
        { type: 'head', l: '글자 크기' },
        SZ('zC', '작은 코드 크기', baseFs(() => $('.dock .dock-sum .t-code', scr)), (p) => p.showC),
        SZ('zB', '버튼 문구 크기', baseFs(() => $('.dock .dock-go span', scr))),
        SZ('zN', '개수 숫자 크기', baseFs(() => $('.dock .dock-cart em', scr))),
        { type: 'head', l: '색' },
        { k: 'bg', type: 'color', l: '막대 바탕색', opts: SWX() },
        { k: 'fg', type: 'color', l: '글자색 (전체)', opts: SWX() },
        { k: 'tc', type: 'color', l: '금액 색', opts: SWX() },
        { k: 'ib', type: 'color', l: '장바구니 동그라미 색', opts: SWX() },
        { k: 'ic', type: 'color', l: '장바구니 아이콘 색', opts: SWX() },
        { k: 'nb', type: 'color', l: '개수 배지 색', opts: SWX() },
        { k: 'nf', type: 'color', l: '개수 숫자 색', opts: SWX() },
        { k: 'bb', type: 'color', l: '주문 버튼 바탕', opts: SWX() }
      ],
      onChange: (p) => { P.dock = Object.assign({}, p); savePartLater(); updateDock(); },
      onClose: () => markSel(null)
    });
  }

  /* ---------- 장바구니 (펼친 모습) ---------- */
  function openCart(edit) {
    cartEdit = edit === true;
    const P = cartPg();
    const SH = () => Object.assign({}, SHEET_DEF, P.sheet);
    let list = cartEdit && !cart.length ? sampleCart() : cart; // 편집 중엔 비어 있으면 예시로
    const el = h('<div class="cart">' + (cartEdit ? '<p class="pe-tip">' + KX.ic('edit') + '고칠 부분을 누르세요 · 제목 · 담긴 메뉴 · 함께 드시면 좋아요 · 아래 버튼</p>' : '') + '<div class="cl" data-p="rows"></div><div class="ups hide" data-p="ups"><span class="t-code">PAIRING</span><h4></h4><div class="ups-l"></div></div></div>');
    const s = ui.sheet({ title: t('cart'), mode: 'bottom', cls: 'k-cart' + (cartEdit ? ' cart-ed' : ''), body: el, lock: cartEdit,
      foot: '<div class="cf-sum" data-p="foot"><span class="t-code">TOTAL</span><b class="tnum"></b></div><button class="kb ghost lg" data-a="clear" data-p="foot"></button><button class="kb pri lg" data-a="pay" data-p="foot"></button>',
      onClose: () => { if (cartEdit) { cartEdit = false; if (KX.editor.closePart) KX.editor.closePart(); } } });
    const sumOf = () => list.reduce((a, c) => a + c.unit * c.qty, 0);
    function paint() {
      const S = SH();
      $('.sh-head h3', s.el).textContent = ltx(S.title, 'cart');
      paintEl($('.sh-head h3', s.el), null, S.hc); zoomEl($('.sh-head h3', s.el), S.zH, 44); fontEl($('.sh-head h3', s.el), S.hcF);
      if (S.sbg) s.el.style.background = KX.colOf(S.sbg); else s.el.style.background = '';
      const cl = $('.cl', el);
      cl.innerHTML = list.length ? '' : '<div class="c-empty"><img src="' + KX.char('c14_search') + '" alt=""><p>' + esc(t('empty')) + '</p></div>';
      list.forEach((c) => {
        const row = h('<div class="cr">' + (S.showThumb ? KX.thumb(c) : '') + '<div class="cr-tx"><b></b>' + (S.showOpt ? '<small></small>' : '') + '<span class="tnum">' + WON(c.unit * c.qty) + '</span></div><div class="stp"><button data-q="-1">' + KX.ic(c.qty === 1 ? 'trash' : 'minus', 2.4) + '</button><b class="tnum">' + c.qty + '</b><button data-q="1">' + KX.ic('plus', 2.6) + '</button></div></div>');
        $('.cr-tx b', row).textContent = KX.tx(c.name);
        if (S.showOpt) $('.cr-tx small', row).textContent = c.opts.map((o) => KX.tx(o.name)).join(' · ');
        paintEl(row, S.rbg, S.rfg); paintEl($('.cr-tx span', row), null, S.pc); paintEl($('.stp', row), S.qbg, S.qfg);
        if (S.rrad != null) row.style.borderRadius = S.rrad + 'px';
        $$('.stp button', row).forEach((b) => (b.onclick = () => { if (cartEdit) return; c.qty += Number(b.dataset.q); if (c.qty <= 0) { row.classList.add('gone'); b.disabled = true; setTimeout(() => { const i = cart.indexOf(c); if (i > -1) cart.splice(i, 1); paint(); updateDock(true); }, 260); return; } paint(); updateDock(true); }));
        cl.appendChild(row);
      });
      $$('.cr', cl).forEach((r) => { zoomRel($('.cr-tx b', r), S.zR); zoomRel($('.cr-tx small', r), S.zO); zoomRel($('.cr-tx .tnum', r), S.zP); });
      const ft = s.foot;
      $('.cf-sum b', ft).textContent = WON(sumOf());
      $('.cf-sum .t-code', ft).textContent = ltr(S.totC, 'TOTAL');
      paintEl($('.cf-sum b', ft), null, S.tc);
      const tcc = $('.cf-sum .t-code', ft); tcc.style.color = KX.colOf(S.tcc) || ''; fontEl(tcc, S.tccF);
      const pay = $('[data-a=pay]', ft), clr = $('[data-a=clear]', ft);
      pay.innerHTML = '<span></span>' + KX.ic('arrow', 2.4); $('span', pay).textContent = ltx(S.payT, 'pay');
      clr.textContent = ltx(S.clearT, 'clear'); clr.style.display = S.showClear ? '' : 'none';
      pay.removeAttribute('style'); clr.style.background = ''; clr.style.color = '';
      paintEl(pay, S.pbg, S.pfg); paintEl(clr, S.cbg, S.cfg); fontEl(pay, S.pfgF); fontEl(clr, S.cfgF);
      zoomRel($('.cf-sum .t-code', ft), S.zTC); zoomRel($('.cf-sum b', ft), S.zTT); zoomRel($('span', pay), S.zPB); zoomRel(clr, S.zCB);
      const ups = $('.ups', el);
      ups.removeAttribute('style');
      const upOn = KX.state.pages.menu.upsell;
      if ((upOn || cartEdit) && list.length) {
        const inCart = list.map((c) => c.id);
        const cand = visibleItems().filter((i) => !i.hidden && !i.soldOut && inCart.indexOf(i.id) < 0 && !(i.groups || []).some((g) => (KX.state.menu.groups.find((x) => x.id === g) || {}).required));
        const lastCat = KX.state.menu.categories[KX.state.menu.categories.length - 1];
        cand.sort((a, b) => (b.cat === (lastCat && lastCat.id)) - (a.cat === (lastCat && lastCat.id)) || a.price - b.price);
        const pick = cand.slice(0, S.upN);
        if (pick.length) {
          ups.classList.remove('hide'); ups.classList.toggle('pe-off', !upOn);
          $('h4', ups).textContent = ltx(S.upT, 'together');
          $('.t-code', ups).textContent = ltr(S.upC, 'PAIRING');
          paintEl(ups, S.ubg, S.ufg); paintEl($('h4', ups), null, S.uhc); if (S.ucc) $('.t-code', ups).style.color = KX.colOf(S.ucc); else $('.t-code', ups).style.color = ''; fontEl($('h4', ups), S.uhcF); fontEl($('.t-code', ups), S.uccF);
          $('.ups-l', ups).style.gridTemplateColumns = 'repeat(' + S.upN + ', 1fr)';
          $('.ups-l', ups).innerHTML = pick.map((i) => '<button data-id="' + i.id + '">' + KX.thumb(i) + '<span><b>' + esc(KX.tx(i.name)) + '</b><small class="tnum">+' + won(i.price) + '</small></span><i class="pl">' + KX.ic('plus', 2.6) + '</i></button>').join('');
          if (S.upb) $$('.ups-l .pl', ups).forEach((x) => paintEl(x, S.upb, S.upf));
          zoomRel($('h4', ups), S.zU); zoomRel($('.t-code', ups), S.zUC); $$('.ups-l b', ups).forEach((x) => zoomRel(x, S.zUN));
          $$('.ups-l button', ups).forEach((b) => (b.onclick = () => { if (cartEdit) return; const i = KX.state.menu.items.find((x) => x.id === b.dataset.id); const key = i.id + '|'; const ex = cart.find((c) => c.key === key); if (ex) ex.qty++; else cart.push({ key, id: i.id, name: i.name, img: i.img, unit: i.price, qty: 1, opts: [] }); paint(); updateDock(true); }));
        } else ups.classList.add('hide');
      } else ups.classList.add('hide');
    }
    $('[data-a=clear]', s.foot).onclick = () => { if (cartEdit) return; cart = []; list = cart; paint(); updateDock(); };
    $('[data-a=pay]', s.foot).onclick = (e) => { if (cartEdit) return; if (!cart.length) { ui.shake(e.currentTarget); ui.toast(t('placeEmpty'), 'warn'); return; } s.close(); go('pay'); };
    paint();
    if (!cartEdit) return;
    // 편집: 부분을 누르면 그 부분 설정 창
    const live = () => { savePartLater(); paint(); };
    const save = (p) => { P.sheet = Object.assign({}, p); live(); };
    const props = () => Object.assign({}, SHEET_DEF, P.sheet);
    const parts = {
      head: () => ({ code: 'CART · 제목', title: '장바구니 제목', icon: 'edit', fields: [
        { k: 'title', type: 'ltext', l: '제목', ph: 'cart', col: 'hc' },
        SZ('zH', '제목 크기', 44),
        { k: 'sbg', type: 'color', l: '장바구니 창 바탕색', opts: SWX() }] }),
      rows: () => ({ code: 'CART · 담긴 메뉴', title: '담긴 메뉴 줄', icon: 'cart', fields: [
        { k: 'showThumb', type: 'switch', l: '사진 보이기' },
        { k: 'showOpt', type: 'switch', l: '고른 옵션 보이기' },
        { k: 'rrad', type: 'range', l: '줄 모서리 둥글기', min: 0, max: 60, step: 2, unit: 'px' },
        { k: 'rbg', type: 'color', l: '줄 바탕색', opts: SWX() },
        { k: 'rfg', type: 'color', l: '메뉴 이름 색', opts: SWX() },
        { k: 'pc', type: 'color', l: '가격 색', opts: SWX() },
        { k: 'qbg', type: 'color', l: '수량 버튼 바탕', opts: SWX() },
        { k: 'qfg', type: 'color', l: '수량 버튼 글자', opts: SWX() },
        { type: 'head', l: '글자 크기' },
        SZ('zR', '메뉴 이름 크기', baseFs(() => $('.cr .cr-tx b', s.el))),
        SZ('zO', '옵션 글자 크기', baseFs(() => $('.cr .cr-tx small', s.el)), (p) => p.showOpt),
        SZ('zP', '가격 크기', baseFs(() => $('.cr .cr-tx .tnum', s.el)))] }),
      ups: () => ({ code: 'CART · 추천', title: '함께 드시면 좋아요', icon: 'plus', fields: [
        { k: 'upOn', type: 'switch', l: '이 칸 보이기' },
        { k: 'upT', type: 'ltext', l: '제목', ph: 'together', col: 'uhc' },
        { k: 'upC', type: 'ltext', l: '작은 코드', phRaw: 'PAIRING', col: 'ucc' },
        { k: 'upN', type: 'seg', l: '추천 개수', opts: [{ v: 2, l: '2개' }, { v: 3, l: '3개', badge: '추천' }, { v: 4, l: '4개' }] },
        { k: 'ubg', type: 'color', l: '바탕색', opts: SWX() },
        { k: 'ufg', type: 'color', l: '글자색 (전체)', opts: SWX() },
        { k: 'upb', type: 'color', l: '+ 버튼 바탕', opts: SWX() },
        { k: 'upf', type: 'color', l: '+ 버튼 아이콘', opts: SWX() },
        { type: 'head', l: '글자 크기' },
        SZ('zU', '제목 크기', baseFs(() => $('.ups h4', s.el))),
        SZ('zUC', '작은 코드 크기', baseFs(() => $('.ups .t-code', s.el))),
        SZ('zUN', '메뉴 이름 크기', baseFs(() => $('.ups-l b', s.el)))] }),
      foot: () => ({ code: 'CART · 아래', title: '합계 · 버튼', icon: 'card', fields: [
        { k: 'totC', type: 'ltext', l: '합계 작은 코드', phRaw: 'TOTAL', col: 'tcc' },
        { k: 'tc', type: 'color', l: '합계 금액 색', opts: SWX() },
        { type: 'head', l: '결제 버튼' },
        { k: 'payT', type: 'ltext', l: '버튼 문구', ph: 'pay', col: 'pfg' },
        { k: 'pbg', type: 'color', l: '바탕색', opts: SWX() },
        { type: 'head', l: '비우기 버튼' },
        { k: 'clearT', type: 'ltext', l: '버튼 문구', ph: 'clear', col: 'cfg', tog: 'showClear' },
        { k: 'cbg', type: 'color', l: '바탕색', opts: SWX(), when: (p) => p.showClear },
        { type: 'head', l: '글자 크기' },
        SZ('zTC', '합계 작은 코드 크기', baseFs(() => $('.cf-sum .t-code', s.foot))),
        SZ('zTT', '합계 금액 크기', baseFs(() => $('.cf-sum b', s.foot))),
        SZ('zPB', '결제 버튼 문구 크기', baseFs(() => $('[data-a=pay] span', s.foot))),
        SZ('zCB', '비우기 버튼 문구 크기', baseFs(() => $('[data-a=clear]', s.foot)), (p) => p.showClear)] })
    };
    const open = (k, node) => {
      const def = parts[k]();
      const pr = props();
      if (k === 'ups') pr.upOn = !!KX.state.pages.menu.upsell;
      markSel(node);
      KX.editor.partInsp(Object.assign(def, { props: pr, target: node, top: true,
        onChange: (p) => { if (k === 'ups') { KX.state.pages.menu.upsell = !!p.upOn; const c = Object.assign({}, p); delete c.upOn; save(c); } else save(p); },
        onClose: () => markSel(null) }));
    };
    const head = $('.sh-head', s.el); head.dataset.p = 'head';
    s.el.addEventListener('click', (e) => {
      if (e.target.closest('.sh-x')) return;
      const n = e.target.closest('[data-p]'); if (!n || !s.el.contains(n)) return;
      e.preventDefault(); e.stopPropagation();
      const k = n.dataset.p;
      open(k, k === 'foot' ? s.foot : k === 'head' ? head : n);
    }, true);
    setTimeout(() => open('rows', $('.cl', el)), 450);
  }
  K.openCart = openCart;

  /* =========================================================
     결제 — [API] 실제 단말(VAN/PG) 연동 자리: payWith()
     ========================================================= */
  const PAYM = {
    card: { code: 'CARD', ic: 'card', skin: 'acc', mock: '<div class="pm-card"><div class="term"><i></i></div><div class="cc"><i></i></div></div>' },
    simple: { code: 'MOBILE PAY', ic: 'qr', skin: 'dark', mock: '<div class="pm-phone"><span><svg viewBox="0 0 25 25">' + qrSvg(2, 2, 1).replace('currentColor', '#1E232C') + '</svg></span><i class="scan"></i></div>' },
    coupon: { code: 'COUPON · POINT', ic: 'coupon', skin: 'white', mock: '<div class="pm-tix"><b>%</b><i></i></div>' },
    counter: { code: 'COUNTER', ic: 'cash', skin: 'white', mock: '<div class="pm-bell">' + '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M8 34h32M12 34a12 12 0 0 1 24 0M24 18v-4M20 14h8"/></svg></div>' }
  };

  /* 결제 카드 그림 모음 — 선은 currentColor(--mk-fg), 옅은 면은 --mk-s, 강조는 --mk-a
     바탕이 어두우면 밝은 선(mk-lt), 밝으면 어두운 선(mk-dk) — 자동 또는 직접 골라요 */
  const SV = (body) => '<svg class="mk-svg" viewBox="0 0 200 170" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  // 진짜 같은 QR 무늬 (21×21) — 모서리 세 곳 표식 · 줄무늬 · 고정된 점 무늬. 한 모듈 = m px
  function qrSvg(x, y, m) {
    const N = 21; let o = '';
    const inF = (r, c) => (r < 8 && c < 8) || (r < 8 && c > N - 9) || (r > N - 9 && c < 8);
    let seed = 7;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const R = (c, r, w, h, f) => '<rect x="' + c + '" y="' + r + '" width="' + w + '" height="' + h + '"' + (f ? ' fill="' + f + '"' : '') + '/>';
    for (let r = 0; r < N; r++) {
      let run = -1;
      for (let c = 0; c <= N; c++) {
        const on = c < N && !inF(r, c) && (r === 6 || c === 6 ? (r + c) % 2 === 0 : rnd() < 0.48);
        if (on && run < 0) run = c;
        if (!on && run >= 0) { o += R(run, r, c - run, 1); run = -1; } // 이어진 점은 한 칸으로 묶어요
      }
    }
    // 모서리 표식: 7×7 진한 네모 · 5×5 흰 네모 · 3×3 진한 네모
    [[0, 0], [0, N - 7], [N - 7, 0]].forEach(([r, c]) => { o += R(c, r, 7, 7) + R(c + 1, r + 1, 5, 5, '#fff') + R(c + 2, r + 2, 3, 3); });
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + m + ')" fill="currentColor" stroke="none" shape-rendering="crispEdges">' + o + '</g>';
  }

  const PMART = {
    card: [
      { v: 'basic', l: '기본' },
      { v: 'tap', l: '대고 결제', svg: SV('<rect x="10" y="50" width="120" height="80" rx="14" style="fill:var(--mk-s)"/><rect x="26" y="72" width="26" height="20" rx="4" style="fill:var(--mk-a)" stroke="none"/><path d="M26 112h40M76 112h22"/><path class="mk-wave" d="M150 62a40 40 0 0 1 0 56M164 50a58 58 0 0 1 0 80M178 38a76 76 0 0 1 0 104"/>') },
      { v: 'term', l: '단말기', svg: SV('<rect x="40" y="40" width="96" height="124" rx="16" style="fill:var(--mk-s)"/><rect x="54" y="54" width="68" height="34" rx="6"/><path d="M58 108h10M84 108h10M110 108h10M58 128h10M84 128h10M110 128h10"/><g class="mk-slide"><rect x="66" y="6" width="80" height="50" rx="8" style="fill:var(--mk-a)" stroke="none"/><rect x="74" y="16" width="16" height="12" rx="3" fill="#fff" stroke="none" opacity=".7"/></g>') },
      { v: 'two', l: '카드 두 장', svg: SV('<rect x="46" y="28" width="128" height="82" rx="14" style="fill:var(--mk-s)" transform="rotate(8 110 69)"/><rect x="14" y="56" width="128" height="82" rx="14" style="fill:var(--mk-bg, transparent)" stroke="none"/><rect x="14" y="56" width="128" height="82" rx="14" style="fill:var(--mk-s)"/><rect x="17" y="74" width="122" height="12" fill="currentColor" stroke="none" opacity=".5"/><rect x="30" y="98" width="26" height="20" rx="4" style="fill:var(--mk-a)" stroke="none"/><path d="M70 116h50"/>') },
      { v: 'icon', l: '동그라미', svg: SV('<circle cx="70" cy="90" r="66" style="fill:var(--mk-s)" stroke="none"/><rect x="30" y="64" width="80" height="54" rx="9"/><path d="M30 80h80" stroke-width="8"/><path d="M42 104h20" style="stroke:var(--mk-a)"/>') }
    ],
    simple: [
      { v: 'basic', l: '기본' },
      { v: 'qr', l: '휴대폰 QR', svg: SV('<rect x="40" y="6" width="84" height="158" rx="18" style="fill:var(--mk-s)"/><path d="M70 18h24"/><rect x="51" y="46" width="62" height="62" rx="6" fill="#fff" stroke="none"/>' + qrSvg(54.5, 49.5, 2.62).replace('currentColor', '#1E232C') + '<path class="mk-scan" style="--mk-sy:62px;stroke:var(--mk-a)" d="M48 46h68" stroke-width="4"/><path d="M62 132h40" stroke-width="5" opacity=".5"/>') },
      { v: 'nfc', l: '휴대폰 대기', svg: SV('<rect x="20" y="10" width="84" height="150" rx="18" style="fill:var(--mk-s)"/><path d="M50 22h24"/><circle cx="62" cy="92" r="16" style="fill:var(--mk-a)" stroke="none"/><path d="M56 92l5 5 9-10" stroke="#fff"/><path class="mk-wave" d="M128 62a34 34 0 0 1 0 48M144 50a52 52 0 0 1 0 72M160 38a70 70 0 0 1 0 96"/>') },
      { v: 'bigqr', l: 'QR 코드', svg: SV('<rect x="18" y="8" width="154" height="154" rx="20" fill="#fff" stroke="none"/><rect x="18" y="8" width="154" height="154" rx="20" stroke-width="5" style="stroke:var(--mk-s)"/>' + qrSvg(32, 22, 6).replace('currentColor', '#1E232C') + '<path class="mk-scan" style="--mk-sy:120px;stroke:var(--mk-a)" d="M26 22h138" stroke-width="5"/>') },
      { v: 'wallet', l: '지갑', svg: SV('<rect x="14" y="40" width="150" height="110" rx="18" style="fill:var(--mk-s)"/><path d="M30 40l96-28 12 28"/><rect x="118" y="76" width="56" height="38" rx="10" style="fill:var(--mk-s)"/><circle cx="136" cy="95" r="7" style="fill:var(--mk-a)" stroke="none"/>') }
    ],
    coupon: [
      { v: 'basic', l: '기본' },
      { v: 'ticket', l: '할인권', svg: SV('<path class="mk-tilt" d="M14 50h152v22a16 16 0 0 0 0 32v22H14v-22a16 16 0 0 0 0-32z" style="fill:var(--mk-s)"/><path d="M124 56v64" stroke-dasharray="6 9"/><path d="M50 108l40-40"/><circle cx="54" cy="72" r="8" style="fill:var(--mk-a)" stroke="none"/><circle cx="86" cy="104" r="8" style="fill:var(--mk-a)" stroke="none"/>') },
      { v: 'stamp', l: '도장 쿠폰', svg: SV('<rect x="10" y="30" width="170" height="110" rx="16" style="fill:var(--mk-s)"/><g><circle cx="44" cy="68" r="14" style="fill:var(--mk-a)" stroke="none"/><circle cx="84" cy="68" r="14" style="fill:var(--mk-a)" stroke="none"/><circle cx="124" cy="68" r="14" style="fill:var(--mk-a)" stroke="none"/><circle cx="44" cy="108" r="14"/><circle cx="84" cy="108" r="14"/><circle cx="124" cy="108" r="14" stroke-dasharray="5 6"/></g><path d="M156 60v58"/>') },
      { v: 'coin', l: '포인트', svg: SV('<ellipse cx="80" cy="132" rx="60" ry="18" style="fill:var(--mk-s)"/><path d="M20 132v-20M140 132v-20"/><ellipse cx="80" cy="112" rx="60" ry="18" style="fill:var(--mk-s)"/><g class="mk-bob"><circle cx="80" cy="56" r="44" style="fill:var(--mk-a)" stroke="none"/><path d="M68 78V36h16a12 12 0 0 1 0 24H68" stroke="#fff" stroke-width="7"/></g>') },
      { v: 'gift', l: '선물', svg: SV('<rect x="14" y="46" width="152" height="26" rx="8" style="fill:var(--mk-s)" stroke="none"/><rect x="24" y="80" width="132" height="80" rx="10" style="fill:var(--mk-s)" stroke="none"/><rect x="81" y="46" width="18" height="26" style="fill:var(--mk-a)" stroke="none"/><rect x="81" y="80" width="18" height="80" style="fill:var(--mk-a)" stroke="none"/><rect x="14" y="46" width="152" height="26" rx="8"/><rect x="24" y="80" width="132" height="80" rx="10"/><path d="M90 46c-8-24-44-28-40-8 2 8 24 8 40 8zM90 46c8-24 44-28 40-8-2 8-24 8-40 8z"/>') }
    ],
    counter: [
      { v: 'basic', l: '기본' },
      { v: 'bell', l: '호출벨', svg: SV('<path d="M14 150h170"/><path d="M34 150a64 64 0 0 1 128 0z" style="fill:var(--mk-s)"/><path d="M98 86V72M86 72h24"/><g class="mk-bob"><path d="M150 46l14-14M160 66h18M132 32l4-18" style="stroke:var(--mk-a)"/></g>') },
      { v: 'cash', l: '현금', svg: SV('<path d="M40 50V40a10 10 0 0 1 10-10h126a10 10 0 0 1 10 10v64a10 10 0 0 1-10 10h-14"/><rect x="14" y="56" width="148" height="88" rx="12" style="fill:var(--mk-s)"/><circle cx="88" cy="100" r="24" style="fill:var(--mk-a)" stroke="none"/><path d="M76 90l6 20 6-14 6 14 6-20M74 100h28" stroke="#fff" stroke-width="4"/><path d="M32 76h12M132 124h12"/>') },
      { v: 'staff', l: '직원', svg: SV('<circle cx="70" cy="64" r="27" style="fill:var(--mk-s)"/><path d="M20 164v-26a44 44 0 0 1 44-44h12a44 44 0 0 1 44 44v26z" style="fill:var(--mk-s)"/><rect x="78" y="122" width="28" height="16" rx="4" style="fill:var(--mk-a)" stroke="none"/><path class="mk-bob" d="M130 22h50a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12h-30l-14 12v-12h-6a12 12 0 0 1-12-12V34a12 12 0 0 1 12-12z" style="fill:var(--mk-s)"/><g class="mk-bob" style="fill:var(--mk-a)" stroke="none"><circle cx="142" cy="45" r="5"/><circle cx="158" cy="45" r="5"/><circle cx="174" cy="45" r="5"/></g>') },
      { v: 'desk', l: '카운터', svg: SV('<path d="M10 82h180"/><rect x="20" y="82" width="160" height="78" rx="8" style="fill:var(--mk-s)"/><rect x="104" y="34" width="56" height="48" rx="6"/><path d="M114 50h36M114 64h20" style="stroke:var(--mk-a)"/><path d="M36 82V58h40v24"/>') }
    ]
  };
  // 카드 바탕이 어두운지 — 그림을 밝게(mk-lt) / 어둡게(mk-dk)
  function pmDark(b) {
    const cs = getComputedStyle(b);
    let m = cs.backgroundColor.match(/[\d.]+/g);
    if (!m || (m[3] != null && Number(m[3]) < 0.3)) { const g = (cs.backgroundImage || '').match(/rgba?\(([^)]+)\)/); m = g ? g[1].split(',') : null; }
    if (!m) return false;
    const [r, g2, bl] = m.map(Number);
    return (0.299 * r + 0.587 * g2 + 0.114 * bl) / 255 < 0.55;
  }
  function pmTone(b, P) {
    const dk = P.mt === 'lt' ? true : P.mt === 'dk' ? false : pmDark(b);
    b.classList.toggle('mk-lt', dk); b.classList.toggle('mk-dk', !dk);
    { const cs = getComputedStyle(b); let bg = cs.backgroundColor; if (/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) { const g = (cs.backgroundImage || '').match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/i); bg = g ? g[0] : ''; } if (bg) b.style.setProperty('--mk-bg', bg); }
    b.style.setProperty('--mk-fg', KX.colOf(P.mc) || ''); if (!KX.colOf(P.mc)) b.style.removeProperty('--mk-fg');
    if (KX.colOf(P.ma)) b.style.setProperty('--mk-a', KX.colOf(P.ma)); else b.style.removeProperty('--mk-a');
    const mk = $('.mock', b); if (mk) mk.style.height = Math.round(170 * (P.mz || 1)) + 'px';
  }
  // 오른쪽 위 빛 번짐 — 따로 안 정했으면 어두운·포인트 카드만 켜져요
  const pmGlow = (m, P) => (P.glow == null ? PAYM[m].skin !== 'white' : P.glow !== false);
  const pmArt = (m, v) => { const a = (PMART[m] || []).find((x) => x.v === v); return a && a.svg ? a.svg : PAYM[m].mock; };
  /* ---------- 결제·장바구니 부분 꾸미기 공통 ---------- */
  let payEdit = false, cartEdit = false, doneEdit = false;
  const SWX = () => KX.SWATCH;
  const ltx = (v, key) => (v && KX.tx(v).trim()) || t(key); // 직접 쓴 문구 → 없으면 기본 문구
  const ltr = (v, raw) => (v && KX.tx(v).trim()) || raw;
  // 색·크기를 그 부분에 바로 입혀요 (비워 두면 원래 디자인)
  // 이 글자만 다른 글꼴 (v 없으면 위젯·화면 글꼴 그대로)
  function fontEl(node, v) {
    if (!node) return;
    if (v && KX.fontCss) { if (KX.loadFont) KX.loadFont(v); node.style.setProperty('font-family', KX.fontCss(v), 'important'); }
    else node.style.removeProperty('font-family');
  }
  function paintEl(node, bg, fg) {
    if (!node) return;
    const b = KX.colOf(bg), f = KX.colOf(fg);
    if (b) node.style.background = b;
    if (f) node.style.color = f;
    // 바탕만 고르면 글자색은 바탕에 맞춰 자동으로 (어두우면 흰 글자)
    else if (b && /^#[0-9a-f]{6}$/i.test(b)) { const n = parseInt(b.slice(1), 16), L = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; node.style.color = L < 0.6 ? '#fff' : 'var(--ink)'; }
  }
  // 글자 크기 — z 배(1 = 기본). 기본 크기는 CSS 그대로 재서 곱해요
  function zoomRel(node, z) { if (!node) return; node.style.fontSize = ''; if (z && z !== 1) node.style.fontSize = (parseFloat(getComputedStyle(node).fontSize) * z) + 'px'; }
  // 편집창 pt 표시용 — 100% 일 때 px 를 재요
  const baseFs = (get) => () => { const n = get(); if (!n) return 0; const o = n.style.fontSize; n.style.fontSize = ''; const v = parseFloat(getComputedStyle(n).fontSize) || 0; n.style.fontSize = o; return v; };
  const SZ = (k, l, ptPx, when) => ({ k, type: 'range', l, min: 0.5, max: 2, step: 0.05, ptPx, when });
  function zoomEl(node, z, base) { if (node && z && z !== 1) node.style.fontSize = Math.round(base * z) + 'px'; }
  // 편집 중에 바꾸면 조금 있다 저장
  let partSaveT = 0;
  function savePartLater() { clearTimeout(partSaveT); partSaveT = setTimeout(() => KX.save('design'), 500); }
  // 장바구니가 비었을 때 편집 화면에 보여줄 예시 2개
  function sampleCart() {
    return visibleItems().filter((i) => !i.hidden).slice(0, 2).map((i, n) => ({ key: i.id + '|', id: i.id, name: i.name, img: i.img, unit: i.price, qty: n ? 2 : 1, opts: [] }));
  }
  function markSel(node) { $$('.pe-sel', stage).forEach((x) => x.classList.remove('pe-sel')); if (node) node.classList.add('pe-sel'); }

  /* =========================================================
     결제 화면 — 편집 모드에서는 요약·제목·결제 카드를 눌러 바로 고쳐요
     ========================================================= */
  function payPg() {
    const pg = (KX.state.pages.pay = KX.state.pages.pay || {});
    if (!pg.methods) pg.methods = Object.keys(PAYM);
    if (!pg.order) pg.order = Object.keys(PAYM);
    Object.keys(PAYM).forEach((m) => { if (pg.order.indexOf(m) < 0) pg.order.push(m); });
    pg.pm = pg.pm || {}; pg.sum = pg.sum || {}; pg.head = pg.head || {}; pg.lay = pg.lay || {};
    return pg;
  }
  function renderPay(live) {
    const pg = payPg();
    const list = cart.length ? cart : payEdit ? sampleCart() : cart;
    const sumN = list.reduce((a, c) => a + c.unit * c.qty, 0), cnt = list.reduce((a, c) => a + c.qty, 0);
    const shown = pg.order.filter((m) => PAYM[m] && (payEdit || pg.methods.indexOf(m) > -1));
    const S = Object.assign({ showList: true, showChar: true, pose: 'c03_thumb', zT: 1 }, pg.sum);
    const H = Object.assign({ showC: true, show: true, zT: 1 }, pg.head);
    const L = Object.assign({ cols: 2, gap: 20, rad: 0, minH: 360 }, pg.lay);
    const fill = (el) => {
      el.classList.toggle('editing', payEdit);
      const head = payEdit
        ? '<header class="mh medit"><div class="me-t"><span class="t-code">EDIT · CHECKOUT</span><b>결제 화면 편집</b></div><button class="kb ghost" data-a="lay">' + KX.ic('gear') + '화면 설정</button><button class="kb ghost" data-a="dn">완료 화면</button><button class="kb pri" data-a="done">' + KX.ic('check') + '완료</button></header>'
        : '<header class="mh"><button class="chipb" data-a="back">' + KX.ic('back', 2.4) + '<span>' + esc(t('cart')) + '</span></button><div class="mh-brand"><div><span class="t-code">CHECKOUT · ' + esc(t(orderType + 'S')) + '</span><b>' + esc(t('pay')) + '</b></div></div><div class="mh-r"></div></header>';
      el.innerHTML = head +
        '<div class="pay">' + (payEdit ? '<p class="pe-tip">' + KX.ic('edit') + '고칠 부분을 누르세요 · 결제 카드는 끌어서 순서를 바꿔요</p>' : '') +
        '<div class="pay-sum tile sk-dark" data-p="sum"><div class="ps-l"><span class="t-code"></span><b class="tnum">0</b>' +
        (S.showList ? '<div class="pos-list">' + list.map((c, i) => '<div class="pos-row" style="--d:' + (0.25 + i * 0.12) + 's"><span>' + esc(KX.tx(c.name)) + (c.qty > 1 ? ' × ' + c.qty : '') + (c.opts.length ? '<em>' + esc(c.opts.map((o) => KX.tx(o.name)).join(' · ')) + '</em>' : '') + '</span><b class="tnum">' + won(c.unit * c.qty) + '</b></div>').join('') + '</div>' : '') + '</div>' +
        (S.showChar ? '<img src="' + KX.char(S.pose) + '" alt="">' : '') + '</div>' +
        (KX.pts && KX.pts.on() && !payEdit && cart.length ? '<div class="pay-pt"></div>' : '') +
        (H.show || payEdit ? '<div class="pay-h' + (H.show ? '' : ' pe-off') + '" data-p="head">' + (H.showC ? '<span class="t-code"></span>' : '') + '<h2></h2></div>' : '') +
        '<div class="pay-m" style="--pc:' + L.cols + ';gap:' + L.gap + 'px">' +
        shown.map((m, i) => {
          const P = Object.assign({ mock: true, showC: true, zT: 1 }, pg.pm[m]);
          return '<button class="tile sk-' + PAYM[m].skin + (P.wide ? ' wide' : '') + (pg.methods.indexOf(m) < 0 ? ' pe-off' : '') + '" data-m="' + m + '" style="--d:' + (0.15 + i * 0.07) + 's;min-height:' + L.minH + 'px' + (L.rad ? ';border-radius:' + L.rad + 'px' : '') + '">' +
            (P.showC ? '<span class="t-code"></span>' : '') + '<b></b>' + (P.sub && KX.tx(P.sub).trim() ? '<small class="pm-sub"></small>' : '') + (P.mock ? '<div class="mock">' + pmArt(m, P.art) + '</div>' : '') +
            (payEdit && pg.methods.indexOf(m) < 0 ? '<em class="pe-badge">숨김</em>' : '') + '</button>';
        }).join('') + '</div></div>';
      // 문구 · 색 입히기
      const sum = $('.pay-sum', el);
      $('.ps-l .t-code', sum).textContent = ltr(S.codeT, t('sum').toUpperCase()) + ' · ' + t('items', { n: cnt });
      paintEl(sum, S.bg, S.fg); paintEl($('.ps-l > b', sum), null, S.tc); zoomEl($('.ps-l > b', sum), S.zT, 96);
      // 오른쪽 위 빛 번짐 — 끄기 · 색 바꾸기
      sum.classList.toggle('no-glow', S.glow === false);
      if (S.glc && KX.colOf(S.glc)) sum.style.setProperty('--ps-gl', KX.colOf(S.glc)); else sum.style.removeProperty('--ps-gl');
      if (S.cc) $('.ps-l .t-code', sum).style.color = KX.colOf(S.cc);
      fontEl($('.ps-l .t-code', sum), S.ccF); zoomRel($('.ps-l .t-code', sum), S.zC);
      const ph = $('.pay-h', el);
      if (ph) {
        $('h2', ph).textContent = ltx(H.title, 'payHow');
        if ($('.t-code', ph)) { $('.t-code', ph).textContent = ltr(H.codeT, 'PAYMENT'); paintEl($('.t-code', ph), null, H.cc); }
        paintEl($('h2', ph), null, H.tc); zoomEl($('h2', ph), H.zT, 46);
        fontEl($('h2', ph), H.tcF); fontEl($('.t-code', ph), H.ccF); zoomRel($('.t-code', ph), H.zC);
      }
      $$('.pay-m button', el).forEach((b) => {
        const m = b.dataset.m, P = Object.assign({ zT: 1 }, pg.pm[m]);
        $('b', b).textContent = ltx(P.label, m);
        const code = $('.t-code', b); if (code) { code.textContent = ltr(P.codeT, PAYM[m].code); paintEl(code, null, P.cc); }
        const sb = $('.pm-sub', b); if (sb) { sb.textContent = KX.tx(P.sub); sb.style.color = KX.colOf(P.sc) || ''; fontEl(sb, P.scF); }
        paintEl(b, P.bg, P.fg); paintEl($('b', b), null, P.tc); zoomEl($('b', b), P.zT, 42);
        fontEl($('b', b), P.tcF); fontEl(code, P.ccF);
        zoomRel(code, P.zC); zoomRel(sb, P.zS);
        // 오른쪽 위 빛 번짐 — 끄기 · 색
        b.classList.toggle('no-glow', !pmGlow(m, P)); b.classList.toggle('glow-on', pmGlow(m, P));
        if (P.glc && KX.colOf(P.glc)) b.style.setProperty('--ps-gl', KX.colOf(P.glc)); else b.style.removeProperty('--ps-gl');
        pmTone(b, P); requestAnimationFrame(() => pmTone(b, P)); // 화면에 붙은 뒤 바탕색으로 다시 판단
      });
      if (payEdit) {
        $('[data-a=done]', el).onclick = exitPayEdit;
        $('[data-a=lay]', el).onclick = () => openPayLay();
        $('[data-a=dn]', el).onclick = () => { exitPayEdit(); enterDoneEdit(); };
        sum.onclick = () => openPaySum();
        if (ph) ph.onclick = () => openPayHead();
        $$('.pay-m button', el).forEach((b) => b.addEventListener('pointerdown', (e) => dragPm(e, b)));
      } else {
        paintPts(el, sumN);
        $('[data-a=back]', el).onclick = () => { go('menu'); setTimeout(openCart, 440); };
        $$('.pay-m button', el).forEach((b) => (b.onclick = () => payWith(b.dataset.m)));
      }
    };
    const cur0 = $('.scr-pay', scr);
    if (live && cur0) { const sel = ($('.pe-sel', cur0) || {}).dataset || {}; cur0.classList.add('noanim'); fill(cur0); $('.ps-l > b', cur0).textContent = WON(sumN);
      const again = sel.m ? $('.pay-m [data-m="' + sel.m + '"]', cur0) : sel.p ? $('[data-p="' + sel.p + '"]', cur0) : null; if (again) again.classList.add('pe-sel'); return; }
    const el = swap('scr-pay', fill);
    KX.countUp($('.pay-sum b', el), sumN - (cart.length ? usePts : 0), (v) => WON(v), 1000);
  }
  /* 포인트 (points.js) — 결제 화면의 적립 · 사용 칸 */
  function paintPts(el, sumN) {
    const box = $('.pay-pt', el); if (!box) return;
    const P = KX.pts, m = memb && P.find(memb);
    if (m) usePts = Math.min(usePts, P.usable(m, sumN));
    const earn = P.earnOf(sumN - usePts), can = m ? P.usable(m, sumN) : 0, minU = P.cfg().minUse;
    box.innerHTML = m
      ? '<i>' + KX.ic('coupon') + '</i><div><span class="t-code"></span><b></b><small></small></div>' +
        (can ? '<button class="kb ' + (usePts ? 'pri' : 'ghost') + '" data-a="use"></button>' : '') + '<button class="kb ghost" data-a="chg"></button>'
      : '<i>' + KX.ic('coupon') + '</i><div><b></b><small></small></div><button class="kb pri" data-a="num"></button>';
    if (m) {
      $('.t-code', box).textContent = P.mask(m.phone);
      $('b', box).textContent = t('ptHave', { p: won(m.pts) }) + (usePts ? ' · ' + t('ptUsing', { p: won(usePts) }) : '');
      $('small', box).textContent = t('ptEarn', { p: won(earn) }) + (!can && m.pts ? ' · ' + t('ptMin', { p: won(minU) }) : '');
      const u = $('[data-a=use]', box); if (u) { u.textContent = usePts ? t('ptOff') : t('ptUse') + ' ' + won(can) + 'P'; u.onclick = () => { usePts = usePts ? 0 : can; renderPay(true); $('.ps-l > b', scr) && ($('.scr-pay .ps-l > b', scr).textContent = WON(sumN - usePts)); }; }
      $('[data-a=chg]', box).textContent = t('ptChange'); $('[data-a=chg]', box).onclick = () => ptPad(sumN);
    } else {
      $('b', box).textContent = t('ptT') + ' · ' + t('ptEarn', { p: won(earn) });
      $('small', box).textContent = t('ptS');
      $('[data-a=num]', box).textContent = t('ptBtn'); $('[data-a=num]', box).onclick = () => ptPad(sumN);
    }
  }
  // 휴대폰 번호 누르는 판 (키오스크 크기)
  function ptPad(sumN) {
    const P = KX.pts; let d = memb || '010', agree = !P.cfg().consent;
    const el = h('<div class="ptp"><div class="ptp-n tnum"></div><div class="ptp-k"></div>' + (P.cfg().consent ? '<label class="ptp-a"><input type="checkbox"><span></span></label>' : '') + '</div>');
    const ag = $('.ptp-a', el);
    const paint = () => { $('.ptp-n', el).innerHTML = d ? esc(P.fmt(d)) : '<span>010-0000-0000</span>'; const known = P.valid(d) && !!P.find(d); $('[data-a=ok]', s.foot).disabled = !(P.valid(d) && (agree || known)); if (ag) ag.style.display = known ? 'none' : ''; };
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].forEach((k) => {
      const b = h('<button type="button" class="tnum"></button>'); b.textContent = k === 'C' ? t('ptClr') : k;
      b.onclick = () => { if (k === 'C') d = ''; else if (k === '⌫') d = d.slice(0, -1); else if (d.length < 11) d += k; paint(); };
      $('.ptp-k', el).appendChild(b);
    });
    if (ag) { $('span', ag).textContent = t('ptAgree'); $('input', ag).onchange = (e) => { agree = e.target.checked; paint(); }; }
    const s = ui.sheet({ title: t('ptT'), sub: t('ptNum'), mode: 'center', cls: 'k-ptp', body: el, foot: '<button class="kb ghost lg" data-a="x"></button><button class="kb pri lg" data-a="ok"></button>' });
    $('[data-a=x]', s.foot).textContent = t('ptNo'); $('[data-a=ok]', s.foot).textContent = t('ptOk');
    $('[data-a=x]', s.foot).onclick = () => s.close();
    $('[data-a=ok]', s.foot).onclick = async () => {
      if (!P.valid(d)) return ui.toast(t('ptBad'), 'warn');
      const r = P.join(d); memb = r.m.phone; usePts = 0;
      if (r.isNew) { await KX.save('members'); ui.toast(t('ptNew') + (P.cfg().welcome ? ' · ' + t('ptWel', { p: won(P.cfg().welcome) }) : '')); speak(t('ptNew')); }
      s.close(); renderPay(true); const b0 = $('.scr-pay .ps-l > b', scr); if (b0) b0.textContent = WON(sumN - usePts);
    };
    paint();
  }
  function enterPayEdit() {
    if (cur !== 'pay') go('pay');
    payEdit = true; adminBar(); renderPay(true);
    ui.toast('결제 화면 편집 · 고칠 부분을 누르세요');
  }
  function exitPayEdit() {
    if (KX.editor.closePart) KX.editor.closePart();
    payEdit = false; KX.save('design'); adminBar(); renderPay(true);
    ui.toast('저장했어요 · 고객 화면에 바로 반영돼요');
  }
  const payLive = () => { savePartLater(); renderPay(true); };
  function openPm(m) {
    const pg = payPg();
    const props = Object.assign({ mock: true, showC: true, zT: 1, wide: false, glow: PAYM[m].skin !== 'white' }, pg.pm[m], { on: pg.methods.indexOf(m) > -1 });
    markSel($('.pay-m [data-m="' + m + '"]', scr));
    KX.editor.partInsp({
      code: 'PAYMENT · ' + PAYM[m].code, title: t(m) + ' 카드', icon: PAYM[m].ic, props, target: $('.pay-m [data-m="' + m + '"]', scr),
      fields: [
        { k: 'on', type: 'switch', l: '이 결제 수단 쓰기' },
        { type: 'head', l: '문구' },
        { k: 'label', type: 'ltext', l: '이름', ph: m, col: 'tc' },
        { k: 'codeT', type: 'ltext', l: '작은 코드', phRaw: PAYM[m].code, col: 'cc', tog: 'showC' },
        { k: 'sub', type: 'ltext', l: '설명 (선택)', phRaw: '예) 삼성페이 · 애플페이 돼요', col: 'sc' },
        { type: 'head', l: '색' },
        { k: 'bg', type: 'color', l: '바탕색', opts: SWX() },
        { k: 'fg', type: 'color', l: '글자색 (전체)', opts: SWX() },
        { k: 'glc', type: 'color', l: '빛 번짐 색 (켰을 때)', opts: SWX() }, // 늘 보여요 — 스위치를 켜고 꺼도 아래 칸이 밀리지 않게
        { type: 'head', l: '보이기 · 크기' },
        { k: 'mock', type: 'switch', l: '그림 보이기' },
        { k: 'glow', type: 'switch', l: '오른쪽 위 빛 번짐' },
        { k: 'wide', type: 'switch', l: '한 줄 전체 쓰기' },
        { type: 'head', l: '그림', when: (p) => p.mock },
        { k: 'art', type: 'pick', l: '그림 모양', when: (p) => p.mock, opts: PMART[m].map((a) => ({ v: a.v, l: a.l, html: a.svg || PAYM[m].mock })),
          pv: () => { const b = $('.pay-m [data-m="' + m + '"]', scr); return b ? { cls: 'tile sk-' + PAYM[m].skin + ' ' + (b.classList.contains('mk-lt') ? 'mk-lt' : 'mk-dk'), bg: getComputedStyle(b).background } : null; } },
        { k: 'mt', type: 'seg', l: '그림 색 (바탕에 맞추기)', when: (p) => p.mock, opts: [{ v: '', l: '자동' }, { v: 'lt', l: '밝은 그림 (어두운 바탕용)' }, { v: 'dk', l: '어두운 그림 (밝은 바탕용)' }] },
        { k: 'mc', type: 'color', l: '그림 선 색', opts: SWX(), when: (p) => p.mock },
        { k: 'ma', type: 'color', l: '그림 강조 색', opts: SWX(), when: (p) => p.mock },
        { k: 'mz', type: 'range', l: '그림 크기', min: 0.6, max: 1.6, step: 0.05, unit: '×', when: (p) => p.mock },
        { type: 'head', l: '글자 크기' },
        SZ('zT', '이름 크기', 42),
        SZ('zC', '작은 코드 크기', baseFs(() => $('.pay-m [data-m="' + m + '"] .t-code', scr)), (p) => p.showC),
        SZ('zS', '설명 크기', baseFs(() => $('.pay-m [data-m="' + m + '"] .pm-sub', scr)))
      ],
      onChange: (p) => {
        const on = pg.methods.indexOf(m) > -1;
        if (p.on && !on) pg.methods.push(m);
        if (!p.on && on) { if (pg.methods.length === 1) { p.on = true; ui.toast('결제 수단은 하나는 켜 두어야 해요', 'warn'); } else pg.methods = pg.methods.filter((x) => x !== m); }
        const c = Object.assign({}, p); delete c.on; pg.pm[m] = c;
        payLive();
      },
      onClose: () => markSel(null)
    });
  }
  // 요약 카드의 기본 바탕 (테마의 진한 두 색 그라데이션) — 편집 창이 이걸 시작점으로 보여줘요
  function sumGrad() {
    const cs = getComputedStyle($('.pay-sum', scr) || document.body);
    const hx = (v) => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = (v || '').trim() || '#222'; return c.fillStyle; };
    return 'linear-gradient(160deg, ' + hx(cs.getPropertyValue('--dk1')) + ', ' + hx(cs.getPropertyValue('--dk2')) + ')';
  }
  function openPaySum() {
    const pg = payPg();
    const props = Object.assign({ showList: true, showChar: true, pose: 'c03_thumb', zT: 1, glow: true }, pg.sum);
    markSel($('.pay-sum', scr));
    KX.editor.partInsp({
      code: 'SUMMARY', title: '주문 요약 카드', icon: 'doc', props, target: $('.pay-sum', scr),
      fields: [
        { k: 'codeT', type: 'ltext', l: '작은 코드', phRaw: t('sum').toUpperCase(), col: 'cc' },
        { type: 'head', l: '색' },
        { k: 'bg', type: 'color', l: '바탕색 · 그라데이션', opts: SWX(), grad: true, gradDef: sumGrad },
        { k: 'fg', type: 'color', l: '글자색 (전체)', opts: SWX() },
        { k: 'tc', type: 'color', l: '합계 금액 색', opts: SWX() },
        { k: 'glow', type: 'switch', l: '오른쪽 위 빛 번짐' },
        { k: 'glc', type: 'color', l: '빛 번짐 색', opts: SWX(), when: (p) => p.glow !== false },
        { type: 'head', l: '보이기 · 크기' },
        { k: 'showList', type: 'switch', l: '주문 목록 보이기' },
        { k: 'showChar', type: 'switch', l: '리젠이 보이기' },
        { k: 'pose', type: 'pose', l: '리젠이 동작', when: (p) => p.showChar },
        { type: 'head', l: '글자 크기' },
        SZ('zT', '합계 금액 크기', 96),
        SZ('zC', '작은 코드 크기', baseFs(() => $('.pay-sum .ps-l .t-code', scr)))
      ],
      onChange: (p) => { pg.sum = Object.assign({}, p); payLive(); },
      onClose: () => markSel(null)
    });
  }
  function openPayHead() {
    const pg = payPg();
    const props = Object.assign({ showC: true, show: true, zT: 1 }, pg.head);
    markSel($('.pay-h', scr));
    KX.editor.partInsp({
      code: 'HEADING', title: '결제 방법 제목', icon: 'edit', props, target: $('.pay-h', scr),
      fields: [
        { k: 'title', type: 'ltext', l: '제목', ph: 'payHow', col: 'tc', tog: 'show' },
        { k: 'codeT', type: 'ltext', l: '작은 코드', phRaw: 'PAYMENT', col: 'cc', tog: 'showC' },
        { type: 'head', l: '글자 크기' },
        SZ('zT', '제목 크기', 46),
        SZ('zC', '작은 코드 크기', baseFs(() => $('.pay-h .t-code', scr)), (p) => p.showC)
      ],
      onChange: (p) => { pg.head = Object.assign({}, p); payLive(); },
      onClose: () => markSel(null)
    });
  }
  function openPayLay() {
    const pg = payPg();
    const props = Object.assign({ cols: 2, gap: 20, rad: 0, minH: 360 }, pg.lay);
    markSel(null);
    KX.editor.partInsp({
      code: 'LAYOUT', title: '결제 카드 배치', icon: 'grid', props, target: $('.pay-m', scr),
      fields: [
        { k: 'cols', type: 'seg', l: '한 줄에 몇 개', opts: [{ v: 1, l: '1개' }, { v: 2, l: '2개', badge: '추천' }, { v: 3, l: '3개' }, { v: 4, l: '4개' }] },
        { k: 'minH', type: 'range', l: '카드 높이', min: 160, max: 520, step: 10, unit: 'px' },
        { k: 'gap', type: 'range', l: '카드 사이 간격', min: 6, max: 44, step: 2, unit: 'px' },
        { k: 'rad', type: 'range', l: '모서리 둥글기 (0 = 기본)', min: 0, max: 90, step: 2, unit: 'px' }
      ],
      onChange: (p) => { pg.lay = Object.assign({}, p); payLive(); }
    });
  }
  /* 결제 카드: 살짝 누르면 고치기, 끌면 순서 바꾸기 */
  function dragPm(e, b) {
    if (e.button > 0) return;
    const x0 = e.clientX, y0 = e.clientY, s = KX.stageScale;
    let moving = false, sx = 0, sy = 0; // sx·sy: 자리가 바뀌며 카드가 옮겨간 거리
    const grid = b.parentElement;
    const mv = (ev) => {
      const dx = (ev.clientX - x0) / s, dy = (ev.clientY - y0) / s;
      if (!moving && Math.hypot(dx, dy) < 8) return;
      if (!moving) { moving = true; b.classList.add('pe-drag'); if (KX.editor.closePart) KX.editor.closePart(); }
      b.style.pointerEvents = 'none';
      const over = document.elementFromPoint(ev.clientX, ev.clientY);
      const ob = over && over.closest('.pay-m button');
      b.style.pointerEvents = '';
      if (ob && ob !== b && ob.parentElement === grid) {
        const all = $$('button', grid), ai = all.indexOf(b), bi = all.indexOf(ob);
        b.style.transform = '';
        const r0 = b.getBoundingClientRect();
        grid.insertBefore(b, ai < bi ? ob.nextSibling : ob);
        const r1 = b.getBoundingClientRect();
        sx += (r1.left - r0.left) / s; sy += (r1.top - r0.top) / s;
      }
      // 자리가 바뀌어도 손가락 아래 그대로 보이게
      b.style.transform = 'translate(' + (dx - sx) + 'px,' + (dy - sy) + 'px) scale(1.03)';
    };
    const up = () => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      if (!moving) { openPm(b.dataset.m); return; }
      const pg = payPg();
      const ids = $$('button', grid).map((x) => x.dataset.m);
      pg.order = ids.concat(pg.order.filter((m) => ids.indexOf(m) < 0));
      pg.methods = pg.order.filter((m) => pg.methods.indexOf(m) > -1);
      KX.save('design'); renderPay(true); ui.toast('결제 카드 순서를 바꿨어요');
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  function payWith(method) {
    if (!cart.length || !cart.some((c) => c.qty > 0)) { go('menu'); return; } // 빈 장바구니로는 결제(빈 주문)가 만들어지지 않게
    const el = h('<div class="pp"><div class="pp-vis pp-' + method + '"><div class="slot"></div><div class="cardg"><i></i></div><div class="phone"><span></span></div><div class="okc"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div></div><span class="t-code">PAYMENT · ' + esc(PAYM[method].code) + '</span><h3></h3><div class="pp-bar"><i></i></div></div>');
    const s = ui.sheet({ mode: 'center', cls: 'k-pp', lock: true, body: el });
    const title = $('h3', el);
    title.textContent = method === 'card' ? t('insertCard') : method === 'simple' ? t('scanQR') : t('paying');
    const quick = method === 'counter' || method === 'coupon';
    setTimeout(() => { el.classList.add('step2'); title.textContent = t('paying'); }, quick ? 300 : 1900);
    setTimeout(async () => {
      el.classList.add('ok');
      title.textContent = t('done');
      let order;
      try { order = await saveOrder(method); } catch (e) { s.close(); ui.ask({ title: t('call'), msg: '주문을 저장하지 못했어요. 직원을 불러 주세요', cancel: false, ok: t('okb') }); return; } // 저장 실패로 결제 창에 갇히지 않게
      setTimeout(() => { s.close(); go('done', order); }, 950);
    }, quick ? 1500 : 3300);
  }
  async function saveOrder(method) {
    const st = KX.state;
    const no = st.nextNo || 101;
    st.nextNo = no >= 999 ? st.store.startNo || 101 : no + 1;
    const used = memb && KX.pts ? Math.min(usePts, KX.pts.usable(KX.pts.find(memb), total())) : 0;
    const order = { id: KX.uid('o'), no, ts: Date.now(), type: orderType, pay: method, lang: KX.lang, status: 'new', total: total() - used, ptsUsed: used, member: memb ? KX.pts.mask(memb) : '',
      lines: cart.map((c) => ({ id: c.id, name: c.name.ko || KX.tx(c.name), qty: c.qty, unit: c.unit, opts: c.opts.map((o) => o.name.ko || o.name) })) };
    st.orders.unshift(order);
    st.orders = st.orders.slice(0, 500);
    await KX.save('orders');
    if (memb && KX.pts) {
      order.ptsEarn = await KX.pts.settle(memb, { used, paid: order.total, no, src: 'kiosk' });
      const m = KX.pts.find(memb); await KX.save('orders');
      setTimeout(() => ui.toast(t('ptDone', { p: won(order.ptsEarn), b: won(m.pts) })), 900);
    }
    memb = ''; usePts = 0;
    return order;
  }

  /* ---------- 완료 ---------- */
  function donePg() {
    const pg = KX.state.pages.done;
    pg.head = pg.head || {}; pg.no = pg.no || {}; pg.chr = pg.chr || {};
    return pg;
  }
  function renderDone(order, live) {
    const pg = donePg();
    const sec = pg.returnSec || 12;
    const pm = { card: t('card'), simple: t('simple'), coupon: t('coupon'), counter: t('counter') };
    if (doneEdit && !order) order = { no: 42, pay: 'card', total: 12800, lines: [] }; // 편집 화면용 예시 주문
    const Hd = Object.assign({ show: true, showC: true, showS: true, chk: true, zT: 1, zS: 1, zC: 1 }, pg.head);
    const N = Object.assign({ showC: true, feat: true, zN: 1, zC: 1 }, pg.no);
    const C = Object.assign({ show: true, showBub: true, zI: 1, zB: 1 }, pg.chr);
    const fill = (el) => {
      el.classList.toggle('editing', doneEdit);
      el.innerHTML = (doneEdit ? '<header class="mh medit"><div class="me-t"><span class="t-code">EDIT · COMPLETE</span><b>완료 화면 편집</b></div><button class="kb ghost" data-a="set">' + KX.ic('gear') + '화면 설정</button><button class="kb pri" data-a="fin">' + KX.ic('check') + '완료</button></header>' : '') +
        '<div class="done">' + (doneEdit ? '<p class="pe-tip">' + KX.ic('edit') + '고칠 부분을 누르세요</p>' : '') +
        (Hd.show || doneEdit ? '<div class="dn-hd' + (Hd.show ? '' : ' pe-off') + '" data-p="head">' + (Hd.chk ? '<div class="dn-check"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div>' : '') +
          (Hd.showC ? '<span class="t-code"></span>' : '') + '<h1></h1>' + (Hd.showS ? '<p class="dn-sub"></p>' : '') + '</div>' : '') +
        '<div class="dn-no tile sk-dark" data-p="no">' + (N.showC ? '<span class="t-code"></span>' : '') + '<b class="tnum">' + (order ? order.no : '000') + '</b>' +
          (N.feat ? '<div class="feat"><span>' + esc(t(orderType + 'S')) + '</span>' + (order ? '<span>' + esc(pm[order.pay] || '') + '</span><span class="tnum">' + WON(order.total) + '</span>' : '') + '</div>' : '') + '</div>' +
        (C.show || doneEdit ? '<div class="dn-char' + (C.show ? '' : ' pe-off') + '" data-p="chr"><img src="' + KX.char(pg.pose || 'c16_party') + '" alt="">' + (C.showBub ? '<span class="bub"></span>' : '') + '</div>' : '') +
        // 영수증 받기 / 번호표만 받기 — 둘 중 하나를 골라요
        (KX.state.store.receipt ? '<div class="dn-pick"><button data-a="r"><i>' + KX.ic('doc') + '</i><b>' + esc(t('receipt')) + '</b><small>' + esc(t('receiptS')) + '</small></button>' +
          '<button data-a="t"><i class="tnum">' + (order ? order.no : '000') + '</i><b>' + esc(t('ticketOnly')) + '</b><small>' + esc(t('ticketS')) + '</small></button></div>' : '<div class="dn-acts"><button class="kb pri lg" data-a="h">' + esc(t('home')) + '</button></div>') +
        '<div class="dn-back"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="pr" cx="20" cy="20" r="17" style="animation-duration:' + sec + 's"/></svg><span></span></div></div>';
      const bub = $('.bub', el);
      if (bub) { bub.textContent = KX.tx(pg.message); paintEl(bub, C.bbg, C.bc); fontEl(bub, C.bcF); zoomRel(bub, C.zB); }
      const ci = $('.dn-char', el); if (ci && C.zI !== 1) ci.style.height = Math.round(300 * C.zI) + 'px';
      const hd = $('.dn-hd', el);
      if (hd) {
        const h1 = $('h1', hd), sb = $('.dn-sub', hd), cd = $('.t-code', hd);
        h1.textContent = ltx(Hd.title, 'done'); paintEl(h1, null, Hd.tc); fontEl(h1, Hd.tcF); zoomEl(h1, Hd.zT, 76);
        if (sb) { sb.textContent = ltx(Hd.sub, 'doneSub'); paintEl(sb, null, Hd.sc); fontEl(sb, Hd.scF); zoomEl(sb, Hd.zS, 30); }
        if (cd) { cd.textContent = ltr(Hd.codeT, 'ORDER COMPLETE'); paintEl(cd, null, Hd.cc); fontEl(cd, Hd.ccF); zoomRel(cd, Hd.zC); }
      }
      const no = $('.dn-no', el), nb = $('b', no), nc = $('.t-code', no);
      paintEl(no, N.bg, null);
      if (nc) { nc.textContent = ltr(N.codeT, t('orderNo').toUpperCase()); paintEl(nc, null, N.cc); fontEl(nc, N.ccF); zoomRel(nc, N.zC); }
      if (N.nc && KX.colOf(N.nc)) { nb.style.background = 'none'; nb.style.webkitTextFillColor = KX.colOf(N.nc); }
      fontEl(nb, N.ncF); zoomEl(nb, N.zN, 210);
      if (doneEdit) {
        $('[data-a=fin]', el).onclick = exitDoneEdit;
        $('[data-a=set]', el).onclick = openDoneSet;
        if (hd) hd.onclick = openDoneHead;
        no.onclick = openDoneNo;
        if (ci) ci.onclick = openDoneChr;
        $$('.dn-pick button, .dn-acts button', el).forEach((b) => (b.style.pointerEvents = 'none'));
        return;
      }
      $$('[data-a=h]', el).forEach((b) => (b.onclick = () => go('home')));
      // [API] 영수증 프린터 — 지금은 종이가 나오는 모습만 보여줘요
      const printOut = (kind) => {
        $$('.dn-pick button', el).forEach((b) => (b.disabled = true));
        const slip = h('<div class="dn-slip ' + kind + '"><div class="sl-paper"></div><p></p></div>');
        const paper = $('.sl-paper', slip);
        if (kind === 'ticket') paper.innerHTML = '<span class="t-code">' + esc(t('orderNo')).toUpperCase() + '</span><b class="tnum">' + (order ? order.no : '000') + '</b><small>' + esc(t(orderType + 'S')) + '</small>';
        else paper.innerHTML = '<span class="t-code">RECEIPT</span><h4></h4><div class="rl">' + (order ? order.lines.map((l) => '<div><span></span><em class="tnum">' + l.qty + '</em><em class="tnum">' + WON(l.unit * l.qty) + '</em></div>').join('') : '') + '</div><div class="rt"><span>' + esc(t('total')) + '</span><b class="tnum">' + (order ? WON(order.total) : '') + '</b></div><div class="rn"><span>' + esc(t('orderNo')) + '</span><b class="tnum">' + (order ? order.no : '000') + '</b></div>';
        if (kind !== 'ticket') { $('h4', paper).textContent = KX.state.store.name; if (order) $$('.rl > div > span', paper).forEach((s, i) => (s.textContent = order.lines[i].name)); }
        $('p', slip).textContent = t(kind === 'ticket' ? 'ticketTake' : 'receiptTake');
        el.appendChild(slip);
        speak(t(kind === 'ticket' ? 'ticketTake' : 'receiptTake'));
        setTimeout(() => { if (cur === 'done') go('home'); }, 3200); // 그 사이 다음 손님이 시작했으면 건드리지 않기
      };
      const r = $('[data-a=r]', el); if (r) r.onclick = () => printOut('receipt');
      const tk = $('[data-a=t]', el); if (tk) tk.onclick = () => printOut('ticket');
    };
    const cur0 = $('.scr-done', scr);
    if (live && cur0) {
      const sel = ($('.pe-sel', cur0) || {}).dataset || {};
      cur0.classList.add('noanim'); fill(cur0);
      const again = sel.p ? $('[data-p="' + sel.p + '"]', cur0) : null; if (again) again.classList.add('pe-sel');
      return;
    }
    const el = swap('scr-done', fill);
    if (doneEdit) { $('.dn-back span', el).textContent = sec + '초 뒤 첫 화면으로'; return; }
    setTimeout(() => ui.burst(540, KX.stageH * 0.42, null, stage), 520);
    speak(t('done') + ' ' + t('orderNo') + ' ' + (order ? order.no : ''));
    let n = sec;
    const lab = $('.dn-back span', el);
    lab.textContent = t('backIn', { n });
    const tm = setInterval(() => { n--; if (cur !== 'done' || doneEdit) return clearInterval(tm); lab.textContent = t('backIn', { n }); if (n <= 0) { clearInterval(tm); go('home'); } }, 1000);
  }

  /* =========================================================
     완료 화면 — 편집 모드에서는 제목 · 주문 번호 · 리젠이(인사말)를 눌러 바로 고쳐요
     ========================================================= */
  function enterDoneEdit() {
    doneEdit = true;
    if (cur !== 'done') go('done'); else renderDone(null);
    adminBar();
    ui.toast('완료 화면 편집 · 고칠 부분을 누르세요');
  }
  function exitDoneEdit() {
    if (KX.editor.closePart) KX.editor.closePart();
    doneEdit = false; KX.save('design'); adminBar(); go('home');
    ui.toast('저장했어요 · 고객 화면에 바로 반영돼요');
  }
  const doneLive = () => { savePartLater(); renderDone(null, true); };
  function openDoneHead() {
    const pg = donePg();
    const props = Object.assign({ show: true, showC: true, showS: true, chk: true, zT: 1, zS: 1, zC: 1 }, pg.head);
    markSel($('.dn-hd', scr));
    KX.editor.partInsp({
      code: 'HEADING', title: '완료 제목', icon: 'check', props, target: $('.dn-hd', scr),
      fields: [
        { k: 'title', type: 'ltext', l: '제목', ph: 'done', col: 'tc', tog: 'show' },
        { k: 'sub', type: 'ltext', l: '설명', ph: 'doneSub', col: 'sc', tog: 'showS' },
        { k: 'codeT', type: 'ltext', l: '작은 코드', phRaw: 'ORDER COMPLETE', col: 'cc', tog: 'showC' },
        { k: 'chk', type: 'switch', l: '체크 표시 보이기' },
        { type: 'head', l: '글자 크기' },
        SZ('zT', '제목 크기', 76),
        SZ('zS', '설명 크기', 30, (p) => p.showS),
        SZ('zC', '작은 코드 크기', baseFs(() => $('.dn-hd .t-code', scr)), (p) => p.showC)
      ],
      onChange: (p) => { pg.head = Object.assign({}, p); doneLive(); },
      onClose: () => markSel(null)
    });
  }
  function openDoneNo() {
    const pg = donePg();
    const props = Object.assign({ showC: true, feat: true, zN: 1, zC: 1 }, pg.no);
    markSel($('.dn-no', scr));
    KX.editor.partInsp({
      code: 'ORDER NO.', title: '주문 번호', icon: 'doc', props, target: $('.dn-no', scr),
      fields: [
        { k: 'codeT', type: 'ltext', l: '작은 코드', ph: 'orderNo', col: 'cc', tog: 'showC' },
        { k: 'feat', type: 'switch', l: '포장 · 결제 수단 · 금액 보이기' },
        { type: 'head', l: '번호' },
        { k: 'nc', type: 'color', l: '번호 색 (비워 두면 기본 그라데이션)', opts: SWX() },
        { k: 'bg', type: 'color', l: '카드 바탕색', opts: SWX() },
        { type: 'head', l: '글자 크기' },
        SZ('zN', '번호 크기', 210),
        SZ('zC', '작은 코드 크기', baseFs(() => $('.dn-no .t-code', scr)), (p) => p.showC)
      ],
      onChange: (p) => { pg.no = Object.assign({}, p); doneLive(); },
      onClose: () => markSel(null)
    });
  }
  function openDoneChr() {
    const pg = donePg();
    const props = Object.assign({ show: true, showBub: true, zI: 1, zB: 1 }, pg.chr, { message: pg.message, pose: pg.pose || 'c16_party' });
    markSel($('.dn-char', scr));
    KX.editor.partInsp({
      code: 'GREETING', title: '리젠이 · 인사말', icon: 'note', props, target: $('.dn-char', scr),
      fields: [
        { k: 'message', type: 'ltext', l: '인사말', phRaw: '맛있게 즐기세요!', col: 'bc', tog: 'showBub' },
        { k: 'bbg', type: 'color', l: '말풍선 바탕색', opts: SWX(), when: (p) => p.showBub },
        { k: 'show', type: 'switch', l: '리젠이 보이기' },
        { k: 'pose', type: 'pose', l: '리젠이 동작', when: (p) => p.show },
        { type: 'head', l: '크기' },
        { k: 'zI', type: 'range', l: '리젠이 크기', min: 0.5, max: 1.6, step: 0.05, when: (p) => p.show },
        SZ('zB', '인사말 크기', 28, (p) => p.showBub)
      ],
      onChange: (p) => {
        const c = Object.assign({}, p); pg.message = c.message; pg.pose = c.pose; delete c.message; delete c.pose;
        pg.chr = c; doneLive();
      },
      onClose: () => markSel(null)
    });
  }
  function openDoneSet() {
    const pg = donePg();
    const props = { returnSec: pg.returnSec || 12, receipt: !!KX.state.store.receipt };
    markSel(null);
    KX.editor.partInsp({
      code: 'SETTINGS', title: '완료 화면 설정', icon: 'gear', props, target: $('.done', scr),
      fields: [
        { k: 'returnSec', type: 'seg', l: '첫 화면으로 돌아가기', opts: [{ v: 8, l: '8초' }, { v: 12, l: '12초', badge: '추천' }, { v: 20, l: '20초' }, { v: 30, l: '30초' }] },
        { k: 'receipt', type: 'switch', l: '영수증 · 번호표 고르기 버튼' }
      ],
      onChange: (p) => { pg.returnSec = p.returnSec; KX.state.store.receipt = p.receipt; KX.save('store'); doneLive(); }
    });
  }

  /* ---------- 오래 안 누르면 ---------- */
  /* PC 시험용 — 터치로 밀던 곳(메뉴판 · 분류 탭 · 장바구니 · 말로 주문 대화 · 창 안 목록)을 마우스로 끌어도 밀리게 */
  function mouseSwipe() {
    const SKIP = 'input, textarea, select, [contenteditable], .no-swipe, .pe-part, .sb-ed, .ed-w';
    const canY = (el) => { const o = getComputedStyle(el).overflowY; return (o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight + 1; };
    const canX = (el) => { const o = getComputedStyle(el).overflowX; return (o === 'auto' || o === 'scroll') && el.scrollWidth > el.clientWidth + 1; };
    let eat = false; // 끌고 난 뒤 손을 뗄 때 생기는 클릭은 버려요
    document.addEventListener('click', (e) => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
    // 사진을 끌면 브라우저가 그림 끌기를 시작해 버려서 막아요
    document.addEventListener('dragstart', (e) => { if (e.target.tagName === 'IMG' && !e.target.closest(SKIP)) e.preventDefault(); });
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (menuEdit || payEdit || cartEdit || (KX.editor && KX.editor.active)) return; // 편집 중엔 끌기가 순서 바꾸기예요
      if (e.target.closest(SKIP)) return;
      let el = e.target, sx = null, sy = null;
      for (; el && el !== document.documentElement; el = el.parentElement) {
        if (el.nodeType !== 1) continue;
        if (!sy && canY(el)) sy = el;
        if (!sx && canX(el)) sx = el;
        if (sy && sx) break;
      }
      if (!sx && !sy) return;
      const x0 = e.clientX, y0 = e.clientY;
      let on = false, ax = '', tgt = null, st0 = 0, lastP = 0, lastT = 0, v = 0;
      const mv = (ev) => {
        const dx = ev.clientX - x0, dy = ev.clientY - y0;
        if (!on) {
          if (Math.abs(dx) + Math.abs(dy) < 7) return;
          // 많이 움직인 방향으로 밀 수 있는 쪽을 골라요
          ax = Math.abs(dx) > Math.abs(dy) ? (sx ? 'x' : 'y') : (sy ? 'y' : 'x');
          tgt = ax === 'x' ? sx : sy; on = true;
          st0 = ax === 'x' ? tgt.scrollLeft : tgt.scrollTop;
          tgt.style.scrollBehavior = 'auto';
          document.body.classList.add('m-swipe');
          const sel = window.getSelection && window.getSelection(); if (sel) sel.removeAllRanges();
          lastP = ax === 'x' ? ev.clientX : ev.clientY; lastT = performance.now();
        }
        const d = ax === 'x' ? dx : dy, p = ax === 'x' ? ev.clientX : ev.clientY, t = performance.now();
        if (ax === 'x') tgt.scrollLeft = st0 - d; else tgt.scrollTop = st0 - d;
        if (t > lastT) v = v * 0.4 + ((p - lastP) / (t - lastT)) * 0.6;
        lastP = p; lastT = t;
        ev.preventDefault();
      };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        if (!on) return;
        document.body.classList.remove('m-swipe');
        eat = true; setTimeout(() => (eat = false), 0);
        // 손을 놓은 뒤 조금 더 미끄러지듯
        if (performance.now() - lastT > 80) v = 0;
        let vel = v * 16;
        const glide = () => {
          if (Math.abs(vel) < 0.5) { tgt.style.scrollBehavior = ''; return; }
          if (ax === 'x') tgt.scrollLeft -= vel; else tgt.scrollTop -= vel;
          vel *= 0.92; requestAnimationFrame(glide);
        };
        requestAnimationFrame(glide);
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
  }

  function bumpIdle() {
    clearTimeout(idleT);
    if (cur === 'home' || cur === 'done' || menuEdit || (KX.editor && KX.editor.active)) return;
    idleT = setTimeout(async () => {
      if ((KX.editor && KX.editor.active) || menuEdit || payEdit || cartEdit) return;
      let n = 10, tm = 0; // 바깥을 눌러 창을 닫으면 카운트다운도 멈춰요
      const s = ui.sheet({ mode: 'center', cls: 'ask k-idle', onClose: () => clearInterval(tm), body: '<div class="ask-ic"><img src="' + KX.char('c10_sleep') + '" alt=""></div><h3>' + esc(t('still')) + '</h3><p></p>', foot: '<button class="kb ghost lg" data-a="r">' + esc(t('reset')) + '</button><button class="kb pri lg" data-a="c">' + esc(t('cont')) + '</button>' });
      const p = $('p', s.body); p.textContent = t('stillSub', { n });
      tm = setInterval(() => { n--; p.textContent = t('stillSub', { n }); if (n <= 0) { clearInterval(tm); s.close(); go('home'); } }, 1000);
      $('[data-a=r]', s.foot).onclick = () => { clearInterval(tm); s.close(); go('home'); };
      $('[data-a=c]', s.foot).onclick = () => { clearInterval(tm); s.close(); bumpIdle(); };
    }, (KX.state.store.idleSec || 90) * 1000);
  }

  /* =========================================================
     화면별 설정 (⚙)
     ========================================================= */
  function psRow(box, label, node, sub) { const r = h('<div class="ps-row"><div><b></b>' + (sub ? '<small></small>' : '') + '</div></div>'); $('b', r).textContent = label; if (sub) $('small', r).textContent = sub; r.appendChild(node); box.appendChild(r); }
  // 메뉴 화면 — 저장은 조금 있다 한 번에
  const menuSave = (what) => { clearTimeout(menuSave.t); menuSave.t = setTimeout(() => KX.save(what || 'design'), 300); };
  // 분류 제목(오늘의 추천 · 각 분류) 편집 창 — 메뉴 판 공통 설정도 여기서
  function openCatInsp(c, node) {
    const pg = KX.state.pages.menu, isPick = !c;
    markSel(node);
    const key = isPick ? 'pick' : c.id, cs0 = Object.assign({}, CS_DEF, (pg.cat || {})[key]);
    const props = Object.assign({}, cs0, { name: isPick ? pg.pickT : Object.assign({}, c.name), showPick: pg.showPick !== false, gcols: pg.cols || 3, feature: pg.feature !== false, gDesc: pg.showDesc !== false, showKcal: !!pg.showKcal });
    const idx = () => KX.state.menu.categories.indexOf(c);
    KX.editor.partInsp({
      code: isPick ? 'PICK' : 'CATEGORY', title: isPick ? '오늘의 추천' : '분류', icon: 'menu', props, target: node,
      actions: isPick ? [] : [
        { ic: 'up', label: '위로', fn: () => { if (idx() > 0) moveCat(idx(), -1); } },
        { ic: 'down', label: '아래로', fn: () => { if (idx() < KX.state.menu.categories.length - 1) moveCat(idx(), 1); } },
        { ic: 'trash', title: '분류 지우기', danger: true, fn: (close) => { close(); delCat(c); } }
      ],
      fields: [
        isPick ? { k: 'name', type: 'ltext', l: '제목', phRaw: '오늘의 추천', tog: 'showPick' } : { k: 'name', type: 'ltext', l: '분류 이름', phRaw: '예) 커피' },
        { type: 'head', l: '이 분류의 카드 배치' },
        { k: 'layout', type: 'seg', l: '배치', opts: [{ v: 'grid', l: '바둑판', badge: '기본' }, { v: 'list', l: '가로 줄' }, { v: 'text', l: '글자만' }] },
        { k: 'cols', type: 'seg', l: '한 줄에 몇 개', opts: [{ v: 0, l: '공통' }, { v: 1, l: '1개' }, { v: 2, l: '2개' }, { v: 3, l: '3개' }, { v: 4, l: '4개' }] },
        { k: 'gap', type: 'range', l: '카드 사이 간격', min: 0, max: 50, step: 2, unit: 'px' },
        { type: 'head', l: '이 분류의 카드 모양' },
        { k: 'rad', type: 'range', l: '모서리 둥글기', min: 0, max: 60, step: 2, unit: 'px' },
        { k: 'ratio', type: 'seg', l: '사진 비율', opts: [{ v: 'base', l: '기본' }, { v: 'square', l: '정사각' }, { v: 'wide', l: '가로로 넓게' }, { v: 'tall', l: '세로로 길게' }], when: (p) => p.layout !== 'text' },
        { k: 'photo', type: 'seg', l: '사진 놓기', opts: [{ v: 'inset', l: '안쪽 여백', badge: '기본' }, { v: 'full', l: '카드 끝까지' }], when: (p) => p.layout !== 'text' },
        { k: 'zi', type: 'range', l: '사진 속 메뉴 크기', min: 50, max: 100, step: 2, unit: '%', when: (p) => p.layout !== 'text' },
        { k: 'border', type: 'switch', l: '테두리' },
        { k: 'shadow', type: 'switch', l: '그림자' },
        { type: 'colors', items: [{ k: 'bg', l: '카드 바탕' }, { k: 'fg', l: '글자' }, { k: 'pc', l: '가격' }] },
        { type: 'head', l: '이 분류의 카드 구성' },
        { k: 'showDesc', type: 'switch', l: '설명' },
        { k: 'showPrice', type: 'switch', l: '가격' },
        { k: 'showAdd', type: 'switch', l: '＋ 담기 버튼' },
        { k: 'showBadge', type: 'switch', l: '인기 · NEW 배지' },
        SZ('zN', '메뉴 이름 크기', 29), SZ('zP', '가격 크기', 31, (p) => p.showPrice),
        { type: 'head', l: '메뉴 판 (모든 분류 같이)' },
        { k: 'gcols', type: 'seg', l: '한 줄에 메뉴 몇 개 (공통)', opts: [{ v: 2, l: '2개 (크게)' }, { v: 3, l: '3개' }, { v: 4, l: '4개 (촘촘)' }] },
        { k: 'feature', type: 'switch', l: '맨 앞 메뉴를 넓은 시그니처 카드로' },
        { k: 'gDesc', type: 'switch', l: '한 줄 설명 보이기 (공통)' },
        { k: 'showKcal', type: 'switch', l: '칼로리 표시' }
      ],
      onChange: (p) => {
        if (isPick) { pg.pickT = p.name; pg.showPick = p.showPick; }
        else if (p.name && KX.tx(p.name).trim()) { c.name = Object.assign({}, p.name); menuSave('menu'); }
        Object.assign(pg, { cols: p.gcols, feature: p.feature, showDesc: p.gDesc, showKcal: p.showKcal });
        pg.cat = pg.cat || {}; const o = {}; Object.keys(CS_DEF).concat(['bg', 'fg', 'pc']).forEach((k) => { if (p[k] !== undefined) o[k] = p[k]; }); pg.cat[key] = o;
        menuSave(); renderMenu(true);
        // 다시 그린 화면에서도 고르는 중인 제목 표시
        const sec = $('.msec[data-c="' + (isPick ? 'pick' : c.id) + '"] .ms-h', scr); if (sec) markSel(sec);
      },
      onClose: () => markSel(null)
    });
  }
  // 위쪽 분류 탭 편집
  function openTabsInsp() {
    const pg = KX.state.pages.menu, T = pg.tabs || {};
    markSel($('.mtabs', scr));
    const props = { style: T.style || 'pill', star: T.star !== false, bg: T.bg, fg: T.fg, on: T.on, onFg: T.onFg, z: T.z || 1, gap: T.gap == null ? 6 : T.gap };
    KX.editor.partInsp({
      code: 'TABS', title: '위쪽 분류 탭', icon: 'menu', props, target: $('.mtabs', scr), top: false,
      fields: [
        { k: 'style', type: 'seg', l: '모양', opts: [{ v: 'pill', l: '알약', badge: '기본' }, { v: 'box', l: '라운드 사각' }, { v: 'line', l: '밑줄' }, { v: 'chip', l: '따로 칩' }] },
        { k: 'star', type: 'switch', l: '“오늘의 추천” 앞 ★ 보이기' },
        { type: 'head', l: '색' },
        { type: 'colors', items: [{ k: 'bg', l: '탭 바탕' }, { k: 'fg', l: '글자' }, { k: 'on', l: '고른 탭' }, { k: 'onFg', l: '고른 글자' }] },
        { type: 'head', l: '크기' },
        { k: 'z', type: 'range', l: '탭 크기', min: 0.7, max: 1.4, step: 0.05 },
        { k: 'gap', type: 'range', l: '탭 사이 간격', min: 0, max: 30, step: 1, unit: 'px' }
      ],
      onChange: (p) => { pg.tabs = Object.assign({}, p); menuSave(); renderMenu(true); markSel($('.mtabs', scr)); },
      onClose: () => markSel(null)
    });
  }
  // 넓은 시그니처 카드 꾸미기
  function openFeatInsp(node) {
    const pg = KX.state.pages.menu, fe = pg.feat || {};
    markSel(node);
    const props = {
      fItem: fe.item || '', codeT: fe.codeT, showC: fe.showC !== false, cc: fe.cc, fDesc: fe.desc !== false, fOpt: fe.opt !== false,
      fBg1: fe.bg1, fBg2: fe.bg2, fGlow: fe.glow !== false, tc: fe.tc, dc: fe.dc, pc: fe.pc, fSide: fe.side || 'right', zT: fe.zT || 1, zD: fe.zD || 1, zP: fe.zP || 1
    };
    KX.editor.partInsp({
      code: 'SIGNATURE', title: '넓은 시그니처 카드', icon: 'edit', props, target: node,
      fields: [
        { k: 'fItem', type: 'dd', l: '넓은 카드에 보일 메뉴', opts: () => [{ v: '', l: '자동 (인기 메뉴)' }].concat(KX.state.menu.items.filter((i) => !i.hidden).map((i) => ({ v: i.id, l: KX.tx(i.name) + ' · ' + won(i.price) + '원' }))) },
        { k: 'codeT', type: 'ltext', l: '작은 코드', phRaw: 'SIGNATURE · 분류 이름', col: 'cc', tog: 'showC' },
        { k: 'fDesc', type: 'switch', l: '설명 보이기' },
        { k: 'fOpt', type: 'switch', l: '옵션 · 칼로리 줄 보이기' },
        { k: 'fSide', type: 'seg', l: '사진 자리', opts: [{ v: 'left', l: '왼쪽' }, { v: 'right', l: '오른쪽' }] },
        { type: 'head', l: '카드 색' },
        { type: 'colors', items: [{ k: 'fBg1', l: '바탕 위' }, { k: 'fBg2', l: '바탕 아래' }, { k: 'tc', l: '이름' }, { k: 'dc', l: '설명' }, { k: 'pc', l: '가격' }] },
        { k: 'fGlow', type: 'switch', l: '포인트색 빛 번짐' },
        { type: 'head', l: '글자 크기' },
        SZ('zT', '이름 크기', 44), SZ('zD', '설명 크기', 23, (p) => p.fDesc), SZ('zP', '가격 크기', 40)
      ],
      onChange: (p) => {
        pg.feat = { item: p.fItem, codeT: p.codeT, showC: p.showC, cc: p.cc, desc: p.fDesc, opt: p.fOpt, bg1: p.fBg1, bg2: p.fBg2, glow: p.fGlow, tc: p.tc, dc: p.dc, pc: p.pc, side: p.fSide, zT: p.zT, zD: p.zD, zP: p.zP };
        menuSave(); renderMenu(true);
        const w = $('.mc.wide', scr); if (w) markSel(w);
      },
      onClose: () => markSel(null)
    });
  }
  // 행사 슬라이드 (메뉴 화면 위젯)
  function openPromoInsp() {
    const pg = KX.state.pages.menu; pg.promo = pg.promo || {}; pg.promo.slides = pg.promo.slides || [];
    markSel($('.mpromo', scr));
    const props = { slides: pg.promo.slides, effect: pg.promo.effect, pos: pg.promo.pos || 'head' };
    KX.editor.partInsp({
      code: 'WIDGET · 행사', title: '행사 슬라이드', icon: 'image', props, target: $('.mpromo', scr), top: false,
      actions: [{ ic: 'trash', title: '이 위젯 빼기', danger: true, fn: (close) => { close(); pg.showPromo = false; menuSave(); renderMenu(true); ui.toast('행사 슬라이드를 뺐어요 · 오른쪽 \'위젯 추가\'로 다시 넣어요'); } }],
      fields: [
        POSF('head'),
        { k: 'slides', type: 'slides', l: '슬라이드 사진' },
        { k: 'effect', type: 'dd', l: '넘김 효과', opts: () => KX.DATA.effects }
      ],
      onChange: (p) => { pg.promo.effect = p.effect; pg.promo.pos = p.pos; menuSave(); renderMenu(true); markSel($('.mpromo', scr)); },
      onClose: () => markSel(null)
    });
  }
  // 오른쪽 관리 레일의 '위젯 추가' — 지금 화면에 넣을 수 있는 위젯
  function addWidgetSheet() {
    const pg = KX.state.pages.menu;
    const m = mw();
    const list = [{ k: 'promo', ic: 'image', l: '행사 슬라이드', sub: '메뉴 위에 배너 사진을 넘겨 보여줘요', on: () => !!pg.showPromo }]
      .concat(Object.keys(MW_META).map((k) => Object.assign({ k, on: () => !!m[k].on }, MW_META[k])));
    const el = h('<div class=aw-l></div>');
    list.forEach((w) => {
      const b = h('<button type="button" class="aw-i"><i>' + KX.ic(w.ic) + '</i><span><b></b><small></small></span><em></em></button>');
      $('b', b).textContent = w.l; $('small', b).textContent = w.sub; $('em', b).textContent = w.k === 'strip' && w.on() ? '하나 더 넣기' : w.on() ? (w.bar ? '빼기' : '넣어 둠') : '넣기';
      b.classList.toggle('on', w.on());
      b.onclick = async () => {
        s.close();
        if (MW_META[w.k]) {
          const x = m[w.k];
          if (MW_META[w.k].bar) { x.on = !x.on; await KX.save('design'); renderMenu(true); ui.toast(w.l + (x.on ? '을(를) 넣었어요 · 위쪽 버튼 줄에 보여요' : '을(를) 뺐어요')); return; }
          if (w.k === 'strip' && x.on) {
            // 띠 배너는 여러 개 — 새 이름으로 하나 더 (견본을 돌려 가며 채워 둬요)
            let n = 2; while (m['strip' + n]) n++;
            const key = 'strip' + n, idx = (m.sbx.length + 1) % KX.strip.SAMPLES.length;
            m[key] = KX.strip.fromSample(idx, { on: true, pos: KX.state.pages.menu.showPick !== false ? 'pick' : 'top' });
            m.sbx.push(key);
            await KX.save('design'); if (!menuEdit) enterMenuEdit(); else renderMenu(true);
            setTimeout(() => { openMwInsp(key); }, 300); return;
          }
          x.on = true; await KX.save('design'); if (!menuEdit) enterMenuEdit(); else renderMenu(true); setTimeout(() => openMwInsp(w.k), 300); return;
        }
        if (w.k === 'promo') { pg.showPromo = true; await KX.save('design'); if (!menuEdit) enterMenuEdit(); else renderMenu(true); setTimeout(openPromoInsp, 300); }
      };
      el.appendChild(b);
    });
    const s = ui.sheet({ title: '위젯 추가', sub: '메뉴 화면에 넣을 위젯을 골라요', mode: 'center', cls: 'k-aw', body: el, foot: '<button class="kb ghost" data-a="x">닫기</button>' });
    $('[data-a=x]', s.foot).onclick = () => s.close();
  }
  function paySettings() {
    const pg = (KX.state.pages.pay = KX.state.pages.pay || { methods: Object.keys(PAYM) });
    const el = h('<div class="ps"><p class="muted" style="margin:0 0 .6em">고객에게 보여줄 결제 수단을 골라요. [API] 실제 결제는 매장 단말(VAN/PG)과 연결해요.</p></div>');
    Object.keys(PAYM).forEach((m) => psRow(el, t(m), ui.sw(pg.methods.indexOf(m) > -1, async (v) => {
      const order = Object.keys(PAYM);
      pg.methods = v ? order.filter((x) => x === m || pg.methods.indexOf(x) > -1) : pg.methods.filter((x) => x !== m);
      if (!pg.methods.length) { pg.methods = [m]; ui.toast('하나는 켜 두어야 해요', 'warn'); }
      await KX.save('design'); if (cur === 'pay') renderPay();
    }), PAYM[m].code));
    const s = ui.sheet({ title: '결제 화면 설정', mode: 'side', cls: 'k-ps', body: el, foot: '<button class="kb ghost lg" data-a="done">완료 화면 설정</button><button class="kb pri lg" data-a="ok">완료</button>' });
    $('[data-a=ok]', s.foot).onclick = () => s.close();
    $('[data-a=done]', s.foot).onclick = () => { s.close(); enterDoneEdit(); };
  }
  function doneSettings() {
    const pg = KX.state.pages.done;
    const el = h('<div class="ps"><label class="fld"><span>완료 인사말</span><input class="inp" data-k="msg"></label><div class="fld"><span>리젠이 동작</span><div class="pose-grid"></div></div><div class="fld"><span>처음 화면으로 돌아가는 시간</span><div data-k="sec"></div></div><div class="ps-row"><div><b>영수증 버튼</b></div></div></div>');
    $('[data-k=msg]', el).value = pg.message.ko || '';
    $('[data-k=msg]', el).oninput = (e) => { pg.message = { ko: e.target.value }; };
    KX.editor.poseField($('.pose-grid', el), pg.pose, (v) => (pg.pose = v));
    $('[data-k=sec]', el).appendChild(ui.seg([{ v: 8, l: '8초' }, { v: 12, l: '12초' }, { v: 20, l: '20초' }, { v: 30, l: '30초' }], pg.returnSec, (v) => (pg.returnSec = v)));
    $('.ps-row:last-child', el).appendChild(ui.sw(KX.state.store.receipt, (v) => (KX.state.store.receipt = v)));
    const s = ui.sheet({ title: '완료 화면 설정', mode: 'side', cls: 'k-ps', body: el, foot: '<button class="kb pri lg" data-a="ok">저장</button>' });
    $('[data-a=ok]', s.foot).onclick = async () => {
      const m = pg.message.ko || '';
      s.close(); await KX.save('design'); ui.toast('저장했어요');
      Promise.all(['en', 'ja', 'zh'].map((l) => KX.translate(m, l))).then(async (r) => { pg.message = { ko: m, en: r[0] || m, ja: r[1] || m, zh: r[2] || m }; await KX.save('design'); });
    };
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
