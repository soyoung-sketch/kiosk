/* =========================================================================
   points.js — 포인트 (휴대폰 번호만 넣으면 바로 가입)
   · 키오스크 · 포스 · 관리자 화면이 함께 써요 (KX.state.members)
   · 적립률 · 쓰는 최소 포인트 · 가입 축하 포인트는 매장 설정에서 (store.points)
   · [API] 여러 기기·여러 매장이 같은 회원을 쓰려면 서버 회원 DB와 연결해요
   ========================================================================= */
(function () {
  'use strict';
  const KX = (window.KX = window.KX || {});
  const DEF = { on: true, rate: 5, minUse: 1000, unit: 100, welcome: 500, consent: true };

  const P = (KX.pts = {});
  P.cfg = () => { const st = KX.state.store; st.points = Object.assign({}, DEF, st.points); return st.points; };
  P.on = () => P.cfg().on !== false;
  P.norm = (s) => String(s || '').replace(/\D/g, '');
  P.valid = (s) => /^01[016789]\d{7,8}$/.test(P.norm(s));
  // 보여줄 땐 가운데를 가려요 (010-••••-1234)
  P.mask = (s) => { const d = P.norm(s); return d.length < 10 ? d : d.slice(0, 3) + '-••••-' + d.slice(-4); };
  P.fmt = (s) => { const d = P.norm(s); if (d.length <= 3) return d; if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3); return d.slice(0, 3) + '-' + d.slice(3, d.length - 4) + '-' + d.slice(-4); };
  P.list = () => (KX.state.members = KX.state.members || []);
  P.find = (s) => { const d = P.norm(s); return P.list().find((m) => m.phone === d) || null; };
  // 가입 (이미 있으면 그대로) → { m, isNew }
  P.join = function (s) {
    const d = P.norm(s); let m = P.find(d);
    if (m) return { m, isNew: false };
    const w = Number(P.cfg().welcome) || 0;
    m = { phone: d, pts: w, joined: Date.now(), last: 0, visits: 0, spent: 0, hist: w ? [{ ts: Date.now(), d: w, why: '가입 축하' }] : [] };
    P.list().unshift(m);
    return { m, isNew: true };
  };
  P.earnOf = (paid) => Math.floor((Math.max(0, paid) * (Number(P.cfg().rate) || 0)) / 100);
  // 쓸 수 있는 포인트 (최소 포인트 이상 · 단위로 끊어서 · 결제 금액까지)
  P.usable = (m, total) => { const c = P.cfg(), u = Math.max(1, Number(c.unit) || 1); if (!m || m.pts < (Number(c.minUse) || 0)) return 0; return Math.floor(Math.min(m.pts, total) / u) * u; };
  // 결제가 끝나면: 쓴 만큼 빼고, 낸 돈만큼 쌓아요 → 쌓인 포인트
  P.settle = async function (phone, o) {
    const m = P.find(phone); if (!m) return 0;
    const used = Math.min(m.pts, o.used || 0), earn = P.earnOf(o.paid);
    if (used) m.hist.unshift({ ts: Date.now(), d: -used, why: '사용', no: o.no, src: o.src });
    if (earn) m.hist.unshift({ ts: Date.now(), d: earn, why: '적립', no: o.no, src: o.src });
    m.hist = m.hist.slice(0, 80);
    m.pts = m.pts - used + earn; m.visits++; m.spent += o.paid || 0; m.last = Date.now();
    await KX.save('members');
    return earn;
  };
  // 관리자가 직접 더하거나 빼기
  P.adjust = async function (phone, delta, why) {
    const m = P.find(phone); if (!m || !delta) return;
    const before = m.pts; m.pts = Math.max(0, m.pts + delta); // 잔액보다 많이 빼면 0까지만 — 내역도 실제로 빠진 만큼
    m.hist.unshift({ ts: Date.now(), d: m.pts - before, why: why || '직접 조정' });
    await KX.save('members');
  };
})();
