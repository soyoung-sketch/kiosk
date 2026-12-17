/* =========================================================================
   pos.js — 포스 모드 (직원용 · 태블릿 가로 화면)
   · 키오스크와 같은 메뉴 · 옵션 · 주문 번호 · 주문 목록을 써요 (같은 기기 저장소)
   · 왼쪽 메뉴 판 → 오른쪽 주문서 → 결제 (카드 · 현금 · 간편결제 · 쿠폰)
   · 키오스크 주문 현황 · 직원 호출 알림도 여기서 받아요
   · [API] 실제 카드 결제는 매장 단말(VAN/PG)과 연결해요 — 지금은 결제한 것으로 기록만 해요
   ========================================================================= */
(function () {
  'use strict';
  const KX = window.KX;
  const { $, h, esc, ui } = KX;
  const $$ = (q, r) => Array.prototype.slice.call((r || document).querySelectorAll(q));
  const W = (n) => Number(n || 0).toLocaleString('ko-KR') + '원';
  const nm = (x) => (x && (x.ko || KX.tx(x))) || '';
  const PAY = { card: ['카드', 'card'], cash: ['현금', 'cash'], simple: ['간편결제', 'phone'], coupon: ['쿠폰 · 포인트', 'coupon'] };

  let memb = '', usePts = 0; // 포인트 회원 · 쓰는 포인트
  let app, cart = [], type = 'dine', table = '', disc = null, cat = 'all', q = '', lastCall = '';
  let edit = false; // 편집 모드 — 메뉴 · 분류 · 옵션 고치기
  // 메뉴 보기 방식: 'card' 사진 카드 · 'list' 한 줄 리스트 (이 기기에 기억해요)
  let view = (() => { try { return localStorage.getItem('kx-pos-view') || 'card'; } catch (e) { return 'card'; } })();
  const MA = () => KX.menuAdmin;

  async function boot() {
    app = $('#app');
    await KX.load();
    KX.applyTheme(document.documentElement, KX.state.theme);
    if (!KX.auth.ok()) return login();
    const ot = KX.state.store.orderTypes || {}; type = ot.dine === false ? 'take' : 'dine';
    shell();
    KX.onRemote((what) => {
      if (what === 'calls') callAlert();
      if (what === 'orders') { const o = KX.state.orders[0]; if (o && o.src !== 'pos' && o.id !== lastOrd && Date.now() - o.ts < 8000) { lastOrd = o.id; ui.toast('키오스크 새 주문 #' + o.no + ' · ' + W(o.total)); chime(); } }
      if (what === 'menu' || what === 'design' || what === 'store' || what === 'all') { KX.applyTheme(document.documentElement, KX.state.theme); refresh(); }
      if (ordersPaint) ordersPaint();
      paintTop();
    });
    setInterval(paintClock, 15000);
  }

  /* ---------- 로그인 (관리자 계정과 같아요) ---------- */
  function login() {
    app.innerHTML = '<div class="pos-lgn"><form class="pos-lgn-c"><img src="' + KX.char('c02_wave') + '" alt=""><h1>포스 모드</h1><p></p>' +
      '<label class="fld"><span>아이디</span><input class="inp" name="id" autocomplete="username"></label>' +
      '<label class="fld"><span>비밀번호</span><input class="inp" name="pw" type="password" autocomplete="current-password"></label>' +
      '<button class="kb pri lg">시작하기</button><a href="index.html" class="pos-lgn-k">키오스크 화면으로</a></form></div>';
    $('p', app).textContent = KX.state.store.name + ' · 직원용 계산 화면';
    $('form', app).onsubmit = (e) => {
      e.preventDefault();
      if (KX.auth.login(e.target.id.value, e.target.pw.value)) { app.innerHTML = ''; boot(); }
      else ui.toast('아이디나 비밀번호가 달라요', 'err');
    };
  }

  /* ---------- 화면 뼈대 ---------- */
  function shell() {
    app.innerHTML =
      '<div class="pos">' +
      '<header class="pos-top"><div class="pt-l"><b class="pt-st"></b><span class="pt-clk tnum"></span></div>' +
      '<div class="pt-r">' +
        '<button class="pt-b pt-ed" data-a="edit">' + KX.ic('edit') + '<span>편집</span></button>' +
        '<button class="pt-b" data-a="orders">' + KX.ic('note') + '<span>주문 현황</span><em class="pt-n"></em></button>' +
        '<button class="pt-b" data-a="calls">' + KX.ic('bell') + '<span>직원 호출</span><em class="pt-n"></em></button>' +
        '<a class="pt-b" href="index.html">' + KX.ic('front') + '<span>키오스크 화면</span></a>' +
        '<a class="pt-b" href="admin.html">' + KX.ic('gear') + '<span>관리</span></a>' +
        '<button class="pt-b" data-a="lock">' + KX.ic('lock') + '<span>잠그기</span></button>' +
      '</div></header>' +
      '<main class="pos-m">' +
        '<section class="pos-menu"><div class="pm-eb"><b>' + KX.ic('edit') + '편집 중</b><span>메뉴 · 분류를 누르면 고칠 수 있어요</span><button class="kb ghost sm" data-a="eopt">' + KX.ic('layers') + '옵션 고치기</button><button class="kb ghost sm" data-a="eall">' + KX.ic('grid') + '전체 메뉴 관리</button><button class="kb pri sm" data-a="edone">' + KX.ic('check') + '편집 끝</button></div><div class="pm-h"><div class="pm-cats"></div><label class="pm-q">' + KX.ic('search') + '<input placeholder="메뉴 찾기" data-novkb></label><div class="pm-vw"><button type="button" data-v="card" title="카드로 보기">' + KX.ic('grid') + '</button><button type="button" data-v="list" title="리스트로 보기">' + KX.ic('menu') + '</button></div></div><div class="pm-g"></div></section>' +
        '<aside class="pos-tk">' +
          '<div class="tk-h"><div class="tk-type"></div><label class="tk-tb"><span>테이블</span><input class="tnum" inputmode="numeric" maxlength="4" placeholder="-"></label></div>' +
          '<div class="tk-l"></div>' +
          '<div class="tk-mb"></div>' +
          '<div class="tk-sum"><div><span>상품 금액</span><b class="tnum" data-s="sub"></b></div><div class="tk-dc"><span>할인</span><b class="tnum" data-s="dc"></b></div><div class="tk-dc tk-pu"><span>포인트 사용</span><b class="tnum" data-s="pu"></b></div><div class="tk-tot"><span>받을 금액</span><b class="tnum" data-s="tot"></b></div></div>' +
          '<div class="tk-act"><button class="kb ghost" data-a="clear">' + KX.ic('trash') + '비우기</button><button class="kb ghost" data-a="disc">' + KX.ic('tag') + '할인</button>' + (KX.pts && KX.pts.on() ? '<button class="kb ghost" data-a="mem">' + KX.ic('users') + '포인트</button>' : '') + '</div>' +
          '<div class="tk-pay"></div>' +
        '</aside>' +
      '</main></div>';
    $('.pt-st', app).textContent = KX.state.store.name;
    $('[data-a=lock]', app).onclick = () => { KX.auth.logout(); location.reload(); };
    $('[data-a=orders]', app).onclick = ordersSheet;
    $('[data-a=edit]', app).onclick = () => setEdit(!edit);
    $('[data-a=edone]', app).onclick = () => setEdit(false);
    $('[data-a=eopt]', app).onclick = () => MA().openSheet(refresh, 'groups');
    $('[data-a=eall]', app).onclick = () => MA().openSheet(refresh);
    $('[data-a=calls]', app).onclick = callsSheet;
    $('[data-a=clear]', app).onclick = async () => { if (!cart.length) return; if (await ui.ask({ title: '주문서를 비울까요?', msg: '담은 메뉴 ' + cart.length + '줄이 지워져요.', danger: true, ok: '비우기' })) { cart = []; disc = null; paintTk(); } };
    $('[data-a=disc]', app).onclick = discSheet;
    const mb = $('[data-a=mem]', app); if (mb) mb.onclick = memSheet;
    // 카드 / 리스트 보기 바꾸기
    const vbs = [...app.querySelectorAll('.pm-vw button')];
    const pv = () => { vbs.forEach((b) => b.classList.toggle('on', b.dataset.v === view)); $('.pm-g', app).classList.toggle('lst', view === 'list'); };
    vbs.forEach((b) => (b.onclick = () => { view = b.dataset.v; try { localStorage.setItem('kx-pos-view', view); } catch (e) {} pv(); }));
    pv();
    const qi = $('.pm-q input', app); qi.oninput = () => { q = qi.value.trim(); paintMenu(); };
    // 메뉴 찾기: 평소엔 돋보기만 — 누르면 펼쳐지고, 비운 채로 다른 곳을 누르면 접혀요
    const qb = $('.pm-q', app);
    qb.addEventListener('mousedown', (e) => { if (!qb.classList.contains('open')) { e.preventDefault(); qb.classList.add('open'); qi.focus(); } });
    qi.addEventListener('focus', () => qb.classList.add('open'));
    qi.addEventListener('blur', () => { if (!qi.value.trim()) qb.classList.remove('open'); });
    qi.addEventListener('keydown', (e) => { if (e.key === 'Escape') { qi.value = ''; q = ''; paintMenu(); qi.blur(); } });
    // 분류 줄: 손가락 · 마우스로 끌어서 좌우로 넘겨요 (끌었을 땐 버튼이 눌리지 않게) · 마우스 휠도 좌우로
    const cb = $('.pm-cats', app); let dg = null;
    cb.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; dg = { x: e.clientX, l: cb.scrollLeft, moved: false }; });
    window.addEventListener('pointermove', (e) => { if (!dg) return; const dx = e.clientX - dg.x; if (Math.abs(dx) > 6) dg.moved = true; if (dg.moved) { cb.scrollLeft = dg.l - dx; cb.classList.add('drag'); } });
    window.addEventListener('pointerup', () => { if (!dg) return; const mv = dg.moved; dg = null; cb.classList.remove('drag'); if (mv) { cb._noClick = true; setTimeout(() => (cb._noClick = false), 0); } });
    cb.addEventListener('click', (e) => { if (cb._noClick) { e.stopPropagation(); e.preventDefault(); } }, true);
    cb.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && cb.scrollWidth > cb.clientWidth) { cb.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    const edge = () => { cb.classList.toggle('fl', cb.scrollLeft > 4); cb.classList.toggle('fr', cb.scrollLeft + cb.clientWidth < cb.scrollWidth - 4); };
    cb.addEventListener('scroll', edge); cb._edge = edge; requestAnimationFrame(edge);
    const tb = $('.tk-tb input', app); tb.oninput = () => { table = tb.value.replace(/\D/g, ''); tb.value = table; };
    // 매장 / 포장
    const ot = KX.state.store.orderTypes || { dine: true, take: true }, opts = [];
    if (ot.dine !== false) opts.push({ v: 'dine', l: '매장' }); if (ot.take !== false) opts.push({ v: 'take', l: '포장' });
    $('.tk-type', app).appendChild(ui.seg(opts, type, (v) => { type = v; $('.tk-tb', app).classList.toggle('off', v !== 'dine'); }));
    $('.tk-tb', app).classList.toggle('off', type !== 'dine');
    // 결제 버튼
    const pb = $('.tk-pay', app);
    Object.keys(PAY).forEach((k) => { const b = h('<button class="tp-b tp-' + k + '">' + KX.ic(PAY[k][1]) + '<span>' + PAY[k][0] + '</span></button>'); b.onclick = () => pay(k); pb.appendChild(b); });
    paintTop(); paintClock(); paintCats(); paintMenu(); paintTk();
  }
  function paintClock() { const c = $('.pt-clk', app); if (c) c.textContent = new Date().toLocaleString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' }); }
  function paintTop() {
    const nO = KX.state.orders.filter((o) => o.status === 'new').length, nC = (KX.state.calls || []).filter((c) => !c.done).length;
    const set = (a, n) => { const e = $('[data-a=' + a + '] .pt-n', app); if (e) { e.textContent = n || ''; e.classList.toggle('on', !!n); } };
    set('orders', nO); set('calls', nC);
  }

  /* ---------- 메뉴 판 ---------- */
  function paintCats() {
    const box = $('.pm-cats', app); box.innerHTML = '';
    [{ id: 'all', name: { ko: '전체' } }].concat(KX.state.menu.categories).forEach((c) => {
      const b = h('<button type="button"></button>'); b.textContent = nm(c.name); b.classList.toggle('on', c.id === cat);
      if (edit && c.id !== 'all') b.innerHTML += ' ' + KX.ic('edit') + '<i class="pm-cx" title="분류 지우기">' + KX.ic('x') + '</i>';
      b.onclick = (e) => {
        // × : 분류 지우기
        if (edit && e.target.closest('.pm-cx')) return MA().delCat(c, refresh); if (edit && c.id !== 'all' && cat === c.id) return MA().editCat(c, { onDone: refresh }); cat = c.id; paintCats(); paintMenu(); }; box.appendChild(b);
    });
    if (edit) { const a = h('<button type="button" class="pm-add">' + KX.ic('plus') + '분류 추가</button>'); a.onclick = () => MA().editCat(null, { onDone: refresh }); box.appendChild(a); }
    if (box._edge) requestAnimationFrame(box._edge);
  }
  function paintMenu() {
    const g = $('.pm-g', app); if (!g) return; g.innerHTML = '';
    const qq = q.toLowerCase();
    const list = KX.state.menu.items.filter((i) => (edit || !i.hidden) && (cat === 'all' || i.cat === cat) && (!qq || ['ko', 'en'].some((l) => String((i.name || {})[l] || '').toLowerCase().indexOf(qq) > -1)))
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    if (!list.length && !edit) { g.innerHTML = '<p class="pm-em">찾는 메뉴가 없어요</p>'; return; }
    list.forEach((it) => {
      const b = h('<button type="button" class="pm-i' + (it.soldOut ? ' so' : '') + '"><div class="pm-ph">' + KX.thumb(it) + '</div><b></b><span class="tnum pm-pr"></span>' + (it.soldOut ? '<em>품절</em>' : '') + ((it.groups || []).length ? '<i class="pm-op">옵션</i>' : '') + '</button>');
      $('b', b).textContent = nm(it.name); $('.pm-pr', b).textContent = W(it.price);
      if (edit) { b.classList.add('ed'); if (it.hidden) b.classList.add('hid'); b.insertAdjacentHTML('beforeend', '<i class="pm-pen">' + KX.ic('edit') + '</i>'); }
      b.onclick = () => { if (edit) return MA().editItem(it, { cat: it.cat, onDone: refresh, onCat: () => {} }); if (it.soldOut) return ui.toast('품절된 메뉴예요', 'warn'); (it.groups || []).length ? optSheet(it) : add(it, [], 1); };
      g.appendChild(b);
    });
    if (edit) { const a = h('<button type="button" class="pm-i pm-new">' + KX.ic('plus') + '<b>메뉴 추가</b></button>'); a.onclick = () => MA().editItem(null, { cat: cat === 'all' ? (KX.state.menu.categories[0] || {}).id : cat, onDone: refresh, onCat: () => {} }); g.appendChild(a); }
  }
  // 편집 모드
  function setEdit(v) {
    if (v && !MA()) return ui.toast('편집 도구를 불러오지 못했어요', 'warn');
    edit = v; app.querySelector('.pos').classList.toggle('editing', v);
    $('[data-a=edit]', app).classList.toggle('on', v);
    paintCats(); paintMenu();
    if (v) ui.toast('편집 모드 · 메뉴나 분류를 눌러 고쳐요');
  }
  function refresh() {
    if (cat !== 'all' && !KX.state.menu.categories.some((c) => c.id === cat)) cat = 'all';
    paintCats(); paintMenu();
  }
  const groupsOf = (it) => (it.groups || []).map((id) => KX.state.menu.groups.find((g) => g.id === id)).filter(Boolean);
  function add(it, opts, qty) {
    const key = it.id + '|' + opts.map((o) => o.id).join(',');
    const unit = it.price + opts.reduce((a, o) => a + (o.price || 0), 0);
    const ex = cart.find((c) => c.key === key);
    if (ex) ex.qty += qty; else cart.push({ key, id: it.id, name: it.name, unit, qty, opts });
    paintTk(key);
  }
  // 옵션 고르기
  function optSheet(it) {
    const gs = groupsOf(it), sel = {}; let qty = 1;
    gs.forEach((g) => { sel[g.id] = g.required ? [((g.options.find((o) => !o.soldOut)) || {}).id].filter(Boolean).slice(0, g.min || 1) : []; });
    const el = h('<div class="po"></div>');
    const paint = () => {
      el.innerHTML = '';
      gs.forEach((g) => {
        const max = Math.max(1, g.max || 1);
        const sec = h('<div class="po-g"><div class="po-gh"><b></b><small></small></div><div class="po-os"></div></div>');
        $('b', sec).textContent = nm(g.name); $('small', sec).textContent = g.required ? '꼭 골라요' : max > 1 ? '여러 개 골라도 돼요' : '골라도 돼요';
        g.options.forEach((o) => {
          const on = sel[g.id].indexOf(o.id) > -1;
          const b = h('<button type="button" class="po-o' + (on ? ' on' : '') + (o.soldOut ? ' so' : '') + '"><span></span><small class="tnum"></small></button>');
          $('span', b).textContent = nm(o.name); $('small', b).textContent = o.price ? '+' + W(o.price) : '';
          b.onclick = () => {
            if (o.soldOut) return;
            const a = sel[g.id], i = a.indexOf(o.id);
            if (i > -1) { if (!(g.required && a.length <= (g.min || 1))) a.splice(i, 1); }
            else if (max === 1) sel[g.id] = [o.id];
            else if (a.length < max) a.push(o.id);
            paint();
          };
          $('.po-os', sec).appendChild(b);
        });
        el.appendChild(sec);
      });
      const qb = h('<div class="po-q"><span>수량</span><button type="button" data-d="-1">−</button><b class="tnum"></b><button type="button" data-d="1">+</button></div>');
      $('b', qb).textContent = qty; $$('button', qb).forEach((b) => (b.onclick = () => { qty = Math.max(1, qty + Number(b.dataset.d)); paint(); }));
      el.appendChild(qb);
      if (s) $('[data-a=ok]', s.foot).textContent = W(unitOf() * qty) + ' 담기';
    };
    const unitOf = () => it.price + gs.reduce((a, g) => a + sel[g.id].reduce((x, id) => x + ((g.options.find((o) => o.id === id) || {}).price || 0), 0), 0);
    let s = null;
    s = ui.sheet({ title: nm(it.name), sub: W(it.price), mode: 'center', cls: 'pos-sh', body: el, foot: '<button class="kb ghost lg" data-a="x">닫기</button><button class="kb pri lg" data-a="ok"></button>' });
    paint();
    $('[data-a=x]', s.foot).onclick = () => s.close();
    $('[data-a=ok]', s.foot).onclick = () => {
      const opts = [];
      gs.forEach((g) => sel[g.id].forEach((id) => { const o = g.options.find((x) => x.id === id); if (o) opts.push({ g: g.id, id: o.id, name: o.name, price: o.price || 0 }); }));
      s.close(); add(it, opts, qty);
    };
  }

  /* ---------- 주문서 ---------- */
  const sub = () => cart.reduce((a, c) => a + c.unit * c.qty, 0);
  const dcAmt = () => { if (!disc) return 0; const s0 = sub(); return Math.min(s0, disc.t === 'pct' ? Math.round((s0 * disc.v) / 100 / 10) * 10 : disc.v); };
  const ptsAmt = () => { if (!memb || !usePts) return 0; return Math.min(usePts, KX.pts.usable(KX.pts.find(memb), sub() - dcAmt())); };
  const tot = () => sub() - dcAmt() - ptsAmt();
  function paintTk(flash) {
    const l = $('.tk-l', app); l.innerHTML = '';
    if (!cart.length) l.innerHTML = '<div class="tk-em">' + KX.ic('cart') + '<b>메뉴를 눌러 담아요</b><small>옵션이 있는 메뉴는 고르는 창이 떠요</small></div>';
    cart.forEach((c) => {
      const r = h('<div class="tk-r"><div class="tk-n"><b></b><small></small></div><div class="tk-q"><button type="button" data-d="-1">−</button><span class="tnum"></span><button type="button" data-d="1">+</button></div><b class="tk-p tnum"></b><button type="button" class="tk-x" aria-label="빼기">' + KX.ic('trash') + '</button></div>');
      $('.tk-n b', r).textContent = nm(c.name); $('.tk-n small', r).textContent = c.opts.map((o) => nm(o.name)).join(' · ');
      $('.tk-q span', r).textContent = c.qty; $('.tk-p', r).textContent = W(c.unit * c.qty);
      $$('.tk-q button', r).forEach((b) => (b.onclick = () => { c.qty += Number(b.dataset.d); if (c.qty < 1) cart.splice(cart.indexOf(c), 1); paintTk(); }));
      $('.tk-x', r).onclick = () => { cart.splice(cart.indexOf(c), 1); paintTk(); };
      if (flash === c.key) r.classList.add('fl');
      l.appendChild(r);
    });
    if (flash) { const f = $('.tk-r.fl', l); if (f) f.scrollIntoView({ block: 'nearest' }); }
    $('[data-s=sub]', app).textContent = W(sub());
    $('.tk-dc', app).classList.toggle('on', !!disc && dcAmt() > 0);
    $('[data-s=dc]', app).textContent = '−' + W(dcAmt()) + (disc && disc.t === 'pct' ? ' (' + disc.v + '%)' : '');
    $('[data-s=tot]', app).textContent = W(tot());
    $('.tk-pu', app).classList.toggle('on', ptsAmt() > 0); $('[data-s=pu]', app).textContent = '−' + ptsAmt().toLocaleString('ko-KR') + 'P';
    // 포인트 회원 줄
    const mbx = $('.tk-mb', app), m = memb && KX.pts.find(memb);
    mbx.innerHTML = ''; mbx.classList.toggle('on', !!m);
    if (m) {
      const can = KX.pts.usable(m, sub() - dcAmt());
      mbx.innerHTML = KX.ic('users') + '<div><b></b><small></small></div>' + (can ? '<button class="kb sm ' + (usePts ? 'pri' : 'ghost') + '" data-a="use"></button>' : '') + '<button class="tk-x" data-a="out" aria-label="회원 빼기">' + KX.ic('trash') + '</button>';
      $('b', mbx).textContent = KX.pts.mask(m.phone) + ' · ' + m.pts.toLocaleString('ko-KR') + 'P';
      $('small', mbx).textContent = '이번 결제 +' + KX.pts.earnOf(tot()).toLocaleString('ko-KR') + 'P 적립 · 방문 ' + m.visits + '번';
      const u = $('[data-a=use]', mbx); if (u) { u.textContent = usePts ? '포인트 안 쓰기' : can.toLocaleString('ko-KR') + 'P 쓰기'; u.onclick = () => { usePts = usePts ? 0 : can; paintTk(); }; }
      $('[data-a=out]', mbx).onclick = () => { memb = ''; usePts = 0; paintTk(); };
    }
    $$('.tp-b', app).forEach((b) => (b.disabled = !cart.length));
  }
  function discSheet() {
    if (!cart.length) return ui.toast('먼저 메뉴를 담아 주세요', 'warn');
    const el = h('<div class="pd"><div class="pd-r"></div><div class="pd-w"></div></div>');
    [5, 10, 20, 30, 50].forEach((p) => { const b = h('<button type="button" class="chip">' + p + '%</button>'); b.onclick = () => { disc = { t: 'pct', v: p }; s.close(); paintTk(); }; $('.pd-r', el).appendChild(b); });
    [500, 1000, 2000, 3000, 5000].forEach((v) => { const b = h('<button type="button" class="chip">' + W(v) + '</button>'); b.onclick = () => { disc = { t: 'won', v }; s.close(); paintTk(); }; $('.pd-w', el).appendChild(b); });
    const s = ui.sheet({ title: '할인', sub: '비율이나 금액을 골라요', mode: 'center', cls: 'pos-sh', body: el, foot: '<button class="kb ghost lg" data-a="none">할인 없음</button><button class="kb ghost lg" data-a="in">직접 넣기</button>' });
    $('[data-a=none]', s.foot).onclick = () => { disc = null; s.close(); paintTk(); };
    $('[data-a=in]', s.foot).onclick = async () => { s.close(); const v = await ui.ask({ title: '할인 금액', msg: '원 단위로 넣어요', input: '', placeholder: '예: 1500', ok: '적용' }); const n = Number(String(v || '').replace(/\D/g, '')); if (n > 0) { disc = { t: 'won', v: n }; paintTk(); } };
  }

  // 포인트 회원 찾기 · 가입 (휴대폰 번호)
  // after: 쿠폰 · 포인트 결제 중에 부르면 회원을 고른 뒤 결제 창으로 이어가요
  function memSheet(after) {
    after = typeof after === 'function' ? after : null;
    const P = KX.pts; let d = '010';
    const el = h('<div class="pm-mb"><div class="pmb-n tnum"></div><div class="pmb-i"></div><div class="pc-pad"></div></div>');
    const paint = () => {
      $('.pmb-n', el).textContent = P.fmt(d) || '010-0000-0000';
      const m = P.valid(d) && P.find(d);
      $('.pmb-i', el).textContent = !P.valid(d) ? '휴대폰 번호를 눌러 주세요' : m ? '회원이에요 · ' + m.pts.toLocaleString('ko-KR') + 'P · 방문 ' + m.visits + '번' : '처음이에요 · 넣으면 바로 가입돼요' + (P.cfg().welcome ? ' (가입 축하 ' + P.cfg().welcome + 'P)' : '');
      $('[data-a=ok]', s.foot).disabled = !P.valid(d);
      $('[data-a=ok]', s.foot).textContent = after ? (m ? '다음' : '가입하고 다음') : m ? '이 회원으로' : '가입하고 적립';
    };
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].forEach((k) => { const b = h('<button type="button" class="tnum"></button>'); b.textContent = k; b.onclick = () => { d = k === 'C' ? '' : k === '⌫' ? d.slice(0, -1) : d.length < 11 ? d + k : d; paint(); }; $('.pc-pad', el).appendChild(b); });
    const s = ui.sheet({ title: after ? '쿠폰 · 포인트 결제' : '포인트 회원', sub: after ? '손님 휴대폰 번호를 넣어 주세요 · 포인트를 찾아 써요' : '손님 휴대폰 번호 · 손님께 적립 동의를 받아 주세요', mode: 'center', cls: 'pos-sh', body: el,
      foot: '<button class="kb ghost lg" data-a="x">' + (after ? '취소' : '닫기') + '</button>' + (after ? '<button class="kb ghost lg" data-a="skip">번호 없이</button>' : '') + '<button class="kb pri lg" data-a="ok"></button>' });
    $('[data-a=x]', s.foot).onclick = () => s.close();
    // 번호 없이: 종이 쿠폰처럼 회원이 필요 없는 결제
    const sk = $('[data-a=skip]', s.foot); if (sk) sk.onclick = () => { s.close(); after(false); };
    $('[data-a=ok]', s.foot).onclick = async () => {
      const r = P.join(d); if (r.isNew) { await KX.save('members'); ui.toast('새 회원으로 가입했어요'); }
      memb = r.m.phone; usePts = 0;
      // 결제 중이면 쓸 수 있는 포인트를 바로 써요 (결제 창에서 빼거나 바꿀 수 있어요)
      if (after) usePts = P.usable(r.m, sub() - dcAmt());
      s.close(); paintTk(); if (after) after(true);
    };
    paint();
  }
  /* ---------- 결제 ---------- */
  function pay(m, asked) {
    if (!cart.length) return;
    if (m === 'cash') return cashSheet();
    // 쿠폰 · 포인트: 회원이 아직 없으면 휴대폰 번호부터 받아요
    if (m === 'coupon' && !asked && !memb && KX.pts && KX.pts.on()) return memSheet(() => pay(m, true));
    if (tot() === 0 && ptsAmt() > 0) return finish('coupon', null);
    const el = h('<div class="pp-s"><div class="pp-ic">' + KX.ic(PAY[m][1]) + '</div><b class="tnum"></b><p></p></div>');
    $('b', el).textContent = W(tot());
    $('p', el).textContent = m === 'card' ? '카드 단말기에 카드를 꽂아 주세요' : m === 'simple' ? '손님 휴대폰의 결제 바코드를 찍어 주세요' : '쿠폰 · 포인트를 확인해 주세요';
    // 쿠폰 · 포인트: 회원 · 쓰는 포인트 · 남은 금액을 보여 주고, 포인트를 켜고 끄거나 번호를 바꿀 수 있어요
    if (m === 'coupon' && memb && KX.pts.find(memb)) {
      const mm = KX.pts.find(memb), can = KX.pts.usable(mm, sub() - dcAmt()), u = ptsAmt();
      $('p', el).textContent = u ? (tot() ? '포인트 ' + u.toLocaleString('ko-KR') + 'P를 쓰고, 남은 금액은 쿠폰으로 확인해 주세요' : '포인트 ' + u.toLocaleString('ko-KR') + 'P로 모두 결제해요') : can ? '포인트를 안 써요 · 쿠폰을 확인해 주세요' : '쓸 수 있는 포인트가 없어요 · 쿠폰을 확인해 주세요';
      const mi = h('<div class="pp-mb"><span class="tnum"></span><div><button type="button" class="chip" data-a="pt"></button><button type="button" class="chip" data-a="ch">번호 바꾸기</button></div></div>');
      $('span', mi).textContent = KX.pts.mask(mm.phone) + ' · 보유 ' + mm.pts.toLocaleString('ko-KR') + 'P';
      const pt = $('[data-a=pt]', mi);
      if (can) { pt.textContent = u ? '포인트 안 쓰기' : can.toLocaleString('ko-KR') + 'P 쓰기'; pt.onclick = () => { usePts = u ? 0 : can; paintTk(); s.close(); pay(m, true); }; } else pt.remove();
      $('[data-a=ch]', mi).onclick = () => { memb = ''; usePts = 0; paintTk(); s.close(); pay(m); };
      el.appendChild(mi);
    }
    const s = ui.sheet({ title: PAY[m][0] + ' 결제', mode: 'center', cls: 'pos-sh', body: el, foot: '<button class="kb ghost lg" data-a="x">취소</button><button class="kb pri lg" data-a="ok">결제 완료</button>' });
    // [API] 단말기 승인 결과를 받으면 자동으로 완료 — 지금은 직원이 눌러서 완료해요
    $('[data-a=x]', s.foot).onclick = () => s.close();
    $('[data-a=ok]', s.foot).onclick = async () => { s.close(); finish(m, null); };
  }
  function cashSheet() {
    const need = tot(); let got = 0;
    const el = h('<div class="pc"><div class="pc-r"><span>받을 금액</span><b class="tnum"></b></div><div class="pc-r pc-got"><span>받은 돈</span><b class="tnum"></b></div><div class="pc-r pc-ch"><span>거스름돈</span><b class="tnum"></b></div><div class="pc-qk"></div><div class="pc-pad"></div></div>');
    $('.pc-r b', el).textContent = W(need);
    const paint = () => {
      $('.pc-got b', el).textContent = W(got);
      const ch = got - need; $('.pc-ch b', el).textContent = got ? (ch >= 0 ? W(ch) : '부족 ' + W(-ch)) : '-';
      $('.pc-ch', el).classList.toggle('neg', got > 0 && ch < 0);
      $('[data-a=ok]', s.foot).disabled = got < need;
    };
    [['딱 맞게', () => (got = need)], ['+1,000', () => (got += 1000)], ['+5,000', () => (got += 5000)], ['+10,000', () => (got += 10000)], ['+50,000', () => (got += 50000)]].forEach(([l, f]) => { const b = h('<button type="button" class="chip"></button>'); b.textContent = l; b.onclick = () => { f(); paint(); }; $('.pc-qk', el).appendChild(b); });
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'].forEach((k) => { const b = h('<button type="button" class="tnum"></button>'); b.textContent = k; b.onclick = () => { const v = String(got || ''); got = k === '⌫' ? Number(v.slice(0, -1) || 0) : Math.min(9999999, Number(v + k)); paint(); }; $('.pc-pad', el).appendChild(b); });
    const s = ui.sheet({ title: '현금 결제', mode: 'center', cls: 'pos-sh pos-cash', body: el, foot: '<button class="kb ghost lg" data-a="x">취소</button><button class="kb pri lg" data-a="ok">받았어요</button>' });
    paint();
    $('[data-a=x]', s.foot).onclick = () => s.close();
    $('[data-a=ok]', s.foot).onclick = () => { if (got < need) return; s.close(); finish('cash', { got, change: got - need }); };
  }
  let busy = false; // 결제 완료를 빠르게 두 번 눌러도 주문은 한 번만
  async function finish(m, cash) {
    if (busy) return; busy = true;
    try { await finish2(m, cash); } finally { busy = false; }
  }
  async function finish2(m, cash) {
    const st = KX.state;
    const no = st.nextNo || 101;
    st.nextNo = no >= 999 ? st.store.startNo || 101 : no + 1;
    const used = ptsAmt();
    const order = { id: KX.uid('o'), no, ts: Date.now(), type, table: type === 'dine' ? table : '', pay: m, src: 'pos', lang: 'ko', status: 'new', total: tot(), discount: dcAmt(), ptsUsed: used, member: memb ? KX.pts.mask(memb) : '',
      lines: cart.map((c) => ({ id: c.id, name: nm(c.name), qty: c.qty, unit: c.unit, opts: c.opts.map((o) => nm(o.name)) })) };
    if (cash) { order.cashGot = cash.got; order.change = cash.change; }
    st.orders.unshift(order); st.orders = st.orders.slice(0, 500);
    await KX.save('orders');
    if (memb) { order.ptsEarn = await KX.pts.settle(memb, { used, paid: order.total, no, src: 'pos' }); await KX.save('orders'); }
    const mAfter = memb && KX.pts.find(memb);
    cart = []; disc = null; memb = ''; usePts = 0; table = ''; $('.tk-tb input', app).value = ''; paintTk(); paintTop();
    const el = h('<div class="pr"><img src="' + KX.char('c16_party') + '" alt="" onerror="this.remove()"><span class="t-code">ORDER</span><b class="tnum">#' + no + '</b><p></p></div>');
    $('p', el).textContent = PAY[m][0] + ' · ' + W(order.total) + (cash ? ' · 거스름돈 ' + W(cash.change) : '') + (order.table ? ' · 테이블 ' + order.table : '') + ' · ' + (type === 'take' ? '포장' : '매장') + (mAfter ? '\n포인트 +' + (order.ptsEarn || 0).toLocaleString('ko-KR') + 'P' + (used ? ' · 사용 ' + used.toLocaleString('ko-KR') + 'P' : '') + ' · 남은 포인트 ' + mAfter.pts.toLocaleString('ko-KR') + 'P' : '');
    const s = ui.sheet({ title: '결제 완료', mode: 'center', cls: 'pos-sh pos-ok', body: el });
    // 결제 완료 창은 2.5초 뒤 스스로 닫혀요 (바로 닫으려면 X나 바깥을 눌러요)
    el.insertAdjacentHTML('beforeend', '<div class="ok-bar"><i></i></div>');
    const tm = setTimeout(() => s.close(), 2500);
    el.addEventListener('click', () => { clearTimeout(tm); s.close(); });
    chime();
  }

  /* ---------- 주문 현황 (키오스크 + 포스) ---------- */
  function ordersSheet() {
    const el = h('<div class="ol"></div>');
    let f = 'new'; const open = new Set(); // 펼친 주문
    const paint = () => {
      el.innerHTML = '';
      el.appendChild(ui.seg([{ v: 'new', l: '만드는 중' }, { v: 'done', l: '완료' }, { v: 'all', l: '전체' }], f, (v) => { f = v; paint(); }));
      const os = KX.state.orders.filter((o) => f === 'all' || o.status === f).slice(0, 60);
      if (!os.length) el.appendChild(h('<p class="pm-em">주문이 없어요</p>'));
      os.forEach((o) => {
        const r = h('<div class="ol-r ' + o.status + '"><em class="tnum">#' + o.no + '</em><div><b></b><small></small></div>' + (o.status === 'new' ? '<button class="kb sm pri" data-a="d">완료</button><button class="kb sm ghost" data-a="c">취소</button>' : '<span class="ol-st"></span>') + '</div>');
        $('b', r).textContent = o.lines.map((l) => l.name + (l.opts && l.opts.length ? '(' + l.opts.join('·') + ')' : '') + (l.qty > 1 ? ' ×' + l.qty : '')).join(', ');
        $('small', r).textContent = new Date(o.ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) + ' · ' + (o.src === 'pos' ? '포스' : '키오스크') + ' · ' + (o.type === 'take' ? '포장' : '매장') + (o.table ? ' · 테이블 ' + o.table : '') + ' · ' + W(o.total);
        const st = $('.ol-st', r); if (st) st.textContent = o.status === 'done' ? '완료' : o.status === 'cancel' ? '취소' : '';
        const d = $('[data-a=d]', r); if (d) d.onclick = async () => { const x = KX.state.orders.find((v) => v.id === o.id); if (x) { x.status = 'done'; await KX.save('order-status'); } paint(); paintTop(); };
        const c = $('[data-a=c]', r); if (c) c.onclick = async () => { if (await ui.ask({ title: '#' + o.no + ' 주문을 취소할까요?', danger: true, cancel: '돌아가기', ok: '주문 취소' })) { const x = KX.state.orders.find((v) => v.id === o.id); if (x) { x.status = 'cancel'; await KX.save('order-status'); } paint(); paintTop(); } };
        // 펼쳐 보기 — 메뉴별 금액 · 옵션 · 할인 · 포인트 · 결제 수단
        const tg = h('<button class="ib ol-tg" aria-label="펼쳐 보기">' + KX.ic('down') + '</button>'); r.appendChild(tg);
        const wrap = h('<div class="ol-w' + (open.has(o.id) ? ' open' : '') + '"></div>'); wrap.appendChild(r);
        const toggle = () => { open.has(o.id) ? open.delete(o.id) : open.add(o.id); wrap.classList.toggle('open'); if (!$('.ol-d', wrap)) wrap.appendChild(detail(o)); };
        tg.onclick = (e) => { e.stopPropagation(); toggle(); };
        r.onclick = (e) => { if (!e.target.closest('button')) toggle(); };
        if (open.has(o.id)) wrap.appendChild(detail(o));
        el.appendChild(wrap);
      });
    };
    paint(); ordersPaint = paint;
    const s = ui.sheet({ title: '주문 현황', onClose: () => (ordersPaint = null), sub: '키오스크와 포스 주문이 같이 보여요', mode: 'side', cls: 'pos-side', body: el, foot: '<button class="kb ghost lg" data-a="x">닫기</button>' });
    $('[data-a=x]', s.foot).onclick = () => s.close();
  }
  let ordersPaint = null, lastOrd = ''; // 주문 현황 창이 열려 있으면 바로 다시 그려요 · 마지막으로 알린 주문
  const PAYN = { card: '카드', cash: '현금', simple: '간편결제', coupon: '쿠폰 · 포인트', pay: '간편결제', counter: '카운터 결제' };
  function detail(o) {
    const d = h('<div class="ol-d"><div class="od-l"></div><div class="od-s"></div></div>');
    const L = $('.od-l', d), S = $('.od-s', d);
    let sub = 0;
    (o.lines || []).forEach((l) => {
      const amt = (l.unit || 0) * (l.qty || 1); sub += amt;
      const r = h('<div class="od-r"><div><b></b><small></small></div><span class="tnum">×' + (l.qty || 1) + '</span><em class="tnum">' + W(amt) + '</em></div>');
      $('b', r).textContent = l.name; $('small', r).textContent = (l.opts || []).join(' · ') || '옵션 없음';
      L.appendChild(r);
    });
    const row = (k, v, cls) => { const r = h('<div class="' + (cls || '') + '"><span></span><b class="tnum"></b></div>'); $('span', r).textContent = k; $('b', r).textContent = v; S.appendChild(r); };
    row('상품 금액', W(sub));
    if (o.discount) row('할인', '−' + W(o.discount));
    if (o.ptsUsed) row('포인트 사용', '−' + Number(o.ptsUsed).toLocaleString('ko-KR') + 'P');
    row('결제 금액', W(o.total), 'tot');
    row('결제 수단', PAYN[o.pay] || o.pay || '-');
    if (o.member) row('포인트 회원', o.member + (o.ptsEarn ? ' · +' + Number(o.ptsEarn).toLocaleString('ko-KR') + 'P 적립' : ''));
    row('주문 시각', new Date(o.ts).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    row('주문한 곳', (o.src === 'pos' ? '포스' : '키오스크') + ' · ' + (o.type === 'take' ? '포장' : '매장') + (o.table ? ' · 테이블 ' + o.table : ''));
    return d;
  }
  function callsSheet() {
    // 처음 열 때 브라우저 알림을 허용해 달라고 물어요 (한 번만)
    try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { /* 무시 */ }
    const el = h('<div class="ol"></div>');
    const paint = () => {
      el.innerHTML = '';
      const cs = (KX.state.calls || []).slice(0, 30);
      if (!cs.length) el.appendChild(h('<p class="pm-em">호출이 없어요</p>'));
      cs.forEach((c) => {
        const r = h('<div class="ol-r' + (c.done ? ' done' : ' new') + '"><em>' + KX.ic('bell') + '</em><div><b></b><small></small></div>' + (c.done ? '<span class="ol-st">확인</span>' : '<button class="kb sm pri">확인했어요</button>') + '</div>');
        $('b', r).textContent = c.msg ? '“' + c.msg + '”' : '직원 호출';
        $('small', r).textContent = new Date(c.ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) + (c.type ? ' · ' + (c.type === 'take' ? '포장' : '매장') : '');
        const b = $('button', r); if (b) b.onclick = async () => { const x = (KX.state.calls || []).find((v) => v.id === c.id); if (x) { x.done = true; await KX.save('calls-done'); } paint(); paintTop(); };
        el.appendChild(r);
      });
    };
    paint(); callsPaint = paint;
    const s = ui.sheet({ title: '직원 호출', onClose: () => (callsPaint = null), sub: '키오스크에서 부르거나 전해 달라고 한 말', mode: 'side', cls: 'pos-side', body: el, foot: '<button class="kb ghost lg" data-a="x">닫기</button>' });
    $('[data-a=x]', s.foot).onclick = () => s.close();
  }
  let callsPaint = null; // 직원 호출 창이 열려 있으면 새 호출을 바로 보여줘요
  function callAlert() {
    if (callsPaint) callsPaint();
    const c = (KX.state.calls || []).find((v) => !v.done && Date.now() - v.ts < 60000); if (!c || c.id === lastCall) return;
    lastCall = c.id;
    const a = KX.state.store.alert || {};
    if (a.sound !== false) { chime(); setTimeout(chime, 700); }
    // 다른 창을 보고 있어도 보이게 — 브라우저 알림 (매장 설정에서 '브라우저 알림 허용하기')
    try { if (a.desk !== false && 'Notification' in window && Notification.permission === 'granted') new Notification('직원 호출 · ' + KX.state.store.name, { body: c.msg ? '손님 말: ' + c.msg : '손님이 직원을 불렀어요', tag: c.id }); } catch (e) { /* 무시 */ }
    if (a.popup !== false) ui.ask({ title: '🔔 직원 호출', msg: (c.msg ? '손님이 전해 달래요\n“' + c.msg + '”' : '손님이 직원을 불렀어요.') + '\n\n' + KX.callInfo(c), char: 'c20_support', cancel: '나중에', ok: '확인했어요' }).then(async (ok) => { if (ok) { const x = (KX.state.calls || []).find((v) => v.id === c.id); if (x) { x.done = true; await KX.save('calls-done'); } if (callsPaint) callsPaint(); paintTop(); } });
    else ui.toast('🔔 ' + (c.msg || '직원 호출'), 'warn');
  }
  let actx = null;
  document.addEventListener('pointerdown', () => { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { /* 무시 */ } }, { once: false, passive: true });
  function chime() {
    try {
      const c = actx || (actx = new (window.AudioContext || window.webkitAudioContext)());
      [880, 1320].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.connect(g); g.connect(c.destination); const t0 = c.currentTime + i * 0.15; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.15, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4); o.start(t0); o.stop(t0 + 0.45); });
    } catch (e) { /* 소리 못 냄 */ }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
