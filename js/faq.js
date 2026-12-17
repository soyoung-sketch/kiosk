/* =========================================================================
   faq.js — 손님이 자주 묻는 질문 (말로 주문하기 · 관리자 '자주 묻는 질문')
   · 사장님이 관리자 화면에서 질문 · 알아들을 말 · 답을 고쳐요 → KX.state.faq
   · 띄어쓰기 · 오타 · 발음이 조금 달라도 알아듣게 글자를 소리 단위(자모)로 나눠 비교해요
     예) 화장시 · 하장실 → 화장실 / 와이피이 → 와이파이 / 어름 → 얼음 / 돼요 · 되요
   · 답 안의 {가게이름} {영업시간} {전화번호} {주소} {대기} {결제수단} 은 매장 정보로 바뀌어요
   ========================================================================= */
(function () {
  'use strict';
  const KX = (window.KX = window.KX || {});

  /* ── 글자 다듬기 ── */
  const N = (s) => String(s || '').toLowerCase().replace(/[^0-9a-z가-힣ぁ-んァ-ヶー一-龥]/g, '');
  // 첫소리 · 가운뎃소리 · 끝소리 (헷갈리기 쉬운 소리는 같은 글자로 모아요)
  const CHO = 'ㄱㄱㄴㄷㄷㄹㅁㅂㅂㅅㅅㅇㅈㅈㅊㅋㅌㅍㅎ'; // ㄲ→ㄱ ㄸ→ㄷ ㅃ→ㅂ ㅆ→ㅅ ㅉ→ㅈ
  const JUNG = ['ㅏ', 'ㅔ', 'ㅑ', 'ㅖ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅞ', 'ㅞ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ']; // ㅐ→ㅔ ㅒ→ㅖ ㅙ·ㅚ→ㅞ
  // 받침은 소리 나는 대로 7개로 (ㅅ·ㅈ·ㅊ·ㅌ·ㅎ·ㅆ → ㄷ, ㅋ·ㄲ → ㄱ, ㅍ → ㅂ …)
  const JONG = ['', 'ㄱ', 'ㄱ', 'ㄱ', 'ㄴ', 'ㄴ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㄱ', 'ㅁ', 'ㄹ', 'ㄹ', 'ㄹ', 'ㅂ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅂ', 'ㄷ', 'ㄷ', 'ㅇ', 'ㄷ', 'ㄷ', 'ㄱ', 'ㄷ', 'ㅂ', 'ㄷ'];
  // 연음: 받침 뒤에 'ㅇ'으로 시작하는 글자가 오면 받침 소리가 넘어가요 (얼음 → 어름, 화장실이 → 화장시리)
  //   넘어가는 소리 (첫소리 줄 번호) — ㄳ·ㄵ 같은 겹받침은 뒤 글자만 넘어가요
  const MOVE = [-1, 0, 0, 9, 2, 12, 18, 3, 5, 0, 6, 7, 9, 16, 17, 18, 6, 7, 9, 9, 9, -1, 12, 14, 15, 16, 17, 18];
  const KEEP = [0, 0, 0, 1, 0, 4, 4, 0, 0, 8, 8, 8, 8, 8, 8, 8, 0, 0, 17, 0, 0, 21, 0, 0, 0, 0, 0, 0];
  function fold(s) {
    const t = N(s), sy = [];
    for (let i = 0; i < t.length; i++) {
      const c = t.charCodeAt(i) - 0xac00;
      sy.push(c < 0 || c > 11171 ? t[i] : [Math.floor(c / 588), Math.floor((c % 588) / 28), c % 28]);
    }
    for (let i = 0; i + 1 < sy.length; i++) {
      const a = sy[i], b = sy[i + 1];
      if (Array.isArray(a) && Array.isArray(b) && a[2] && b[0] === 11 && MOVE[a[2]] >= 0) { b[0] = MOVE[a[2]]; a[2] = KEEP[a[2]]; }
    }
    // ㅎ 첫소리(넘어간 ㅎ)는 소리가 거의 안 나서 ㅇ처럼 — 좋아 · 조아
    return sy.map((x) => (Array.isArray(x) ? (x[0] === 18 && x !== sy[0] ? 'ㅇ' : CHO[x[0]] === undefined ? '' : CHO[x[0]]) + JUNG[x[1]] + JONG[x[2]] : x)).join('');
  }
  function lev(a, b) {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let p = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[n];
  }
  // 손님 말(u) 안에 알아들을 말(k)과 가장 비슷한 부분 — 1이면 그대로 들어 있음
  function near(u, k) {
    if (!k) return 0;
    if (u.indexOf(k) > -1) return 1;
    if (k.length < 7) return 0; // 두 글자쯤 되는 짧은 말은 정확히 있어야 해요 (엉뚱하게 알아듣지 않게)
    let best = 0;
    for (let w = k.length - 1; w <= k.length + 1; w++) {
      if (w > u.length) { if (w === k.length - 1 || u.length >= k.length - 1) best = Math.max(best, 1 - lev(u, k) / Math.max(u.length, k.length)); continue; }
      for (let i = 0; i + w <= u.length; i++) best = Math.max(best, 1 - lev(u.slice(i, i + w), k) / Math.max(w, k.length));
    }
    return best;
  }

  /* ── 기본 질문 (관리자에서 고치면 KX.state.faq 에 저장돼요) ──
     act: 답 아래 버튼 — staff(직원에게 전하기) · pay(결제) · reco(추천 메뉴) · '' (추천 메뉴) */
  const F = (id, cat, q, keys, ko, en, act) => ({ id, on: true, cat, q, keys, a: { ko, en }, act: act || '' });
  const DEF = [
    F('toilet', '매장', '화장실은 어디예요?', '화장실, 하장실, 화장시, 변소, 볼일, 토일렛, toilet, restroom, bathroom, washroom, トイレ, お手洗い, 厕所, 洗手间, 卫生间', '화장실 위치는 직원에게 물어봐 주세요.', 'Please ask our staff where the restroom is.', 'staff'),
    F('wifi', '매장', '와이파이 비밀번호 알려 주세요', '와이파이, 와파, 와이피이, 와이파, 인터넷, 비번, 비밀번호, wifi, wi-fi, internet, password, ワイファイ, 無線, 无线, 密码', '와이파이 안내가 아직 등록되지 않았어요. 직원에게 물어봐 주세요.', 'Wi-Fi details are not posted yet. Please ask our staff.', 'staff'),
    F('parking', '매장', '주차할 수 있어요?', '주차, 차세워, 차댈, 차를어디, 발렛, parking, park, 駐車, 停车, 停車', '주차 안내는 직원에게 물어봐 주세요.', 'Please ask our staff about parking.', 'staff'),
    F('hours', '매장', '몇 시까지 해요?', '몇시까지, 몇시에닫, 몇시에문닫, 영업시간, 언제까지, 마감, 문닫, 몇시에열, 몇시에오픈, 오픈시간, 영업해, hours, closing, opening, 営業, 何時まで, 营业, 几点', '{영업시간} 영업해요.', 'We are open {영업시간}.'),
    F('address', '매장', '여기 주소가 어디예요?', '주소, 여기어디, 위치가, 어디에있, address, location, 住所, 地址', '여기 주소는 {주소}예요.', 'Our address is {주소}.'),
    F('tel', '매장', '가게 전화번호 알려 주세요', '전화번호, 가게번호, 매장번호, 연락처, phonenumber, 電話番号, 电话', '전화번호는 {전화번호}예요.', 'Our phone number is {전화번호}.'),
    F('seat', '매장', '자리는 어디 앉아요?', '자리, 좌석, 앉을, 이층, 2층, 테이블, seat, table, 席, 座位', '빈자리에 편하게 앉으시면 돼요.', 'Please take any free seat.'),
    F('selfbar', '매장', '물이랑 빨대는 어디 있어요?', '물어디, 물은어디, 물있, 물좀, 빨대, 냅킨, 휴지, 물티슈, 셀프바, 시럽어디, straw, napkin, water, ストロー, お水, 吸管, 纸巾', '물과 빨대, 냅킨은 셀프 바에 있어요. 못 찾으시면 직원에게 말씀해 주세요.', 'Water, straws and napkins are at the self bar.', 'staff'),
    F('outlet', '매장', '핸드폰 충전할 수 있어요?', '콘센트, 충전, 충전기, 멀티탭, outlet, charge, charger, コンセント, 充電, 充电', '충전은 직원에게 물어봐 주세요.', 'Please ask our staff about charging.', 'staff'),
    F('pet', '매장', '강아지 데리고 가도 돼요?', '강아지, 반려견, 반려동물, 애완, 고양이, dog, pet, ペット, 宠物, 寵物', '반려동물 동반은 직원에게 물어봐 주세요.', 'Please ask our staff about pets.', 'staff'),
    F('kids', '매장', '아기 의자 있어요?', '아기의자, 유아의자, 아이의자, 어린이의자, 키즈메뉴, 어린이메뉴, highchair, kidsmenu, 子供用, 儿童椅', '직원에게 말씀해 주시면 도와드릴게요.', 'Please ask our staff, they will help you.', 'staff'),
    F('wait', '주문', '얼마나 걸려요?', '얼마나걸, 얼마나기다, 오래걸, 몇분걸, 몇분기다, 몇분정도, 언제나와, 언제나오, 금방나와, 빨리나와, 기다려야, 대기, howlong, wait, 待ち, どのくらい, 多久, 要等', '지금 주문하면 약 {대기}분 걸려요.', 'It takes about {대기} minutes right now.'),
    F('pickup', '주문', '음식은 어디서 받아요?', '어디서받, 어디서가져, 어디로가, 받는곳, 픽업, 번호부르, 진동벨, 갖다주, 가져다주, pickup, pickitup, 受け取, 取餐, 在哪拿', '주문 번호가 화면에 뜨면 카운터에서 받아 가세요.', 'Please pick up at the counter when your number is called.'),
    F('takeok', '주문', '포장도 돼요?', '포장되, 포장도되, 포장도가능, 포장가능, 포장할수, 테이크아웃되, 가져갈수, togook, cantakeout', '네, 포장도 돼요. 결제할 때 ‘포장’을 고르시면 돼요.', 'Yes, take-out is available. Choose "To go" at checkout.'),
    F('custom', '주문', '얼음 적게 / 덜 달게 해 주세요', '얼음적게, 얼음조금, 얼음빼, 얼음많이, 덜달게, 달지않게, 연하게, 진하게, 샷추가, 시럽빼, 시럽추가, 뜨겁게, lessice, noice, lesssweet, extrashot, 氷少なめ, 少冰, 少糖', '메뉴를 고를 때 옵션에서 바꿀 수 있어요. 옵션에 없으면 직원에게 전해 드릴게요.', 'You can change it in the options. If it is not there, I can tell the staff.', 'staff'),
    F('decaf', '주문', '디카페인 있어요?', '디카페인, 디카페, 디캐프, 카페인없, decaf, caffeinefree, デカフェ, 低咖啡因', '디카페인은 메뉴 옵션에서 볼 수 있어요. 없으면 직원에게 물어봐 드릴게요.', 'Check the menu options for decaf, or I can ask the staff.', 'staff'),
    F('payways', '결제', '카드 돼요? 현금 돼요?', '카드되, 카드결제되, 카드가능, 현금되, 현금결제, 현금가능, 페이되, 결제수단, 뭘로결제, 어떻게결제, 삼성페이되, 애플페이되, 카카오페이되, 계좌이체, 해외카드, paywith, cashok, creditcard, 使えますか, 可以刷卡', '결제는 {결제수단} 중에서 고르실 수 있어요.', 'You can pay by {결제수단}.', 'pay'),
    F('receipt', '결제', '영수증 주세요', '영수증, 현금영수증, 세금계산서, receipt, レシート, 領収書, 小票, 发票, 發票', '결제가 끝나면 영수증을 고를 수 있어요. 현금영수증은 직원에게 말씀해 주세요.', 'You can choose a receipt after paying.'),
    F('points', '결제', '포인트 적립돼요?', '포인트, 적립, 마일리지, 스탬프, 멤버십, points, stamp, membership, ポイント, 积分, 積分', '결제할 때 전화번호를 입력하면 포인트가 쌓여요.', 'Enter your phone number when paying to earn points.'),
    F('promo', '결제', '할인이나 이벤트 있어요?', '할인, 이벤트, 프로모션, 세일, 원플러스원, 1+1, 쿠폰, discount, sale, event, promotion, coupon, 割引, セール, 打折, 优惠', '지금 하는 행사는 첫 화면 공지에서 볼 수 있어요.', 'Current offers are on the notice card on the home screen.'),
    F('refund', '결제', '주문을 잘못했어요 / 환불해 주세요', '환불, 결제취소, 주문취소, 잘못주문, 잘못시켰, 잘못눌, refund, 返金, 退款', '결제한 주문은 카운터 직원이 취소해 드려요. 직원에게 전해 드릴까요?', 'Paid orders can be canceled by the staff at the counter.', 'staff'),
    F('delivery', '기타', '배달도 돼요?', '배달, 배민, 배달의민족, 쿠팡이츠, 요기요, delivery, 配達, 外卖', '배달은 직원에게 물어봐 주세요.', 'Please ask our staff about delivery.', 'staff'),
    F('group', '기타', '단체 주문이나 예약 돼요?', '예약, 단체, 대량주문, 대량, 미리주문, reserve, reservation, 予約, 预约, 預約', '예약과 단체 주문은 직원에게 물어봐 주세요.', 'Please ask our staff about reservations.', 'staff'),
    F('hello', '기타', '안녕 / 너 누구야?', '안녕, 누구야, 너누구, 이름이뭐, 넌누구, hello, whoareyou, こんにちは, 你好', '안녕하세요! 저는 주문을 도와드리는 리젠이예요. 드시고 싶은 메뉴를 말씀해 주세요.', 'Hello! I can help you order. Tell me what you would like.', 'reco'),
    F('thanks', '기타', '고마워요', '고마워, 고맙, 감사, 땡큐, 땡스, thank, ありがとう, 谢谢, 謝謝', '천만에요! 더 필요하신 게 있으면 말씀해 주세요.', 'You are welcome! Anything else?')
  ];
  const CATS = ['매장', '주문', '결제', '기타'];

  // 사장님이 아직 안 고쳤으면 기본 질문을 써요 (저장은 관리자에서 고칠 때 — 그래야 기본 질문이 나중에 좋아져도 그대로 받아요)
  let base = null;
  function list() {
    const s = KX.state || {};
    return Array.isArray(s.faq) ? s.faq : base || (base = JSON.parse(JSON.stringify(DEF)));
  }
  function own() { const s = KX.state; if (!Array.isArray(s.faq)) s.faq = list(); return s.faq; }
  const keysOf = (f) => String(f.keys || '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean);

  /* 가장 잘 맞는 질문 찾기 → { f, s } (s: 1 = 그대로 들어 있음, 0.8 이상 = 거의 같음) */
  function match(text) {
    const raw = String(text || '').toLowerCase(), u = fold(text);
    if (u.length < 2) return null;
    let best = null;
    list().forEach((f) => {
      if (f.on === false) return;
      keysOf(f).concat(f.q ? [f.q] : []).forEach((k, i, arr) => {
        let s;
        const isQ = i === arr.length - 1 && f.q && k === f.q;
        if (/^[a-z0-9 \-+]+$/i.test(k) && k.replace(/[^a-z]/gi, '').length <= 4) {
          // 짧은 영어 낱말은 낱말 그대로 있어야 해요 (hi → this 처럼 잘못 알아듣지 않게)
          s = new RegExp('(^|[^a-z])' + k.toLowerCase().replace(/[^a-z0-9]/g, '') + '([^a-z]|$)').test(raw.replace(/[^a-z0-9]+/g, ' ')) ? 1 : 0;
        } else if (isQ) {
          // 대표 질문과 통째로 비교 (띄어쓰기 · 끝말이 달라도)
          const q = fold(k); s = q.length >= 6 ? 1 - lev(u, q) / Math.max(u.length, q.length) : 0; if (s < 0.75) s = 0;
        } else s = near(u, fold(k));
        if (!s) return;
        const w = s + Math.min(fold(k).length, 12) / 200; // 같은 점수면 더 긴 말이 이겨요
        if (!best || w > best.w) best = { f, s, w, k };
      });
    });
    return best && best.s >= 0.7 ? best : null;
  }

  /* 답 만들기 — 빈칸을 매장 정보로 채워요 */
  function answer(f, L, ctx) {
    const st = (KX.state && KX.state.store) || {}, c = ctx || {};
    const a = f.a || {};
    let t = (L && L !== 'ko' && (a[L] || a.en)) || a.ko || '';
    const hr = st.hours && st.hours.open ? st.hours.open + ' ~ ' + st.hours.close : '';
    const fill = { 가게이름: st.name || '', 영업시간: hr || (L === 'ko' || !L ? '정해진 시간에' : 'during business hours'), 전화번호: st.tel || '', 주소: st.address || '', 대기: c.wait != null ? c.wait : 5, 결제수단: c.methods || '' };
    Object.keys(fill).forEach((k) => { t = t.split('{' + k + '}').join(fill[k]); });
    return t;
  }

  /* 못 알아들은 말 모아 두기 → 관리자 '자주 묻는 질문'에서 질문으로 바꿀 수 있어요 */
  function miss(text) {
    const s = KX.state; if (!s) return;
    const t = String(text || '').trim(); if (!t || t.length > 80) return;
    s.faqMiss = (s.faqMiss || []).filter((m) => m.t !== t);
    s.faqMiss.unshift({ t, ts: Date.now() });
    s.faqMiss = s.faqMiss.slice(0, 50);
    try { KX.save && KX.save('faq-miss'); } catch (e) { /* 저장 못 해도 대화는 계속 */ }
  }
  function hit(f) { f.hits = (f.hits || 0) + 1; }

  KX.faq = { list, own, match, answer, miss, hit, fold, near, keysOf, DEF, CATS, reset: () => { delete KX.state.faq; base = null; return list(); } };
})();
