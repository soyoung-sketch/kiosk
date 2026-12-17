/* =========================================================
   ai.js — 리젠이 AI 비서
   · 관리자용: "오늘 매출 얼마야?" "지난달이랑 비교" "세무서에 보낼 자료 만들어줘"
               "아메리카노 품절해줘" "크리스마스 배너 만들어줘" …
   · 고객용:   "안 매운 거 추천해줘" "만원 이하" "커피 뭐 있어?" "직원 불러줘"
   지금은 매장 데이터를 직접 계산해 답하고, 이해 못 한 질문은
   [API] KX_CONFIG.aiUrl (서버에서 Claude 호출) 이 있으면 그쪽으로 넘깁니다.
   ========================================================= */
(function () {
  'use strict';
  const KX = window.KX, { $, $$, h, esc, won, ui } = KX;
  const A = (KX.ai = {});
  const S = () => KX.DATA.sales;
  const W = (n) => won(n) + '원';
  const nz = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();
  /* 받침에 맞는 조사: J('연유 라떼','을','를') → '연유 라떼를' */
  const J = (w, a, b) => { const c = String(w).trim().slice(-1).charCodeAt(0); const has = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 > 0 : false; return w + (has ? a : b); };
  KX.josa = J;

  /* ---------- 기간 알아듣기 ---------- */
  function period(q) {
    const now = new Date(), d = (y, m, dd) => new Date(y, m, dd);
    const Y = now.getFullYear(), M = now.getMonth(), D = now.getDate();
    const mk = (from, to, label) => ({ from, to: to > now ? now : to, label });
    let m;
    if (/그저께|그제/.test(q)) return mk(d(Y, M, D - 2), d(Y, M, D - 2), '그저께');
    if (/어제/.test(q)) return mk(d(Y, M, D - 1), d(Y, M, D - 1), '어제');
    if ((m = q.match(/최근\s*(\d+)\s*일/))) return mk(d(Y, M, D - Number(m[1]) + 1), now, '최근 ' + m[1] + '일');
    if (/일주일|(^|[^0-9월])7일/.test(q) && !/\d+\s*월\s*7\s*일/.test(q)) return mk(d(Y, M, D - 6), now, '최근 7일');
    if (/지난\s*주|저번\s*주/.test(q)) { const s = d(Y, M, D - ((now.getDay() + 6) % 7) - 7); return mk(s, d(s.getFullYear(), s.getMonth(), s.getDate() + 6), '지난주'); }
    if (/이번\s*주|금주/.test(q)) return mk(d(Y, M, D - ((now.getDay() + 6) % 7)), now, '이번 주');
    if (/지난\s*달|저번\s*달|전달|지난달/.test(q)) return mk(d(Y, M - 1, 1), d(Y, M, 0), (M === 0 ? 12 : M) + '월');
    if (/한\s*달|30일/.test(q)) return mk(d(Y, M, D - 29), now, '최근 30일');
    if (/이번\s*달|이달|당월|한달매출/.test(q)) return mk(d(Y, M, 1), now, (M + 1) + '월');
    if ((m = q.match(/(\d{1,2})\s*월/))) { const mm = Number(m[1]) - 1; const y = mm > M ? Y - 1 : Y; return mk(d(y, mm, 1), d(y, mm + 1, 0), (y !== Y ? y + '년 ' : '') + (mm + 1) + '월'); }
    if ((m = q.match(/([1-4])\s*분기/))) { const qq = Number(m[1]) - 1; const y = qq * 3 > M ? Y - 1 : Y; return mk(d(y, qq * 3, 1), d(y, qq * 3 + 3, 0), (y !== Y ? y + '년 ' : '') + (qq + 1) + '분기'); }
    if (/지난\s*분기|전\s*분기/.test(q)) { const qq = Math.floor(M / 3) - 1; const y = qq < 0 ? Y - 1 : Y, q2 = (qq + 4) % 4; return mk(d(y, q2 * 3, 1), d(y, q2 * 3 + 3, 0), (y !== Y ? y + '년 ' : '') + (q2 + 1) + '분기'); }
    if (/이번\s*분기/.test(q)) { const qq = Math.floor(M / 3); return mk(d(Y, qq * 3, 1), now, (qq + 1) + '분기'); }
    if (/상반기|1기/.test(q)) return mk(d(Y, 0, 1), d(Y, 5, 30), Y + '년 상반기');
    if (/하반기|2기/.test(q)) return mk(d(Y, 6, 1), d(Y, 11, 31), Y + '년 하반기');
    if (/올해|금년|연간/.test(q)) return mk(d(Y, 0, 1), now, Y + '년');
    if (/오늘|금일|지금까지/.test(q)) return mk(d(Y, M, D), now, '오늘');
    return null;
  }
  const dayCount = (p) => Math.round((new Date(KX.ymd(p.to)) - new Date(KX.ymd(p.from))) / 864e5) + 1;
  function prevOf(p) { const n = dayCount(p); const f = new Date(p.from); f.setDate(f.getDate() - n); const t = new Date(p.from); t.setDate(t.getDate() - 1); return { from: f, to: t }; }
  const pct = (a, b) => (b ? Math.round(((a - b) / b) * 1000) / 10 : 0);
  const delta = (a, b) => { const p = pct(a, b); return '<b style="color:' + (p >= 0 ? 'var(--green)' : 'var(--red)') + '">' + (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p) + '%</b>'; };
  function bars(vals, hl) { const mx = Math.max(1, ...vals); return '<div class="mini-bars">' + vals.map((v, i) => '<i class="' + (hl != null && i !== hl ? 'dim' : '') + '" title="' + W(v) + '" style="height:' + Math.max(2, (v / mx) * 100) + '%;animation-delay:' + i * 0.02 + 's"></i>').join('') + '</div>'; }
  function findItem(q) {
    const items = KX.state.menu.items.slice().sort((a, b) => nz(b.name.ko).length - nz(a.name.ko).length);
    const z = nz(q);
    return items.find((i) => z.indexOf(nz(i.name.ko)) > -1) || items.find((i) => nz(i.name.ko).length > 2 && z.indexOf(nz(i.name.ko).slice(0, 3)) > -1);
  }

  /* ---------- 세무 자료 ---------- */
  function taxReport(p) {
    const r = S().range(p.from, p.to);
    const supply = Math.round(r.total / 1.1), vat = r.total - supply;
    return { p, r, supply, vat, card: r.pay.card || 0, simple: r.pay.simple || 0, cash: (r.pay.cash || 0) + (r.pay.counter || 0) + (r.pay.coupon || 0) }; // 포스 현금 결제도 현금·기타에
  }
  A.taxCSV = function (rep) {
    const st = KX.state.store;
    const rows = [['상호', st.name], ['사업자등록번호', st.bizNo], ['대표자', st.owner], ['기간', KX.ymd(rep.p.from) + ' ~ ' + KX.ymd(rep.p.to)], [], ['일자', '매출합계', '공급가액', '부가세', '주문건수']];
    rep.r.days.forEach((d) => { const s = Math.round(d.total / 1.1); rows.push([d.date, d.total, s, d.total - s, d.count]); });
    rows.push([], ['합계', rep.r.total, rep.supply, rep.vat, rep.r.count], ['카드 매출', rep.card], ['간편결제 매출', rep.simple], ['현금·기타', rep.cash]);
    const csv = '﻿' + rows.map((r) => r.map((c) => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = st.name + '_매출자료_' + KX.ymd(rep.p.from) + '_' + KX.ymd(rep.p.to) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
  };
  /* [API] 실제 전송: 서버 POST /api/tax/send {email, from, to} → 서버가 엑셀 첨부 메일 발송.
     국세청 홈택스는 공개 전송 API가 없어 세무 대리인에게 자료를 보내는 방식으로 설계했습니다. */
  async function sendTax(rep) {
    const st = KX.state.store;
    let email = st.taxEmail;
    if (!email) {
      email = await ui.ask({ title: '세무 담당자 이메일', msg: '자료를 받을 세무사·담당자 이메일을 알려 주세요.\n한 번 입력하면 기억해 둘게요.', input: '', placeholder: 'tax@example.com', char: 'c11_laptop', ok: '저장' });
      if (!email || !/@/.test(email)) return null;
      st.taxEmail = email.trim(); await KX.save('store');
    }
    const ok = await ui.ask({ title: '세무 자료를 보낼까요?', msg: '받는 사람: ' + st.taxEmail + '\n기간: ' + rep.p.label + ' (' + KX.ymd(rep.p.from) + ' ~ ' + KX.ymd(rep.p.to) + ')\n매출 ' + W(rep.r.total) + ' · 부가세 ' + W(rep.vat), char: 'c12_delivery', ok: '보내기' });
    if (!ok) return null;
    const cfg = window.KX_CONFIG || {};
    if (cfg.taxSendUrl) {
      try { await fetch(cfg.taxSendUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: st.taxEmail, from: KX.ymd(rep.p.from), to: KX.ymd(rep.p.to) }) }); return 'sent'; } catch (e) { return 'fail'; }
    }
    // 데모: 파일 내려받기 + 메일 앱 열기 (파일은 직접 첨부)
    A.taxCSV(rep);
    const body = '안녕하세요, ' + st.name + '입니다.\n' + rep.p.label + ' 매출 자료를 보내드립니다.\n\n기간: ' + KX.ymd(rep.p.from) + ' ~ ' + KX.ymd(rep.p.to) + '\n총매출: ' + W(rep.r.total) + '\n공급가액: ' + W(rep.supply) + '\n부가세: ' + W(rep.vat) + '\n카드: ' + W(rep.card) + ' / 간편결제: ' + W(rep.simple) + ' / 현금·기타: ' + W(rep.cash) + '\n\n(내려받은 CSV 파일을 첨부해 주세요)';
    location.href = 'mailto:' + encodeURIComponent(st.taxEmail) + '?subject=' + encodeURIComponent('[' + st.name + '] ' + rep.p.label + ' 매출 자료') + '&body=' + encodeURIComponent(body);
    return 'mail';
  }

  /* =========================================================
     관리자 엔진
     ========================================================= */
  A.adminEngine = function (hooks) {
    hooks = hooks || {};
    return async function (q) {
      const p = period(q);
      // 품절 / 판매 재개
      if (/품절|매진|판매\s*중지/.test(q) && !/해제|풀어|취소|재개/.test(q) && !/몇|뭐|어떤|목록|리스트/.test(q)) {
        const it = findItem(q);
        if (!it) return { text: '어떤 메뉴를 품절할지 못 찾았어요.\n메뉴 이름을 그대로 말씀해 주세요. 예) "' + KX.state.menu.items[0].name.ko + ' 품절해줘"' };
        return { text: '<b>' + esc(J(it.name.ko, '을', '를')) + '</b> 품절로 바꿀까요?\n키오스크에 바로 "품절"로 표시돼요.', acts: [{ l: '품절 처리', pri: true, fn: async () => { it.soldOut = true; await KX.save('menu'); hooks.refresh && hooks.refresh(); return { text: '✅ ' + esc(it.name.ko) + ' 품절 처리했어요.' }; } }] };
      }
      if (/(품절|매진).*(해제|풀어|취소)|판매\s*재개|다시\s*팔/.test(q)) {
        const it = findItem(q);
        if (!it) return { text: '다시 팔 메뉴 이름을 알려 주세요.' };
        it.soldOut = false; await KX.save('menu'); hooks.refresh && hooks.refresh();
        return { text: '✅ <b>' + esc(it.name.ko) + '</b> 다시 판매해요.' };
      }
      if (/품절/.test(q)) {
        const so = KX.state.menu.items.filter((i) => i.soldOut);
        return { text: so.length ? '지금 품절인 메뉴는 <b>' + so.length + '개</b>예요.\n' + so.map((i) => '· ' + esc(i.name.ko)).join('\n') : '지금 품절인 메뉴는 없어요 👍' };
      }
      // 가격 변경
      let m;
      if (/가격/.test(q) && (m = q.match(/(\d[\d,]*)\s*(원|₩)?/))) {
        const it = findItem(q), price = Number(m[1].replace(/,/g, ''));
        if (it && price >= 100) return { text: '<b>' + esc(it.name.ko) + '</b> 가격을 ' + W(it.price) + ' → <b>' + W(price) + '</b>으로 바꿀까요?', acts: [{ l: '가격 변경', pri: true, fn: async () => { it.price = price; await KX.save('menu'); hooks.refresh && hooks.refresh(); return { text: '✅ ' + esc(it.name.ko) + ' 가격을 ' + W(price) + '으로 바꿨어요.' }; } }] };
      }
      // 세무 자료
      if (/세무|세금|부가세|부가가치세|신고|홈택스|국세청|세무서|세무사/.test(q)) {
        const pp = p || (function () { const now = new Date(), M = now.getMonth(), Y = now.getFullYear(); const qq = Math.floor(M / 3) - 1; const y = qq < 0 ? Y - 1 : Y, q2 = (qq + 4) % 4; return { from: new Date(y, q2 * 3, 1), to: new Date(y, q2 * 3 + 3, 0), label: (y !== Y ? y + '년 ' : '') + (q2 + 1) + '분기' }; })();
        const rep = taxReport(pp);
        const send = /보내|전송|제출|넘겨/.test(q);
        const res = {
          text: '📄 <b>' + pp.label + ' 세무 자료</b>를 정리했어요.\n<span class="big tnum">' + W(rep.r.total) + '</span>' +
            '<div class="card"><table class="tx-t"><tr><td>기간</td><td>' + KX.ymd(pp.from) + ' ~ ' + KX.ymd(pp.to) + '</td></tr><tr><td>공급가액</td><td class="tnum">' + W(rep.supply) + '</td></tr><tr><td>부가세 (10%)</td><td class="tnum">' + W(rep.vat) + '</td></tr><tr><td>카드</td><td class="tnum">' + W(rep.card) + '</td></tr><tr><td>간편결제</td><td class="tnum">' + W(rep.simple) + '</td></tr><tr><td>현금·기타</td><td class="tnum">' + W(rep.cash) + '</td></tr><tr><td>주문</td><td class="tnum">' + rep.r.count.toLocaleString() + '건</td></tr></table></div>' +
            '\n<small style="color:var(--gray)">실제 신고 금액은 세무 대리인과 꼭 확인해 주세요.</small>',
          acts: [{ l: '엑셀(CSV) 내려받기', fn: () => { A.taxCSV(rep); return { text: '내려받기를 시작했어요 📥' }; } }, { l: '세무 담당자에게 보내기', pri: true, fn: async () => { const r = await sendTax(rep); if (!r) return { text: '보내기를 취소했어요.' }; if (r === 'sent') return { text: '✅ ' + esc(KX.state.store.taxEmail) + ' 로 보냈어요.' }; if (r === 'fail') return { text: '보내지 못했어요. 인터넷 연결을 확인해 주세요.' }; return { text: '📧 메일 앱을 열었어요. 방금 내려받은 CSV 파일을 첨부해서 보내 주세요.\n(서버를 연결하면 리젠이가 직접 보내요)' }; } }]
        };
        if (send) res.text += '\n👉 아래 <b>세무 담당자에게 보내기</b>를 누르면 바로 보낼게요.';
        return res;
      }
      // 배너
      if (/배너|포스터|광고/.test(q)) {
        const presets = KX.banner.presets();
        let spec = { eyebrow: 'NEW', title: '새로 나온\n대표 메뉴', sub: '오늘부터 만나보세요', bg: Object.assign({ type: 'grad' }, presets[0]) };
        if (/크리스마스|성탄|연말|겨울/.test(q)) spec = { eyebrow: 'MERRY CHRISTMAS', title: '따뜻한 연말,\n함께해요', sub: '12월 한정 시즌 메뉴', bg: Object.assign({ type: 'grad' }, presets[3]), char: 'c16_party' };
        else if (/할인|세일|이벤트/.test(q)) { const n = (q.match(/(\d+)\s*%/) || [])[1]; spec = { eyebrow: 'EVENT', title: (n ? n + '% ' : '') + '할인\n이벤트', sub: '기간 한정 특별 혜택', bg: Object.assign({ type: 'grad' }, presets[4]), char: 'c05_jump' }; }
        else if (/오픈|개업/.test(q)) spec = { eyebrow: 'GRAND OPEN', title: '드디어\n문을 열었어요', sub: '찾아주셔서 감사합니다', bg: Object.assign({ type: 'grad' }, presets[0]), char: 'c02_wave' };
        const it = findItem(q);
        if (it && it.img && it.img.indexOf('emoji:') < 0) { spec.photo = it.img; spec.layout = 'left'; spec.title = it.name.ko; spec.tag = W(it.price); spec.char = ''; }
        return { text: '🎨 배너 초안을 만들었어요. 글자만 다듬고 저장하면 돼요!', acts: [{ l: '배너 편집 열기', pri: true, fn: async () => { const bn = await KX.banner.open(spec); return bn ? { text: '✅ "' + esc(bn.name) + '" 배너를 저장했어요.\n첫 화면 편집 → 사진 슬라이드에서 골라 쓸 수 있어요.' } : { text: '다음에 다시 만들어요.' }; } }] };
      }
      // 직원 호출
      if (/호출/.test(q)) { const n = (KX.state.calls || []).filter((c) => !c.done).length; return { text: n ? '확인하지 않은 직원 호출이 <b>' + n + '건</b> 있어요.' : '지금 기다리는 호출은 없어요.' }; }
      // 인기/비인기
      if (/안\s*팔|적게\s*팔|비인기|꼴찌|부진/.test(q)) {
        const pp = p || period('최근 30일'); const r = S().range(pp.from, pp.to);
        const list = KX.state.menu.items.map((i) => ({ i, q: r.items[i.id] || 0 })).sort((a, b) => a.q - b.q).slice(0, 5);
        return { text: pp.label + ' 동안 덜 팔린 메뉴예요.\n<ol class="rank">' + list.map((x, k) => '<li><em>' + (k + 1) + '</em><span>' + esc(x.i.name.ko) + '</span><b class="tnum">' + x.q + '개</b></li>').join('') + '</ol>\n💡 사진을 바꾸거나 배너로 알려 보는 건 어때요?' };
      }
      if (/많이\s*팔|인기|베스트|잘\s*팔|top|순위|1등/i.test(q)) {
        const pp = p || period('이번 달'); const r = S().range(pp.from, pp.to);
        const top = S().top(r, 5);
        return { text: '🏆 <b>' + pp.label + '</b> 인기 메뉴예요.\n<ol class="rank">' + top.map((x, k) => '<li><em>' + (k + 1) + '</em><span>' + esc(x.item.name.ko) + '</span><b class="tnum">' + x.qty.toLocaleString() + '개</b></li>').join('') + '</ol>' };
      }
      if (/몇\s*시|시간대|바쁜|붐비|피크|한가/.test(q)) {
        const pp = p || period('최근 30일'); const r = S().range(pp.from, pp.to);
        const hrs = r.hours.slice(6, 24); const mx = Math.max(...hrs), pk = hrs.indexOf(mx) + 6;
        const lo = hrs.map((v, i) => ({ v, i: i + 6 })).filter((x) => x.v > 0).sort((a, b) => a.v - b.v)[0];
        return { text: pp.label + ' 기준 가장 바쁜 시간은 <b>' + pk + '시 ~ ' + (pk + 1) + '시</b>예요.' + (lo ? '\n가장 한가한 시간은 ' + lo.i + '시대예요.' : '') + bars(hrs, pk - 6) + '<small style="color:var(--gray)">6시 ─────────── 23시</small>' };
      }
      if (/결제\s*수단|카드|현금|간편\s*결제/.test(q) && !/매출\s*얼마/.test(q)) {
        const pp = p || period('이번 달'); const r = S().range(pp.from, pp.to); const tot = r.total || 1;
        const nm = { card: '카드', simple: '간편결제', coupon: '쿠폰·포인트', counter: '카운터' };
        return { text: pp.label + ' 결제 수단 비율이에요.\n<ol class="rank">' + Object.keys(nm).map((k) => '<li><em>' + Math.round(((r.pay[k] || 0) / tot) * 100) + '</em><span>' + nm[k] + '</span><b class="tnum">' + W(r.pay[k] || 0) + '</b></li>').join('') + '</ol><small style="color:var(--gray)">왼쪽 숫자는 %예요</small>' };
      }
      if (/객단가|평균/.test(q)) {
        const pp = p || period('이번 달'); const r = S().range(pp.from, pp.to); const pr = S().range(prevOf(pp).from, prevOf(pp).to);
        const a = r.count ? r.total / r.count : 0, b = pr.count ? pr.total / pr.count : 0;
        return { text: pp.label + ' 객단가는\n<span class="big tnum">' + W(a) + '</span>이전 같은 기간보다 ' + delta(a, b) };
      }
      // 이번 달 vs 지난달 비교
      if (/비교|대비|차이/.test(q) && /달|월/.test(q)) {
        const now = new Date(), a = S().range(new Date(now.getFullYear(), now.getMonth(), 1), now);
        const lmEnd = Math.min(now.getDate(), new Date(now.getFullYear(), now.getMonth(), 0).getDate());
        const b = S().range(new Date(now.getFullYear(), now.getMonth() - 1, 1), new Date(now.getFullYear(), now.getMonth() - 1, lmEnd));
        return { text: '📊 <b>이번 달 vs 지난달</b> (1일 ~ ' + lmEnd + '일 같은 기간)\n<div class="card"><table class="tx-t"><tr><td></td><td>이번 달</td><td>지난달</td></tr><tr><td>매출</td><td class="tnum">' + W(a.total) + '</td><td class="tnum">' + W(b.total) + '</td></tr><tr><td>주문</td><td class="tnum">' + a.count.toLocaleString() + '건</td><td class="tnum">' + b.count.toLocaleString() + '건</td></tr><tr><td>객단가</td><td class="tnum">' + W(a.count ? a.total / a.count : 0) + '</td><td class="tnum">' + W(b.count ? b.total / b.count : 0) + '</td></tr></table></div>\n매출은 지난달보다 ' + delta(a.total, b.total) + ', 주문 수는 ' + delta(a.count, b.count) };
      }
      // 매출 / 주문 수
      if (/매출|팔았|벌었|얼마|수입|장사|실적|주문|건수|몇\s*건|손님/.test(q) || p) {
        const pp = p || period('오늘');
        const r = S().range(pp.from, pp.to);
        const pv = prevOf(pp); let pr = S().range(pv.from, pv.to);
        if (pp.label === '오늘') { const n0 = new Date(), hN = n0.getHours(), f = n0.getMinutes() / 60; const t2 = pr.hours.reduce((a, v, i) => a + (i < hN ? v : i === hN ? v * f : 0), 0); pr = { total: t2, count: pr.total ? Math.round(pr.count * t2 / pr.total) : 0 }; }
        const countQ = /주문|건수|몇\s*건|손님/.test(q) && !/매출/.test(q);
        const n = dayCount(pp);
        const chart = n === 1 ? bars(r.hours.slice(8, 23)) + '<small style="color:var(--gray)">8시 ──────── 22시 시간대별</small>' : bars(r.days.map((d) => d.total));
        const top = S().top(r, 1)[0];
        return {
          text: (countQ ? '📦 ' : '💰 ') + '<b>' + pp.label + '</b> ' + (countQ ? '주문은' : '매출은') + '\n<span class="big tnum">' + (countQ ? r.count.toLocaleString() + '건' : W(r.total)) + '</span>' +
            (countQ ? '매출 ' + W(r.total) : '주문 ' + r.count.toLocaleString() + '건 · 객단가 ' + W(r.count ? r.total / r.count : 0)) +
            '\n' + (pp.label === '오늘' ? '어제 같은 시간' : n === 1 ? '그 전날' : '이전 같은 기간') + '보다 ' + delta(countQ ? r.count : r.total, countQ ? pr.count : pr.total) + chart +
            (top ? '\n🥇 가장 많이 팔린 메뉴: <b>' + esc(top.item.name.ko) + '</b> (' + top.qty + '개)' : '')
        };
      }
      if (/안녕|하이|hello|hi\b|도움|뭘\s*할|기능|사용법/i.test(q)) return { text: '안녕하세요, 사장님! 리젠이예요 👋\n이런 걸 물어보시면 바로 계산해 드려요.\n· 오늘 매출 얼마야?\n· 이번 달이랑 지난달 비교해줘\n· 가장 많이 팔린 메뉴는?\n· 몇 시에 제일 바빠?\n· 지난 분기 세무 자료 세무사에게 보내줘\n· (메뉴이름) 품절해줘 / 가격 9000원으로 바꿔줘\n· 크리스마스 배너 만들어줘' };
      // 서버 AI (Claude) 연결 자리
      const cfg = window.KX_CONFIG || {};
      if (cfg.aiUrl) {
        try {
          const today = S().dayFull(new Date()), month = S().range(period('이번 달').from, new Date());
          const r = await fetch(cfg.aiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q, context: { store: KX.state.store.name, today: { total: today.total, count: today.count }, month: { total: month.total, count: month.count }, menu: KX.state.menu.items.map((i) => ({ name: i.name.ko, price: i.price, soldOut: i.soldOut })) } }) });
          const j = await r.json(); if (j.text) return { text: esc(j.text) };
        } catch (e) {}
      }
      return { text: '음… 그건 아직 잘 모르겠어요 🤔\n매출·주문·인기 메뉴·시간대·세무 자료·품절·가격·배너에 대해 물어봐 주세요!', sug: ['오늘 매출 얼마야?', '이번 달 인기 메뉴', '세무 자료 만들어줘'] };
    };
  };

  /* =========================================================
     고객 엔진 (4개 언어 답변)
     ========================================================= */
  const CT = {
    ko: { hi: '안녕하세요! 리젠이예요 😊\n무엇을 도와드릴까요?', rec: '이 메뉴들을 추천해요!', none: '조건에 맞는 메뉴를 찾지 못했어요. 다른 걸 물어봐 주세요!', call: '직원을 불러 드릴까요?', callB: '직원 호출', unk: '제가 도와드릴 수 있는 건 메뉴 추천이에요.\n아래 버튼을 눌러 보세요!', sug: ['인기 메뉴 추천', '안 매운 메뉴', '1만원 이하', '음료 보여줘', '가벼운 메뉴', '직원 불러줘'] },
    en: { hi: "Hi! I'm Regeni 😊\nHow can I help?", rec: 'Here are my picks!', none: "I couldn't find a match. Try something else!", call: 'Shall I call a staff member?', callB: 'Call staff', unk: 'I can recommend menu items.\nTry a button below!', sug: ['Recommend popular', 'Not spicy', 'Under ₩10,000', 'Show drinks', 'Something light', 'Call staff'] },
    ja: { hi: 'こんにちは！リジェニです 😊\n何かお手伝いしましょうか？', rec: 'おすすめはこちら！', none: '条件に合うメニューが見つかりませんでした。', call: 'スタッフを呼びましょうか？', callB: 'スタッフ呼び出し', unk: 'メニューのおすすめができます。\n下のボタンを押してみてください！', sug: ['人気メニュー', '辛くないもの', '1万ウォン以下', 'ドリンク', '軽いもの', 'スタッフを呼ぶ'] },
    zh: { hi: '你好！我是小Regeni 😊\n需要帮忙吗？', rec: '为您推荐这些！', none: '没有找到符合条件的菜品。', call: '需要呼叫店员吗？', callB: '呼叫店员', unk: '我可以为您推荐菜品。\n试试下面的按钮吧！', sug: ['推荐人气菜', '不辣的', '1万韩元以下', '看看饮品', '清淡一点', '呼叫店员'] }
  };
  const ct = () => CT[KX.lang] || CT.ko;
  A.customerEngine = function (hooks) {
    return async function (q) {
      const items = KX.state.menu.items.filter((i) => !i.hidden && !i.soldOut);
      const lq = q.toLowerCase();
      const cards = (list) => ({ text: ct().rec, items: list.slice(0, 4) });
      if (/직원|사람|호출|staff|call|スタッフ|呼|店员/.test(lq)) return { text: ct().call, acts: [{ l: ct().callB, pri: true, fn: () => { hooks.go && hooks.call(); return { text: KX.t('called') }; } }] };
      let list = null;
      const catMatch = (re) => { const cats = KX.state.menu.categories.filter((c) => re.test(Object.values(c.name).join(' ').toLowerCase())).map((c) => c.id); return items.filter((i) => cats.indexOf(i.cat) > -1); };
      let m;
      if ((m = lq.match(/(\d[\d,]*)\s*(천|만)?\s*(원|₩|won)?\s*(이하|까지|under|以下|以内)?/)) && /(이하|까지|under|以下|以内|원|₩)/.test(lq)) {
        let v = Number(m[1].replace(/,/g, '')); if (m[2] === '만') v *= 10000; else if (m[2] === '천') v *= 1000; if (v < 100) v *= 10000;
        list = items.filter((i) => i.price <= v).sort((a, b) => b.price - a.price);
      } else if (/안\s*매운|맵지|순한|not spicy|mild|辛くない|不辣/.test(lq)) list = items.filter((i) => (i.badges || []).indexOf('spicy') < 0);
      else if (/매운|spicy|辛|辣/.test(lq)) list = items.filter((i) => (i.badges || []).indexOf('spicy') > -1);
      else if (/비건|채식|vegan|ヴィーガン|素/.test(lq)) list = items.filter((i) => (i.badges || []).indexOf('vegan') > -1);
      else if (/음료|커피|마실|주스|drink|coffee|juice|ドリンク|コーヒー|饮|咖啡/.test(lq)) list = catMatch(/음료|커피|주스|논커피|drink|coffee|juice/);
      else if (/디저트|달달|단\s*거|dessert|sweet|デザート|甜/.test(lq)) list = catMatch(/디저트|dessert/);
      else if (/가벼|다이어트|칼로리|light|low|軽|清淡/.test(lq)) list = items.filter((i) => i.kcal).sort((a, b) => a.kcal - b.kcal);
      else if (/추천|인기|뭐|맛있|best|popular|recommend|人気|おすすめ|推荐|人气/.test(lq)) list = items.filter((i) => (i.badges || []).indexOf('best') > -1).concat(items.filter((i) => (i.badges || []).indexOf('best') < 0));
      if (list) return list.length ? cards(list) : { text: ct().none };
      return { text: ct().unk, sug: ct().sug };
    };
  };

  /* =========================================================
     채팅 화면 (공용)
     ========================================================= */
  A.chat = function (box, o) {
    box.innerHTML = '<div class="chat"><div class="chat-log"></div><div class="chat-sug"></div><form class="chat-in"><input class="inp" placeholder="' + esc(o.placeholder || '리젠이에게 물어보세요') + '">' +
      ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window ? '<button type="button" class="kb ghost mic" aria-label="음성">' + KX.ic('mic') + '</button>' : '') +
      '<button class="kb pri" aria-label="보내기">' + KX.ic('send') + '</button></form></div>';
    const log = $('.chat-log', box), sug = $('.chat-sug', box), form = $('.chat-in', box), inp = $('input', form);
    const pose = o.pose || 'c01_basic';
    const add = (who, html) => {
      const m = h('<div class="msg ' + who + '">' + (who === 'bot' ? '<span class="av"><img src="' + KX.char(pose) + '" alt=""></span>' : '') + '<div class="bub"></div></div>');
      $('.bub', m).innerHTML = html; log.appendChild(m); log.scrollTop = log.scrollHeight; return m;
    };
    const setSug = (list) => { sug.innerHTML = ''; (list || []).forEach((s) => { const b = h('<button type="button" class="chip"></button>'); b.textContent = s; b.onclick = () => ask(s); sug.appendChild(b); }); };
    const render = (r) => {
      const m = add('bot', r.text || '');
      const bub = $('.bub', m);
      if (r.items && r.items.length) {
        const g = h('<div class="ai-items"></div>');
        r.items.forEach((it) => { const b = h('<button type="button">' + KX.thumb(it) + '<span><b></b><small class="tnum">' + won(it.price) + '</small></span></button>'); $('b', b).textContent = KX.tx(it.name); b.onclick = () => o.openItem && o.openItem(it.id); g.appendChild(b); });
        bub.appendChild(g);
      }
      if (r.acts && r.acts.length) {
        const a = h('<div class="acts"></div>');
        r.acts.forEach((x) => { const b = h('<button type="button" class="kb sm ' + (x.pri ? 'pri' : 'line') + '"></button>'); b.textContent = x.l; b.onclick = async () => { $$('button', a).forEach((y) => (y.disabled = true)); const res = await x.fn(); if (res) { await KX.sleep(250); render(res); } }; a.appendChild(b); });
        bub.appendChild(a);
      }
      if (r.sug) setSug(r.sug);
      log.scrollTop = log.scrollHeight;
    };
    async function ask(q) {
      q = String(q || '').trim(); if (!q) return;
      add('me', esc(q)); inp.value = '';
      const typing = add('bot', '<span class="typing"><i></i><i></i><i></i></span>');
      const [r] = await Promise.all([o.engine(q), KX.sleep(550 + Math.random() * 450)]);
      typing.remove(); render(r);
    }
    form.onsubmit = (e) => { e.preventDefault(); ask(inp.value); };
    const mic = $('.mic', form);
    if (mic) mic.onclick = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition; const rec = new SR();
      rec.lang = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' }[o.lang || KX.lang] || 'ko-KR';
      mic.classList.add('rec'); rec.onresult = (e) => ask(e.results[0][0].transcript); rec.onend = () => mic.classList.remove('rec'); rec.onerror = () => mic.classList.remove('rec'); rec.start();
    };
    render({ text: o.greeting });
    setSug(o.sug);
    return { ask };
  };

  /* 관리자 리젠이 (키오스크 안에서 열기) */
  A.adminSug = ['오늘 매출 얼마야?', '이번 달 매출', '지난달이랑 비교', '인기 메뉴 TOP 5', '몇 시에 제일 바빠?', '지난 분기 세무 자료 보내줘', '크리스마스 배너 만들어줘', '품절 메뉴 알려줘'];
  A.adminGreeting = function () {
    const r = S().dayFull(new Date());
    const hr = new Date().getHours();
    return (hr < 11 ? '좋은 아침이에요' : hr < 17 ? '안녕하세요' : '오늘도 수고 많으셨어요') + ', 사장님! 리젠이예요 👋\n오늘 지금까지 매출은 <b>' + W(r.total) + '</b> (' + r.count + '건)이에요.\n궁금한 걸 편하게 물어보세요.';
  };
  A.openAdmin = function () {
    const box = h('<div style="height:100%"></div>');
    const s = ui.sheet({ title: '리젠이 AI 비서', sub: '매출·세무·메뉴 관리를 말로 시켜 보세요', mode: 'center', cls: 'ai-sheet ai-pop', body: box });
    A.chat(box, { engine: A.adminEngine({ refresh: () => KX.kiosk && KX.kiosk.cur() === 'menu' && KX.kiosk.go('menu') }), greeting: A.adminGreeting(), sug: A.adminSug, pose: 'c11_laptop' });
  };
  A.openCustomer = function (hooks) {
    const box = h('<div style="height:100%"></div>');
    const s = ui.sheet({ title: KX.t('ask'), mode: 'bottom', cls: 'ai-sheet cust', body: box });
    A.chat(box, {
      engine: A.customerEngine({ go: true, call: () => hooks.go && KX.kiosk.ctx.go('call') }), greeting: ct().hi, sug: ct().sug, pose: 'c02_wave', lang: KX.lang,
      placeholder: KX.t('ask'), openItem: (id) => { s.close(); hooks.openItem(id); }
    });
  };
})();
