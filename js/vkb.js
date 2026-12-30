/* =========================================================================
   vkb.js — 화면 키보드 (키오스크에서 바로 글자를 고칠 수 있게)
   · 글자 칸(input · textarea)을 누르면 아래에서 키보드가 올라와요
   · 한글(두벌식 · 글자 조합) / 영어 / 숫자·기호, ⇧ 로 쌍자음 · 대문자
   · 휴대폰·태블릿의 기본 키보드는 띄우지 않아요 (inputmode=none)
   ========================================================================= */
(function () {
  'use strict';
  const KX = (window.KX = window.KX || {});

  // ── 한글 조합 표 ──────────────────────────────────────────────
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const V2 = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
  const J2 = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
  const J2R = {}; Object.keys(J2).forEach((k) => (J2R[J2[k]] = [k[0], k[1]]));
  const isV = (c) => JUNG.indexOf(c) >= 0;
  // 지금 조합 중인 글자 → 화면 글자 하나
  const render = (s) => {
    if (s.cho && s.jung) return String.fromCharCode(0xac00 + (CHO.indexOf(s.cho) * 21 + JUNG.indexOf(s.jung)) * 28 + JONG.indexOf(s.jong || ''));
    return s.cho || s.jung || '';
  };

  // ── 자판 ─────────────────────────────────────────────────────
  const L = {
    ko: [['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ'], ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ'], ['⇧', 'ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ', '⌫']],
    koS: [['ㅃ', 'ㅉ', 'ㄸ', 'ㄲ', 'ㅆ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅒ', 'ㅖ'], ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ'], ['⇧', 'ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ', '⌫']],
    en: [['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'], ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '⌫']],
    num: [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['-', '/', ':', ';', '(', ')', '₩', '&', '@', '"'], ['#', '%', '+', '=', '*', '!', '?', "'", '⌫']]
  };
  const PAD = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['-', '0', '⌫']];

  let el = null, kb = null, lang = 'ko', shift = false, sym = false, comp = null, hideT = 0, lastIm = null;
  const ok = (t) => {
    if (!t || t.disabled || t.readOnly || t.closest('.vkb, [data-novkb]')) return false;
    if (t.tagName === 'TEXTAREA') return true;
    if (t.tagName !== 'INPUT') return false;
    return /^(text|search|url|email|tel|number|password|)$/.test(t.type || '');
  };
  const isNum = () => el && (el.type === 'number' || /numeric|decimal/.test(lastIm || ''));
  const canSel = () => { try { return el.selectionStart != null; } catch (e) { return false; } };
  const fire = () => el.dispatchEvent(new Event('input', { bubbles: true }));

  // 글자 넣기 / 바꾸기 (조합 중인 글자는 제자리에서 바꿔요)
  const put = (text, from, to) => {
    if (!canSel()) { // 숫자 칸 — 끝에만 붙이고 지워요
      const v = String(el.value || '');
      el.value = to === -1 ? v.slice(0, -1) : v + text; fire(); return;
    }
    el.setRangeText(text, from, to, 'end'); fire();
  };
  const commit = () => { comp = null; };
  const showComp = () => {
    const ch = render(comp.s);
    put(ch, comp.at, comp.at + comp.len); comp.len = ch.length;
  };
  const startComp = (s) => {
    const a = el.selectionStart, b = el.selectionEnd;
    if (b > a) el.setRangeText('', a, b, 'end');
    comp = { at: el.selectionStart, len: 0, s, hist: [] }; showComp();
  };
  const setComp = (s) => { comp.hist.push(Object.assign({}, comp.s)); comp.s = s; showComp(); };
  // 한글 낱자 하나 입력
  const hangul = (c) => {
    if (!canSel()) return;
    const s = comp && comp.s;
    if (!s) return startComp(isV(c) ? { jung: c } : { cho: c });
    if (!isV(c)) {
      if (s.cho && s.jung && !s.jong && JONG.indexOf(c) > 0) return setComp(Object.assign({}, s, { jong: c }));
      if (s.jong && J2[s.jong + c]) return setComp(Object.assign({}, s, { jong: J2[s.jong + c] }));
      commit(); return startComp({ cho: c });
    }
    // 모음
    if (s.cho && !s.jung) return setComp(Object.assign({}, s, { jung: c }));
    if (s.jung && !s.jong && V2[s.jung + c]) return setComp(Object.assign({}, s, { jung: V2[s.jung + c] }));
    if (s.jong) {
      // 받침이 다음 글자의 첫소리로 넘어가요 (겹받침이면 뒤 자음만)
      const pr = J2R[s.jong], keep = pr ? pr[0] : '', move = pr ? pr[1] : s.jong;
      comp.s = Object.assign({}, s, { jong: keep }); showComp();
      el.setSelectionRange(comp.at + comp.len, comp.at + comp.len); commit();
      return startComp({ cho: move, jung: c });
    }
    commit(); startComp({ jung: c });
  };
  const back = () => {
    if (comp) {
      if (comp.hist.length) { comp.s = comp.hist.pop(); showComp(); return; }
      put('', comp.at, comp.at + comp.len); commit(); return;
    }
    if (!canSel()) return put('', 0, -1);
    const a = el.selectionStart, b = el.selectionEnd;
    if (b > a) put('', a, b); else if (a > 0) put('', a - 1, a);
  };
  const type = (t) => {
    commit();
    if (!canSel()) return put(t);
    put(t, el.selectionStart, el.selectionEnd);
  };
  const enter = () => {
    commit();
    if (el.tagName === 'TEXTAREA') return type('\n');
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const f = el.form; if (f && f.requestSubmit) { try { f.requestSubmit(); } catch (e) { /* 그냥 닫아요 */ } }
    el.blur();
  };

  // ── 화면 ─────────────────────────────────────────────────────
  const key = (k) => {
    if (k === '⇧') { shift = !shift; draw(); return; }
    if (k === '⌫') return back();
    if (k === 'lang') { commit(); lang = lang === 'ko' ? 'en' : 'ko'; sym = false; shift = false; draw(); return; }
    if (k === 'sym') { commit(); sym = !sym; shift = false; draw(); return; }
    if (k === 'space') return type(' ');
    if (k === 'enter') return enter();
    if (k === 'hide') { const t = el; hide(); if (t) t.blur(); return; } // 글자 칸이 이미 없어졌어도 꼭 닫혀요
    if (!sym && lang === 'ko' && /[ㄱ-ㅣ]/.test(k)) { hangul(k); if (shift) { shift = false; draw(); } return; }
    type(!sym && lang === 'en' && shift ? k.toUpperCase() : k);
    if (shift && !sym) { shift = false; draw(); }
  };
  const btn = (k, label, cls) => '<button type="button" class="vk' + (cls ? ' ' + cls : '') + '" data-k="' + k.replace(/"/g, '&quot;') + '">' + (label || k) + '</button>';
  const draw = () => {
    if (!kb) return;
    let rows;
    if (isNum()) rows = PAD.map((r) => r.map((k) => btn(k, k === '⌫' ? '⌫' : k, k === '⌫' ? 'fn' : '')).join(''));
    else {
      const lay = sym ? L.num : lang === 'ko' ? (shift ? L.koS : L.ko) : L.en;
      rows = lay.map((r) => r.map((k) => {
        if (k === '⇧') return sym ? '' : btn(k, '⇧', 'fn wide' + (shift ? ' on' : ''));
        if (k === '⌫') return btn(k, '⌫', 'fn wide');
        return btn(k, !sym && lang === 'en' && shift ? k.toUpperCase() : k);
      }).join(''));
    }
    const enterL = el && el.tagName === 'TEXTAREA' ? '줄바꿈' : '완료';
    const last = isNum()
      ? btn('hide', '닫기', 'fn') + btn('enter', '완료', 'pri wide')
      : btn('sym', sym ? (lang === 'ko' ? '한글' : 'ABC') : '123', 'fn') + btn('lang', lang === 'ko' ? '한/<b>영</b>' : '<b>한</b>/영', 'fn') + btn('space', '띄어쓰기', 'space') + btn('.', '.') + btn('enter', enterL, 'pri wide');
    kb.className = 'vkb' + (isNum() ? ' pad' : '');
    kb.innerHTML = '<div class="vkb-bar"><span>' + (isNum() ? '숫자' : sym ? '숫자 · 기호' : lang === 'ko' ? '한글' : 'English') + '</span>' + btn('hide', '키보드 닫기 ⌄', 'vkb-x') + '</div>' +
      rows.map((r) => '<div class="vkb-r">' + r + '</div>').join('') + '<div class="vkb-r">' + last + '</div>';
  };
  const mount = () => {
    if (kb) return;
    kb = document.createElement('div'); kb.className = 'vkb';
    // 누를 때 글자 칸의 포커스를 뺏지 않아요
    kb.addEventListener('pointerdown', (e) => {
      e.preventDefault(); const b = e.target.closest('.vk'); if (!b) return; if (!el || !el.isConnected) return hide();
      b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 120);
      key(b.dataset.k);
    });
    kb.addEventListener('mousedown', (e) => e.preventDefault());
    document.body.appendChild(kb);
  };
  const show = (t) => {
    clearTimeout(hideT);
    if (el !== t) { commit(); if (el && lastIm !== null) restoreIm(); }
    el = t; mount();
    lastIm = t.getAttribute('inputmode'); t.setAttribute('inputmode', 'none');
    if (t.type === 'password' || t.type === 'tel') sym = true;
    draw(); document.documentElement.classList.add('vkb-on');
    requestAnimationFrame(() => { if (el !== t) return; /* 그 사이에 닫혔으면 다시 띄우지 않아요 */ kb.classList.add('open'); setTimeout(() => { if (el !== t) return; lift(t); /* 키보드에 가릴 때만 살짝 올려요 (괜히 화면이 움직이지 않게) */ const kt = kb.getBoundingClientRect().top, r = t.getBoundingClientRect(); if (r.bottom > kt - 10 || r.top < 0) t.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 300); });
  };
  // 글 쓰는 창(가운데 · 옆 창)이 키보드에 가리면, 키보드 위 빈 곳에 맞춰 창을 올리고 줄여요
  let lifted = null;
  const lift = (t) => {
    unlift();
    const sh = t.closest('.sheet'); if (!sh || !kb) return;
    const kt = kb.getBoundingClientRect().top, sr = sh.getBoundingClientRect();
    if (sr.bottom <= kt - 12) return;
    const par = sh.offsetParent || document.body, pr = par.getBoundingClientRect(), k = pr.height / (par.offsetHeight || 1) || 1;
    const top = Math.max(pr.top, 0) + 20, avail = kt - 20 - top;
    const hh = Math.min(sr.height, avail);
    lifted = sh;
    Object.assign(sh.style, { top: (top - pr.top + hh / 2) / k + 'px', maxHeight: hh / k + 'px', height: sh.classList.contains('center') ? '' : hh / k + 'px', bottom: 'auto' });
    if (!sh.classList.contains('center')) sh.style.top = (top - pr.top) / k + 'px';
    sh.classList.add('vkb-lift');
  };
  const unlift = () => { if (!lifted) return; ['top', 'maxHeight', 'height', 'bottom'].forEach((p) => (lifted.style[p] = '')); lifted.classList.remove('vkb-lift'); lifted = null; };
  const restoreIm = () => { if (!el) return; if (lastIm == null) el.removeAttribute('inputmode'); else el.setAttribute('inputmode', lastIm); lastIm = null; };
  const hide = () => {
    commit(); restoreIm(); el = null; sym = false; shift = false;
    if (kb) kb.classList.remove('open'); document.documentElement.classList.remove('vkb-on'); unlift();
  };
  // 글자 칸 말고 다른 곳을 누르면 내려요 (끌기 · 문지르기처럼 포커스가 안 바뀌는 곳도)
  let outP = false;
  document.addEventListener('pointerdown', (e) => { const t = e.target; outP = !!(el && t.closest && !t.closest('.vkb') && !ok(t) && !(t.closest('label') && t.closest('label').contains(el)) && !t.isContentEditable); }, true);
  document.addEventListener('pointerup', () => { if (!outP) return; outP = false; const was = el; setTimeout(() => { if (el && el === was) { const t = el; hide(); t.blur(); } }, 60); }, true);
  // 진짜 키보드로 치면 화면 키보드는 필요 없으니 내려요 (글은 이어서 칠 수 있어요)
  document.addEventListener('keydown', (e) => { if (el && e.isTrusted && (e.key.length === 1 || e.key === 'Process' || e.key === 'Backspace' || e.key === 'Delete')) hide(); }, true);
  // 쓰던 글자 칸이 화면에서 사라졌거나(다시 그림 · 창 닫힘) 포커스를 잃으면 키보드도 내려요
  setInterval(() => { if (!el && kb && kb.classList.contains('open')) hide(); if (el && (!el.isConnected || document.activeElement !== el) && !ok(document.activeElement)) hide(); }, 250);
  const on = () => !(KX.state && KX.state.settings && KX.state.settings.vkb === false);
  document.addEventListener('focusin', (e) => { if (on() && ok(e.target)) show(e.target); });
  document.addEventListener('focusout', (e) => { if (e.target === el) { clearTimeout(hideT); hideT = setTimeout(() => { if (!ok(document.activeElement)) hide(); }, 80); } });
  // 직접 누르거나 실제 키보드로 치면 조합을 끝내요
  document.addEventListener('pointerdown', (e) => { if (el && e.target === el) commit(); }, true);
  document.addEventListener('keydown', (e) => { if (el && e.isTrusted && e.target === el) commit(); }, true);

  KX.vkb = { show, hide, _key: key, get open() { return !!el; } };
})();
