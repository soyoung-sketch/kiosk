/* =========================================================
   manage.js — 메뉴 관리 · 옵션 관리 · 매장 설정
   키오스크(관리자 모드)와 관리자 페이지(PC·휴대폰)가 같은 화면을 씁니다
   ========================================================= */
(function () {
  'use strict';
  const KX = window.KX, { $, $$, h, esc, won, ui } = KX;
  const BADGES = [{ v: 'best', l: '인기' }, { v: 'new', l: 'NEW' }, { v: 'spicy', l: '매운맛' }, { v: 'vegan', l: '비건' }];
  const MA = (KX.menuAdmin = {});
  const fill4 = async (obj) => { const r = await Promise.all(['en', 'ja', 'zh'].map((l) => KX.translate(obj.ko, l))); ['en', 'ja', 'zh'].forEach((l, i) => { if (r[i]) obj[l] = r[i]; }); return r.some(Boolean); };

  const M = () => KX.state.menu;
  const changed = async () => { await KX.save('menu'); };
  /* 분류 편집 */
  async function editCat(c, o) {
    o = typeof o === 'function' ? { onDone: o } : o || {};
    const paint = () => o.onDone && o.onDone();
    const name = await ui.ask({ title: c ? '분류 이름 바꾸기' : '새 분류', input: c ? c.name.ko : '', placeholder: '예) 사이드 메뉴', ok: '저장', icon: KX.ic('menu') });
    if (name === false) return;
    if (c && name === '') {
      if (M().items.some((i) => i.cat === c.id)) { ui.toast('메뉴가 들어 있는 분류는 지울 수 없어요', 'warn'); return; }
      M().categories = M().categories.filter((x) => x !== c); o.onCat && o.onCat((M().categories[0] || {}).id);
    } else if (c) { c.name = { ko: name }; fill4(c.name).then(() => changed('cat')); }
    else if (name) { const nc = { id: KX.uid('c'), name: { ko: name } }; M().categories.push(nc); o.onCat && o.onCat(nc.id); fill4(nc.name).then(() => changed('cat')); }
    await changed('cat'); paint();
  }

  /* 분류 지우기 — 안에 든 메뉴는 남은 첫 분류로 옮겨요 (키오스크 메뉴 편집 · 포스 공용) */
  async function delCat(c, onDone) {
    const m = M(), others = m.categories.filter((x) => x !== c);
    if (!others.length) { ui.toast('분류는 하나 이상 있어야 해요', 'warn'); return false; }
    const inside = m.items.filter((i) => i.cat === c.id);
    const ok = await ui.ask({ title: '“' + KX.tx(c.name) + '” 분류를 지울까요?', msg: inside.length ? '안에 있는 메뉴 ' + inside.length + '개는 “' + KX.tx(others[0].name) + '” 분류로 옮겨져요.' : '비어 있는 분류예요.', danger: true, ok: '지우기', cancel: '취소' });
    if (!ok) return false;
    inside.forEach((i) => (i.cat = others[0].id));
    m.categories = others;
    await changed('cat'); ui.toast('분류를 지웠어요'); if (onDone) onDone();
    return true;
  }

  /* 메뉴 편집 */
  function editItem(src, o) {
    o = o || {};
    const paint = () => o.onDone && o.onDone();
    const it = src ? KX.clone(src) : { id: KX.uid('m'), cat: o.cat || (M().categories[0] || {}).id, name: { ko: '' }, desc: { ko: '' }, price: 0, img: '', badges: [], groups: [], soldOut: false, hidden: false, kcal: 0, order: 999 };
    const el = h('<div class="mi"><div class="mi-ph"><div class="mi-img"></div><div class="row"><button class="kb ghost sm" data-a="up">' + KX.ic('image') + '사진 올리기</button><button class="kb ghost sm" data-a="pick">메뉴 사진에서</button><button class="kb ghost sm" data-a="find">' + KX.ic('search') + '무료 사진 찾기</button><button class="kb ghost sm ai-b" data-a="ai">' + KX.ic('spark') + 'AI로 예쁘게</button></div><small class="mi-cr muted"></small></div>' +
      '<div class="mi-f"><div class="mi-st"><span class="mi-sw"><span data-k="so"></span>품절</span><span class="mi-sw" title="메뉴판에서 잠시 숨겨요"><span data-k="hid"></span>숨기기</span></div><label class="fld"><span>메뉴 이름</span><input class="inp" data-k="name"></label>' +
      '<div class="row"><label class="fld grow"><span>가격 (원)</span><input class="inp tnum" data-k="price" inputmode="numeric"></label><label class="fld grow"><span>칼로리 (kcal)</span><input class="inp tnum" data-k="kcal" inputmode="numeric"></label></div>' +
      '<div class="fld"><span>분류</span><div data-k="cat"></div></div>' +
      '<label class="fld"><span>한 줄 설명</span><input class="inp" data-k="desc"></label>' +
      '<div class="fld"><span>외국어 이름 <button type="button" class="chip" data-a="tr" style="margin-left:.4em">' + KX.ic('spark') + '자동 번역</button></span><div class="mi-tr"></div></div>' +
      '<div class="fld"><span>표시</span><div class="mi-bd"></div></div>' +
      '<details class="mi-fold"><summary><b>매운 정도 · 알레르기</b><small class="mi-fsum"></small><i>' + KX.ic('down') + '</i></summary>' +
      '<div class="fld"><span>매운 정도</span><div class="mi-sp"></div></div>' +
      '<div class="fld"><span>알레르기 유발 식품 <small class="muted">· 들어간 것을 모두 눌러 주세요</small></span><div class="mi-al"></div></div>' +
      '<label class="fld"><span>알레르기 · 원산지 메모 <small class="muted">(선택)</small></span><input class="inp" data-k="anote" placeholder="예) 같은 시설에서 견과류를 다뤄요 · 쇠고기 국내산"></label></details>' +
      '<div class="fld"><span>옵션 그룹 연결</span><div class="mi-gr"></div></div>' +
      '</div></div>');
    const img = $('.mi-img', el);
    let lastImg = it.img;
    const paintImg = () => { if (it.img !== lastImg) { delete it.cut; if (lastImg !== undefined && it.imgs) delete it.imgs; /* 사진을 직접 바꾸면 HOT/ICE 사진 바꾸기는 꺼요 */ lastImg = it.img; } img.innerHTML = KX.thumb(it); $('.mi-cr', el).textContent = it.imgCredit ? '사진: ' + it.imgCredit : ''; $('[data-a=ai]', el).disabled = !it.img || it.img.indexOf('emoji:') === 0; };
    paintImg();
    $('[data-a=up]', el).onclick = async () => { const s = await ui.pickImage(900); if (s) { it.img = s; delete it.imgCredit; paintImg(); } };
    // AI로 예쁘게 — 누끼 + 깔끔한 배경
    $('[data-a=ai]', el).onclick = async () => { if (!it.img || it.img.indexOf('emoji:') === 0) return; const r = await KX.editor.aiStudio(it.img); if (r) { it.img = r; paintImg(); ui.toast('AI로 다듬은 사진을 넣었어요'); } };
    // 무료 사진 찾기 — 메뉴 이름으로 바로 찾아요
    $('[data-a=find]', el).onclick = async () => { const r = await KX.editor.searchPhoto((it.name && it.name.ko) || ''); if (r) { it.img = r.src; it.imgCredit = r.credit; paintImg(); } };
    $('[data-a=pick]', el).onclick = async () => { const r = await KX.editor.pickSource(false); if (r[0]) { it.img = await KX.banner.resolve(r[0]); paintImg(); } };
    const bind = (k, get, set) => { const i = $('[data-k=' + k + ']', el); i.value = get(); i.oninput = () => set(i.value); };
    bind('name', () => it.name.ko || '', (v) => (it.name.ko = v));
    bind('price', () => it.price || '', (v) => (it.price = Number(v.replace(/[^\d]/g, '')) || 0));
    bind('kcal', () => it.kcal || '', (v) => (it.kcal = Number(v.replace(/[^\d]/g, '')) || 0));
    bind('desc', () => (it.desc && it.desc.ko) || '', (v) => (it.desc = Object.assign(it.desc || {}, { ko: v })));
    $('[data-k=cat]', el).appendChild(ui.ddBtn(M().categories.map((c) => ({ v: c.id, l: c.name.ko })), it.cat, (v) => (it.cat = v)));
    const tr = $('.mi-tr', el);
    const paintTr = () => { tr.innerHTML = ''; ['en', 'ja', 'zh'].forEach((l) => { const r = h('<label class="lt-row"><b>' + l.toUpperCase() + '</b><input class="inp"></label>'); const i = $('input', r); i.value = it.name[l] || ''; i.placeholder = '비우면 한국어로 보여요'; i.oninput = () => (it.name[l] = i.value); tr.appendChild(r); }); };
    paintTr();
    $('[data-a=tr]', el).onclick = async (e) => { e.preventDefault(); if (!it.name.ko) return ui.toast('메뉴 이름을 먼저 써 주세요', 'warn'); const ok = await fill4(it.name); if (it.desc && it.desc.ko) await fill4(it.desc); paintTr(); ui.toast(ok ? '번역했어요' : '번역 서버에 연결하지 못했어요', ok ? '' : 'err'); };
    const bd = $('.mi-bd', el);
    BADGES.forEach((b) => { const c = h('<button type="button" class="chip">' + b.l + '</button>'); c.classList.toggle('on', it.badges.indexOf(b.v) > -1); c.onclick = () => { const i = it.badges.indexOf(b.v); if (i > -1) it.badges.splice(i, 1); else it.badges.push(b.v); c.classList.toggle('on'); }; bd.appendChild(c); });
    // 매운 정도 (0 안 매움 ~ 3 아주 매움)
    $('.mi-sp', el).appendChild(ui.seg([{ v: 0, l: '안 매워요' }, { v: 1, l: '🌶 조금' }, { v: 2, l: '🌶🌶 매워요' }, { v: 3, l: '🌶🌶🌶 아주' }], it.spicy || 0, (v) => (it.spicy = v)));
    // 알레르기 — 눌러서 켜고 끄기
    it.allergens = (it.allergens || []).slice();
    const al = $('.mi-al', el);
    KX.ALLERGENS.forEach((a) => { const c = h('<button type="button" class="chip"></button>'); c.textContent = a.l.ko; c.classList.toggle('on', it.allergens.indexOf(a.v) > -1); c.onclick = () => { const i = it.allergens.indexOf(a.v); if (i > -1) it.allergens.splice(i, 1); else it.allergens.push(a.v); c.classList.toggle('on'); }; al.appendChild(c); });
    const fsum = () => { const sp = ['', '🌶 조금', '🌶🌶 매워요', '🌶🌶🌶 아주'][it.spicy || 0]; const n = it.allergens.length; $('.mi-fsum', el).textContent = [sp || '안 매워요', n ? '알레르기 ' + n + '개' : '알레르기 없음'].join(' · '); };
    fsum(); el.addEventListener('click', () => setTimeout(fsum, 0));
    bind('anote', () => (it.anote && it.anote.ko) || '', (v) => (it.anote = { ko: v }));
    const gr = $('.mi-gr', el);
    if (!M().groups.length) gr.innerHTML = '<small class="muted">옵션 탭에서 그룹을 먼저 만들어 주세요</small>';
    M().groups.forEach((g) => { const c = h('<button type="button" class="chip"></button>'); c.textContent = g.name.ko + (g.required ? ' (필수)' : ''); c.classList.toggle('on', it.groups.indexOf(g.id) > -1); c.onclick = () => { const i = it.groups.indexOf(g.id); if (i > -1) it.groups.splice(i, 1); else it.groups.push(g.id); c.classList.toggle('on'); }; gr.appendChild(c); });
    $('[data-k=so]', el).appendChild(ui.sw(it.soldOut, (v) => (it.soldOut = v)));
    $('[data-k=hid]', el).appendChild(ui.sw(it.hidden, (v) => (it.hidden = v)));
    const s = ui.sheet({ title: src ? '메뉴 수정' : '새 메뉴', mode: 'center', cls: 'mi-sheet', body: el, foot: (src ? '<button class="kb danger" data-a="del">' + KX.ic('trash') + '삭제</button>' : '') + '<button class="kb ghost" data-a="no">취소</button><button class="kb pri" data-a="ok">저장</button>' });
    $('[data-a=no]', s.foot).onclick = () => s.close();
    if (src) $('[data-a=del]', s.foot).onclick = async () => { if (!(await ui.ask({ title: '메뉴를 지울까요?', msg: '“' + src.name.ko + '”을(를) 메뉴판에서 완전히 지워요.', danger: true, ok: '지우기', char: 'c08_surprise' }))) return; M().items = M().items.filter((x) => x.id !== src.id); await changed('item'); s.close(); paint(); ui.toast('지웠어요'); };
    $('[data-a=ok]', s.foot).onclick = async () => {
      if (!it.name.ko.trim()) { ui.shake($('[data-k=name]', el)); return ui.toast('메뉴 이름을 써 주세요', 'warn'); }
      if (!it.price) { ui.shake($('[data-k=price]', el)); return ui.toast('가격을 써 주세요', 'warn'); }
      const needTr = !it.name.en || !!(src && src.name.ko !== it.name.ko); // 한국어 이름을 바꾸면 외국어 이름도 다시 번역
      if (src) Object.assign(src, it); else M().items.push(it);
      await changed('item'); s.close(); paint(); ui.toast('저장했어요');
      if (needTr) fill4((src || it).name).then(() => changed('item'));
    };
  }

  /* 옵션 그룹 편집 */
  function editGroup(src, o) {
    o = o || {};
    const paint = () => o.onDone && o.onDone();
    const g = src ? KX.clone(src) : { id: KX.uid('og'), name: { ko: '' }, required: false, min: 0, max: 1, options: [{ id: KX.uid('o'), name: { ko: '' }, price: 0 }] };
    const el = h('<div class="og-ed"><label class="fld"><span>그룹 이름</span><input class="inp" data-k="name" placeholder="예) 맵기, 사이즈, 토핑 추가"></label>' +
      '<div class="ps-row"><div><b>꼭 골라야 해요 (필수)</b><small>고르지 않으면 담기 버튼이 흔들려요</small></div><span data-k="req"></span></div>' +
      '<div class="fld"><span>최대 몇 개까지 고를 수 있나요?</span><div data-k="max"></div></div>' +
      '<div class="fld"><span>선택지</span><div class="og-opts"></div><button type="button" class="kb soft sm" data-a="addo" style="margin-top:.5em">' + KX.ic('plus') + '선택지 추가</button></div></div>');
    const nm = $('[data-k=name]', el); nm.value = g.name.ko; nm.oninput = () => (g.name.ko = nm.value);
    $('[data-k=req]', el).appendChild(ui.sw(g.required, (v) => { g.required = v; g.min = v ? 1 : 0; }));
    $('[data-k=max]', el).appendChild(ui.seg([1, 2, 3, 4, 5].map((n) => ({ v: n, l: n === 1 ? '1개 (하나만)' : n + '개' })), g.max, (v) => (g.max = v)));
    const box = $('.og-opts', el);
    const paintO = () => {
      box.innerHTML = '';
      g.options.forEach((o, i) => {
        const r = h('<div class="og-o"><input class="inp" placeholder="이름"><input class="inp tnum pr" placeholder="추가 금액" inputmode="numeric"><span class="so"></span><button type="button" class="ib">' + KX.ic('trash') + '</button></div>');
        const [a, b] = $$('input', r); a.value = o.name.ko || ''; b.value = o.price || '';
        a.oninput = () => (o.name = { ko: a.value }); b.oninput = () => (o.price = Number(b.value.replace(/[^\d]/g, '')) || 0);
        $('.so', r).appendChild(h('<small>품절</small>')); $('.so', r).appendChild(ui.sw(!!o.soldOut, (v) => (o.soldOut = v)));
        $('.ib', r).onclick = () => { if (g.options.length < 2) return ui.shake(r); g.options.splice(i, 1); paintO(); };
        box.appendChild(r);
      });
    };
    paintO();
    $('[data-a=addo]', el).onclick = () => { g.options.push({ id: KX.uid('o'), name: { ko: '' }, price: 0 }); paintO(); $$('.og-o input', box).slice(-2)[0].focus(); };
    const s = ui.sheet({ title: src ? '옵션 그룹 수정' : '새 옵션 그룹', mode: 'center', cls: 'mi-sheet', body: el, foot: (src ? '<button class="kb danger" data-a="del">' + KX.ic('trash') + '삭제</button>' : '') + '<button class="kb ghost" data-a="no">취소</button><button class="kb pri" data-a="ok">저장</button>' });
    $('[data-a=no]', s.foot).onclick = () => s.close();
    if (src) $('[data-a=del]', s.foot).onclick = async () => { if (!(await ui.ask({ title: '옵션 그룹을 지울까요?', msg: '연결된 메뉴에서도 빠져요.', danger: true, ok: '지우기' }))) return; M().groups = M().groups.filter((x) => x.id !== src.id); M().items.forEach((i) => (i.groups = i.groups.filter((x) => x !== src.id))); await changed('group'); s.close(); paint(); };
    $('[data-a=ok]', s.foot).onclick = async () => {
      if (!g.name.ko.trim()) { ui.shake(nm); return ui.toast('그룹 이름을 써 주세요', 'warn'); }
      g.options = g.options.filter((o) => (o.name.ko || '').trim());
      if (!g.options.length) return ui.toast('선택지를 하나 이상 넣어 주세요', 'warn');
      if (src) Object.assign(src, g); else M().groups.push(g);
      await changed('group'); s.close(); paint(); ui.toast('저장했어요');
      const tgt = src || g; fill4(tgt.name).then(async () => { for (const o of tgt.options) if (!o.name.en) await fill4(o.name); changed('group'); });
    };
  }
  MA.editItem = editItem; MA.editCat = editCat; MA.delCat = delCat; MA.editGroup = editGroup;

  /* ---------- 사진 테마 — 모든 메뉴 사진을 한 번에 테마 배경 위로 ----------
     메뉴마다 누끼(투명 PNG, it.cut)를 한 번 따 두고, 테마는 보여 줄 때 겹쳐요 → 끄면 바로 원래 사진 */
  let cutRun = null; // 누끼 따는 중이면 { done, total, stop }
  MA.photoTheme = function (onChange) {
    const m = M();
    const photoItems = () => m.items.filter((i) => i.img && i.img.indexOf('emoji:') !== 0);
    const el = h('<div class="pth"><p class="pth-tip">테마를 고르면 <b>모든 메뉴 사진</b>이 그 배경 위에 올라가요. 크리스마스 · 명절처럼 행사 때만 켜고, 끝나면 <b>원래 사진</b>을 누르세요.</p>' +
      '<div class="pth-st"><div><b class="pth-n"></b><small class="pth-s"></small><i class="pth-bar"><em></em></i></div><button type="button" class="kb soft sm" data-a="run">' + KX.ic('spark') + '<span>누끼 모두 따기</span></button></div>' +
      '<div class="pth-g"></div></div>');
    const g = $('.pth-g', el);
    const sample = () => (photoItems().find((i) => i.cut) || {}).cut || '';
    const card = (v, l, rec) => {
      const b = h('<button type="button" class="pth-c" data-v="' + v + '"><i></i><span></span>' + (rec ? '<em class="rec">추천</em>' : '') + '</button>');
      $('span', b).textContent = l;
      b.onclick = () => pick(v);
      g.appendChild(b); return b;
    };
    const paintCards = () => {
      const cut = sample(), first = (photoItems()[0] || {}).img || '';
      $$('.pth-c', g).forEach((b) => {
        const v = b.dataset.v, i = $('i', b);
        if (!v) i.style.backgroundImage = first ? 'url("' + first + '")' : '';
        else i.style.backgroundImage = (cut ? 'url("' + cut + '"),' : '') + 'url("' + KX.themeBg(v) + '")';
        i.classList.toggle('th', !!(v && cut));
        b.classList.toggle('on', (m.photoTheme || '') === v);
      });
    };
    g.appendChild(h('<div class="pth-gl">끄기</div>')); card('', '원래 사진');
    let pg = null;
    KX.PHOTO_THEMES.forEach((t) => { if (t.g !== pg) { g.appendChild(h('<div class="pth-gl">' + (t.g === 'table' ? '테이블' : '시즌 · 이벤트') + '</div>')); pg = t.g; } card(t.v, t.l, t.rec); });
    const paintSt = () => {
      const all = photoItems(), ok = all.filter((i) => i.cut).length;
      $('.pth-n', el).textContent = '누끼 준비 ' + ok + ' / ' + all.length + '개 메뉴';
      $('.pth-s', el).textContent = cutRun ? '누끼 따는 중이에요… 창을 닫아도 계속해요' : ok < all.length ? '누끼가 없는 메뉴는 테마 없이 원래 사진으로 보여요' : '모든 메뉴가 준비됐어요';
      $('.pth-bar em', el).style.width = (all.length ? Math.round(ok / all.length * 100) : 0) + '%';
      const rb = $('[data-a=run]', el); rb.disabled = !cutRun && ok >= all.length; $('span', rb).textContent = cutRun ? '멈추기' : '누끼 모두 따기';
    };
    // 누끼 없는 메뉴를 차례로 — 같은 사진은 한 번만
    const run = async () => {
      if (cutRun) { cutRun.stop = true; return; }
      const todo = photoItems().filter((i) => !i.cut);
      if (!todo.length) return;
      cutRun = { stop: false }; paintSt();
      const memo = {}; let fail = 0;
      photoItems().forEach((i) => { if (i.cut) memo[i.img] = i.cut; });
      for (const it of todo) {
        if (cutRun.stop) break;
        try { it.cut = memo[it.img] || (memo[it.img] = await KX.editor.makeCut(it.img)); await KX.save('menu'); onChange && onChange('photo'); }
        catch (e) { fail++; console.warn('[누끼]', it.name.ko, e); }
        if (el.isConnected) { paintSt(); paintCards(); }
      }
      cutRun = null;
      if (el.isConnected) paintSt();
      ui.toast(fail ? fail + '개 메뉴는 누끼를 못 땄어요 (사진을 다시 넣어 보세요)' : '누끼를 모두 땄어요', fail ? 'warn' : '');
    };
    $('[data-a=run]', el).onclick = run;
    const pick = async (v) => {
      if (v) m.photoTheme = v; else delete m.photoTheme;
      await KX.save('menu'); onChange && onChange('photo'); paintCards();
      ui.toast(v ? '모든 메뉴에 「' + KX.PHOTO_THEMES.find((t) => t.v === v).l + '」 테마를 켰어요' : '원래 사진으로 돌아갔어요');
      if (v && !cutRun && photoItems().some((i) => !i.cut)) run();
    };
    paintCards(); paintSt();
    const s2 = ui.sheet({ title: '사진 테마', sub: '모든 메뉴 사진을 한 번에 바꿔요', mode: 'center', cls: 'pth-sheet', body: el, foot: '<button class="kb pri" data-a="ok">닫기</button>' });
    $('[data-a=ok]', s2.foot).onclick = () => s2.close();
  };

  /* ---------- 메뉴 관리 화면 붙이기 ---------- */
  MA.mount = function (box, onChange) {
    let tab = 'items', cat = (M().categories[0] || {}).id, q = '';
    const changed = async (what) => { await KX.save('menu'); onChange && onChange(what); };
    box.innerHTML = '<div class="ma"><div class="ma-top"><div class="seg ma-tabs"><button data-t="items" class="on">메뉴</button><button data-t="groups">옵션</button></div><input class="inp ma-q" placeholder="메뉴 이름 검색"><button class="kb soft sm" data-a="theme">' + KX.ic('image') + '사진 테마</button><button class="kb pri sm" data-a="add">' + KX.ic('plus') + '메뉴 추가</button></div><div class="ma-body"></div></div>';
    const body = $('.ma-body', box);
    $$('.ma-tabs button', box).forEach((b) => (b.onclick = () => { tab = b.dataset.t; $$('.ma-tabs button', box).forEach((x) => x.classList.toggle('on', x === b)); $('[data-a=add]', box).innerHTML = KX.ic('plus') + (tab === 'items' ? '메뉴 추가' : '옵션 그룹 추가'); $('.ma-q', box).classList.toggle('hide', tab !== 'items'); paint(); }));
    $('.ma-q', box).oninput = (e) => { q = e.target.value.trim(); paint(); };
    const O = () => ({ cat, onDone: () => { paint(); onChange && onChange('item'); }, onCat: (id) => (cat = id) });
    $('[data-a=add]', box).onclick = () => (tab === 'items' ? editItem(null, O()) : editGroup(null, O()));
    $('[data-a=theme]', box).onclick = () => MA.photoTheme((what) => { if (tab === 'items') paint(); onChange && onChange(what); });

    function paint() { tab === 'items' ? paintItems() : paintGroups(); }
    function paintItems() {
      const m = M();
      body.innerHTML = '<div class="ma-cats"></div><div class="ma-list"></div>';
      const cats = $('.ma-cats', body);
      m.categories.forEach((c, i) => {
        const n = m.items.filter((x) => x.cat === c.id).length;
        const b = h('<button class="ma-cat' + (c.id === cat && !q ? ' on' : '') + '"><span></span><em class="tnum">' + n + '</em></button>');
        $('span', b).textContent = KX.tx(c.name);
        b.onclick = () => { if (cat === c.id && !q) return editCat(c, O()); cat = c.id; q = ''; $('.ma-q', box).value = ''; paintItems(); };
        cats.appendChild(b);
      });
      const ac = h('<button class="ma-cat add">' + KX.ic('plus') + '<span>분류 추가</span></button>');
      ac.onclick = () => editCat(null, O());
      cats.appendChild(ac);
      const tip = h('<p class="ma-tip">선택된 분류를 한 번 더 누르면 이름을 바꾸거나 지울 수 있어요</p>'); cats.appendChild(tip);
      const list = $('.ma-list', body);
      const items = m.items.filter((x) => (q ? (x.name.ko || '').indexOf(q) > -1 : x.cat === cat)).sort((a, b) => (a.order || 0) - (b.order || 0));
      if (!items.length) list.innerHTML = '<div class="ma-empty"><img src="' + KX.char('c14_search') + '" alt=""><p>' + (q ? '찾는 메뉴가 없어요' : '이 분류에 메뉴가 없어요') + '</p></div>';
      items.forEach((it, i) => {
        const r = h('<div class="ma-row' + (it.soldOut ? ' so' : '') + (it.hidden ? ' hid' : '') + '">' + KX.thumb(it) + '<div class="ma-tx"><b></b><small class="tnum">' + won(it.price) + '원' + (it.groups.length ? ' · 옵션 ' + it.groups.length : '') + '</small></div>' +
          '<div class="ma-so"><small>품절</small></div><div class="ma-ord"><button class="ib" data-a="up">' + KX.ic('up') + '</button><button class="ib" data-a="dn">' + KX.ic('down') + '</button></div><button class="ib" data-a="ed">' + KX.ic('edit') + '</button></div>');
        $('b', r).textContent = it.name.ko + (it.hidden ? ' (숨김)' : '');
        $('.ma-so', r).appendChild(ui.sw(it.soldOut, async (v) => { it.soldOut = v; r.classList.toggle('so', v); await changed('soldout'); ui.toast(v ? it.name.ko + ' 품절 처리' : it.name.ko + ' 판매 재개'); }));
        const move = async (d) => { const arr = items; const j = i + d; if (j < 0 || j >= arr.length) return; arr.forEach((x, k) => (x.order = k)); const tmp = arr[i].order; arr[i].order = arr[j].order; arr[j].order = tmp; await changed('order'); paintItems(); };
        $('[data-a=up]', r).onclick = () => move(-1); $('[data-a=dn]', r).onclick = () => move(1);
        $('[data-a=ed]', r).onclick = () => editItem(it, O());
        $('.ma-tx', r).onclick = () => editItem(it, O());
        list.appendChild(r);
      });
    }
    function paintGroups() {
      const m = M();
      body.innerHTML = '<div class="ma-groups"></div>';
      const g = $('.ma-groups', body);
      if (!m.groups.length) g.innerHTML = '<div class="ma-empty"><img src="' + KX.char('c15_idea') + '" alt=""><p>옵션 그룹을 만들면 여러 메뉴에 같이 쓸 수 있어요<br>예) 맵기, 사이즈, 토핑 추가</p></div>';
      m.groups.forEach((gr) => {
        const used = m.items.filter((i) => i.groups.indexOf(gr.id) > -1).length;
        const r = h('<button class="ma-grp"><div><b></b><small></small></div><em class="' + (gr.required ? 'req' : '') + '">' + (gr.required ? '필수' : '선택') + '</em>' + KX.ic('next') + '</button>');
        $('b', r).textContent = gr.name.ko;
        $('small', r).textContent = gr.options.map((o) => o.name.ko + (o.price ? ' +' + won(o.price) : '')).join(' · ') + ' — 메뉴 ' + used + '개에 사용';
        r.onclick = () => editGroup(gr, O());
        g.appendChild(r);
      });
    }

    if (MA._tab === 'groups') $('.ma-tabs [data-t=groups]', box).click(); else paint();
    return { refresh: paint };
  };
  MA.openSheet = function (onDone, tab) {
    MA._tab = tab;
    const box = h('<div class="ma-wrap"></div>');
    ui.sheet({ title: '메뉴 관리', sub: '사진·가격·옵션·품절을 바로 바꿔요. 저장하면 즉시 반영돼요', mode: 'bottom', cls: 'ma-sheet', body: box, onClose: () => onDone && onDone() });
    MA.mount(box, () => onDone && onDone());
    MA._tab = null;
  };

  /* =========================================================
     매장 설정
     ========================================================= */
  const SS = (KX.storeSettings = {});
  const CITIES = [['서울', 37.5665, 126.978], ['부산', 35.1796, 129.0756], ['대구', 35.8714, 128.6014], ['인천', 37.4563, 126.7052], ['광주', 35.1595, 126.8526], ['대전', 36.3504, 127.3845], ['울산', 35.5384, 129.3114], ['수원', 37.2636, 127.0286], ['강릉', 37.7519, 128.8761], ['제주', 33.4996, 126.5312]];
  SS.mount = function (box, onChange) {
    const st = KX.state.store;
    const save = KX.debounce(async () => { await KX.save('store'); onChange && onChange(); }, 300);
    box.innerHTML = '<div class="ss">' +
      '<section><h4>매장 정보</h4><div class="ss-logo"><div class="lg"></div><div><button type="button" class="kb ghost sm" data-a="logo">' + KX.ic('image') + '로고 올리기</button><button type="button" class="kb ghost sm" data-a="nologo">지우기</button></div></div>' +
      '<div class="ss-g"><label class="fld"><span>매장 이름</span><input class="inp" data-k="name"></label><label class="fld"><span>전화</span><input class="inp" data-k="tel"></label><label class="fld"><span>대표자</span><input class="inp" data-k="owner"></label><label class="fld"><span>사업자등록번호</span><input class="inp" data-k="bizNo"></label></div><label class="fld"><span>주소</span><input class="inp" data-k="address"></label>' +
      '<div class="ss-g"><label class="fld"><span>여는 시간</span><input class="inp tnum" data-h="open" placeholder="10:00"></label><label class="fld"><span>닫는 시간</span><input class="inp tnum" data-h="close" placeholder="22:00"></label></div></section>' +
      '<section><h4>주문 방식</h4><div class="ps-row"><div><b>매장 이용</b></div><span data-o="dine"></span></div><div class="ps-row"><div><b>포장</b></div><span data-o="take"></span></div><div class="fld"><span>고객 화면 언어</span><div class="ss-langs"></div></div>' +
      '<div class="fld"><span>아무것도 안 누르면 처음 화면으로</span><div data-k="idle"></div></div><div class="ps-row"><div><b>음성 안내</b><small>메뉴를 누르면 이름과 가격을 읽어 줘요</small></div><span data-k="voice"></span></div></section>' +
      '<section><h4>배경 날씨</h4><div class="ps-row"><div><b>화면에 날씨 표시</b><small>켜면 지금 날씨(비·눈·구름·햇살)가 첫 화면 배경에 투명하게 은은히 비쳐요</small></div><span data-k="won"></span></div><div class="ss-g wsub"><div class="fld"><span>지역</span><div data-k="city"></div></div><div class="fld"><span>&nbsp;</span><button type="button" class="kb ghost" data-a="geo" style="width:100%">' + KX.ic('globe') + '지금 위치로</button></div></div>' +
      '<div class="fld wsub"><span>날씨 정하기</span><div data-k="wauto"></div><p class="wx-now muted"></p></div><div class="fld wsub wx-pick"><span>보여줄 날씨 (직접 고르기)</span><div data-k="wmode"></div></div></section>' +
      '<section><h4>직원 호출 알림</h4><p class="muted ss-p">손님이 직원을 부르거나 "말로 주문하기"에서 직원에게 전할 말을 하면 알려 줘요.</p>' +
      '<div class="ps-row"><div><b>알림 소리</b><small>관리자 화면에서 딩동 소리가 세 번 나요</small></div><span data-al="sound"></span></div>' +
      '<div class="ps-row"><div><b>알림창 띄우기</b><small>관리자 화면 가운데에 손님 말과 함께 떠요</small></div><span data-al="popup"></span></div>' +
      '<div class="ps-row"><div><b>브라우저 알림</b><small>다른 창을 보고 있어도 화면 구석에 떠요</small></div><span data-al="desk"></span></div><button type="button" class="kb ghost sm" data-a="notiPerm">' + KX.ic('bell') + '브라우저 알림 허용하기</button>' +
      '<div class="ps-row"><div><b>휴대폰 문자로도 받기</b><small>[API] 문자 보내기 서비스 주소를 넣어야 실제로 가요</small></div><span data-al="phoneOn"></span></div>' +
      '<div class="ss-g al-ph"><label class="fld"><span>받을 휴대폰 번호</span><input class="inp tnum" data-alk="phone" inputmode="tel" placeholder="010-0000-0000"></label><label class="fld"><span>문자 보내기 서비스 주소 (업체·매장 서버)</span><input class="inp" data-alk="hook" placeholder="https://…"></label></div>' +
      '<button type="button" class="kb ghost sm al-ph" data-a="alTest">' + KX.ic('send') + '시험 알림 보내기</button></section>' +
      '<section><h4>관리자 계정</h4><div class="ss-g"><label class="fld"><span>아이디</span><input class="inp" data-k="adminId"></label><label class="fld"><span>비밀번호</span><input class="inp" data-k="adminPw" type="password"></label></div><label class="fld"><span>세무 담당자 이메일 (리젠이가 자료를 보낼 곳)</span><input class="inp" data-k="taxEmail" placeholder="tax@example.com"></label></section>' +
      '<section><h4>데이터</h4><button type="button" class="kb danger" data-a="reset">' + KX.ic('trash') + '처음 상태로 되돌리기</button></section></div>';
    const lg = $('.lg', box);
    const paintLogo = () => { lg.innerHTML = st.logo ? '<img src="' + KX.logoSrc(st.logo, 'mark') + '" alt="">' : '<span>' + esc(st.name.charAt(0)) + '</span>'; };
    paintLogo();
    $('[data-a=logo]', box).onclick = async () => { const s = await ui.pickLogo(); if (s) { st.logo = s; delete st.logoBak; paintLogo(); save(); } };
    $('[data-a=nologo]', box).onclick = () => { st.logo = ''; paintLogo(); save(); };
    ['name', 'tel', 'owner', 'bizNo', 'address', 'adminId', 'adminPw', 'taxEmail'].forEach((k) => { const i = $('[data-k=' + k + ']', box); i.value = st[k] || ''; i.oninput = () => { if ((k === 'adminId' || k === 'adminPw') && !i.value) return; st[k] = i.value; save(); }; });
    $$('[data-h]', box).forEach((i) => { i.value = st.hours[i.dataset.h]; i.oninput = () => { if (/^\d{1,2}:\d{2}$/.test(i.value)) { st.hours[i.dataset.h] = i.value.padStart(5, '0'); save(); } }; });
    $$('[data-o]', box).forEach((s) => s.appendChild(ui.sw(st.orderTypes[s.dataset.o], (v) => { st.orderTypes[s.dataset.o] = v; if (!st.orderTypes.dine && !st.orderTypes.take) { st.orderTypes.dine = true; ui.toast('하나는 켜 두어야 해요', 'warn'); } save(); })));
    const lb = $('.ss-langs', box);
    KX.LANGS.forEach((l) => { const c = h('<button type="button" class="chip">' + l.label + '</button>'); c.classList.toggle('on', st.langs.indexOf(l.code) > -1); c.onclick = () => { if (l.code === 'ko') return ui.toast('한국어는 항상 켜져 있어요'); const i = st.langs.indexOf(l.code); if (i > -1) st.langs.splice(i, 1); else st.langs.push(l.code); c.classList.toggle('on'); save(); }; lb.appendChild(c); });
    $('[data-k=idle]', box).appendChild(ui.seg([{ v: 45, l: '45초' }, { v: 60, l: '1분' }, { v: 90, l: '1분 30초' }, { v: 180, l: '3분' }], st.idleSec, (v) => { st.idleSec = v; save(); }));
    // 직원 호출 알림
    const al = (st.alert = st.alert || { sound: true, popup: true, desk: true, phoneOn: false, phone: '', hook: '' });
    const alSub = () => $$('.al-ph', box).forEach((n) => n.classList.toggle('off', !al.phoneOn));
    $$('[data-al]', box).forEach((sp) => { const k = sp.dataset.al; sp.appendChild(ui.sw(k === 'phoneOn' ? !!al[k] : al[k] !== false, (v) => { al[k] = v; alSub(); save(); })); });
    $$('[data-alk]', box).forEach((i) => { i.value = al[i.dataset.alk] || ''; i.oninput = () => { al[i.dataset.alk] = i.value.trim(); save(); }; });
    alSub();
    $('[data-a=notiPerm]', box).onclick = async () => {
      if (!('Notification' in window)) return ui.toast('이 브라우저는 알림을 못 띄워요', 'err');
      const p = await Notification.requestPermission();
      ui.toast(p === 'granted' ? '브라우저 알림을 켰어요' : '브라우저에서 알림을 막았어요 · 주소창 왼쪽 자물쇠에서 허용해 주세요', p === 'granted' ? '' : 'warn');
    };
    $('[data-a=alTest]', box).onclick = async () => {
      if (!al.phone) return ui.toast('받을 휴대폰 번호를 넣어 주세요', 'warn');
      if (!al.hook) return ui.toast('문자 보내기 서비스 주소가 없어서 보낼 수 없어요 [API]', 'warn');
      const ok = await KX.alertPhone({ ts: Date.now(), msg: '시험 알림이에요' });
      ui.toast(ok ? '시험 문자를 보냈어요' : '보내지 못했어요 · 서비스 주소를 확인해 주세요', ok ? '' : 'err');
    };
    $('[data-k=voice]', box).appendChild(ui.sw(st.voice, (v) => { st.voice = v; save(); }));
    const cityBtn = ui.ddBtn(CITIES.map((c) => ({ v: c[0], l: c[0] })).concat(CITIES.some((c) => c[0] === st.city) ? [] : [{ v: st.city, l: st.city }]), st.city, (v) => { const c = CITIES.find((x) => x[0] === v); if (c) { st.city = c[0]; st.lat = c[1]; st.lon = c[2]; KX.weather.reset(); save(); paintWx(); } });
    $('[data-k=city]', box).appendChild(cityBtn);
    $('[data-a=geo]', box).onclick = () => {
      if (!navigator.geolocation) return ui.toast('이 기기는 위치를 알 수 없어요', 'err');
      navigator.geolocation.getCurrentPosition((p) => { st.lat = Math.round(p.coords.latitude * 1e4) / 1e4; st.lon = Math.round(p.coords.longitude * 1e4) / 1e4; st.city = '현재 위치'; cityBtn.firstChild.textContent = '현재 위치'; KX.weather.reset(); save(); paintWx(); ui.toast('지금 위치의 날씨를 보여줄게요'); }, () => ui.toast('위치 권한이 필요해요', 'warn'));
    };
    const wsub = () => $$('.wsub', box).forEach((n) => n.classList.toggle('off', st.weatherMode === 'off'));
    $('[data-k=won]', box).appendChild(ui.sw(st.weatherMode !== 'off', (v) => { st.weatherMode = v ? (st.weatherPick || 'auto') : 'off'; KX.weather.reset(); wsub(); save(); }));
    // 날씨 정하기: 자동(지역의 실제 날씨를 15분마다 가져와요) / 직접 고르기
    const pick0 = st.weatherMode === 'off' ? st.weatherPick || 'auto' : st.weatherMode;
    let manual = pick0 !== 'auto' ? pick0 : 'clear';
    const setW = (v) => { st.weatherPick = v; if (st.weatherMode !== 'off') st.weatherMode = v; KX.weather.reset(); paintWx(); save(); };
    // 지금 가져온 날씨를 보여줘요 — [API] Open-Meteo (무료 · 키 없음)
    const paintWx = async () => {
      const auto = (st.weatherMode === 'off' ? st.weatherPick || 'auto' : st.weatherMode) === 'auto';
      $('.wx-pick', box).style.display = auto ? 'none' : '';
      const nw = $('.wx-now', box); if (!auto) { nw.textContent = '고른 날씨가 계속 보여요'; return; }
      nw.textContent = '날씨를 가져오는 중…';
      const w = await KX.weather.get();
      nw.textContent = w.offline ? '지금 날씨를 가져오지 못했어요 · 인터넷 연결을 확인해 주세요' : '지금 ' + (st.city || '') + ' · ' + KX.weather.label(w.kind) + (w.temp != null ? ' ' + w.temp + '°' : '') + ' · 15분마다 자동으로 바뀌어요';
    };
    $('[data-k=wauto]', box).appendChild(ui.seg([{ v: 'auto', l: '자동 (실제 날씨)' }, { v: 'man', l: '직접 고르기' }], pick0 === 'auto' ? 'auto' : 'man', (v) => setW(v === 'auto' ? 'auto' : manual)));
    $('[data-k=wmode]', box).appendChild(ui.seg([{ v: 'clear', l: '☀️ 맑음' }, { v: 'cloud', l: '☁️ 구름' }, { v: 'rain', l: '🌧 비' }, { v: 'snow', l: '❄️ 눈' }, { v: 'fog', l: '🌫 안개' }, { v: 'storm', l: '⛈ 천둥' }], manual, (v) => { manual = v; setW(v); }));
    paintWx();
    wsub();
    $('[data-a=reset]', box).onclick = async () => { if (!(await ui.ask({ title: '처음 상태로 되돌릴까요?', msg: '디자인·메뉴·주문·배너가 모두 처음 상태로 돌아가요.\n되돌릴 수 없어요.', danger: true, ok: '되돌리기', char: 'c08_surprise' }))) return; await KX.reset(); location.reload(); };
  };
  SS.open = function (onDone) {
    const box = h('<div></div>');
    ui.sheet({ title: '매장 설정', mode: 'side', cls: 'ss-sheet', body: box, onClose: () => onDone && onDone() });
    SS.mount(box, onDone);
  };
})();
