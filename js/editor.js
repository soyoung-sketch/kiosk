/* =========================================================
   editor.js — 첫 화면 편집기 (휴대폰 바탕화면 편집처럼)
   - 위젯 끌어서 옮기기 · 모서리로 크기 조절 · 격자 맞춤/자유 배치
   - 위젯 추가 갤러리 · 템플릿 · 색상 테마 · 배경 · 되돌리기 · 저장
   ========================================================= */
(function () {
  'use strict';
  const KX = window.KX, { $, $$, h, esc, ui } = KX;
  const E = (KX.editor = { active: false });
  const G = () => KX.GRID;

  let stage, root, canvas, draft, hist = [], hi = 0, selId = null, inspId = null, insp = null, snap = true;
  const noop = { mode: 'edit', go() {} };

  const snapshot = () => JSON.stringify(draft);
  function push() { hist = hist.slice(0, hi + 1); hist.push(snapshot()); if (hist.length > 60) hist.shift(); hi = hist.length - 1; paintUndo(); }
  const pushLater = KX.debounce(push, 500);
  function restore(i) { hi = i; draft = JSON.parse(hist[hi]); KX.applyTheme(stage, draft.theme); renderAll(); paintUndo(); }
  function paintUndo() { if (!root) return; $('[data-a=undo]', root).disabled = hi <= 0; $('[data-a=redo]', root).disabled = hi >= hist.length - 1; $('.ed-save', root).classList.toggle('dirty', hi > 0); }

  /* ---------- 열기 ---------- */
  E.open = function () {
    if (E.active) return;
    E.closePart();
    if (KX.kiosk.cur() !== 'home') KX.kiosk.go('home');
    stage = $('#stage');
    E.active = true; selId = null;
    KX.kiosk.adminBar();
    draft = { home: KX.clone(KX.state.pages.home), theme: KX.clone(KX.state.theme), templateId: KX.state.templateId, menuSet: null };
    hist = [snapshot()]; hi = 0;
    root = h('<div class="ed">' +
      '<div class="ed-canvas"><div class="ed-bg"></div><div class="ed-grid"></div><div class="ed-ph"></div><div class="ed-ws"></div><div class="ed-guides"><i class="gv"></i><i class="gv2"></i><i class="gh"></i></div><div class="ed-tip"></div></div>' +
      '<div class="ed-rail"><div class="ed-top"><button class="kb ghost" data-a="cancel">' + KX.ic('x') + '취소</button><div class="ed-ttl"><span class="t-code">EDIT · HOME</span><b>첫 화면 꾸미기</b></div>' +
      '<button class="ib" data-a="undo" title="되돌리기">' + KX.ic('undo') + '</button><button class="ib" data-a="redo" title="다시">' + KX.ic('redo') + '</button>' +
      '<button class="kb pri ed-save" data-a="save">' + KX.ic('check') + '저장</button></div>' +
      '<div class="ed-dock">' +
      '<button data-a="add" class="add"><span>' + KX.ic('plus', 2.6) + '</span>위젯 추가</button>' +
      '<button data-a="tpl"><span>' + KX.ic('template') + '</span>템플릿</button>' +
      '<button data-a="theme"><span>' + KX.ic('palette') + '</span>색상 테마</button>' +
      '<button data-a="bg"><span>' + KX.ic('bg') + '</span>배경</button>' +
      '<button data-a="snap" class="on"><span>' + KX.ic('grid') + '</span>자석 정렬</button>' +
      '<button data-a="eye"><span>' + KX.ic('eye') + '</span>미리보기</button>' +
      '</div></div></div>');
    stage.appendChild(root);
    canvas = $('.ed-ws', root);
    requestAnimationFrame(() => root.classList.add('in'));
    renderAll(); paintUndo();
    $('[data-a=cancel]', root).onclick = cancel;
    $('[data-a=save]', root).onclick = save;
    $('[data-a=undo]', root).onclick = () => hi > 0 && restore(hi - 1);
    $('[data-a=redo]', root).onclick = () => hi < hist.length - 1 && restore(hi + 1);
    $('[data-a=add]', root).onclick = gallery;
    $('[data-a=tpl]', root).onclick = templates;
    $('[data-a=theme]', root).onclick = themeSheet;
    $('[data-a=bg]', root).onclick = bgSheet;
    $('[data-a=snap]', root).onclick = (e) => { snap = !snap; e.currentTarget.classList.toggle('on', snap); $('.ed-grid', root).classList.toggle('off', !snap); ui.toast(snap ? '칸과 다른 위젯 가장자리에 착 붙어요' : '자유롭게 놓을 수 있어요 (세밀 이동)'); };
    $('[data-a=eye]', root).onclick = (e) => { const on = root.classList.toggle('preview'); e.currentTarget.classList.toggle('on', on); if (on) { closeInsp(); select(null); } };
    // 빈 곳 누르면 선택 해제
    $('.ed-canvas', root).addEventListener('pointerdown', (e) => { if (e.target.classList.contains('ed-ws') || e.target.classList.contains('ed-grid') || e.target.classList.contains('ed-bg')) { closeInsp(); select(null); } });
    ui.toast('끌어서 옮기면 겹친 위젯은 밀려나요 · 설정은 ⚙ 또는 더블클릭');
  };
  /* 화면 비율이 바뀌면(휴대폰 회전 등) 다시 그리기 */
  E.relayout = function () { if (E.active && root) renderAll(); };

  function close() {
    E.active = false;
    if (insp) { insp.remove(); insp = null; }
    KX.cleanupWidgets(root);
    root.classList.remove('in');
    const r = root; setTimeout(() => r.remove(), 400);
    root = null;
    KX.kiosk.adminBar();
  }
  async function cancel() {
    if (hi > 0 && !(await ui.ask({ title: '편집을 취소할까요?', msg: '저장하지 않은 변경 내용이 사라져요.', char: 'c08_surprise', ok: '취소하고 나가기', cancel: '계속 편집', danger: true }))) return;
    KX.applyTheme(stage, KX.state.theme);
    close();
  }
  async function save() {
    KX.state.pages.home = draft.home;
    KX.state.theme = draft.theme;
    KX.state.templateId = draft.templateId;
    if (draft.menuSet) { KX.state.menu = KX.DATA.buildMenu(draft.menuSet); KX.DATA.sales.clearCache(); }
    await KX.save('design');
    KX.kiosk.applyTheme();
    close();
    KX.kiosk.go('home');
    ui.toast('저장했어요! 지금부터 이 화면으로 운영돼요');
    setTimeout(() => ui.burst(540, 300, null, stage), 200);
  }

  /* ---------- 그리기 ---------- */
  function renderAll() {
    KX.homeBg($('.ed-bg', root), draft.home.bg);
    KX.cleanupWidgets(canvas);
    canvas.innerHTML = '';
    draft.home.widgets.forEach((w) => canvas.appendChild(wrap(w)));
    if (selId && !draft.home.widgets.find((w) => w.id === selId)) selId = null;
    select(selId);
    if (inspId && inspId === selId) inspector(); else inspId = null;
  }
  function wrap(w) {
    const el = KX.renderWidget(w, noop);
    el.classList.add('ed-w');
    el.appendChild(h('<div class="ed-hit"></div>'));
    el.appendChild(h('<button class="ed-del" aria-label="삭제">' + KX.ic('minus', 3) + '</button>'));
    el.appendChild(h('<button class="ed-gear" aria-label="설정">' + KX.ic('gear', 2.2) + '</button>'));
    ['tl', 'bl', 'br'].forEach((c) => el.appendChild(h('<i class="ed-rs ' + c + '" data-c="' + c + '"></i>')));
    ['.ed-del', '.ed-gear'].forEach((k) => $(k, el).addEventListener('pointerdown', (e) => e.stopPropagation()));
    $('.ed-del', el).onclick = (e) => { e.stopPropagation(); remove(w.id); };
    $('.ed-gear', el).onclick = (e) => { e.stopPropagation(); openInsp(w.id); };
    $('.ed-hit', el).addEventListener('pointerdown', (e) => startDrag(e, w.id, null));
    $('.ed-hit', el).addEventListener('dblclick', (e) => { e.stopPropagation(); openInsp(w.id); });
    $$('.ed-rs', el).forEach((r) => r.addEventListener('pointerdown', (e) => startDrag(e, w.id, r.dataset.c)));
    return el;
  }
  function rerender(id) {
    const w = draft.home.widgets.find((x) => x.id === id);
    const old = $('.wd[data-id="' + id + '"]', canvas);
    if (!w || !old) return;
    old._cleanup && old._cleanup();
    const nw = wrap(w);
    if (id === selId) nw.classList.add('sel');
    old.replaceWith(nw);
  }
  function select(id) {
    selId = id;
    $$('.ed-w', canvas).forEach((n) => n.classList.toggle('sel', n.dataset.id === id));
    if (inspId && inspId !== id) closeInsp();
  }
  function openInsp(id) { select(id); inspId = id; inspector(); }
  /* 결제·장바구니처럼 홈이 아닌 화면의 부분 고치기 창 — 홈 편집창과 같은 칸을 써요 */
  let ext = null;
  function liveR() { if (ext) ext.live(); else rerender(inspId); }
  // 오와 열 맞추기: 두 칸씩 나란히 놓다가 짝 없이 혼자 남는 반 칸은 한 줄 전체로 늘려요
  // (빈 자리가 생기지 않게 — 칸이 숨었다 나타날 때마다 다시 계산해요)
  E.pairs = function (box) {
    if (!box) return;
    if (!box.isConnected) return requestAnimationFrame(() => box.isConnected && E.pairs(box)); // 화면에 붙은 뒤에 재요
    const kids = [...box.children].filter((e) => e.style.display !== 'none' && !e.hidden);
    kids.forEach((e) => e.classList.remove('ef-solo'));
    const full = (e) => { const cs = getComputedStyle(e); return cs.display === 'none' || cs.gridColumnEnd === '-1' || /span 2/.test(cs.gridColumnEnd) || !e.classList.contains('ef'); };
    let open = null; // 짝을 기다리는 반 칸
    kids.forEach((e) => {
      if (getComputedStyle(e).display === 'none') return;
      if (full(e)) { if (open) open.classList.add('ef-solo'); open = null; return; }
      open = open ? null : e;
    });
    if (open) open.classList.add('ef-solo');
  };
  E.partInsp = function (o) {
    if (ext && ext.el) ext.el.remove();
    const el = h('<div class="ed-insp pe"><div class="ei-h"><span class="ei-ic">' + KX.ic(o.icon || 'edit') + '</span><div class="grow"><span class="t-code"></span><b></b></div>' +
      (o.actions || []).map((a, i) => '<button class="ib' + (a.danger ? ' danger' : '') + (a.label ? ' lbl' : '') + '" data-i="' + i + '" title="' + esc(a.title || a.label) + '">' + KX.ic(a.ic) + (a.label ? '<span>' + esc(a.label) + '</span>' : '') + '</button>').join('') +
      '<span class="ei-saved">' + KX.ic('check') + '자동 저장됨</span><button class="ib" data-a="fold" title="접기">' + KX.ic('down') + '</button><button class="kb pri sm ei-done" data-a="x" title="다 고쳤어요 (바뀐 건 이미 저장돼 있어요)">' + KX.ic('check') + '완료</button></div><div class="ei-b"></div></div>');
    $('.ei-h .t-code', el).textContent = o.code || 'EDIT';
    $('.ei-h b', el).textContent = o.title;
    // 고치는 부분이 아래쪽이면 창은 위에, 위쪽이면 아래에 띄워 가리지 않게
    let top = o.top;
    if (top == null && o.target) { const sr = $('#stage').getBoundingClientRect(), tr = o.target.getBoundingClientRect(); top = (tr.top + tr.bottom) / 2 - sr.top > sr.height / 2; }
    el.classList.toggle('top', !!top);
    $('#stage').appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    const body = $('.ei-b', el), props = o.props;
    const sync = () => { $$('.ef', body).forEach((e) => { if (e._when) e.style.display = e._when(props) ? '' : 'none'; if (e._repaint) e._repaint(); }); E.pairs(body); };
    // 바꿀 때마다 '자동 저장됨'을 잠깐 반짝여서, 따로 저장할 필요 없다는 걸 보여줘요
    let savT = 0;
    const flash = () => { const b = $('.ei-saved', el); if (!b) return; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(savT); savT = setTimeout(() => b.classList.remove('on'), 1600); };
    const changed = () => { if (o.onChange) o.onChange(props); sync(); flash(); };
    const me = { el, target: o.target, live: () => o.onChange && o.onChange(props) };
    ext = me;
    o.fields.forEach((f) => { const e = field(f, props, changed); if (f.when) e._when = f.when; body.appendChild(e); });
    sync();
    const close = () => { if (cpop) cpop.close(null); el.classList.remove('in'); setTimeout(() => el.remove(), 260); if (ext === me) ext = null; if (o.onClose) o.onClose(); };
    $('[data-a=x]', el).onclick = close;
    $('[data-a=fold]', el).onclick = () => el.classList.toggle('fold');
    $$('[data-i]', $('.ei-h', el)).forEach((b) => (b.onclick = () => o.actions[b.dataset.i].fn(close)));
    return { el, close, body };
  };
  // 다른 곳(띠 배너 꾸미기 등)에서 저장했을 때도 '자동 저장됨'을 반짝여요
  let savT2 = 0;
  E.saved = function () { const b = document.querySelector('.ed-insp.pe .ei-saved'); if (!b) return; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(savT2); savT2 = setTimeout(() => b.classList.remove('on'), 1600); };
  E.closePart = function () { if (ext) $('[data-a=x]', ext.el).click(); };
  /* 작은 색 고르기 창 — 설정 창과 같은 모양, 고르는 대로 위젯에 바로 보여요 */
  let cpop = null;
  // grad: 바탕색이면 그라데이션도 고를 수 있어요 (true 또는 지금 값 — 'linear-gradient(...)')
  function colorPop(cur, label, anchor, onLive, canReset, grad) {
    if (cpop) cpop.close(null);
    return new Promise((res) => {
      // canReset: 처음 색으로 되돌리는 함수 — 있으면 샘플 줄 맨 앞에 '기본' 칸 (눌러도 창은 그대로, 바로 미리 보여요)
      let isDef = false, defB = null;
      // '색 없음' — 바탕색 칸에만. 값은 'transparent' (투명)
      let isNone = grad === 'transparent', noneB = null;
      const live0 = onLive; onLive = (v) => { isNone = v === 'transparent'; if (noneB) noneB.classList.toggle('on', isNone); live0(v); };
      // 그라데이션: 시작 · 끝 두 색 + 방향. 고른 쪽 색을 아래 팔레트로 바꿔요
      const g0 = typeof grad === 'string' && grad.indexOf('gradient') > -1 ? grad.match(/(-?\d+)deg,\s*(#[0-9a-f]{6}),\s*(#[0-9a-f]{6})/i) : null;
      const G = { on: !!g0, a: g0 ? Number(g0[1]) : 135, c: g0 ? [g0[2], g0[3]] : [cur || '#FFB27A', '#FF6F91'], i: 0 };
      const gStr = () => 'linear-gradient(' + G.a + 'deg, ' + G.c[0] + ', ' + G.c[1] + ')';
      const onHex = (hex) => { isDef = false; if (defB) defB.classList.remove('on'); if (G.on) { G.c[G.i] = hex; paintG(); onLive(gStr()); } else onLive(hex); };
      let cp = ui.colorPanel(G.on ? G.c[0] : cur, null, onHex);
      let paintG = () => {};
      const el = h('<div class="ed-cpop"><div class="ecp-h"><b></b><button type="button" class="x" aria-label="닫기">' + KX.ic('x') + '</button></div><div class="ecp-b"></div>' +
        '<div class="ecp-f"><button type="button" class="kb ghost" data-a="no">취소</button><button type="button" class="kb pri" data-a="ok">이 색으로</button></div></div>');
      $('.ecp-h b', el).textContent = String(label || '색').replace(/\s*\(.*\)$/, '');
      $('.ecp-b', el).appendChild(cp.el);
      if (grad) {
        const gb = h('<div class="ecp-g"><div class="ecp-gm"></div><div class="ecp-gw"><div class="ecp-gp"></div><div class="ecp-gs"><button type="button" data-i="0"><i></i>시작 색</button><button type="button" data-i="1"><i></i>끝 색</button></div>' +
          '<label class="ecp-ga"><span>방향</span><input type="range" class="range" min="0" max="360" step="5"><em></em></label><div class="ecp-gq"></div></div></div>');
        $('.ecp-b', el).insertBefore(gb, cp.el);
        const swapPanel = (hex) => { const n = ui.colorPanel(hex, null, onHex); cp.el.replaceWith(n.el); cp = n; const sw = $('.cp-sw', n.el); if (noneB) sw.insertBefore(noneB, sw.firstChild); if (defB) sw.insertBefore(defB, sw.firstChild); };
        paintG = () => {
          gb.classList.toggle('on', G.on);
          $('.ecp-gp', gb).style.background = gStr();
          $$('.ecp-gs button', gb).forEach((b) => { b.classList.toggle('on', Number(b.dataset.i) === G.i); $('i', b).style.background = G.c[b.dataset.i]; });
          $('.ecp-ga em', gb).textContent = G.a + '°'; $('.ecp-ga input', gb).value = G.a;
        };
        $('.ecp-gm', gb).appendChild(ui.seg([{ v: 'solid', l: '한 가지 색' }, { v: 'grad', l: '그라데이션' }], G.on ? 'grad' : 'solid', (v) => { G.on = v === 'grad'; G.i = 0; swapPanel(G.on ? G.c[0] : cp.hex()); paintG(); onLive(G.on ? gStr() : cp.hex()); }));
        $$('.ecp-gs button', gb).forEach((b) => (b.onclick = () => { G.i = Number(b.dataset.i); swapPanel(G.c[G.i]); paintG(); }));
        $('.ecp-ga input', gb).oninput = (e) => { G.a = Number(e.target.value); paintG(); onLive(gStr()); };
        // 자주 쓰는 그라데이션 몇 가지
        [['#FFB27A', '#FF6F91', 135], ['#FDE6C8', '#F6B78B', 160], ['#A1C4FD', '#C2E9FB', 120], ['#84FAB0', '#8FD3F4', 120], ['#F6D365', '#FDA085', 135], ['#2B1A10', '#8A5A3B', 160], ['#1D2B64', '#F8CDDA', 135], ['#0F2027', '#2C5364', 135]].forEach((q) => {
          const b = h('<button type="button"></button>'); b.style.background = 'linear-gradient(' + q[2] + 'deg,' + q[0] + ',' + q[1] + ')';
          b.onclick = () => { G.c = [q[0], q[1]]; G.a = q[2]; G.i = 0; swapPanel(G.c[0]); paintG(); onLive(gStr()); };
          $('.ecp-gq', gb).appendChild(b);
        });
        paintG();
      }
      // 사진 꾸미기 같은 창(시트) 안의 색 칸이면 그 창 위에 띄워요 (편집 창 뒤로 숨지 않게)
      // 규칙: 색 팔레트는 언제나 맨 앞 — 열린 창(시트)이 있으면 그 창 위에 띄워요
      if (anchor && !anchor.isConnected) anchor = document.activeElement && document.activeElement.isConnected && document.activeElement !== document.body ? document.activeElement : null;
      const inSheet = (anchor && anchor.closest ? anchor.closest('.sheet') : null) || [...document.querySelectorAll('.sheet.in')].pop() || null;
      const pin = inSheet ? null : ext ? ext.el : insp; // 지금 열린 설정 창 (홈 위젯 또는 결제·장바구니 부분)
      // 편집 화면 밖(사진 꾸미기 · 배너 만들기 창)에서는 화면 무대(#stage)에 띄워요
      const host = inSheet ? inSheet.parentElement : ext ? $("#stage") : insp ? insp.parentElement : stage || KX.uiRoot || $('#stage') || document.body;
      el.classList.add('ecp-top');
      host.appendChild(el);
      // 고르는 동안 설정 창은 잠깐 숨기고, 고치는 위젯 바로 위(자리 없으면 아래)에 띄워서 바뀌는 색이 보이게
      // 부분 편집창(ext)은 그대로 두고 그 위에 띄워요 — 홈 위젯 설정창만 잠깐 숨겨요
      if (pin && !ext) pin.classList.add("peek");
      const hr = host.getBoundingClientRect(), s = KX.stageScale || (host.offsetWidth ? hr.width / host.offsetWidth : 1) || 1, SH = KX.stageH || host.offsetHeight || 1920;
      const wdEl = inSheet ? anchor || inSheet : (ext && ext.target) || (!ext && $('.wd[data-id="' + inspId + '"]', canvas)) || anchor || pin || host;
      const ar = wdEl.getBoundingClientRect();
      const W = 460; el.style.width = W + 'px'; const PH = el.offsetHeight || 560;
      const wl = (ar.left - hr.left) / s, wt = (ar.top - hr.top) / s, wb = (ar.bottom - hr.top) / s;
      const x = KX.clamp(wl + ((ar.width / s) - W) / 2, 20, 1080 - 124 - W - 10);
      let y = wt - PH - 24 > 20 ? wt - PH - 24 : wb + 24 + PH < SH - 20 ? wb + 24 : 20, x2 = x;
      if (ext) {
        // 편집창 위, 누른 칸 근처에
        const pr = ext.el.getBoundingClientRect(), an = (anchor || ext.el).getBoundingClientRect();
        x2 = KX.clamp((an.left - hr.left) / s + (an.width / s - W) / 2, 20, 1080 - W - 20);
        y = KX.clamp((pr.top - hr.top) / s + 30, 20, SH - PH - 20);
      }
      // 규칙: 팔레트는 항상 화면 안에 다 보이게
      y = KX.clamp(y, 20, Math.max(20, SH - PH - 20));
      Object.assign(el.style, { left: x2 + 'px', top: y + 'px', width: W + 'px' });
      requestAnimationFrame(() => el.classList.add('in'));
      // 머리 줄을 끌어 옮기기
      $('.ecp-h', el).addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        const x0 = e.clientX, y0 = e.clientY, l0 = parseFloat(el.style.left), t0 = parseFloat(el.style.top);
        const mv = (ev) => { el.style.left = l0 + (ev.clientX - x0) / s + 'px'; el.style.top = t0 + (ev.clientY - y0) / s + 'px'; };
        const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      });
      const close = (v) => { if (cpop !== api) return; cpop = null; el.remove(); if (pin) pin.classList.remove("peek"); res(v); };
      const api = { close };
      cpop = api;
      $('.x', el).onclick = () => close(null);
      $('[data-a=no]', el).onclick = () => close(null);
      if (grad) {
        noneB = h('<button type="button" class="ecp-none" title="색 없음 (투명)" aria-label="색 없음"></button>');
        noneB.onclick = () => { isDef = false; $$('button', noneB.parentElement).forEach((b) => b.classList.remove('on')); if (G.on) { G.on = false; paintG(); $$('.ecp-gm button', el).forEach((b, i) => b.classList.toggle('on', !i)); } onLive('transparent'); };
        const sw = $('.cp-sw', el); sw.insertBefore(noneB, sw.firstChild);
        if (isNone) { $$('button', sw).forEach((b) => b.classList.remove('on')); noneB.classList.add('on'); }
      }
      // '기본' — 처음(초기) 색으로 되돌리기
      if (canReset) {
        defB = h('<button type="button" class="ecp-def" title="처음 색으로">기본</button>');
        defB.onclick = () => { isDef = true; isNone = false; $$('button', defB.parentElement).forEach((b) => b.classList.remove('on')); defB.classList.add('on'); canReset(); };
        const sw = $('.cp-sw', el); sw.insertBefore(defB, sw.firstChild);
      }
      $('[data-a=ok]', el).onclick = () => close(isDef ? '__reset' : isNone ? 'transparent' : G.on && grad ? gStr() : cp.hex());
    });
  }
  function closeInsp() { if (cpop) cpop.close(null); inspId = null; if (insp) { const n = insp; insp = null; n.classList.remove('in'); setTimeout(() => n.remove(), 250); } }

  /* ---------- 끌기 · 크기 조절 ----------
     - 끄는 동안 위젯은 손가락을 그대로 따라오고, 놓일 칸은 점선 자리(placeholder)로 보여요
     - 놓일 자리에 있던 위젯은 아래로 밀려나요 (연쇄로 밀림, 원래 겹쳐 꾸민 위젯끼리는 그대로)
     - 끄는 동안 설정창은 숨겨요 */
  const ov = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const isFixed = (o) => o.type === 'shape' || !!(o.props && o.props.bleed);
  function snapPos() { const m = {}; draft.home.widgets.forEach((o) => (m[o.id] = { x: o.x, y: o.y, w: o.w, h: o.h })); return m; }
  /* mov 를 기준으로 겹치는 위젯을 아래로 밀기. orig: 끌기 시작할 때 위치 */
  function resolve(mov, orig, movOrig) {
    const ws = draft.home.widgets;
    ws.forEach((o) => { if (o !== mov) Object.assign(o, orig[o.id]); });
    if (isFixed(mov)) return;
    const was = (a, b) => ov(a === mov ? movOrig : orig[a.id], b === mov ? movOrig : orig[b.id]);
    const q = [mov];
    let guard = 0;
    while (q.length && guard++ < 400) {
      const p = q.shift();
      ws.forEach((o) => {
        if (o === mov || o === p || isFixed(o) || was(p, o)) return;
        if (ov(p, o)) { o.y = p.y + p.h; q.push(o); }
      });
    }
    // 놓은 자리 그대로 둬요 (위로 끌어올리지 않음)
    // 밀려난 위젯이 화면 밖으로 넘칠 때만 → 원래 자리에서 가장 가까운 빈칸으로
    const hit = (o) => ws.some((x) => x !== o && !isFixed(x) && !was(o, x) && ov(o, x));
    const R = G().r, C = G().c;
    ws.filter((o) => o !== mov && !isFixed(o) && o.y + o.h > R + 0.01).forEach((o) => {
      const home = orig[o.id], keep = { x: o.x, y: o.y };
      let best = null, bd = Infinity;
      for (let y = 0; y <= R - o.h; y += 0.5) for (let x = 0; x <= C - o.w; x++) {
        o.x = x; o.y = y;
        if (hit(o)) continue;
        const d = Math.abs(y - home.y) * 2 + Math.abs(x - home.x);
        if (d < bd) { bd = d; best = { x, y }; }
      }
      Object.assign(o, best || keep);
    });
  }
  function placeAll(skip) {
    const g = G();
    draft.home.widgets.forEach((o) => {
      const n = $('.wd[data-id="' + o.id + '"]', canvas);
      if (!n || o.id === skip) return;
      KX.placeWidget(n, o);
      n.classList.toggle('over', o.y + o.h > g.r + 0.01);
    });
  }
  let lastTap = {};
  function startDrag(e, id, corner) {
    if (root.classList.contains('preview')) return;
    e.preventDefault(); e.stopPropagation();
    const w = draft.home.widgets.find((x) => x.id === id);
    if (selId !== id) select(id);
    const el = $('.wd[data-id="' + id + '"]', canvas);
    const s = KX.stageScale, g = G();
    const st = { x: w.x, y: w.y, w: w.w, h: w.h, px: e.clientX, py: e.clientY };
    const orig = snapPos(), movOrig = orig[id];
    let moved = false;
    const tip = $('.ed-tip', root);
    const q = (v) => (snap ? Math.round(v) : Math.round(v * 4) / 4);
    const others = draft.home.widgets.filter((o) => o.id !== id);
    const vx = [g.c / 2].concat(...others.map((o) => [o.x, o.x + o.w / 2, o.x + o.w]));
    const gd = $('.ed-guides', root);
    const near = (vals, list) => { let best = null; vals.forEach((v) => list.forEach((c) => { const d = c - v; if (Math.abs(d) <= (snap ? 0.01 : 0.35) && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, c }; })); return best; };
    const guide = (cls, on, pos) => { const n = $('.' + cls, gd); n.classList.toggle('on', on); if (on) n.style[cls.indexOf('gv') === 0 ? 'left' : 'top'] = pos + 'px'; };
    const ph = $('.ed-ph', root);
    const showPh = () => Object.assign(ph.style, { left: w.x * g.cw + 'px', top: w.y * g.rh + 'px', width: w.w * g.cw + 'px', height: w.h * g.rh + 'px' });
    const mv = (ev) => {
      const pxX = (ev.clientX - st.px) / s, pxY = (ev.clientY - st.py) / s;
      const dx = pxX / g.cw, dy = pxY / g.rh;
      if (!moved) {
        if (Math.abs(pxX) + Math.abs(pxY) < 8) return; // 살짝 누른 건 클릭
        moved = true;
        el.classList.add('drag'); root.classList.add('dragging');
        if (insp) insp.classList.add('hid');
        if (!corner) { showPh(); ph.classList.add('on'); }
      }
      // 기본 간격 맞추기: 자석 정렬이 켜져 있으면 다른 위젯 바로 옆(사이 20px) · 바깥 여백(55px) · 위젯 끝선에 딱 붙어요
      const ref = others.filter((o) => !isFixed(o));
      const pick = (raw, cands, step) => {
        if (!snap) return { v: Math.round(raw * 4) / 4 };
        let best = null;
        cands.forEach((c) => { const d = Math.abs(c.v - raw); if (d <= 1.5 && (!best || d < best.d)) best = { v: c.v, d, line: c.line }; });
        return best || { v: Math.round(raw / step) * step };
      };
      if (!corner) {
        const W = w.w, H = w.h;
        const xs = [{ v: 1 }, { v: g.c - 1 - W }, { v: (g.c - W) / 2, line: g.c / 2 }];
        const ys = [{ v: 1 }, { v: g.r - 1 - H }];
        ref.forEach((o) => {
          xs.push({ v: o.x + o.w, line: o.x + o.w }, { v: o.x - W, line: o.x }, { v: o.x, line: o.x }, { v: o.x + o.w - W, line: o.x + o.w });
          ys.push({ v: o.y + o.h, line: o.y + o.h }, { v: o.y - H, line: o.y }, { v: o.y, line: o.y }, { v: o.y + o.h - H, line: o.y + o.h });
        });
        const px = pick(st.x + dx, xs, 1), py = pick(st.y + dy, ys, 0.5);
        w.x = KX.clamp(px.v, 0, g.c - Math.min(W, g.c));
        w.y = KX.clamp(py.v, 0, g.r - 1);
        guide('gv', px.line != null && px.line !== g.c / 2, (px.line || 0) * g.cw);
        guide('gv2', px.line === g.c / 2, (g.c / 2) * g.cw);
        guide('gh', py.line != null, (py.line || 0) * g.rh);
        // 위젯은 손가락을 그대로 따라오게
        el.style.left = st.x * g.cw + pxX + 'px';
        el.style.top = st.y * g.rh + pxY + 'px';
        showPh();
      } else {
        const ex = [{ v: 1 }, { v: g.c - 1 }], ey = [{ v: 1 }, { v: g.r - 1 }];
        ref.forEach((o) => { ex.push({ v: o.x, line: o.x }, { v: o.x + o.w, line: o.x + o.w }); ey.push({ v: o.y, line: o.y }, { v: o.y + o.h, line: o.y + o.h }); });
        let x1 = st.x, y1 = st.y, x2 = st.x + st.w, y2 = st.y + st.h;
        if (corner.indexOf('l') > -1) x1 = Math.min(pick(st.x + dx, ex, 1).v, x2 - 2); else x2 = Math.max(pick(st.x + st.w + dx, ex, 1).v, x1 + 2);
        if (corner.indexOf('t') > -1) y1 = Math.min(pick(st.y + dy, ey, 0.5).v, y2 - 1); else y2 = Math.max(pick(st.y + st.h + dy, ey, 0.5).v, y1 + 1);
        w.x = Math.max(0, x1); w.y = Math.max(0, y1); w.w = Math.min(x2 - w.x, g.c); w.h = Math.min(y2 - w.y, g.r);
        KX.placeWidget(el, w);
      }
      resolve(w, orig, movOrig);
      placeAll(corner ? null : id);
      if (!corner) showPh();
      const pushed = draft.home.widgets.filter((o) => o !== w && orig[o.id].y !== o.y).length;
      tip.textContent = (corner ? '크기 ' + w.w + ' × ' + w.h : '위치 ' + w.x + ', ' + w.y) + (pushed ? ' · ' + pushed + '개 밀림' : '');
      tip.style.cssText = 'left:' + (w.x + w.w / 2) * g.cw + 'px;top:' + Math.max(0, w.y * g.rh - 70) + 'px';
      tip.classList.add('on');
    };
    const up = () => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      tip.classList.remove('on'); ph.classList.remove('on');
      $$('i', gd).forEach((n) => n.classList.remove('on'));
      el.classList.remove('drag'); root.classList.remove('dragging');
      if (insp) insp.classList.remove('hid');
      if (!moved) {
        // 터치스크린: 같은 위젯을 빠르게 두 번 탭하면 설정 창 (마우스는 dblclick 으로)
        if (e.pointerType === 'touch') {
          const now = Date.now();
          if (lastTap.id === id && now - lastTap.t < 380) { lastTap = {}; openInsp(id); } else lastTap = { id, t: now };
        }
        return;
      }
      KX.placeWidget(el, w); // 놓이는 칸으로 스르륵
      placeAll();
      if (corner) rerender(id);
      push(); placeInspector();
      if (draft.home.widgets.some((o) => o.y + o.h > g.r + 0.01)) ui.toast('화면 아래로 밀려난 위젯이 있어요 · 빨간 점선 위젯을 위로 옮겨 주세요', 'warn');
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }

  function remove(id) {
    const el = $('.wd[data-id="' + id + '"]', canvas);
    draft.home.widgets = draft.home.widgets.filter((w) => w.id !== id);
    if (selId === id) select(null);
    if (inspId === id) closeInsp();
    if (el) { el.classList.add('bye'); setTimeout(() => { el._cleanup && el._cleanup(); el.remove(); }, 300); }
    push();
  }

  /* 빈자리 찾기 */
  function freeSpot(w, hh) {
    const g = G(), ws = draft.home.widgets;
    const hit = (x, y) => ws.some((o) => x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + hh > o.y);
    for (let y = 0; y <= g.r - hh; y++) for (let x = 0; x <= g.c - w; x++) if (!hit(x, y)) return { x, y };
    return { x: Math.max(0, Math.round((g.c - w) / 2)), y: Math.round((g.r - hh) / 2) };
  }
  /* 화면 전체 배경으로 깔기 / 되돌리기 */
  function setFull(w, on) {
    const p = w.props;
    if (on) {
      if (!p.bleed) p.bgfull = true;
      w.x = 0; w.y = 0; p.bleed = true; p.radius = 0; p.dots = false;
      w.z = Math.min(0, ...draft.home.widgets.filter((x) => x !== w).map((x) => x.z || 0)) - 1;
    } else if (p.bleed) {
      p.bleed = false; p.bgfull = false; p.radius = 32;
      w.z = Math.max(0, ...draft.home.widgets.map((x) => x.z || 0)) + 1;
    }
  }
  function addWidget(type, si) {
    const def = KX.WIDGETS[type];
    const sz = def.sizes[si == null ? Math.min(1, def.sizes.length - 1) : si].s;
    const [w, hh] = sz;
    const p = freeSpot(w, hh);
    const z = Math.max(0, ...draft.home.widgets.map((x) => x.z || 0)) + 1;
    const wd = { id: KX.uid('w'), type, x: p.x, y: p.y, w, h: hh, z, props: def.props() };
    if (type === 'rotator') wd.props.slides = KX.state.menu.items.filter((i) => i.img && i.img.indexOf('emoji:') < 0).slice(0, 3).map((i) => ({ src: i.img }));
    if (type === 'photo') { const it = KX.state.menu.items.find((i) => i.img && i.img.indexOf('emoji:') < 0); if (it) wd.props.src = it.img; }
    if (type === 'promo') { const it = KX.state.menu.items.find((i) => (i.badges || []).indexOf('new') > -1) || KX.state.menu.items[0]; if (it) { wd.props.item = it.id; wd.props.title = { ko: it.name.ko }; } }
    const so = def.sizes[si == null ? Math.min(1, def.sizes.length - 1) : si];
    if (so.full) setFull(wd, true);
    if (so.set) Object.assign(wd.props, so.set);
    draft.home.widgets.push(wd);
    const el = wrap(wd); el.classList.add('born');
    canvas.appendChild(el);
    select(wd.id);
    push();
  }

  /* =========================================================
     설정 패널 (선택한 위젯)
     ========================================================= */
  // 설정 창은 항상 같은 크기로 화면 가운데(오른쪽 레일 피해서) — 옮겨 둔 자리가 있으면 거기
  let inspPos = null;
  // 기본: 왼쪽 위(언어 줄 아래)에 넓게, 높이는 내용만큼(스크롤 없이) — 손잡이로 직접 바꾸면 꾸미는 동안 그 크기 유지
  const INSP_X = 24, INSP_Y = 120;
  let INSP_W = 850, INSP_H = 720, inspSized = false;
  function placeInspector() {
    if (!insp) return;
    const H = KX.stageH;
    insp.style.width = INSP_W + 'px';
    if (inspPos) {
      // 직접 옮긴 자리는 그대로
      insp.style.left = KX.clamp(inspPos.x, 0, 1080 - INSP_W) + 'px';
      insp.style.top = KX.clamp(inspPos.y, 0, H - 120) + 'px';
      if (!insp.classList.contains('fold')) insp.style.height = INSP_H + 'px';
      return;
    }
    insp.style.left = INSP_X + 'px';
    if (insp.classList.contains('fold')) { insp.style.top = INSP_Y + 'px'; return; }
    // 내용 높이
    let nat = INSP_H;
    if (!inspSized) { insp.style.height = 'auto'; nat = insp.offsetHeight + 4; }
    // 고치는 위젯을 가리지 않게: 위젯 바로 위에 붙여서 (넘치면 창 안에서 스크롤)
    const TOP = INSP_Y, BOT = H - 20, GAP = 24;
    const el = inspId && $('.wd[data-id="' + inspId + '"]', canvas);
    let y = TOP, room = BOT - TOP;
    if (el) {
      const s = KX.stageScale, cr = insp.parentElement.getBoundingClientRect(), r = el.getBoundingClientRect();
      const wt = (r.top - cr.top) / s, wb = (r.bottom - cr.top) / s;
      if (wb - wt < H * 0.6) { // 배경처럼 화면을 다 덮는 위젯은 빼고
        const up = wt - GAP - TOP, down = BOT - (wb + GAP);
        // 늘 위젯 바로 위에 (위쪽 자리가 너무 좁을 때만 아래에)
        if (up >= 260) { room = up; y = wt - GAP - Math.min(nat, up); }
        else { y = wb + GAP; room = down; }
      }
    }
    INSP_H = Math.round(KX.clamp(nat, 260, Math.max(260, room)));
    insp.style.top = Math.round(y) + 'px';
    insp.style.height = INSP_H + 'px';
  }
  function resizeInsp(e) {
    e.preventDefault(); e.stopPropagation();
    const s = KX.stageScale, w0 = INSP_W, h0 = INSP_H, px = e.clientX, py = e.clientY;
    inspSized = true;
    const left = parseFloat(insp.style.left) || 0, top = parseFloat(insp.style.top) || 0;
    if (!inspPos) inspPos = { x: left, y: top }; // 크기를 바꾸면 왼쪽 위는 그 자리에 고정
    insp.classList.add('moving');
    const mv = (ev) => {
      INSP_W = Math.round(KX.clamp(w0 + (ev.clientX - px) / s, 560, 1080 - left));
      INSP_H = Math.round(KX.clamp(h0 + (ev.clientY - py) / s, 300, KX.stageH - top));
      placeInspector();
    };
    const up = () => { insp && insp.classList.remove('moving'); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  function dragInsp(e) {
    if (e.target.closest('button')) return;
    e.preventDefault();
    const s = KX.stageScale, x0 = parseFloat(insp.style.left) || 0, y0 = parseFloat(insp.style.top) || 0, px = e.clientX, py = e.clientY;
    insp.classList.add('moving');
    const mv = (ev) => { inspPos = { x: x0 + (ev.clientX - px) / s, y: y0 + (ev.clientY - py) / s }; placeInspector(); };
    const up = () => { insp && insp.classList.remove('moving'); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  function inspector() {
    if (insp) { insp.remove(); insp = null; }
    if (!inspId || !root) return;
    const w = draft.home.widgets.find((x) => x.id === inspId);
    if (!w) return;
    const def = KX.WIDGETS[w.type];
    // 새로 열 때는 늘 처음 위치·크기로 (옮기거나 늘린 건 열려 있는 동안만)
    inspPos = null; INSP_W = 850; inspSized = false;
    insp = h('<div class="ed-insp"><div class="ei-h"><span class="ei-ic">' + KX.ic(def.icon) + '</span><div class="grow"><span class="t-code">WIDGET</span><b>' + esc(def.name) + '</b></div>' +
      '<button class="ib" data-a="reset" title="처음 설정으로 되돌리기">' + KX.ic('reset') + '</button>' +
      '<button class="ib" data-a="front" title="맨 앞으로">' + KX.ic('toFront') + '</button><button class="ib" data-a="back" title="맨 뒤로">' + KX.ic('toBack') + '</button>' +
      '<button class="ib" data-a="dup" title="복제">' + KX.ic('copy') + '</button><button class="ib danger" data-a="del" title="삭제">' + KX.ic('trash') + '</button>' +
      '<button class="ib" data-a="fold" title="접기">' + KX.ic('down') + '</button><button class="ib" data-a="x" title="닫기">' + KX.ic('x') + '</button></div><div class="ei-b"></div><span class="ei-rs" title="끌어서 크기 조절"></span></div>');
    root.appendChild(insp);
    placeInspector();
    requestAnimationFrame(() => insp && insp.classList.add('in'));
    $('[data-a=x]', insp).onclick = closeInsp;
    $('.ei-h', insp).addEventListener('pointerdown', dragInsp);
    $('.ei-rs', insp).addEventListener('pointerdown', resizeInsp);
    $('.ei-h', insp).addEventListener('dblclick', (e) => { if (!e.target.closest('button')) { inspPos = null; INSP_W = 850; inspSized = false; placeInspector(); } });
    $('[data-a=fold]', insp).onclick = () => { insp.classList.toggle('fold'); insp.style.height = insp.classList.contains('fold') ? '' : INSP_H + 'px'; };
    $('[data-a=del]', insp).onclick = () => remove(w.id);
    // 처음 설정으로 되돌리기 — 위치·크기는 그대로, 문구·색·크기 설정만 처음대로
    $('[data-a=reset]', insp).onclick = async () => {
      if (!(await ui.ask({ title: '처음 설정으로 되돌릴까요?', msg: '이 위젯의 문구·색·크기 설정이 처음대로 돌아가요. 위치와 칸 크기는 그대로예요. 되돌리기(↶)로 다시 살릴 수 있어요.', icon: KX.ic('reset'), ok: '되돌리기', cancel: '그만두기' }))) return;
      w.props = def.props(); rerender(w.id); push(); openInsp(w.id); ui.toast('처음 설정으로 되돌렸어요');
    };
    $('[data-a=dup]', insp).onclick = () => { const c = KX.clone(w); c.id = KX.uid('w'); c.x = Math.min(w.x + 1, G().c - w.w); c.y = Math.min(w.y + 1, G().r - w.h); c.z = Math.max(...draft.home.widgets.map((x) => x.z || 0)) + 1; draft.home.widgets.push(c); canvas.appendChild(wrap(c)); openInsp(c.id); push(); };
    $('[data-a=front]', insp).onclick = () => { w.z = Math.max(0, ...draft.home.widgets.map((x) => x.z || 0)) + 1; KX.placeWidget($('.wd[data-id="' + w.id + '"]', canvas), w); push(); ui.toast('맨 앞으로 가져왔어요'); };
    $('[data-a=back]', insp).onclick = () => { draft.home.widgets.forEach((x) => (x.z = (x.z || 0) + 1)); w.z = 0; draft.home.widgets.forEach((x) => { const n = $('.wd[data-id="' + x.id + '"]', canvas); n && KX.placeWidget(n, x); }); push(); ui.toast('맨 뒤로 보냈어요'); };
    const body = $('.ei-b', insp);
    const props = Object.assign(def.props(), w.props);
    w.props = props;
    const changed = () => { rerender(w.id); pushLater(); };
    // 크기 빠르게 바꾸기 (작게 · 보통 · 크게)
    const multi = def.sizes && def.sizes.length > 1;
    if (multi) {
      const sz = h('<div class="ef"><div class="ef-l"><span>' + esc(def.sizeLabel || '크기') + '</span><em></em></div><div class="ef-c"><div class="ei-sz"></div></div></div>');
      def.sizes.forEach((o) => { const b = h('<button type="button"><i' + (o.rd ? ' class="rd"' : '') + ' style="--w:' + (o.i || o.s)[0] + ';--h:' + (o.i || o.s)[1] + '"></i><span>' + esc(o.l) + '</span></button>'); const setOk = !o.set || Object.keys(o.set).every((k) => (w.props[k] || '') === o.set[k]);
        b.classList.toggle('on', o.full ? !!w.props.bleed : !w.props.bleed && setOk && w.w === o.s[0] && w.h === o.s[1]); b.onclick = () => { setFull(w, !!o.full); if (o.set) Object.assign(w.props, o.set); w.w = o.s[0]; w.h = o.s[1]; w.x = Math.min(w.x, Math.max(0, G().c - w.w)); const o0 = snapPos(); resolve(w, o0, o0[w.id]); placeAll(); rerender(w.id); openInsp(w.id); push(); }; $('.ei-sz', sz).appendChild(b); });
      // 모양 칸에 같이 넣을 설정 (예: 매장·포장의 모서리 · 둥글기)
      (def.sizeWith || []).forEach((k) => { const sf = def.fields.find((x) => x.k === k); if (!sf) return; const e = field(sf, props, () => changed2()); if (sf.when) e._when = sf.when; e.classList.add('ef-in'); if (sf.noLabel) e.classList.add('ef-nolab'); $('.ef-c', sz).appendChild(e); });
      body.appendChild(sz);
    }
    // 글자 크기 (모든 위젯 공통 · 사진·도형 제외)
    const textual = ['shape', 'photo'].indexOf(w.type) < 0;
    if (textual) {
      if (props.fz == null) props.fz = 1;
      const fz = field({ k: 'fz', type: 'range', l: '글자 크기', min: 0.5, max: 2, step: 0.02 }, props, changed);
      fz.classList.add('full', 'ef-fz');
      const all = h('<button type="button" class="kb ghost sm fz-all">모든 위젯에 똑같이</button>');
      all.onclick = () => {
        draft.home.widgets.forEach((o) => { if (['shape', 'photo'].indexOf(o.type) < 0) { o.props = o.props || {}; o.props.fz = props.fz; rerender(o.id); } });
        push(); ui.toast('모든 위젯 글자 크기를 같은 비율로 맞췄어요');
      };
      all.classList.add('mini'); $('.ef-l', fz).appendChild(all);
      // 전체 글자 크기를 바꾸면 부분별 pt 숫자도 같이 바꿔요
      $('input[type=range]', fz).addEventListener('input', () => $$('.ef', body).forEach((e) => e._ptR && e._ptR()));
      // 숫자로 바로 넣기 (70~160%)
      const em = $('.ef-l em', fz), rg = $('input[type=range]', fz);
      // 글자 크기는 pt 로 — 위젯에서 가장 큰 글자(제목) 기준
      const num = h('<label class="fz-num"><input type="number" step="1" inputmode="numeric"><span>pt</span></label>');
      const ni = $('input', num);
      const basePx = () => {
        const el = $('.wd[data-id="' + inspId + '"] .wd-in', canvas); let m = 0;
        if (el) $$('*', el).forEach((n) => { if ([...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) m = Math.max(m, parseFloat(getComputedStyle(n).fontSize) || 0); });
        return m || 40;
      };
      const base = basePx(); // zoom 전 글자 크기라 글자 크기를 바꿔도 그대로
      const toPt = (z) => Math.round(base * z * 0.75);
      const minPt = toPt(0.5), maxPt = toPt(2);
      ni.min = minPt; ni.max = maxPt; ni.value = toPt(props.fz);
      const setN = () => { const v = KX.clamp(Math.round(Number(ni.value) || toPt(1)), minPt, maxPt); ni.value = v; props.fz = Math.round(v / (base * 0.75) * 100) / 100; rg.value = props.fz; changed(); };
      ni.onchange = setN; ni.onkeydown = (e) => { if (e.key === 'Enter') { setN(); ni.blur(); } };
      rg.addEventListener('input', () => (ni.value = toPt(Number(rg.value))));
      em.replaceWith(num);
      body.appendChild(fz);
      // 글꼴 — 글꼴 이름을 그 글꼴로 보여줘요
      const ff = h('<div class="ef full ef-ff"><div class="ef-l"><span>글꼴</span></div><div class="ef-c"><div class="ffchips"></div></div></div>');
      const row = $('.ffchips', ff);
      const paintF = () => $$('button', row).forEach((x) => x.classList.toggle('on', x.dataset.v === (props.ff || '')));
      KX.FONTS.forEach((f) => {
        KX.loadFont(f.v);
        const x = h('<button type="button" data-v="' + f.v + '"></button>');
        x.textContent = f.l; if (f.css) x.style.fontFamily = f.css;
        x.onclick = () => { props.ff = f.v; paintF(); changed(); };
        row.appendChild(x);
      });
      const allF = h('<button type="button" class="kb ghost sm fz-all mini">모든 위젯에 똑같이</button>');
      allF.onclick = () => {
        draft.home.widgets.forEach((o) => { if (['shape', 'photo'].indexOf(o.type) < 0) { o.props = o.props || {}; o.props.ff = props.ff || ''; rerender(o.id); } });
        push(); ui.toast('모든 위젯 글꼴을 맞췄어요');
      };
      $('.ef-l', ff).appendChild(allF);
      paintF();
      body.appendChild(ff);
    }
    if (!def.fields.length && !multi && !textual) body.innerHTML = '<p class="ei-none">이 위젯은 따로 설정할 것이 없어요. 위치와 크기만 바꿔 보세요.</p>';
    // 다른 값에 따라 보였다 숨었다 하는 항목 (예: 라운드 사각형일 때만 둥글기)
    // 탭(예: 공통 · 매장 버튼 · 포장 버튼)이 있으면 고른 탭의 칸만 보여요
    const tabs = def.fields.map((x) => x.tab).filter((x, i, a) => x && a.indexOf(x) === i);
    E._tab = E._tab || {};
    let curTab = tabs.length ? (tabs.indexOf(E._tab[w.type]) > -1 ? E._tab[w.type] : tabs[0]) : null;
    if (tabs.length) $$('.ef', body).forEach((e) => (e._tab = tabs[0]));
    const sync = () => { $$('.ef', body).forEach((e) => { e.style.display = (!curTab || !e._tab || e._tab === curTab) && (!e._when || e._when(props)) ? '' : 'none'; if (e._repaint) e._repaint(); }); E.pairs(body); };
    const changed2 = () => { changed(); sync(); };
    // 위젯에 배경색·글자색 칸이 없으면 공통 칸을 붙여요 (모든 위젯에서 색을 고를 수 있게)
    // 글자 칸 옆 글자색(f.col)도 글자색으로 쳐요 — 있으면 공통 '글자색' 칸은 안 붙여요
    const ks = def.fields.reduce((a, f) => a.concat(f.items ? f.items.map((x) => x.k) : [f.k], f.col ? [f.col] : []), []);
    const hasBg = ['tbg', 'bg', 'bg1', 'onBg', 'fill', 'color2', 'wbg'].some((k) => ks.indexOf(k) > -1);
    const hasFg = ['fg', 'fg1', 'tc', 'tc1', 'tc2', 'onFg', 'color', 'wfg'].some((k) => ks.indexOf(k) > -1);
    const extra = [];
    if (!hasBg || !hasFg) extra.push({ type: 'head', l: '색' }, { type: 'colors', items: [].concat(hasBg ? [] : [{ k: 'wbg', l: '배경' }], hasFg ? [] : [{ k: 'wfg', l: '글자' }]) });
    def.fields.concat(extra).forEach((f) => { if ((def.sizeWith || []).indexOf(f.k) > -1) return; const e = field(f, props, changed2); if (f.when) e._when = f.when; e._tab = f.tab || (tabs.length ? tabs[0] : null); body.appendChild(e); });
    // 부분별 '글자 크기' 칸이 있으면 위쪽 글자 크기는 '전체 글자 크기'로 이름을 바꿔 그 칸 맨 위로 옮겨요
    const fzEl = $('.ef-fz', body), zHead = $$('.ef-head', body).find((e) => $('.ef-l span', e).textContent === '글자 크기');
    if (fzEl && zHead) { $('.ef-l span', fzEl).textContent = '전체 글자 크기'; zHead.after(fzEl); fzEl._tab = zHead._tab; if (zHead._when) fzEl._when = zHead._when; }
    // '글자 설정' 칸이면 위쪽 글꼴도 '전체 글자 글꼴'로 바꿔 전체 글자 크기 바로 위에 넣어요
    const ffEl = $('.ef-ff', body), sHead = $$('.ef-head', body).find((e) => $('.ef-l span', e).textContent === '글자 설정');
    if (fzEl && sHead) { $('.ef-l span', fzEl).textContent = '전체 글자 크기'; sHead.after(fzEl); fzEl._tab = sHead._tab; if (sHead._when) fzEl._when = sHead._when; }
    if (ffEl && sHead) { $('.ef-l span', ffEl).textContent = '전체 글자 글꼴'; sHead.after(ffEl); ffEl._tab = sHead._tab; if (sHead._when) ffEl._when = sHead._when; }
    if (tabs.length) {
      const tb = h('<div class="ei-tabs"></div>');
      tb.appendChild(ui.seg(tabs.map((v) => ({ v, l: v === '공통' ? '공통' : v + ' 버튼' })), curTab, (v) => { curTab = v; E._tab[w.type] = v; sync(); body.scrollTop = 0; }));
      body.insertBefore(tb, body.firstChild);
    }
    sync();
    placeInspector(); // 내용이 다 들어간 뒤 높이 다시 맞추기
  }

  /* ---------- 설정 항목 만들기 ---------- */
  // 이름 붙은 색(진한 색·포인트색 …)도 실제 #색으로 — 팔레트 시작점
  function hexOf(v) {
    if (/^#/.test(v || '')) return v; if (v === 'transparent') return '#FFFFFF';
    const css = KX.colOf(v); if (!css) return (draft || KX.state).theme.accent;
    const t = document.createElement('i'); t.style.color = css; document.body.appendChild(t);
    const m = getComputedStyle(t).color.match(/\d+/g); t.remove();
    return m ? '#' + m.slice(0, 3).map((x) => (+x).toString(16).padStart(2, '0')).join('') : (draft || KX.state).theme.accent;
  }
  // 다른 모듈(띠 배너 꾸미기 등)도 같은 모양의 칸을 쓰도록 꺼내 둬요
  E.field = (f, props, changed) => field(f, props, changed);
  function field(f, props, changed) {
    const wrapEl = h('<div class="ef"><div class="ef-l"><span></span><em></em></div><div class="ef-c"></div></div>');
    $('.ef-l span', wrapEl).textContent = f.l;
    const c = $('.ef-c', wrapEl), val = $('.ef-l em', wrapEl);
    const set = (v) => { props[f.k] = v; changed(); };
    // 묶음 제목 (예: 매장 버튼) — 한 줄 전체
    if (f.type === 'head') { wrapEl.className = 'ef full ef-head'; c.remove(); $('.ef-l em', wrapEl).remove(); return wrapEl; }
    // 색 여러 개를 한 줄에 (예: 바탕 · 아이콘 · 화살표)
    if (f.type === 'colors') {
      // f.l 이 있으면 다른 칸처럼 이름 줄을 두고 반 칸만 써요 (옆 칸과 줄이 맞아요)
      if (f.l) wrapEl.className = 'ef ef-cols ef-cols1'; else { wrapEl.className = 'ef full ef-cols'; $('.ef-l', wrapEl).remove(); }
      c.style.setProperty('--n', f.items.length);
      // 한 칸 = 버튼 하나: 이름 + 오른쪽 색 동그라미 (안 골랐으면 색상환) — 누르면 팔레트
      const subs = f.items.map((x) => {
        const b = h('<button type="button" class="cpc"><span></span><i></i></button>');
        $('span', b).textContent = x.l; b.title = x.l + ' 색';
        const paint = () => {
          const v = props[x.k], on = v && v !== 'auto' && KX.colOf(v); $('i', b).className = v === 'transparent' ? 'cc-none' : on ? '' : 'cc-auto'; $('i', b).style.background = on && v !== 'transparent' ? KX.colOf(v) : '';
          if (f.l) $('span', b).textContent = !on ? '기본 색' : v === 'transparent' ? '색 없음' : String(v).indexOf('gradient') > -1 ? '그라데이션' : String(KX.colOf(v)).toUpperCase();
        };
        b.onclick = async () => {
          const old = props[x.k];
          const isBg = x.grad || (x.grad !== false && /바탕|배경|띠 바탕/.test(x.l));
          const col = await colorPop(hexOf(String(old || '').indexOf('gradient') > -1 ? 'ink' : old || 'ink'), x.l, wrapEl.isConnected ? wrapEl : b, (hex) => { props[x.k] = hex; if (ext || inspId) liveR(); else changed(); }, () => { delete props[x.k]; if (ext || inspId) liveR(); else changed(); }, isBg ? old || true : false);
          if (col === '__reset') delete props[x.k]; else if (col) props[x.k] = col; else props[x.k] = old;
          if (props[x.k] === undefined) delete props[x.k];
          changed(); paint();
        };
        b._when = x.when; b._paint = paint; paint(); c.appendChild(b); return b;
      });
      wrapEl._repaint = () => subs.forEach((b) => { b.style.display = !b._when || b._when(props) ? '' : 'none'; b._paint(); });
      return wrapEl;
    }
    if (f.type === 'range') {
      const r = h('<input type="range" class="range">'); Object.assign(r, { min: f.min, max: f.max, step: f.step }); r.value = props[f.k] == null && f.def != null ? f.def : props[f.k];
      const show = () => (val.textContent = (f.step < 1 ? Math.round(r.value * 100) + '%' : r.value + (f.unit || '')));
      show(); r.oninput = () => { show(); props[f.k] = Number(r.value); changed(); };
      c.appendChild(r);
      // pt 로 바로 넣기 — f.pt: 크기를 잴 부분 (위젯 안 선택자), f.ptIn: 그 안에서 잴 것(아이콘 그림 등)
      // f.ptPx: 위젯 밖(장바구니 · 결제 부분)은 100% 일 때 px 를 직접 알려줘요 (숫자 또는 함수)
      if ((f.pt && !ext) || f.ptPx) {
        const ptOf = () => {
          if (f.ptPx) return typeof f.ptPx === 'function' ? f.ptPx() : f.ptPx;
          const el = $('.wd[data-id="' + inspId + '"] ' + f.pt, canvas); if (!el) return 0;
          const m = (f.ptIn && $(f.ptIn, el)) || el, cs = getComputedStyle(m);
          let px = parseFloat(f.box ? cs.width : cs.fontSize) || 0;
          for (let n = el.parentElement; n && n !== canvas; n = n.parentElement) px *= parseFloat(getComputedStyle(n).zoom) || 1;
          return px; // 크기 100% 일 때의 px (부분 자체의 확대는 계산값에 안 들어가요)
        };
        const base = ptOf();
        if (base) {
          const fzOf = () => Number(props.fz) || 1; // 전체 글자 크기도 곱해요
          const toPt = (z) => Math.round(base * z * fzOf() * 0.75);
          const num = h('<label class="fz-num"><input type="number" step="1" inputmode="numeric"><span>pt</span></label>');
          const ni = $('input', num);
          ni.min = toPt(f.min); ni.max = toPt(f.max); ni.value = toPt(Number(props[f.k]) || 1);
          const setN = () => { const v = KX.clamp(Math.round(Number(ni.value) || toPt(1)), toPt(f.min), toPt(f.max)); ni.value = v; props[f.k] = Math.round(v / (base * fzOf() * 0.75) * 100) / 100; r.value = props[f.k]; changed(); };
          ni.onchange = setN; ni.onkeydown = (e) => { if (e.key === 'Enter') { setN(); ni.blur(); } };
          r.addEventListener('input', () => (ni.value = toPt(Number(r.value))));
          wrapEl._ptR = () => { ni.min = toPt(f.min); ni.max = toPt(f.max); ni.value = toPt(Number(props[f.k]) || 1); };
          val.replaceWith(num);
        }
      }
    } else if (f.type === 'dd') c.appendChild(ui.ddBtn(f.opts(), props[f.k], set));
    else if (f.type === 'seg') {
      // 고를 게 많거나 글자가 길면 한 줄 전체를 써요 (밖으로 삐져나오지 않게)
      if (f.opts.length >= 4 || f.opts.reduce((n, o) => n + String(o.l).length, 0) > 14) wrapEl.classList.add('full');
      const sg = ui.seg(f.opts, props[f.k] == null && f.def != null ? f.def : props[f.k], (v) => { (f.clear || []).forEach((k) => delete props[k]); set(v); });
      // 직접 고른 값이 생기면 위 조합 선택은 꺼 보이게
      if (f.clear) wrapEl._repaint = () => { const mine = f.clear.some((k) => props[k] && props[k] !== 'auto'); $$('button', sg).forEach((b, i) => b.classList.toggle('on', !mine && f.opts[i].v === props[f.k])); };
      c.appendChild(sg);
    }
    else if (f.type === 'switch') {
      wrapEl.classList.add('inline');
      // f.fold: 스위치 옆 '자세히' — 눌러 펼치면 아래 상세 칸이 보여요 (props[f.fold]는 저장 안 하는 값)
      if (f.fold) {
        const fb = h('<button type="button" class="ef-fold"><span>자세히</span>' + KX.ic('down') + '</button>');
        const pf = () => { fb.classList.toggle('on', !!props[f.fold]); fb.style.visibility = props[f.k] ? '' : 'hidden'; };
        fb.onclick = () => { props[f.fold] = !props[f.fold]; pf(); changed(); };
        wrapEl._repaint = pf; pf(); c.appendChild(fb);
      }
      c.appendChild(ui.sw(!!props[f.k], set));
    }
    else if (f.type === 'ltext') {
      E.ltextField(c, props[f.k] || {}, f.multi, (v) => set(v));
      // 비워 두면 기본 문구 — 칸에 흐리게 보여줘요
      if (f.phRaw) $$('input, textarea', c).forEach((x) => (x.placeholder = f.phRaw));
      // f.tog: 이 글자 보이기 — 칸 이름 바로 오른쪽 토글 (끄면 칸이 흐려져요)
      if (f.tog) {
        const on = () => props[f.tog] !== false;
        const tg = ui.sw(on(), (v) => { props[f.tog] = v; wrapEl.classList.toggle('lt-off', !v); changed(); });
        tg.classList.add('lt-tog'); tg.title = '보이기';
        $('.ef-l > span', wrapEl).after(tg);
        wrapEl.classList.toggle('lt-off', !on());
      }
      if (f.ph) { const I = KX.I18N || {}; const ins = $$('input, textarea', c); ['ko', 'en', 'ja', 'zh'].forEach((l, i) => { if (ins[i] && I[l] && I[l][f.ph]) ins[i].placeholder = I[l][f.ph]; }); }
      // f.col: 이 글자의 색 — '다른 언어 · 자동 번역' 오른쪽 팔레트 버튼
      const bar = $('.lt-bar', wrapEl);
      if (f.col) {
        const cb = h('<button type="button" class="chip lt-col" title="글자 색"><i></i>글자색<em title="기본 색으로">' + KX.ic('x', 2.6) + '</em></button>');
        const paintC = () => { const v = props[f.col], on = v && v !== 'auto' && KX.colOf(v); $('i', cb).className = on ? '' : 'cc-auto'; $('i', cb).style.background = on ? KX.colOf(v) : ''; $('em', cb).style.display = on ? '' : 'none'; };
        cb.onclick = async (e) => {
          if (e.target.closest('em')) { delete props[f.col]; changed(); paintC(); return; }
          const old = props[f.col];
          const col = await colorPop(hexOf(old || 'ink'), f.l + ' 색', wrapEl, (hex) => { props[f.col] = hex; liveR(); }, () => { delete props[f.col]; liveR(); });
          if (col === '__reset') { delete props[f.col]; changed(); paintC(); return; }
          if (col) { props[f.col] = col; changed(); } else { props[f.col] = old; liveR(); }
          paintC();
        };
        paintC();
        if (bar) bar.appendChild(cb); else c.appendChild(cb);
      }
      // 글꼴 — 모든 글자 칸에 (비우면 위젯 글꼴을 따라가요) · 누르면 아래에 글꼴 줄이 펼쳐져요
      //   저장 키: 글자색이 있으면 그 키+F, 없으면 글자 키+F  · 이모지 칸 등은 f.noFont
      if (!f.noFont) {
        const fk = f.fk || (f.col ? f.col + 'F' : f.k + 'F');
        const fb = h('<button type="button" class="chip lt-ff" title="이 글자 글꼴"><i>Aa</i><span>글꼴</span><em title="위젯 글꼴로">' + KX.ic('x', 2.6) + '</em></button>');
        const frow = h('<div class="ffchips lt-ffrow"></div>');
        const opts = [{ v: '', l: '위젯 글꼴', css: '' }].concat(KX.FONTS.filter((x) => x.v));
        const paintF = () => {
          const cur = KX.FONTS.find((x) => x.v && x.v === props[fk]);
          $('span', fb).textContent = cur ? cur.l : '글꼴'; $('i', fb).style.fontFamily = cur ? cur.css : '';
          $('em', fb).style.display = cur ? '' : 'none'; fb.classList.toggle('set', !!cur);
          $$('button', frow).forEach((x) => x.classList.toggle('on', x.dataset.v === (props[fk] || '')));
        };
        opts.forEach((o) => {
          if (o.v) KX.loadFont(o.v);
          const x = h('<button type="button" data-v="' + o.v + '"></button>');
          x.textContent = o.l; if (o.css) x.style.fontFamily = o.css;
          x.onclick = () => { if (o.v) props[fk] = o.v; else delete props[fk]; changed(); paintF(); };
          frow.appendChild(x);
        });
        fb.onclick = (e) => {
          if (e.target.closest('em')) { delete props[fk]; changed(); paintF(); return; }
          frow.classList.toggle('open'); fb.classList.toggle('open', frow.classList.contains('open'));
        };
        paintF();
        if (bar) bar.appendChild(fb); else c.appendChild(fb);
        c.prepend(frow);
      }
    }
    else if (f.type === 'color') {
      // 샘플을 늘어놓지 않고 버튼 하나 — 누르면 팔레트(샘플 색 포함)가 열려요
      const names = { ink: '진한 색', gray: '회색', ac: '포인트색', white: '흰색', none: '없음', auto: '기본', transparent: '색 없음' };
      const def0 = f.opts && f.opts[0];
      const row = h('<div class="cpick"><button type="button" class="cp-btn"><i></i><span></span>' + KX.ic('edit') + '</button><button type="button" class="cp-reset" title="기본 색으로">기본</button></div>');
      const btn = $('.cp-btn', row), rs = $('.cp-reset', row);
      const cur = () => props[f.k] || def0 || 'auto';
      // 이름 붙은 색(진한 색·포인트색 …)은 실제 색으로 바꿔서 팔레트 시작점으로
      const toHex = hexOf;
      const paint = () => {
        const v = cur(), auto = v === 'auto' || !KX.colOf(v);
        const i = $('i', btn); i.className = auto ? 'cc-auto' : v === 'transparent' ? 'cc-none' : ''; i.style.background = auto || v === 'transparent' ? '' : KX.colOf(v);
        $('span', btn).textContent = names[v] || String(v).toUpperCase();
        if (String(v).indexOf('gradient') > -1) $('span', btn).textContent = '그라데이션';
        else if (auto && f.gradDef) { i.className = ''; i.style.background = f.gradDef(); $('span', btn).textContent = '기본 그라데이션'; }
        rs.style.display = props[f.k] && props[f.k] !== def0 ? '' : 'none';
      };
      btn.onclick = async () => {
        const old = props[f.k];
        const isBg = f.grad || (f.grad !== false && /바탕|배경/.test(f.l)), cv = cur();
        const col = await colorPop(toHex(String(cv || '').indexOf('gradient') > -1 ? 'ink' : cv), f.l, wrapEl, (hex) => { props[f.k] = hex; liveR(); }, () => { if (def0) props[f.k] = def0; else delete props[f.k]; liveR(); }, isBg ? (cv && cv !== 'auto' && KX.colOf(cv) ? cv : (f.gradDef && f.gradDef()) || cv || true) : false);
        if (col === '__reset') { rs.onclick(); return; }
        if (col) set(col); else { props[f.k] = old; liveR(); }
        paint();
      };
      rs.onclick = () => { if (def0) set(def0); else { delete props[f.k]; changed(); } paint(); };
      wrapEl._repaint = paint;
      c.appendChild(row); paint();
    } else if (f.type === 'image') {
      // 사진을 따로 안 넣었으면 '누르면 열 메뉴'의 사진이 쓰이니 그걸 보여줘요
      const fb = () => { const it = props.item && KX.state.menu.items.find((i) => i.id === props.item); return it ? it.img : ''; };
      E.imageField(c, props[f.k], set, fb);
    }
    else if (f.type === 'slides') { props[f.k] = props[f.k] || []; E.slidesField(c, props[f.k], changed); }
    else if (f.type === 'pose') E.poseField(c, props[f.k], set);
    else if (f.type === 'pick') {
      // 그림 고르기 — opts: [{ v, l, html }], pv(): 미리보기 바탕 { cls, bg } (지금 카드와 같은 바탕에 그려 보여요)
      wrapEl.classList.add('full');
      const g = h('<div class="ef-pick"></div>');
      const v0 = props[f.k] || (f.opts[0] && f.opts[0].v);
      f.opts.forEach((o) => {
        const b = h('<button type="button" class="efp"><span class="efp-v"><span class="mock">' + o.html + '</span></span><small></small></button>');
        $('small', b).textContent = o.l; b.classList.toggle('on', o.v === v0);
        b.onclick = () => { g.querySelectorAll('.efp').forEach((x) => x.classList.toggle('on', x === b)); set(o.v); setTimeout(pv, 60); };
        g.appendChild(b);
      });
      const pv = () => { const p = f.pv && f.pv(); if (!p) return; g.querySelectorAll('.efp-v').forEach((v) => { v.className = 'efp-v ' + p.cls; v.style.background = p.bg; }); };
      wrapEl._repaint = () => setTimeout(pv, 60);
      c.appendChild(g); setTimeout(pv, 60);
    }
    else if (f.type === 'item') c.appendChild(ui.ddBtn([{ v: '', l: '(없음 — 주문 시작)' }].concat(KX.state.menu.items.filter((i) => !i.hidden).map((i) => ({ v: i.id, l: i.name.ko + ' · ' + KX.won(i.price) + '원' }))), props[f.k] || '', (v) => {
      set(v);
      const im = wrapEl.parentElement && wrapEl.parentElement.querySelector('.imgf'); if (im && im._repaint) im._repaint();
    }));
    else if (f.type === 'logo') {
      wrapEl.classList.add('full'); const b = h('<div class="row lg-row"><button class="kb ghost sm" type="button">' + KX.ic('image') + '로고 사진 올리기</button><button class="kb ghost sm" type="button">지우기</button><button class="kb ghost sm" type="button">바탕 지우기</button><button class="kb ghost sm" type="button">원래대로</button><button class="kb ghost sm" type="button">아이리젠 로고</button></div>');
      const lgS = KX.state.store, lgB = () => { b.children[1].hidden = !lgS.logo; b.children[2].hidden = !lgS.logo || lgS.logo === KX.LOGO; b.children[4].hidden = lgS.logo === KX.LOGO; b.children[3].hidden = !lgS.logoBak; }; lgB();
      b.children[0].onclick = async () => { const s = await ui.pickLogo(); if (s) { lgS.logo = s; delete lgS.logoBak; await KX.save('store'); changed(); lgB(); } };
      b.children[1].onclick = async () => { lgS.logo = ''; delete lgS.logoBak; await KX.save('store'); changed(); lgB(); };
      b.children[4].onclick = async () => { if (lgS.logo) lgS.logoBak = lgS.logo; lgS.logo = KX.LOGO; await KX.save('store'); changed(); lgB(); };
      // 흰색 · 검은색처럼 한 가지 색으로 된 로고 바탕을 투명하게
      b.children[2].onclick = async () => { const f = await ui.logoFix(lgS.logo, 'solid'); if (!f) return ui.toast('지울 바탕이 없어요 · 한 가지 색 바탕만 지울 수 있어요', 'warn'); lgS.logoBak = lgS.logo; lgS.logo = f.src; await KX.save('store'); changed(); lgB(); };
      b.children[3].onclick = async () => { lgS.logo = lgS.logoBak; delete lgS.logoBak; await KX.save('store'); changed(); lgB(); };
      c.appendChild(b);
    }
    return wrapEl;
  }

  /* 여러 언어 글자 */
  E.ltextField = function (c, obj, multi, onChange) {
    const v = Object.assign({ ko: '', en: '', ja: '', zh: '' }, obj);
    const ta = h(multi ? '<textarea class="inp" rows="2"></textarea>' : '<input class="inp">');
    ta.value = v.ko || ''; ta.placeholder = '한국어';
    const more = h('<div class="lt-more hide"></div>');
    ['en', 'ja', 'zh'].forEach((l) => { const i = h('<label class="lt-row"><b>' + l.toUpperCase() + '</b><input class="inp"></label>'); const inp = i.querySelector('input'); inp.value = v[l] || ''; inp.oninput = () => { v[l] = inp.value; onChange(Object.assign({}, v)); }; more.appendChild(i); });
    const bar = h('<div class="lt-bar"><button type="button" class="chip">' + KX.ic('globe') + '다른 언어</button><button type="button" class="chip">' + KX.ic('spark') + '자동 번역</button></div>');
    bar.children[0].onclick = () => more.classList.toggle('hide');
    bar.children[1].onclick = async (e) => {
      // 한국어 칸이 비어 있으면 번역할 게 없어요 (비워 두면 언어마다 기본 문구가 나와요)
      if (!String(v.ko || '').trim()) { ui.toast('한국어 칸에 먼저 문구를 적어 주세요 · 비워 두면 언어마다 기본 문구가 나와요', 'warn'); ta.focus(); return; }
      const b = e.currentTarget; b.disabled = true; b.lastChild.textContent = '번역 중…';
      const r = await Promise.all(['en', 'ja', 'zh'].map((l) => KX.translate(v.ko, l)));
      b.disabled = false; b.lastChild.textContent = '자동 번역';
      if (!r.some(Boolean)) { ui.toast('번역 서버에 연결하지 못했어요', 'err'); return; }
      ['en', 'ja', 'zh'].forEach((l, i) => { if (r[i]) v[l] = r[i]; });
      $$('input', more).forEach((inp, i) => (inp.value = v[['en', 'ja', 'zh'][i]]));
      more.classList.remove('hide'); onChange(Object.assign({}, v)); ui.toast('영어 · 일본어 · 중국어로 번역했어요');
    };
    ta.oninput = () => { v.ko = ta.value; onChange(Object.assign({}, v)); };
    // 다른 언어 · 자동 번역은 작게 — 항목 이름 줄 오른쪽에
    const lab = c.previousElementSibling;
    c.appendChild(ta);
    if (lab && lab.classList.contains('ef-l')) { bar.classList.add('mini'); lab.appendChild(bar); } else c.appendChild(bar);
    c.appendChild(more);
  };

  /* 사진 고르기 창 → Promise<[{src}|{bannerId}]>
     위쪽 탭: 우리 매장 메뉴 · 업종별 전체 메뉴(카페 · 한식 …) · 내 배너 / 아래쪽 탭: 그 업종의 메뉴 분류
     opt.cut: 배경 없는 사진(누끼)이 있으면 그것도 같이 보여요 */
  E.pickSource = function (multi, opt) {
    opt = opt || {};
    return new Promise((res) => {
      const chosen = new Map(), D = KX.DATA; // 고른 것 — 탭을 옮겨도 남아요 (주소 → 값)
      const photo = (s) => s && s.indexOf('emoji:') !== 0;
      // 누끼본이 있는 사진의 원본은 전체 메뉴에서 지금도 쓰는 것만 같이 보여요 (접시째 찍은 브런치 등) — 거의 같은 사진이 두 장씩 나오지 않게
      let libS = null; const inLib = (s) => (libS = libS || new Set(Object.keys(D.menuSets).reduce((r, k) => r.concat(D.buildMenu(k).items.map((i) => i.img)), []))).has(s);
      // 메뉴 하나 → [{ s 주소, n 이름 }] (HOT/ICE 사진 · 누끼본 포함)
      const shots = (it) => {
        const l = [it.img].concat(Object.values(it.imgs || {})).filter(photo), o = [];
        l.forEach((s) => { const c = opt.cut ? E.cutOf(s) : ''; if (c && c !== s) o.push(c); if (!c || c === s || inLib(s)) o.push(s); });
        return Array.from(new Set(o)).map((s) => { const v = it.imgs && /_(hot|ice)\./i.exec(s); return { s, n: KX.tx(it.name) + (v ? ' ' + v[1].toUpperCase() : '') }; });
      };
      const build = (k) => {
        const m = k === 'my' ? KX.state.menu : D.buildMenu(k), seen = new Set(), cs = m.categories || [];
        const pick = (f) => m.items.filter(f).reduce((r, i) => r.concat(shots(i)), []);
        const cats = cs.map((c) => ({ id: c.id, n: KX.tx(c.name), l: pick((i) => i.cat === c.id) }));
        cats.push({ id: '_', n: '기타', l: pick((i) => !cs.some((c) => c.id === i.cat)) });
        cats.forEach((c) => { c.l = c.l.filter((x) => !seen.has(x.s) && seen.add(x.s)); });
        return cats.filter((c) => c.l.length);
      };
      const cache = {}, catsOf = (k) => cache[k] || (cache[k] = build(k));
      const tabs = (catsOf('my').length ? [['my', '우리 매장']] : []).concat(Object.keys(D.menuSets).map((k) => [k, D.menuSets[k].replace(/ [·(].*$/, '')]), [['bn', '내 배너']]);
      // 처음 탭: 매장 메뉴가 지금 템플릿의 업종이면 '우리 매장', 아니면 그 업종 (편집 중에 템플릿만 바꾸면 매장 메뉴는 저장할 때 바뀌어요)
      const tid = (draft && draft.templateId) || KX.state.templateId, tp = D.templates.find((x) => x.id === tid);
      const want = (draft && draft.menuSet) || (tp && tp.menuSet);
      let set = tabs[0][0], cat = '';
      if (D.menuSets[want]) {
        const all = new Set(); catsOf(want).forEach((c) => c.l.forEach((x) => all.add(E.cutOf(x.s) || x.s)));
        const mine = catsOf('my').reduce((r, c) => r.concat(c.l), []), lib = mine.filter((x) => /^assets\/menu\//.test(x.s));
        if (!mine.length || (lib.length > mine.length / 2 && lib.filter((x) => all.has(E.cutOf(x.s) || x.s)).length < lib.length / 2)) set = want;
      }
      const el = h('<div class="psrc' + (multi ? '' : ' one') + '"><div class="psrc-acts"><button class="kb soft" data-a="up">' + KX.ic('image') + '사진 올리기</button><button class="kb soft" data-a="find">' + KX.ic('search') + '무료 사진 찾기</button></div><div class="psrc-nav"><div class="psrc-t"></div><div class="psrc-c"></div></div><div class="psrc-g pg2"></div></div>');
      const g = $('.psrc-g', el);
      const cell = (src, key, val, name) => {
        const b = h('<button type="button"><i class="ph"></i><i class="ck">' + KX.ic('check', 3) + '</i></button>');
        if (src) b.firstChild.style.backgroundImage = 'url("' + src + '")';
        if (name) { const n = h('<span class="nm"></span>'); n.textContent = name; b.appendChild(n); b.title = name; }
        b.classList.toggle('cut', E.isCut(src)); b.classList.toggle('on', chosen.has(key));
        b.onclick = () => { if (!multi) return s.close([val]); if (chosen.has(key)) chosen.delete(key); else chosen.set(key, val); b.classList.toggle('on', chosen.has(key)); paintFoot(); };
        return b;
      };
      const chip = (box, label, on, n, fn) => { const b = h('<button type="button"></button>'); b.textContent = label; if (on) b.className = 'on'; if (n) b.appendChild(h('<em>' + n + '</em>')); b.onclick = fn; box.appendChild(b); };
      const paint = () => {
        const tb = $('.psrc-t', el), cb = $('.psrc-c', el); tb.innerHTML = ''; cb.innerHTML = ''; g.innerHTML = '';
        tabs.forEach((t) => chip(tb, t[1], t[0] === set, 0, () => { set = t[0]; cat = ''; paint(); }));
        cb.hidden = set === 'bn';
        if (set === 'bn') {
          if (!KX.state.banners.length) g.innerHTML = '<p class="muted">아직 만든 배너가 없어요. 관리자 화면의 배너 메뉴에서 만들 수 있어요.</p>';
          KX.state.banners.forEach((b) => {
            const c = cell(b.src, 'bn:' + b.id, { bannerId: b.id });
            if (b.kind === 'deco' && KX.strip) { const p = c.firstChild; if (!b.src && b.bg) p.style.background = KX.colOf(b.bg) || b.bg; p.innerHTML = KX.strip.decoHtml(b.deco); c.classList.add('bn-deco'); }
            g.appendChild(c);
          });
        } else {
          const cs = catsOf(set);
          chip(cb, '전체', !cat, cs.reduce((a, c) => a + c.l.length, 0), () => { cat = ''; paint(); });
          cs.forEach((c) => chip(cb, c.n, cat === c.id, c.l.length, () => { cat = c.id; paint(); }));
          cs.filter((c) => !cat || c.id === cat).forEach((c) => c.l.forEach((x) => g.appendChild(cell(x.s, x.s, { src: x.s }, x.n))));
        }
        for (let p = el.parentElement; p; p = p.parentElement) if (p.scrollTop) { p.scrollTop = 0; break; }
      };
      const s = ui.sheet({ title: multi ? '사진 · 배너 추가' : '사진 고르기', sub: multi ? '여러 장 고를 수 있어요 · 다른 탭에서 고른 것도 함께 들어가요' : '', mode: 'center', cls: 'psrc-sheet', body: el, foot: multi ? '<button class="kb ghost" data-a="no">취소</button><button class="kb pri" data-a="ok">추가</button>' : '', onClose: (v) => res(v || []) });
      const paintFoot = () => { const b = s.foot && $('[data-a=ok]', s.foot); if (b) b.textContent = chosen.size ? chosen.size + '장 추가' : '추가'; };
      paint();
      if (s.foot) { $('[data-a=no]', s.foot).onclick = () => s.close([]); $('[data-a=ok]', s.foot).onclick = () => s.close(Array.from(chosen.values())); }
      $('[data-a=up]', el).onclick = async () => { const src = await ui.pickImage(1440); if (src) s.close([{ src }]); };
      $('[data-a=find]', el).onclick = async () => { const r = await E.searchPhoto(''); if (r) s.close([{ src: r.src }]); };
    });
  };
  /* 메뉴 사진 주소 → 누끼 딴 사진 주소 (없으면 '') — 카페 · 샐러드 메뉴 사진에 누끼본이 있어요 */
  const CUT_DIRS = { cafe: 1, salad: 1 };
  E.cutOf = function (src) {
    const m = /^(assets\/menu\/)([a-z0-9-]+)\/([^/?#]+)\.(jpg|jpeg|png|webp)$/i.exec(src || '');
    if (!m) return '';
    if (/-cut$/.test(m[2])) return src;
    return CUT_DIRS[m[2]] ? m[1] + m[2] + '-cut/' + m[3] + '.webp' : '';
  };
  E.isCut = (src) => /assets\/menu\/[a-z0-9-]+-cut\//i.test(src || '');
  /* 무료 사진 찾기 — 글자로 찾아서 골라 쓰기
     [API] 지금은 Openverse(키 없이 쓰는 무료 사진 모음 · 상업적 이용 가능한 것만)
           KX_CONFIG.photoSearch(q) 를 넣으면 그 함수로 찾아요 (예: Pexels · Unsplash 키를 쓰는 서버)
     돌려주는 값: { src, credit } 또는 null */
  const PH_API = 'https://api.openverse.org/v1/images/';
  // 사진을 가져와 줄인 뒤 data URL 로 (가져오기 막히면 주소 그대로)
  const fetchShrink = async (urls, maxW) => {
    for (const u of urls) {
      if (!u) continue;
      try {
        const r = await fetch(u); if (!r.ok) continue;
        const bmp = await createImageBitmap(await r.blob());
        const sc = Math.min(1, maxW / bmp.width), cv = document.createElement('canvas');
        cv.width = Math.round(bmp.width * sc); cv.height = Math.round(bmp.height * sc);
        cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
        return ui.canvasURL(cv, 0.86);
      } catch (e) { /* 다음 주소로 */ }
    }
    return urls[urls.length - 1] || '';
  };
  E.searchPhoto = function (q0) {
    return new Promise((res) => {
      const el = h('<div class="phs"><form class="phs-q"><input class="inp" enterkeyhint="search" placeholder="예) 아메리카노 · 쌀국수 · 케이크"><button class="kb pri" type="submit">' + KX.ic('search') + '찾기</button></form>' +
        '<p class="phs-st muted"></p><div class="phs-g"></div><div class="phs-more"></div><p class="phs-note muted">상업적으로 써도 되는 무료 사진만 보여줘요 · 사진마다 찍은 사람을 메뉴에 같이 적어 둬요</p></div>');
      const inp = $('input', el), st = $('.phs-st', el), g = $('.phs-g', el), more = $('.phs-more', el);
      let page = 1, q = '', busy = false, seenAll = {};
      const s = ui.sheet({ title: '무료 사진 찾기', sub: '찾을 메뉴 이름을 적어 주세요', mode: 'center', cls: 'phs-sheet', body: el, onClose: (v) => res(v || null) });
      const card = (x) => {
        const b = h('<button type="button" class="phs-i"><span class="ld"></span><small></small></button>');
        b.style.backgroundImage = 'url("' + x.thumb + '")';
        $('small', b).textContent = x.credit;
        b.onclick = async () => {
          if (busy) return; busy = true; b.classList.add('busy'); st.textContent = '사진을 가져오는 중이에요…';
          const src = await fetchShrink([x.url, x.thumb], 1000);
          busy = false; s.close({ src, credit: x.credit });
        };
        return b;
      };
      const run = async (append) => {
        const word = inp.value.trim(); if (!word) { inp.focus(); return; }
        if (!append) { page = 1; g.innerHTML = ''; seenAll = {}; }
        st.textContent = '찾는 중이에요…'; more.innerHTML = '';
        try {
          let list;
          const cfg = window.KX_CONFIG || {};
          if (cfg.photoSearch) list = await cfg.photoSearch(word, page);
          else {
            // 한글은 영어로 바꿔서 찾으면 훨씬 많이 나와요
            q = /[가-힣]/.test(word) ? ((await KX.translate(word, 'en')) || word) : word;
            // 메뉴 사진이 나오도록 '음식'·'음료'를 붙여 두 번 찾아 섞어요 (적게 나오면 이름만으로도)
            const one = async (w) => { const r = await fetch(PH_API + '?q=' + encodeURIComponent(w) + '&license_type=commercial&mature=false&category=photograph&page_size=20&page=' + page); if (!r.ok) return []; return (await r.json()).results || []; };
            let [a, b] = await Promise.all([one(q + ' food'), one(q + ' drink')]);
            if (a.length + b.length < 8) a = a.concat(await one(q));
            const seen = {}, mix = [];
            for (let i = 0; i < Math.max(a.length, b.length); i++) [a[i], b[i]].forEach((x) => { if (x && !seen[x.id] && !seenAll[x.id]) { seen[x.id] = seenAll[x.id] = 1; mix.push(x); } });
            list = mix.map((x) => ({ thumb: x.thumbnail, url: x.url, credit: (x.creator || '작가 미상') + ' · ' + String(x.license || '').toUpperCase() + ' ' + (x.license_version || '') + ' · ' + (x.source || '') }));
          }
          list.forEach((x) => g.appendChild(card(x)));
          st.textContent = g.children.length ? '“' + word + '” 사진 ' + g.children.length + '장 · 눌러서 고르세요' : '“' + word + '” 사진을 찾지 못했어요 · 다른 말로 찾아 보세요';
          if (list.length >= 10) { const mb = h('<button type="button" class="kb soft">더 보기</button>'); mb.onclick = () => { page++; run(true); }; more.appendChild(mb); }
        } catch (e) { st.textContent = '사진 검색 서버에 연결하지 못했어요 · 인터넷 연결을 확인해 주세요'; }
      };
      $('form', el).onsubmit = (e) => { e.preventDefault(); run(false); };
      inp.value = q0 || '';
      if (inp.value.trim()) run(false); else setTimeout(() => inp.focus(), 200);
    });
  };
  /* AI로 예쁘게 — 사진에서 메뉴만 오려 내고(누끼) 깔끔한 배경 · 그림자를 넣어요
     [API] 브라우저 안에서 도는 공개 AI (@imgly/background-removal · AGPL) — 처음 한 번 모델(약 40MB)을 받아요
           실제 판매용은 KX_CONFIG.cutout(blob) 으로 서버(유료 누끼 API 등)를 쓰면 돼요
     돌려주는 값: 새 사진 data URL 또는 null */
  // ① 페이지에 같이 넣은 사본 (모델은 unpkg 에서) — 게시 페이지 보안 설정 안에서도 돼요
  // ② PC 파일로 열었을 때처럼 ①을 못 부르면 jsdelivr 최신판 (모델은 staticimgly.com 에서)
  const AI_TRY = [
    { lib: () => new URL('js/vendor/bg-removal.js', document.baseURI).href, opt: { publicPath: 'https://unpkg.com/@imgly/background-removal-data@1.4.5/dist/', model: 'small' } },
    { lib: () => 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm', opt: { model: 'isnet_quint8' } }
  ];
  let aiPick = null;
  const cutout = async (blob, onProg) => {
    const cfg = window.KX_CONFIG || {};
    if (cfg.cutout) return cfg.cutout(blob);
    let last = null;
    for (const c of aiPick ? [aiPick] : AI_TRY) {
      try {
        const m = c.mod || (c.mod = await import(c.lib()));
        const out = await m.removeBackground(blob, Object.assign({ output: { format: 'image/png' }, progress: (k, a, t) => onProg && onProg(k, a, t) }, c.opt));
        aiPick = c; return out;
      } catch (e) { last = e; console.warn('[AI 누끼]', e); }
    }
    throw last;
  };
  const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  // 배경 종류 (추천이 맨 앞)
  const AI_BGS = [
    ...KX.PHOTO_THEMES.map((t) => ({ v: t.v, l: t.l, rec: t.rec, table: true, g: t.g })),
    { v: 'cream', l: '크림', paint: (x, W, H) => { const g = x.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H / 2, W * 0.75); g.addColorStop(0, '#FFFDF9'); g.addColorStop(1, '#EFE6DA'); return g; } },
    { v: 'white', l: '흰색', paint: () => '#FFFFFF' },
    { v: 'gray', l: '연한 회색', paint: (x, W, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#F7F7F8'); g.addColorStop(1, '#E6E7EA'); return g; } },
    { v: 'beige', l: '베이지', paint: (x, W, H) => { const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#F3E7D6'); g.addColorStop(1, '#D9C2A3'); return g; } },
    { v: 'accent', l: '포인트색', paint: (x, W, H) => { let c = String(hexOf('ac') || ''); if (!/^#[0-9a-f]{6}$/i.test(c)) c = '#B8875A'; const g = x.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H / 2, W * 0.8); g.addColorStop(0, c + '55'); g.addColorStop(1, c + 'CC'); return g; } },
    { v: 'dark', l: '진한 색', paint: (x, W, H) => { const g = x.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H / 2, W * 0.8); g.addColorStop(0, '#3A3A3E'); g.addColorStop(1, '#141416'); return g; } },
    { v: 'blur', l: '원래 배경 흐리게' },
    { v: 'none', l: '투명' }
  ];
  E.cutout = cutout;
  E.makeCut = async function (src, onProg) {
    const blob = await (await fetch(src)).blob();
    const cut = await loadImg(URL.createObjectURL(await cutout(blob, onProg)));
    const t = document.createElement('canvas'); t.width = cut.width; t.height = cut.height; const tx = t.getContext('2d'); tx.drawImage(cut, 0, 0);
    const d = tx.getImageData(0, 0, t.width, t.height).data; let x0 = t.width, y0 = t.height, x1 = 0, y1 = 0;
    for (let yy = 0; yy < t.height; yy += 2) for (let xx = 0; xx < t.width; xx += 2) if (d[(yy * t.width + xx) * 4 + 3] > 24) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
    if (x1 <= x0) throw new Error('메뉴를 찾지 못했어요');
    const w = x1 - x0 + 1, h0 = y1 - y0 + 1, k = Math.min(1, 640 / Math.max(w, h0));
    const o = document.createElement('canvas'); o.width = Math.round(w * k); o.height = Math.round(h0 * k);
    o.getContext('2d').drawImage(cut, x0, y0, w, h0, 0, 0, o.width, o.height);
    return o.toDataURL('image/png');
  };
  E.aiStudio = function (src) {
    return new Promise((res) => {
      // 도구 아이콘 (선 그림)
      const sv = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
      const IC = {
        move: sv('<path d="M12 3v18M3 12h18"/><path d="m9 6 3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'),
        erase: sv('<path d="m7 21-4.3-4.3a1.5 1.5 0 0 1 0-2.1L13.4 3.9a1.5 1.5 0 0 1 2.1 0l4.6 4.6a1.5 1.5 0 0 1 0 2.1L10.4 21"/><path d="M22 21H7"/><path d="m5.5 11.8 6.7 6.7"/>'),
        restore: sv('<path d="M18.4 2.6a2 2 0 0 1 2.9 2.9L11.5 15.3l-2.8-2.8z"/><path d="M8.6 13.6c-2.3 0-4 1.8-4 4 0 1.4-1 2.4-2.1 2.9 3.2 1.2 7.8.6 8.8-3"/><path d="M4 4v3M2.5 5.5h3"/>'),
        stamp: sv('<path d="M5 22h14"/><path d="M19.3 14.4A2 2 0 0 0 17.4 13H15V9.5a3.5 3.5 0 1 0-6 0V13H6.6a2 2 0 0 0-1.9 1.4L4 17h16z"/>'),
        pen: sv('<path d="m12 19 7-7 3 3-7 7z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18z"/><path d="m2 2 7.6 7.6"/><circle cx="11" cy="11" r="2"/>'),
        center: sv('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>')
      };
      const SH_COL = ['#000000', '#3B2A1E', '#1E2A44', '#5A4A3A'];
      const el = h('<div class="ais"><div class="ais-lft">' +
        '<div class="ais-top"><button type="button" class="kb soft sm" data-a="orig">' + KX.ic('eye') + '<span>원본 보기</span></button><button type="button" class="kb soft sm" data-a="exp">' + KX.ic('download') + '<span>사진 내보내기</span></button></div>' +
        '<div class="ais-pv"><canvas width="900" height="900"></canvas><button type="button" class="kb pri sm ais-rst">' + KX.ic('reset') + '원본으로 다시 편집 시작하기</button><div class="ais-ld"><b>누끼 따는 중이에요…</b><small>처음 한 번은 AI 모델(약 40MB)을 받느라 조금 걸려요</small><i><em></em></i></div>' +
          '<div class="ais-penbar"><span></span><button type="button" class="kb pri sm" data-p="keep">이 모양으로 누끼</button><button type="button" class="kb soft sm" data-p="cut">안쪽 지우기</button><button type="button" class="kb soft sm" data-p="out">바깥쪽 지우기</button><button type="button" class="kb ghost sm ais-pclr" data-p="clr" title="선택 풀고 다시 그리기" aria-label="선택 풀고 다시 그리기">' + KX.ic('reset') + '</button></div></div>' +
        // 도구 줄 — 포토샵처럼 아이콘으로
        '<div class="ais-tb">' +
          '<button type="button" data-t="move" class="on" title="옮기기 · 크기">' + IC.move + '<span>옮기기</span></button>' +
          '<button type="button" data-t="erase" title="지우개">' + IC.erase + '<span>지우개</span></button>' +
          '<button type="button" data-t="restore" title="되살리기">' + IC.restore + '<span>되살리기</span></button>' +
          '<button type="button" data-t="stamp" title="도장 (복제)">' + IC.stamp + '<span>도장</span></button>' +
          '<button type="button" data-t="pen" title="펜으로 누끼">' + IC.pen + '<span>펜</span></button>' +
          '<i class="ais-sep"></i>' +
          '<button type="button" data-a="undo" disabled title="되돌리기">' + KX.ic('undo') + '<span>되돌리기</span></button>' +
          '<button type="button" data-a="ctr" title="가운데로">' + IC.center + '<span>가운데로</span></button>' +
        '</div>' +
        '<div class="ais-bs"><span>붓 크기</span><input type="range" class="range" min="10" max="160" step="2" value="44"><em></em><button type="button" class="kb soft sm ais-src">기준점 찍기</button></div>' +
        '<div class="ais-bs2"><span>붓 모양</span><div class="ais-hd seg"><button type="button" data-h="hard"><i class="hd-h"></i>또렷하게</button><button type="button" data-h="soft" class="on"><i class="hd-s"></i>부드럽게</button></div>' +
          '<span class="ais-sto">투명도</span><input type="range" class="range ais-sto" min="10" max="100" step="5" value="100"><em class="ais-sto"></em></div>' +
        '<p class="ais-tip"></p>' +
        // 그림자
        '<div class="ais-shd"><div class="ais-l">그림자</div>' +
          '<div class="ais-sr"><span>진하기</span><input type="range" class="range" data-k="op" min="0" max="80" step="1"><em></em></div>' +
          '<div class="ais-sr"><span>방향</span><input type="range" class="range" data-k="ang" min="0" max="355" step="5"><em class="ais-dir"><i></i></em></div>' +
          '<div class="ais-sr"><span>거리</span><input type="range" class="range" data-k="dist" min="0" max="90" step="1"><em></em></div>' +
          '<div class="ais-sr"><span>퍼짐</span><input type="range" class="range" data-k="blur" min="0" max="140" step="2"><em></em></div>' +
          '<div class="ais-sr"><span>색</span><div class="ais-sc" data-k="col"></div></div><div class="ais-cp"></div>' +
        '</div>' +
        // 바닥 그림자 — 메뉴 밑에 깔리는 타원, 따로 고쳐요
        '<div class="ais-shd ais-flr"><div class="ais-l ais-flh">바닥 그림자</div><div class="ais-flb">' +
          '<div class="ais-sr"><span>진하기</span><input type="range" class="range" data-k="fop" min="0" max="90" step="1"><em></em></div>' +
          '<div class="ais-sr"><span>넓이</span><input type="range" class="range" data-k="fw" min="20" max="180" step="2"><em></em></div>' +
          '<div class="ais-sr"><span>높이</span><input type="range" class="range" data-k="fh" min="4" max="120" step="1"><em></em></div>' +
          '<div class="ais-sr"><span>좌우</span><input type="range" class="range" data-k="fx" min="-200" max="200" step="2"><em></em></div>' +
          '<div class="ais-sr"><span>위아래</span><input type="range" class="range" data-k="fy" min="-120" max="120" step="2"><em></em></div>' +
          '<div class="ais-sr"><span>퍼짐</span><input type="range" class="range" data-k="fbl" min="0" max="100" step="2"><em></em></div>' +
          '<div class="ais-sr"><span>색</span><div class="ais-sc" data-k="fcol"></div></div><div class="ais-cp"></div>' +
        '</div></div></div>' +
        '<div class="ais-c"><div class="ais-l">배경</div><div class="ais-bg"></div></div></div>');
      const cv = $('canvas', el), x = cv.getContext('2d'), W = cv.width, H = cv.height;
      const ld = $('.ais-ld', el), bar = $('.ais-ld em', el);
      // st: 배경 · 크기 · 위치(ox, oy) · 그림자(op 진하기 %, ang 방향°(90 = 아래), dist 거리, blur 퍼짐, col 색, floor 바닥)
      const st = { bgc: '#E9DCCB', bg: 'cafe', scale: 0.82, ox: 0, oy: 0, op: 22, ang: 90, shd: true, dist: 26, blur: 48, col: '#000000', floor: true, fop: 30, fw: 100, fh: 28, fx: 0, fy: 0, fbl: 60, fcol: '#000000' };
      let orig = null, cut = null, box = null, geo = null, tool = 'move', bs = 44, hover = null;
      const s = ui.sheet({ title: 'AI로 예쁘게', sub: '메뉴만 오려 내고 깔끔한 배경을 넣어요 · 사진을 끌어 옮기고 모서리로 크기를 바꿔요', mode: 'center', cls: 'ais-sheet', body: el,
        foot: '<button class="kb ghost" data-a="no">취소</button><button class="kb pri" data-a="ok" disabled>이 사진으로</button>', onClose: (v) => { window.removeEventListener('kx-theme', onTh); window.removeEventListener('keydown', onKey); res(v || null); } });
      const onTh = () => draw(); window.addEventListener('kx-theme', onTh);
      // [ ] 키 — 포토샵처럼 붓 크기 줄이기 · 키우기
      const onKey = (e) => {
        if (e.key !== '[' && e.key !== ']') return; const tg = e.target; if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA)$/.test(tg.tagName) && tg.type !== 'range')) return;
        e.preventDefault(); const st2 = Math.max(2, Math.round(bs * 0.12 / 2) * 2), nb = KX.clamp(bs + (e.key === ']' ? st2 : -st2), 10, 160);
        bsIn.value = nb; bsIn.oninput();
      };
      window.addEventListener('keydown', onKey); // 배경 사진이 늦게 오면 다시 그려요
      const okB = $('[data-a=ok]', s.foot);
      $('[data-a=no]', s.foot).onclick = () => s.close(null);
      const rgba = (hex, a) => { const n = parseInt(String(hex).replace('#', ''), 16) || 0; return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
      // 원본 사진을 미리보기에 꽉 맞춘 위치 (펜 도구용)
      // 누끼 캔버스는 원본 둘레에 여백(PAD)을 둬요 — 사진 밖에도 도장 · 되살리기로 칠할 수 있게
      let PAD = 0;
      const newCut = () => { PAD = Math.round(Math.max(orig.width, orig.height) * 0.35); const c = document.createElement('canvas'); c.width = orig.width + PAD * 2; c.height = orig.height + PAD * 2; return c; };
      const fit = () => { const k = Math.min(W / orig.width, H / orig.height); return { k, dx: (W - orig.width * k) / 2, dy: (H - orig.height * k) / 2 }; };
      // 펜 — 점(오리지널 사진 좌표) · 점마다 곡선 손잡이(hx, hy: 점에서 손잡이까지)
      let pts = [], closed = false, penDrag = null;
      const penPath = (close) => {
        const p = new Path2D(); if (!pts.length) return p;
        p.moveTo(pts[0].x, pts[0].y);
        const seg = (a, b) => p.bezierCurveTo(a.x + a.hx, a.y + a.hy, b.x - b.hx, b.y - b.hy, b.x, b.y);
        for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i]);
        if (close && pts.length > 2) { seg(pts[pts.length - 1], pts[0]); p.closePath(); }
        return p;
      };
      // 그리기 — 배경 → 그림자 → 메뉴 → (편집 표시)
      const draw = (final) => {
        x.clearRect(0, 0, W, H);
        if (viewOrig && orig && !final) { x.fillStyle = '#2a2a2e'; x.fillRect(0, 0, W, H); const f = fit(); x.drawImage(orig, f.dx, f.dy, orig.width * f.k, orig.height * f.k); if (tool === 'pen') drawPen(f); return; }
        const bg = AI_BGS.find((b) => b.v === st.bg);
        if (st.bg === 'blur' && orig) { x.save(); x.filter = 'blur(28px) brightness(1.05)'; const k = Math.max(W / orig.width, H / orig.height) * 1.1; x.drawImage(orig, (W - orig.width * k) / 2, (H - orig.height * k) / 2, orig.width * k, orig.height * k); x.restore(); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, 0, W, H); }
        else if (bg && bg.table) x.drawImage(KX.themeCanvas(bg.v, W, H), 0, 0);
        else if (bg && bg.paint) { x.fillStyle = bg.paint(x, W, H); x.fillRect(0, 0, W, H); }
        else if (st.bg === 'custom') { x.fillStyle = st.bgc; x.fillRect(0, 0, W, H); }
        if (!cut) { if (orig) { const f = fit(); x.drawImage(orig, f.dx, f.dy, orig.width * f.k, orig.height * f.k); if (tool === 'pen' && !final) drawPen(f); } return; }
        const k = Math.min(W * st.scale / box.w, H * st.scale / box.h);
        const onT = bg && bg.table, dw = box.w * k, dh = box.h * k;
        // 테이블이면 메뉴 바닥이 상판 가운데쯤, 아니면 가운데 — 그다음 끌어 옮긴 만큼
        const dx = (W - dw) / 2 + st.ox, dy = (onT ? H * 0.8 - dh : (H - dh) / 2 + H * 0.02) + st.oy;
        geo = { dx, dy, k, dw, dh };
        const a = st.shd ? st.op / 100 : 0, rad = st.ang * Math.PI / 180, sx = Math.cos(rad) * st.dist, sy = Math.sin(rad) * st.dist;
        if (st.floor && st.fop > 0) {
          // 바닥 그림자 (타원) — 넓이 · 높이 · 위치 · 퍼짐 · 색을 따로
          const rx = Math.max(4, dw * 0.46 * st.fw / 100), ry = Math.max(2, st.fh), fa = st.fop / 100, soft = st.fbl / 100;
          x.save(); x.translate(dx + dw / 2 + st.fx, dy + dh - 4 + st.fy); x.scale(1, ry / rx);
          const gs = x.createRadialGradient(0, 0, 0, 0, 0, rx);
          gs.addColorStop(0, rgba(st.fcol, fa)); gs.addColorStop(Math.max(0.02, 1 - soft * 0.95), rgba(st.fcol, fa * (1 - soft * 0.4))); gs.addColorStop(1, rgba(st.fcol, 0));
          x.fillStyle = gs; x.beginPath(); x.arc(0, 0, rx, 0, Math.PI * 2); x.fill(); x.restore();
        }
        x.save();
        if (a > 0) { x.shadowColor = rgba(st.col, a); x.shadowBlur = st.blur; x.shadowOffsetX = sx; x.shadowOffsetY = sy; }
        x.drawImage(cut, dx - box.x * k, dy - box.y * k, cut.width * k, cut.height * k); x.restore();
        if (final) return;
        // 옮기기 도구: 점선 틀 + 모서리 손잡이
        if (tool === 'move') {
          x.save(); x.setLineDash([10, 8]); x.lineWidth = 2; x.strokeStyle = 'rgba(30,30,30,.55)'; x.strokeRect(dx, dy, dw, dh); x.setLineDash([]);
          [[dx, dy], [dx + dw, dy], [dx, dy + dh], [dx + dw, dy + dh]].forEach(([hx, hy]) => { x.fillStyle = '#fff'; x.strokeStyle = '#222'; x.lineWidth = 3; x.beginPath(); x.arc(hx, hy, 13, 0, Math.PI * 2); x.fill(); x.stroke(); });
          x.restore();
        } else if ((tool === 'erase' || tool === 'restore' || tool === 'stamp') && hover) {
          x.save(); x.lineWidth = 3; x.strokeStyle = tool === 'erase' ? 'rgba(220,60,60,.9)' : tool === 'stamp' ? 'rgba(47,123,255,.95)' : 'rgba(40,150,90,.9)'; x.beginPath(); x.arc(hover.x, hover.y, bs / 2, 0, Math.PI * 2); x.stroke(); x.restore();
        }
        // 도장 미리보기 — 아직 문지르기 전, 붓 안에 옮겨질 모습을 살짝 보여줘요
        if (tool === 'stamp' && stSrc && hover && !drag && !pickSrc) {
          const sp0 = toPv(stSrc), hx = hover.x - sp0.x, hy = hover.y - sp0.y;
          x.save(); x.beginPath(); x.arc(hover.x, hover.y, bs / 2, 0, Math.PI * 2); x.clip(); x.globalAlpha = Math.max(0.55, stA);
          x.drawImage(cut, geo.dx + hx - box.x * k, geo.dy + hy - box.y * k, cut.width * k, cut.height * k); x.restore();
          x.save(); x.lineWidth = 3; x.strokeStyle = 'rgba(47,123,255,.95)'; x.beginPath(); x.arc(hover.x, hover.y, bs / 2, 0, Math.PI * 2); x.stroke(); x.restore();
        }
        // 도장 기준점 (+) — 문지르는 중엔 손가락을 따라 같이 움직여요
        if (tool === 'stamp' && stSrc) {
          let sp = toPv(stSrc);
          if (drag && drag.kind === 'brush' && hover && stOff) sp = { x: hover.x - stOff.x * geo.k, y: hover.y - stOff.y * geo.k };
          x.save(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 4;
          x.beginPath(); x.arc(sp.x, sp.y, bs / 2, 0, Math.PI * 2); x.moveTo(sp.x - 12, sp.y); x.lineTo(sp.x + 12, sp.y); x.moveTo(sp.x, sp.y - 12); x.lineTo(sp.x, sp.y + 12); x.stroke(); x.restore();
        }
        if (tool === 'pen') drawPen(penMap());
        else if (closed && pts.length > 2) { const f = penMap(); x.save(); x.translate(f.dx, f.dy); x.scale(f.k, f.k); const pp = penPath(true); x.lineWidth = 2 / f.k; x.strokeStyle = '#fff'; x.stroke(pp); x.setLineDash([7 / f.k, 6 / f.k]); x.strokeStyle = '#111'; x.stroke(pp); x.restore(); }
      };
      // 펜 좌표 — 원본 사진 좌표 ↔ 미리보기 (원본 보기면 사진 꽉 맞춤, 아니면 지금 꾸민 화면의 메뉴 위치)
      let viewOrig = false;
      const penMap = () => (viewOrig || !cut || !geo ? fit() : { k: geo.k, dx: geo.dx - (box.x - PAD) * geo.k, dy: geo.dy - (box.y - PAD) * geo.k });
      // 펜 길 그리기 (f: 좌표 변환)
      const drawPen = (f) => {
        x.save(); x.translate(f.dx, f.dy); x.scale(f.k, f.k);
        const lw = 2.5 / f.k;
        if (pts.length) {
          const p = penPath(closed);
          if (closed) { x.fillStyle = 'rgba(60,140,255,.18)'; x.fill(p); }
          x.lineWidth = lw; x.strokeStyle = '#2f7bff'; x.stroke(p);
          // 다음 점까지 미리 보는 선
          if (!closed && hover) { const hp = { x: (hover.x - f.dx) / f.k, y: (hover.y - f.dy) / f.k }, lp = pts[pts.length - 1]; x.setLineDash([6 / f.k, 6 / f.k]); x.beginPath(); x.moveTo(lp.x, lp.y); x.lineTo(hp.x, hp.y); x.stroke(); x.setLineDash([]); }
          pts.forEach((q, i) => {
            if (q.hx || q.hy) { x.strokeStyle = 'rgba(47,123,255,.7)'; x.lineWidth = lw * 0.7; x.beginPath(); x.moveTo(q.x - q.hx, q.y - q.hy); x.lineTo(q.x + q.hx, q.y + q.hy); x.stroke(); [[q.x - q.hx, q.y - q.hy], [q.x + q.hx, q.y + q.hy]].forEach(([a, b]) => { x.fillStyle = '#2f7bff'; x.beginPath(); x.arc(a, b, 5 / f.k, 0, Math.PI * 2); x.fill(); }); }
            x.fillStyle = i === 0 && !closed && pts.length > 2 ? '#ffcc00' : '#fff'; x.strokeStyle = '#2f7bff'; x.lineWidth = lw;
            x.fillRect(q.x - 7 / f.k, q.y - 7 / f.k, 14 / f.k, 14 / f.k); x.strokeRect(q.x - 7 / f.k, q.y - 7 / f.k, 14 / f.k, 14 / f.k);
          });
        }
        x.restore();
      };
      // 누끼에서 메뉴가 있는 칸 다시 재기
      const measure = () => {
        const d = cut.getContext('2d').getImageData(0, 0, cut.width, cut.height).data; let x0 = cut.width, y0 = cut.height, x1 = 0, y1 = 0;
        for (let yy = 0; yy < cut.height; yy += 2) for (let xx = 0; xx < cut.width; xx += 2) if (d[(yy * cut.width + xx) * 4 + 3] > 24) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
        box = x1 > x0 ? { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } : { x: 0, y: 0, w: cut.width, h: cut.height };
      };
      // 되돌리기 — 누끼 그림 · 위치 · 크기를 함께 기억
      const undo = [], undoB = $('[data-a=undo]', el);
      const snap = () => { undo.push({ img: cut ? cut.getContext('2d').getImageData(0, 0, cut.width, cut.height) : null, box: box && Object.assign({}, box), scale: st.scale, ox: st.ox, oy: st.oy }); if (undo.length > 15) undo.shift(); undoB.disabled = false; };
      undoB.onclick = () => {
        if (tool === 'pen' && pts.length && !closed) { pts.pop(); penInfo(); draw(); return; } // 펜: 마지막 점 빼기
        const u = undo.pop(); if (!u) return;
        if (u.img) { if (!cut) { cut = document.createElement('canvas'); cut.width = u.img.width; cut.height = u.img.height; } cut.getContext('2d').putImageData(u.img, 0, 0); } else cut = null;
        box = u.box; Object.assign(st, { scale: u.scale, ox: u.ox, oy: u.oy });
        undoB.disabled = !undo.length; okB.disabled = !cut; draw();
      };
      $('[data-a=ctr]', el).onclick = () => { snap(); st.ox = 0; st.oy = 0; st.scale = 0.82; draw(); };
      // 도구 고르기
      const TIPS = {
        move: '사진 속 메뉴를 끌어 옮기고, 모서리 동그라미를 끌거나 마우스 휠로 크기를 바꿔요',
        erase: '지저분한 부분을 문질러 지워요 · [ ] 키로 붓 크기',
        restore: '잘못 지워진 부분을 문지르면 원래 사진으로 돌아와요 · [ ] 키로 붓 크기',
        stamp: '복사할 곳을 먼저 찍고(Alt + 클릭 또는 \'기준점 찍기\'), 고칠 곳을 문지르면 기준점부터 그대로 옮겨 찍혀요 · [ ] 키로 붓 크기',
        pen: '테두리를 따라 눌러 점을 찍어요 · 누른 채 끌면 곡선 · 첫 점(노란색)을 누르면 영역이 잡혀요 · 영역이 있으면 지우개 · 되살리기 · 도장은 그 안에서만 칠해져요'
      };
      const penBar = $('.ais-penbar', el);
      const penInfo = () => { $('span', penBar).textContent = closed ? '영역 선택됨' : pts.length ? '점 ' + pts.length + '개' : ''; $$('[data-p=keep], [data-p=cut], [data-p=out]', penBar).forEach((b) => (b.disabled = pts.length < 3)); $$('[data-p=cut], [data-p=out]', penBar).forEach((b) => (b.style.display = cut ? '' : 'none')); $('[data-p=clr]', penBar).disabled = !pts.length; };
      const setTool = (t) => {
        if ((t === 'erase' || t === 'restore' || t === 'stamp') && !cut) return ui.toast('누끼가 있어야 쓸 수 있어요', 'warn');
        if (t === 'pen' && !orig) return;
        tool = t; hover = null;
        $$('.ais-tb [data-t]', el).forEach((b) => b.classList.toggle('on', b.dataset.t === t));
        el.classList.toggle('t-brush', t === 'erase' || t === 'restore' || t === 'stamp'); el.classList.toggle('t-stamp', t === 'stamp'); el.classList.toggle('t-pen', t === 'pen');
        cv.style.cursor = t === 'move' ? 'grab' : 'crosshair';
        $('.ais-tip', el).textContent = TIPS[t];
        if (t === 'pen') penInfo();
        draw();
      };
      $$('.ais-tb [data-t]', el).forEach((b) => (b.onclick = () => setTool(b.dataset.t)));
      const bsIn = $('.ais-bs input', el), bsEm = $('.ais-bs em', el);
      bsIn.oninput = () => { bs = Number(bsIn.value); bsEm.textContent = bs + 'px'; draw(); }; bsEm.textContent = bs + 'px';
      // 펜 버튼
      // 칸(box)이 바뀌어도 화면 속 메뉴 크기·자리는 그대로 (g0: 누끼 원점의 화면 위치와 배율)
      const holdGeo = (g0) => {
        st.scale = g0.k / Math.min(W / box.w, H / box.h); draw();
        st.ox += g0.x - (geo.dx - box.x * geo.k); st.oy += g0.y - (geo.dy - box.y * geo.k);
      };
      const applyPen = (mode) => {
        const keep = mode === 'keep';
        if (pts.length < 3) return;
        snap();
        const path = penPath(true);
        if (keep) {
          // 원본에서 이 모양만 남겨요 (AI 결과 대신)
          const c = newCut(), cx = c.getContext('2d');
          cx.save(); cx.translate(PAD, PAD); cx.clip(path); cx.drawImage(orig, 0, 0); cx.restore(); cut = c;
        } else { const cx = cut.getContext('2d'); cx.save(); cx.translate(PAD, PAD); cx.globalCompositeOperation = mode === 'out' ? 'destination-in' : 'destination-out'; cx.fill(path); cx.restore(); }
        // 화면 속 메뉴 크기·자리는 그대로 두고 칸만 다시 재요
        const g0 = geo && { x: geo.dx - box.x * geo.k, y: geo.dy - box.y * geo.k, k: geo.k };
        measure(); okB.disabled = false; if (g0) holdGeo(g0);
        penInfo(); draw(); ui.toast(keep ? '펜으로 딴 누끼를 넣었어요' : mode === 'out' ? '바깥쪽을 지웠어요' : '안쪽을 지웠어요');
      };
      $('[data-p=keep]', penBar).onclick = () => applyPen('keep');
      $('[data-p=cut]', penBar).onclick = () => applyPen('cut');
      $('[data-p=out]', penBar).onclick = () => applyPen('out');
      $('[data-p=clr]', penBar).onclick = () => { pts = []; closed = false; penInfo(); draw(); };
      // 도장 — src: 복사할 곳(누끼 좌표) · off: 문지르기 시작할 때 정한 거리 · snapC: 그때 모습(번지지 않게)
      let stSrc = null, stOff = null, snapC = null, pickSrc = false;
      const toCut = (p) => ({ x: box.x + (p.x - geo.dx) / geo.k, y: box.y + (p.y - geo.dy) / geo.k });
      const toPv = (q) => ({ x: geo.dx + (q.x - box.x) * geo.k, y: geo.dy + (q.y - box.y) * geo.k });
      const srcBtn = $('.ais-src', el);
      srcBtn.onclick = () => { pickSrc = true; srcBtn.classList.add('on'); $('.ais-tip', el).textContent = '복사할 곳을 눌러 기준점을 찍어요'; };
      const setSrc = (p) => { stSrc = toCut(p); pickSrc = false; srcBtn.classList.remove('on'); $('.ais-tip', el).textContent = TIPS.stamp; draw(); };
      // 붓 (지우개 · 되살리기 · 도장)
      // 붓 모양 — hard: 또렷한 동그라미 · soft: 테두리가 뿌연 동그라미
      let hard = false, stA = 1, maskC = null;
      const shape = (c, cx, cy, r) => {
        if (hard) c.fillStyle = '#000';
        else { const g = c.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.35, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; }
        c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
      };
      const tmpC = document.createElement('canvas');
      const tmpOf = (w, hh) => { tmpC.width = w; tmpC.height = hh; const t = tmpC.getContext('2d'); t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1; return t; };
      const dab = (p) => {
        const c = cut.getContext('2d'), cx = box.x + (p.x - geo.dx) / geo.k, cy = box.y + (p.y - geo.dy) / geo.k, r = bs / 2 / geo.k;
        const rx = Math.floor(cx - r - 1), ry = Math.floor(cy - r - 1), rw = Math.ceil(r * 2 + 2), rh = rw;
        c.save();
        if (closed && pts.length > 2) { c.translate(PAD, PAD); c.clip(penPath(true)); c.translate(-PAD, -PAD); } // 펜으로 영역을 잡았으면 그 안에서만 칠해요
        if (tool === 'erase') { c.globalCompositeOperation = 'destination-out'; shape(c, cx, cy, r); }
        else if (tool === 'restore') {
          const t = tmpOf(rw, rh); t.drawImage(orig, PAD - rx, PAD - ry, orig.width, orig.height);
          t.globalCompositeOperation = 'destination-in'; shape(t, cx - rx, cy - ry, r); c.drawImage(tmpC, rx, ry);
        } else {
          // 도장: 획 마스크에 붓을 찍고 → 그 칸을 '문지르기 전 모습 + 복사한 모습(마스크 · 투명도)'으로 다시 그려요
          shape(maskC.getContext('2d'), cx, cy, r);
          c.clearRect(rx, ry, rw, rh); c.drawImage(snapC, rx, ry, rw, rh, rx, ry, rw, rh);
          const t = tmpOf(rw, rh); t.drawImage(snapC, stOff.x - rx, stOff.y - ry);
          t.globalCompositeOperation = 'destination-in'; t.drawImage(maskC, rx, ry, rw, rh, 0, 0, rw, rh);
          c.globalAlpha = stA; c.drawImage(tmpC, rx, ry);
        }
        c.restore();
      };
      $$('.ais-hd button', el).forEach((b) => (b.onclick = () => { hard = b.dataset.h === 'hard'; $$('.ais-hd button', el).forEach((y) => y.classList.toggle('on', y === b)); }));
      const stoIn = $('input.ais-sto', el), stoEm = $('em.ais-sto', el);
      stoIn.oninput = () => { stA = Number(stoIn.value) / 100; stoEm.textContent = stoIn.value + '%'; draw(); }; stoEm.textContent = '100%';
      const line = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / (bs / 6))); for (let i = 1; i <= n; i++) dab({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }); };
      // 미리보기 위 손가락 · 마우스
      const ptOf = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
      let drag = null;
      cv.addEventListener('pointerdown', (e) => {
        const p = ptOf(e);
        if (tool === 'pen' && orig) {
          e.preventDefault(); cv.setPointerCapture(e.pointerId);
          const f = penMap(), q = { x: (p.x - f.dx) / f.k, y: (p.y - f.dy) / f.k };
          if (closed) return;
          // 첫 점 근처를 누르면 닫기
          if (pts.length > 2 && Math.hypot(q.x - pts[0].x, q.y - pts[0].y) * f.k < 18) { closed = true; penInfo(); draw(); return; }
          const np = { x: q.x, y: q.y, hx: 0, hy: 0 }; pts.push(np); penDrag = np; penInfo(); draw(); return;
        }
        if (!cut || !geo || viewOrig) return;
        e.preventDefault(); cv.setPointerCapture(e.pointerId);
        if (tool === 'stamp') {
          if (e.altKey || pickSrc || !stSrc) { setSrc(p); return; }
          snap(); const q = toCut(p); stOff = { x: q.x - stSrc.x, y: q.y - stSrc.y };
          snapC = document.createElement('canvas'); snapC.width = cut.width; snapC.height = cut.height; snapC.getContext('2d').drawImage(cut, 0, 0);
          maskC = document.createElement('canvas'); maskC.width = cut.width; maskC.height = cut.height;
          drag = { kind: 'brush', last: p }; dab(p); draw(); return;
        }
        if (tool === 'erase' || tool === 'restore') { snap(); drag = { kind: 'brush', last: p }; dab(p); draw(); return; }
        // 옮기기 — 모서리면 크기, 안쪽이면 위치
        const g = geo, cs = [[g.dx, g.dy], [g.dx + g.dw, g.dy], [g.dx, g.dy + g.dh], [g.dx + g.dw, g.dy + g.dh]];
        const cx = g.dx + g.dw / 2, cy = g.dy + g.dh / 2;
        if (cs.some(([a, b]) => Math.hypot(p.x - a, p.y - b) < 30)) { snap(); drag = { kind: 'size', d0: Math.hypot(p.x - cx, p.y - cy), s0: st.scale, cx, cy, ox0: st.ox, oy0: st.oy }; return; }
        if (p.x >= g.dx && p.x <= g.dx + g.dw && p.y >= g.dy && p.y <= g.dy + g.dh) { snap(); drag = { kind: 'move', p0: p, ox0: st.ox, oy0: st.oy }; cv.style.cursor = 'grabbing'; }
      });
      cv.addEventListener('pointermove', (e) => {
        const p = ptOf(e);
        if (tool === 'pen') {
          if (penDrag) { const f = penMap(); penDrag.hx = (p.x - f.dx) / f.k - penDrag.x; penDrag.hy = (p.y - f.dy) / f.k - penDrag.y; }
          hover = p; draw(); return;
        }
        if (drag && drag.kind === 'brush') { line(drag.last, p); drag.last = p; hover = p; draw(); return; }
        if (drag && drag.kind === 'move') { st.ox = drag.ox0 + p.x - drag.p0.x; st.oy = drag.oy0 + p.y - drag.p0.y; draw(); return; }
        if (drag && drag.kind === 'size') {
          // 가운데를 기준으로 커지고 작아져요 (가운데 자리 그대로)
          const ns = KX.clamp(drag.s0 * Math.hypot(p.x - drag.cx, p.y - drag.cy) / Math.max(10, drag.d0), 0.15, 1.8);
          const k0 = Math.min(W * drag.s0 / box.w, H * drag.s0 / box.h), k1 = Math.min(W * ns / box.w, H * ns / box.h);
          st.scale = ns;
          // 바닥 기준 위치가 바뀌는 만큼 되돌려 가운데 유지
          const bgT = (AI_BGS.find((b) => b.v === st.bg) || {}).table;
          const dh0 = box.h * k0, dh1 = box.h * k1;
          st.oy = drag.oy0 + (bgT ? (dh1 - dh0) / 2 : 0); st.ox = drag.ox0;
          draw(); return;
        }
        if (tool === 'erase' || tool === 'restore' || tool === 'stamp') { hover = p; draw(); }
        else if (tool === 'move' && geo) {
          const g = geo, corner = [[g.dx, g.dy], [g.dx + g.dw, g.dy], [g.dx, g.dy + g.dh], [g.dx + g.dw, g.dy + g.dh]].some(([a, b]) => Math.hypot(p.x - a, p.y - b) < 30);
          cv.style.cursor = corner ? 'nwse-resize' : p.x >= g.dx && p.x <= g.dx + g.dw && p.y >= g.dy && p.y <= g.dy + g.dh ? 'grab' : 'default';
        }
      });
      const endP = () => { drag = null; penDrag = null; if (tool === 'move') cv.style.cursor = 'grab'; };
      cv.addEventListener('pointerup', endP); cv.addEventListener('pointercancel', endP);
      cv.addEventListener('pointerleave', () => { if (!drag) { hover = null; draw(); } });
      // 마우스 휠로 크기
      let wheelT = 0;
      cv.addEventListener('wheel', (e) => {
        if (tool !== 'move' || !cut) return;
        e.preventDefault(); if (Date.now() - wheelT > 600) snap(); wheelT = Date.now();
        st.scale = KX.clamp(st.scale * Math.exp(-e.deltaY * 0.0012), 0.15, 1.8); draw();
      }, { passive: false });
      // 그림자 설정
      $$('.ais-shd input[data-k]', el).forEach((r) => {
        const k = r.dataset.k, em = r.nextElementSibling;
        const show = () => { if (k === 'ang') $('i', em).style.transform = 'rotate(' + st.ang + 'deg)'; else em.textContent = st[k] + (k === 'op' || k === 'fop' || k === 'fw' || k === 'fbl' ? '%' : 'px'); };
        r.value = st[k]; show();
        r.oninput = () => { st[k] = Number(r.value); show(); draw(); };
      });
      // 색 고르기 줄 (그림자 · 바닥 그림자 각각)
      $$('.ais-sc', el).forEach((scBox) => {
        const k = scBox.dataset.k, cpBox = scBox.parentElement.nextElementSibling;
        const paintSc = () => $$('button', scBox).forEach((b) => b.classList.toggle('on', b.dataset.c ? b.dataset.c.toLowerCase() === st[k].toLowerCase() : SH_COL.indexOf(st[k]) < 0));
        SH_COL.forEach((c) => { const b = h('<button type="button" data-c="' + c + '"></button>'); b.style.background = c; b.onclick = () => { st[k] = c; cpBox.innerHTML = ''; paintSc(); draw(); }; scBox.appendChild(b); });
        const more = h('<button type="button" class="more" title="직접 고르기"></button>');
        more.onclick = () => { if (cpBox.firstChild) { cpBox.innerHTML = ''; return; } cpBox.appendChild(ui.colorPanel(st[k], null, (hex) => { st[k] = hex; paintSc(); draw(); }).el); };
        scBox.appendChild(more); paintSc();
      });
      // 바닥 그림자 켜기 · 끄기 (제목 옆)
      // 그림자 · 바닥 그림자 — 제목을 눌러 접고 펴요 (처음엔 접혀 있어요)
      $$('.ais-shd', el).forEach((sd) => {
        const hd = $('.ais-l', sd), b = h('<button type="button" class="ais-fbt" aria-expanded="false"><span></span>' + KX.ic('down') + '</button>');
        $('span', b).textContent = hd.firstChild.textContent; hd.firstChild.replaceWith(b); sd.classList.add('fold');
        b.onclick = () => { const o = sd.classList.toggle('fold'); b.setAttribute('aria-expanded', String(!o)); };
      });
      const shdBox = $('.ais-shd:not(.ais-flr)', el);
      $('.ais-l', shdBox).appendChild(ui.sw(st.shd, (v) => { st.shd = v; shdBox.classList.toggle('off', !v); draw(); }));
      const flr = $('.ais-flr', el);
      $('.ais-flh', el).appendChild(ui.sw(st.floor, (v) => { st.floor = v; flr.classList.toggle('off', !v); draw(); }));
      // 배경 고르기 줄
      AI_BGS.forEach((b, i) => {
        const gl = b.g === 'table' ? '테이블' : b.g === 'season' ? '시즌 · 이벤트' : '단색 · 기타', pg = i ? AI_BGS[i - 1].g || '' : null;
        if ((b.g || '') !== pg) $('.ais-bg', el).appendChild(h('<div class="ais-gl">' + gl + '</div>'));
        const bt = h('<button type="button" data-v="' + b.v + '"><i></i><span></span></button>');
        $('span', bt).textContent = b.l; if (b.rec) bt.insertAdjacentHTML('afterbegin', '<em class="rec">추천</em>');
        const sw = document.createElement('canvas'); sw.width = sw.height = 40; const sx = sw.getContext('2d');
        if (b.table) $('i', bt).style.backgroundImage = 'url("' + KX.themeBg(b.v) + '")';
        else if (b.paint) { sx.fillStyle = b.paint(sx, 40, 40); sx.fillRect(0, 0, 40, 40); $('i', bt).style.backgroundImage = 'url(' + sw.toDataURL() + ')'; }
        else $('i', bt).className = b.v === 'none' ? 'chk' : 'blr';
        bt.onclick = () => { cpan.innerHTML = ''; keepPos(() => { st.bg = b.v; }); $$('.ais-bg button', el).forEach((y) => y.classList.toggle('on', y === bt)); };
        $('.ais-bg', el).appendChild(bt);
      });
      // 배경을 바꿔도 옮겨 둔 자리 그대로 (테이블 사진은 바닥 기준이 달라서 그만큼 맞춰요)
      const keepPos = (fn) => { const y0 = geo && geo.dy; fn(); draw(); if (y0 != null && geo && Math.abs(geo.dy - y0) > 0.5) { st.oy += y0 - geo.dy; draw(); } };
      // 직접 고르기 — 아무 색이나 (색상 팔레트)
      const cb = h('<button type="button" data-v="custom" class="ais-cus"><i></i><span>직접 고르기</span></button>'), cpan = h('<div class="ais-bcp"></div>');
      const paintCb = () => ($('i', cb).style.background = st.bgc);
      cb.onclick = () => {
        keepPos(() => { st.bg = 'custom'; }); $$('.ais-bg button', el).forEach((y) => y.classList.toggle('on', y === cb));
        if (!cpan.firstChild) cpan.appendChild(ui.colorPanel(st.bgc, null, (hex) => { st.bgc = hex; paintCb(); draw(); }).el); else cpan.innerHTML = '';
        draw();
      };
      paintCb();
      const firstEtc = $('.ais-bg button[data-v="cream"]', el); firstEtc.before(cb); cb.after(cpan);
      $('.ais-bg button[data-v="' + st.bg + '"]', el).classList.add('on');
      // 원본 보기 — 누르는 동안 켜고 끄기 (펜은 원본 위에서도 그려져요)
      const origB = $('[data-a=orig]', el);
      const setView = (v) => { viewOrig = v; origB.classList.toggle('on', v); el.classList.toggle('v-orig', v); $('span', origB).textContent = v ? '꾸민 사진 보기' : '원본 보기'; hover = null; draw(); };
      origB.onclick = () => { if (orig) setView(!viewOrig); };
      // 원본으로 다시 시작 — 지금까지 고친 것(누끼 · 지우개 · 도장 · 위치)을 버리고 원본 사진 그대로에서 (되돌리기로 돌아갈 수 있어요)
      $('.ais-rst', el).onclick = () => {
        if (!orig) return; snap();
        const c = newCut(); c.getContext('2d').drawImage(orig, PAD, PAD); cut = c;
        measure(); Object.assign(st, { scale: 0.82, ox: 0, oy: 0 }); stSrc = null; pts = []; closed = false;
        if (ld.isConnected) ld.remove(); okB.disabled = false; setView(false); setTool('move');
        ui.toast('원본 사진에서 다시 시작해요 · 되돌리기로 돌아갈 수 있어요');
      };
      // 사진 내보내기 — 지금 꾸민 사진을 이미지 파일로
      $('[data-a=exp]', el).onclick = () => {
        if (!orig) return;
        draw(true); const png = st.bg === 'none', url = cv.toDataURL(png ? 'image/png' : 'image/jpeg', 0.92); draw();
        const nm = 'menu-photo-' + new Date().toISOString().slice(0, 10) + (png ? '.png' : '.jpg');
        const box2 = h('<div class="ais-exp"><img alt=""><p class="muted">저장이 안 되면 사진을 길게 누르거나 마우스 오른쪽 버튼으로 \'이미지 저장\'을 해 주세요</p></div>');
        $('img', box2).src = url;
        const es = ui.sheet({ title: '사진 내보내기', sub: nm, mode: 'center', cls: 'ais-exp-sheet', body: box2, foot: '<button class="kb ghost" data-a="x">닫기</button><button class="kb pri" data-a="dl">' + KX.ic('download') + '파일로 저장</button>' });
        $('[data-a=x]', es.foot).onclick = () => es.close();
        $('[data-a=dl]', es.foot).onclick = () => { const a = document.createElement('a'); a.href = url; a.download = nm; document.body.appendChild(a); a.click(); a.remove(); ui.toast('저장했어요 · 다운로드 폴더를 확인해 주세요'); };
      };
      okB.onclick = () => { draw(true); s.close(cv.toDataURL(st.bg === 'none' ? 'image/png' : 'image/jpeg', 0.9)); };
      setTool('move');
      // 시작 — 원본 보여주고 누끼 따기 (못 따면 펜으로 직접)
      const fail = (t, sm) => {
        $('b', ld).textContent = t; $('small', ld).textContent = sm; ld.classList.add('err');
        if (!$('.ais-re', ld)) {
          const rb = h('<button type="button" class="kb soft ais-re">' + KX.ic('image') + '사진 직접 올리기</button>');
          rb.onclick = async () => { const p = await ui.pickImage(1440); if (!p) return; ld.classList.remove('err'); $('b', ld).textContent = '누끼 따는 중이에요…'; $('small', ld).textContent = '처음 한 번은 AI 모델(약 40MB)을 받느라 조금 걸려요'; bar.style.width = '8%'; $$('.ais-re', ld).forEach((b) => b.remove()); start(p); };
          ld.appendChild(rb);
        }
        if (orig && !$('.ais-re.pen', ld)) {
          const pb = h('<button type="button" class="kb pri ais-re pen">' + IC.pen + '펜으로 직접 따기</button>');
          pb.onclick = () => { ld.remove(); setTool('pen'); };
          ld.appendChild(pb);
        }
      };
      const start = async (src) => {
        let blob;
        try { blob = await (await fetch(src)).blob(); }
        catch (e) { return fail('이 사진을 읽지 못했어요', 'PC 파일(file://)로 열면 샘플 사진은 읽을 수 없어요. 사진을 직접 올려 주세요'); }
        try { orig = await loadImg(URL.createObjectURL(blob)); draw(); }
        catch (e) { return fail('이 사진을 읽지 못했어요', '다른 사진으로 해 보세요'); }
        try {
          const out = await cutout(blob, (k, c, t) => { if (t) bar.style.width = Math.round(c / t * 100) + '%'; });
          const img = await loadImg(URL.createObjectURL(out));
          // 지우개 · 되살리기 · 펜으로 직접 고칠 수 있게 캔버스로 (크기는 원본과 같게)
          cut = newCut(); cut.getContext('2d').drawImage(img, PAD, PAD, orig.width, orig.height);
          measure(); ld.remove(); okB.disabled = false; draw();
        } catch (e) { fail('AI 누끼를 하지 못했어요', '인터넷 연결을 확인하거나, 펜으로 직접 테두리를 따라 그려 누끼를 딸 수 있어요'); }
      };
      start(src);
    });
  };
  E.imageField = function (c, cur, set, fallback) {
    const b = h('<button type="button" class="imgf"><i></i><span><b>사진 바꾸기</b><small></small></span></button>');
    const paint = () => {
      const src = cur || (fallback ? fallback() : '');
      b.querySelector('i').style.backgroundImage = src ? 'url("' + src + '")' : '';
      b.querySelector('i').classList.toggle('none', !src);
      b.querySelector('small').textContent = cur ? '직접 넣은 사진' : src ? '메뉴 사진 쓰는 중' : '사진 없음';
    };
    b._repaint = paint; paint();
    b.onclick = async () => { const r = await E.pickSource(false); if (r[0]) { cur = await KX.banner.resolve(r[0]); paint(); set(cur); } };
    c.appendChild(b);
  };
  // 지금 고른 사진 슬라이드의 가로:세로 비율 (꾸미기 창을 똑같은 모양으로)
  function slideAr() {
    const r = document.querySelector('.wd.sel .w-rot') || document.querySelector('.w-rot');
    const b = r && r.getBoundingClientRect();
    return b && b.height ? b.width / b.height : 16 / 9;
  }
  E.slidesField = function (c, arr, changed) {
    const list = h('<div class="sl"></div>');
    function paint() {
      list.innerHTML = '';
      arr.forEach((s, i) => {
        const it = h('<div class="sl-i"><i></i><span class="tnum">' + (i + 1) + '</span><div class="sl-a"><button type="button" data-a="l">' + KX.ic('back') + '</button><button type="button" data-a="r">' + KX.ic('next') + '</button><button type="button" data-a="d">' + KX.ic('trash') + '</button></div></div>');
        // 꾸민 슬라이드는 꾸민 모양 그대로 작게 보여요
        if ((s.deco && (s.deco.layers || []).length) || s.bg) KX.banner.resolve(s).then((src) => { if (KX.strip) { const ii = it.querySelector('i'); ii.innerHTML = KX.strip.html({ mode: 'make', bg: s.bg || '#222', bgImg: src, layers: (s.deco || {}).layers || [], h: 10, rad: 0 }, 'sl-deco', null); const ar = slideAr(), d = ii.firstChild; d.style.aspectRatio = String(ar); if (ar >= 0.75) { d.style.width = '100%'; d.style.height = 'auto'; } else { d.style.height = '100%'; d.style.width = 'auto'; } } });
        else KX.banner.resolve(s).then((src) => (it.querySelector('i').style.backgroundImage = 'url("' + src + '")'));
        // 사진 꾸미기 — 이 사진 위에 글자 · 사진 · 스티커를 올려요
        if (KX.strip && KX.strip.studio) {
          const db = h('<button type="button" class="sl-deco-b">' + KX.ic('edit') + '<span>꾸미기</span></button>');
          db.onclick = async (e) => { e.stopPropagation(); if (await KX.strip.studio(s, slideAr())) { paint(); changed(); } };
          it.appendChild(db);
        }
        $('[data-a=l]', it).onclick = () => { if (i > 0) { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); paint(); changed(); } };
        $('[data-a=r]', it).onclick = () => { if (i < arr.length - 1) { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); paint(); changed(); } };
        $('[data-a=d]', it).onclick = () => { arr.splice(i, 1); paint(); changed(); };
        it.dataset.i = i;
        it.addEventListener('pointerdown', (e) => grab(e, it));
        it.addEventListener('touchmove', (ev) => { if (it.classList.contains('sl-drag')) ev.preventDefault(); }, { passive: false });
        list.appendChild(it);
      });
      const add = h('<button type="button" class="sl-add">' + KX.ic('plus', 2.6) + '<span>추가</span></button>');
      add.onclick = async () => { const r = await E.pickSource(true); if (r.length) { arr.push(...r); paint(); changed(); } };
      list.appendChild(add);
      // 꾸며서 만들기 — 견본을 고르거나 사진 위에 글자 · 스티커를 올려 새 슬라이드로
      if (KX.strip && KX.strip.studio) {
        const mk = h('<button type="button" class="sl-add sl-mk">' + KX.ic('edit', 2.4) + '<span>꾸며서 만들기</span><small>견본 · 글자 · 스티커</small></button>');
        mk.onclick = async () => { const n = {}; if (await KX.strip.studio(n, slideAr())) { arr.push(n); paint(); changed(); } };
        list.appendChild(mk);
      }
    }
    // 사진을 끌어서 순서 바꾸기 — 마우스는 조금 움직이면, 터치는 살짝 꾹 누른 뒤
    function grab(e, it) {
      if (e.button > 0 || e.target.closest('button')) return;
      const x0 = e.clientX, y0 = e.clientY, touch = e.pointerType === 'touch';
      let timer = 0, on = false;
      const s = () => KX.stageScale || 1;
      const end = () => { clearTimeout(timer); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
      const start = () => { on = true; it.classList.add('sl-drag'); list.classList.add('sl-on'); };
      const mv = (ev) => {
        const dx = ev.clientX - x0, dy = ev.clientY - y0;
        if (!on) { if (Math.abs(dx) + Math.abs(dy) > (touch ? 10 : 6)) { if (touch) return end(); start(); } else return; }
        ev.preventDefault();
        // 손가락 아래 사진과 자리 바꾸기 (나머지는 부드럽게 밀려나요)
        const o = $$('.sl-i:not(.sl-drag)', list).find((x) => { const r = x.getBoundingClientRect(); return ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom; });
        if (o) {
          const before = $$('.sl-i', list).map((x) => [x, x.getBoundingClientRect()]);
          const after = [...list.children].indexOf(it) < [...list.children].indexOf(o);
          list.insertBefore(it, after ? o.nextSibling : o);
          before.forEach(([x, r]) => { if (x === it) return; const n = x.getBoundingClientRect(); const ddx = (r.left - n.left) / s(), ddy = (r.top - n.top) / s(); if (ddx || ddy) x.animate([{ transform: 'translate(' + ddx + 'px,' + ddy + 'px)' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
        }
        // 끄는 사진은 손가락을 따라가요 (지금 자리 기준)
        it.style.transform = 'none';
        const r = it.getBoundingClientRect();
        it.style.transform = 'translate(' + (ev.clientX - (r.left + r.width / 2)) / s() + 'px,' + (ev.clientY - (r.top + r.height / 2)) / s() + 'px) scale(1.06)';
      };
      const up = () => {
        end();
        if (!on) return;
        const order = $$('.sl-i', list).map((x) => arr[+x.dataset.i]);
        const moved = order.some((x, k) => x !== arr[k]);
        arr.splice(0, arr.length, ...order);
        paint(); if (moved) changed();
      };
      window.addEventListener('pointermove', mv, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      if (touch) timer = setTimeout(() => { if (navigator.vibrate) navigator.vibrate(15); start(); }, 320);
    }
    paint(); c.appendChild(list);
  };
  E.poseField = function (c, cur, set) {
    const g = h('<div class="poses"></div>');
    ['c01_basic', 'c02_wave', 'c03_thumb', 'c04_heart', 'c05_jump', 'c06_sit', 'c09_think', 'c13_check', 'c15_idea', 'c16_party', 'c17_bow', 'c18_trophy', 'c20_support', 'c12_delivery'].forEach((p) => {
      const b = h('<button type="button"><img src="' + KX.char(p) + '" alt=""></button>');
      if (p === cur) b.classList.add('on');
      b.onclick = () => { $$('button', g).forEach((x) => x.classList.remove('on')); b.classList.add('on'); set(p); };
      g.appendChild(b);
    });
    c.appendChild(g);
  };

  /* =========================================================
     위젯 갤러리
     ========================================================= */
  function gallery() {
    const cats = [['all', '전체'], ['사진', '사진'], ['버튼', '버튼'], ['정보', '정보'], ['꾸미기', '꾸미기']];
    const el = h('<div class="gal"><div class="gal-tabs seg"></div><div class="gal-g"></div></div>');
    const g = $('.gal-g', el);
    const tabs = $('.gal-tabs', el);
    let curCat = 'all';
    cats.forEach(([k, l]) => { const b = h('<button type="button"></button>'); b.textContent = l; b.dataset.k = k; b.onclick = () => { curCat = k; paint(); }; tabs.appendChild(b); });
    function preview(k, si, box) {
      const d = KX.WIDGETS[k], sz = d.sizes[si].s;
      KX.cleanupWidgets(box); box.innerHTML = '';
      const pw = { id: 'pv-' + k, type: k, x: 0, y: 0, w: sz[0], h: sz[1], props: Object.assign(d.props(), d.sizes[si].set || {}) };
      if (k === 'rotator') pw.props.slides = KX.state.menu.items.filter((i) => i.img && i.img.indexOf('emoji:') < 0).slice(0, 2).map((i) => ({ src: i.img }));
      if (k === 'photo') { const it = KX.state.menu.items.find((i) => i.img && i.img.indexOf('emoji:') < 0); if (it) pw.props.src = it.img; }
      if (k === 'promo') { const it = KX.state.menu.items.find((i) => (i.badges || []).indexOf('new') > -1); if (it) { pw.props.item = it.id; pw.props.title = { ko: it.name.ko }; } }
      const st = h('<div class="gal-st"></div>');
      KX.applyTheme(st, draft.theme);
      st.appendChild(KX.renderWidget(pw, { mode: 'thumb', go() {} }));
      const pwW = sz[0] * G().cw, pwH = sz[1] * G().rh;
      const sc = Math.min(400 / pwW, 250 / pwH, 0.62);
      Object.assign(st.style, { width: pwW + 'px', height: pwH + 'px', transform: 'translate(-50%,-50%) scale(' + sc + ')' });
      box.appendChild(st);
    }
    function paint() {
      $$('button', tabs).forEach((b) => b.classList.toggle('on', b.dataset.k === curCat));
      KX.cleanupWidgets(g); g.innerHTML = '';
      Object.keys(KX.WIDGETS).filter((k) => k !== 'weather' && (curCat === 'all' || KX.WIDGETS[k].cat === curCat)).forEach((k, n) => {
        const d = KX.WIDGETS[k];
        let si = Math.min(1, d.sizes.length - 1);
        const card = h('<div class="gal-c" style="--d:' + n * 0.03 + 's"><div class="gal-pv"></div><div class="gal-tx"><span class="t-code">' + esc(d.cat) + '</span><b>' + esc(d.name) + '</b><small>' + esc(d.desc) + '</small></div><div class="gal-sz"></div><button type="button" class="kb pri sm gal-add">' + KX.ic('plus', 2.6) + '추가</button></div>');
        const pv = $('.gal-pv', card), sz = $('.gal-sz', card);
        d.sizes.forEach((o, i) => { const b = h('<button type="button"></button>'); b.textContent = o.l; b.onclick = () => { si = i; $$('button', sz).forEach((x, j) => x.classList.toggle('on', j === si)); preview(k, si, pv); }; sz.appendChild(b); });
        $$('button', sz).forEach((x, j) => x.classList.toggle('on', j === si));
        preview(k, si, pv);
        const add = () => { s.close(); addWidget(k, si); };
        $('.gal-add', card).onclick = add;
        pv.onclick = add;
        g.appendChild(card);
      });
    }
    paint();
    const s = ui.sheet({ title: '위젯 추가', sub: '크기를 고르고 추가 — 휴대폰 바탕화면처럼', mode: 'bottom', cls: 'gal-sheet', body: el, onClose: () => KX.cleanupWidgets(el) });
  }

  /* =========================================================
     템플릿
     ========================================================= */
  function templates() {
    let withMenu = false;
    const el = h('<div class="tpl"><div class="tpl-mine"><div><b>지금 화면을 템플릿으로 저장</b><small>만든 화면을 이름 붙여 두고, 언제든 다시 불러와요</small></div><button class="kb pri" data-a="saveTpl">' + KX.ic('plus') + '템플릿으로 저장</button></div><div class="tpl-opt"><div><b>업종 샘플 메뉴도 함께 바꾸기</b><small>켜면 지금 메뉴 대신 그 업종의 예시 메뉴가 들어가요</small></div></div><div class="tpl-g"></div></div>');
    $('.tpl-opt', el).appendChild(ui.sw(false, (v) => (withMenu = v)));
    const g = $('.tpl-g', el);
    // 내 템플릿 — KX.state.myTpls 에 화면(배경 · 위젯 · 색)을 그대로 보관해요
    const mine = () => (KX.state.myTpls || []).map((t) => Object.assign({}, t, { mine: true, widgets: () => KX.clone(t.list).map((w) => Object.assign(w, { id: KX.uid('w') })) }));
    $('[data-a=saveTpl]', el).onclick = async () => {
      const name = await ui.ask({ title: '템플릿 이름', msg: '지금 편집 중인 화면(배경 · 위젯 · 색상 테마)을 저장해요', input: '', placeholder: '예) 카페-모던', ok: '저장' });
      if (!name || !String(name).trim()) return;
      KX.state.myTpls = KX.state.myTpls || [];
      const t = { id: KX.uid('t'), name: String(name).trim(), industry: '내 템플릿', menuSet: null, desc: '내가 만든 화면', theme: KX.clone(draft.theme), bg: KX.clone(draft.home.bg), list: KX.clone(draft.home.widgets) };
      KX.state.myTpls.unshift(t);
      try { await KX.save('design'); } catch (e) { KX.state.myTpls.shift(); return; }
      draft.templateId = t.id; paintCards();
      ui.toast('“' + t.name + '” 템플릿을 저장했어요');
    };
    const paintCards = () => { KX.cleanupWidgets(g); g.innerHTML = ''; mine().concat(KX.DATA.templates).forEach(addCard); };
    const addCard = (tp) => {
      const tn = KX.DATA.tones[tp.theme.tone] || KX.DATA.tones.white;
      const card = h('<button class="tpl-c' + (tp.id === draft.templateId ? ' on' : '') + (tp.mine ? ' mine' : '') + '"><div class="tpl-pv"><div class="tpl-st"><div class="ed-bg"></div></div></div><div class="tpl-tx"><em>' + esc(tp.industry) + '</em><b>' + esc(tp.name) + '</b><small>' + esc(tp.desc) + '</small><span class="dots"><i style="background:' + tp.theme.accent + '"></i><i style="background:' + tn.bg + '"></i></span></div></button>');
      // 내 템플릿은 지우기 · 코드 복사(기본 템플릿으로 넣을 때)
      if (tp.mine) {
        const ac = h('<span class="tpl-act"><i data-a="copy" title="코드 복사">' + KX.ic('copy') + '</i><i data-a="del" title="지우기">' + KX.ic('trash') + '</i></span>');
        $('.tpl-tx', card).appendChild(ac);
        $('[data-a=del]', ac).onclick = async (e) => { e.stopPropagation(); if (!(await ui.ask({ title: '템플릿을 지울까요?', msg: '“' + tp.name + '” 템플릿만 지워요. 지금 화면은 그대로예요.', danger: true, ok: '지우기' }))) return; KX.state.myTpls = KX.state.myTpls.filter((x) => x.id !== tp.id); await KX.save('design'); paintCards(); };
        $('[data-a=copy]', ac).onclick = async (e) => { e.stopPropagation(); const src = KX.state.myTpls.find((x) => x.id === tp.id); try { await navigator.clipboard.writeText(JSON.stringify(src)); ui.toast('템플릿 코드를 복사했어요'); } catch (er) { ui.toast('복사하지 못했어요', 'err'); } };
      }
      const st = $('.tpl-st', card);
      st.style.height = KX.stageH + 'px';
      KX.applyTheme(st, tp.theme);
      KX.homeBg($('.ed-bg', st), tp.bg);
      tp.widgets().forEach((w) => st.appendChild(KX.renderWidget(w, { mode: 'thumb', go() {} })));
      card.onclick = async () => {
        s.close();
        draft.home = { bg: KX.clone(tp.bg), widgets: tp.widgets() };
        draft.theme = KX.clone(tp.theme);
        draft.templateId = tp.id;
        draft.menuSet = withMenu ? tp.menuSet : null;
        KX.applyTheme(stage, draft.theme);
        selId = null; renderAll(); push();
        ui.toast('“' + tp.name + '” 템플릿을 적용했어요. 마음껏 고쳐 보세요!');
      };
      g.appendChild(card);
    };
    paintCards();
    const s = ui.sheet({ title: '템플릿 고르기', sub: '업종에 맞는 디자인을 고른 뒤, 그 위에서 자유롭게 수정할 수 있어요', mode: 'bottom', cls: 'tpl-sheet', body: el, onClose: () => KX.cleanupWidgets(el) });
  }

  /* =========================================================
     색상 테마 — 대표 5색 + 팔레트 + 직접 고르기 + 바탕 톤
     ========================================================= */
  function themeSheet() {
    const P = KX.DATA.palette;
    const el = h('<div class="th"><h4>대표 컬러 5</h4><div class="th-main"></div><h4>더 많은 색</h4><div class="th-more"></div><button class="kb soft block" data-a="custom" style="margin-top:.8em">' + KX.ic('palette') + '팔레트에서 직접 고르기</button><h4>위젯 색 <small class="muted">· 진한 타일도 포인트 색을 따라가요</small></h4><div class="th-wt"></div><h4>바탕 톤</h4><div class="th-tone"></div></div>');
    const paint = () => {
      $$('[data-hex]', el).forEach((b) => b.classList.toggle('on', b.dataset.hex.toUpperCase() === draft.theme.accent.toUpperCase()));
      $$('[data-tone]', el).forEach((b) => b.classList.toggle('on', b.dataset.tone === draft.theme.tone));
      // 위젯 색 미리보기는 지금 포인트 색으로 다시 칠해요
      $$('[data-wt]', el).forEach((b) => { const v = b.dataset.wt, c = KX.widgetTint(draft.theme.accent, v), tn = KX.DATA.tones[draft.theme.tone] || { dk1: '#0D1A44', dk2: '#070F2B' }; $('i', b).style.background = 'linear-gradient(160deg,' + (c ? c[0] : tn.dk1) + ',' + (c ? c[1] : tn.dk2) + ')'; b.classList.toggle('on', (draft.theme.wtint || 'deep') === v); });
    };
    const pick = (hex) => { draft.theme.accent = hex; KX.applyTheme(stage, draft.theme); renderAll(); paint(); pushLater(); };
    P.filter((p) => p.main).forEach((p) => { const b = h('<button data-hex="' + p.hex + '"><i style="background:' + p.hex + '"></i><b>' + p.name + '</b><small>' + p.for + '</small></button>'); b.onclick = () => pick(p.hex); $('.th-main', el).appendChild(b); });
    P.filter((p) => !p.main).forEach((p) => { const b = h('<button data-hex="' + p.hex + '" title="' + p.name + ' · ' + p.for + '"><i style="background:' + p.hex + '"></i><span>' + p.name + '</span></button>'); b.onclick = () => pick(p.hex); $('.th-more', el).appendChild(b); });
    [{ v: 'deep', l: '진하게 물들이기', rec: true }, { v: 'acc', l: '포인트색 그대로' }, { v: 'off', l: '물들이지 않기' }].forEach((o) => { const b = h('<button data-wt="' + o.v + '"><i></i><span>' + o.l + '</span>' + (o.rec ? '<em class="rec">추천</em>' : '') + '</button>'); b.onclick = () => { draft.theme.wtint = o.v; KX.applyTheme(stage, draft.theme); renderAll(); paint(); pushLater(); }; $('.th-wt', el).appendChild(b); });
    Object.keys(KX.DATA.tones).forEach((k) => { const tn = KX.DATA.tones[k]; const b = h('<button data-tone="' + k + '"><i style="background:' + tn.bg + '"><em style="background:' + tn.card + '"></em></i><span>' + tn.name + '</span></button>'); b.onclick = () => { draft.theme.tone = k; KX.applyTheme(stage, draft.theme); renderAll(); paint(); pushLater(); }; $('.th-tone', el).appendChild(b); });
    $('[data-a=custom]', el).onclick = async () => { const c = await ui.colorPick(draft.theme.accent, null, '포인트 색 직접 고르기'); if (c) pick(c); };
    paint();
    ui.sheet({ title: '색상 테마', sub: '포인트 색 하나만 고르면 버튼·강조·위젯 색이 모두 어울리게 바뀌어요', mode: 'side', cls: 'th-sheet', body: el });
  }

  /* ---------- 배경 ---------- */
  function bgSheet() {
    const ac = draft.theme.accent, m = KX.color.mix;
    const grads = [[m(ac, '#fff', 0.85), m(ac, '#fff', 0.6)], [m(ac, '#fff', 0.92), '#FFFFFF'], ['#FDFBF7', '#F1E9DF'], ['#F4F7FB', '#E3EAF5'], ['#F2F8F4', '#DCEDE2'], ['#FFF6EE', '#FFE2CC'], ['#1C1F26', '#2E3440'], [ac, m(ac, '#000', 0.3)]];
    const el = h('<div class="bgs"><button class="bgs-tone" data-a="tone"><i></i><span>기본 바탕 (테마 톤)</span></button><h4>그라데이션</h4><div class="bgs-g"></div><h4>단색 · 사진</h4><div class="row"><button class="kb soft" data-a="color">' + KX.ic('palette') + '단색 고르기</button><button class="kb soft" data-a="img">' + KX.ic('image') + '사진 배경</button></div><div class="bgs-dim hide"><span>사진 어둡게</span><input type="range" class="range" min="0" max="70"></div></div>');
    const apply = (bg) => { draft.home.bg = bg; KX.homeBg($('.ed-bg', root), bg); pushLater(); };
    $('[data-a=tone]', el).onclick = () => apply({ type: 'tone' });
    grads.forEach((g) => { const b = h('<button></button>'); b.style.background = 'linear-gradient(160deg,' + g[0] + ',' + g[1] + ')'; b.onclick = () => apply({ type: 'gradient', from: g[0], to: g[1], angle: 160 }); $('.bgs-g', el).appendChild(b); });
    $('[data-a=color]', el).onclick = async () => { const c = await ui.colorPick(draft.home.bg.value || '#FFFFFF', ['#FFFFFF', '#FAF7F2', '#F5F5F4', '#F3F5F9', '#F1F6F2', '#FBF3F2', '#15171C', ac], '배경 색'); if (c) apply({ type: 'color', value: c }); };
    const dim = $('.bgs-dim', el), rng = $('input', dim);
    const showDim = () => { dim.classList.toggle('hide', draft.home.bg.type !== 'image'); rng.value = Math.round((draft.home.bg.dim || 0) * 100); };
    $('[data-a=img]', el).onclick = async () => { const r = await E.pickSource(false); if (r[0]) { const src = await KX.banner.resolve(r[0]); apply({ type: 'image', value: src, dim: 0.1 }); showDim(); } };
    rng.oninput = () => { draft.home.bg.dim = rng.value / 100; KX.homeBg($('.ed-bg', root), draft.home.bg); pushLater(); };
    showDim();
    ui.sheet({ title: '배경', mode: 'side', cls: 'th-sheet', body: el });
  }
})();
