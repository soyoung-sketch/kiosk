/* =========================================================
   studio.js — 관리자 '배너 만들기' 꾸미기 창
   관리자 화면이 studio.html 을 창 위(iframe)에 띄우면, 키오스크 편집의 꾸미기 도구
   (견본 · 글자 · 사진 · 스티커 · 그림자 · 바닥 그림자 · 버튼 링크 …)로 배너를 만들어 저장해요.
   저장하면 부모 창에 { kx: 'studio', id } 를 보내고, 취소하면 { kx: 'studio', id: null } 을 보내요.
   ========================================================= */
(function () {
  'use strict';
  const KX = window.KX;
  const qs = new URLSearchParams(location.search);
  // 배너 크기 (가로 1080 기준)
  const SIZES = [{ v: 9 / 16, l: '세로 전체' }, { v: 1, l: '정사각' }, { v: 1080 / 760, l: '가로 배너' }, { v: 16 / 9, l: '와이드' }];
  const near = (ar) => SIZES.reduce((a, s) => (Math.abs(s.v - ar) < Math.abs(a.v - ar) ? s : a), SIZES[0]).v;
  const tell = (id) => { try { parent.postMessage({ kx: 'studio', id }, '*'); } catch (e) {} };

  // 화면 맞추기 — 1080 폭 무대를 창 크기에 맞춰 줄여요 (꾸미기 창은 키오스크 크기 기준이라)
  function fit(stage) {
    const W = 1080, H = Math.max(1240, Math.round(W * innerHeight / innerWidth));
    const k = Math.min(innerWidth / W, innerHeight / H);
    Object.assign(stage.style, { width: W + 'px', height: H + 'px', transform: 'translate(-50%,-50%) scale(' + k + ')' });
  }

  async function boot() {
    const stage = document.getElementById('stage');
    KX.uiRoot = stage;
    await KX.load();
    KX.lang = 'ko';
    KX.applyTheme(stage, KX.state.theme); KX.applyTheme(document.documentElement, KX.state.theme);
    fit(stage); addEventListener('resize', KX.debounce(() => fit(stage), 120));
    if (!KX.auth.ok()) { tell(null); return; }
    const id = qs.get('id');
    const old = id && (KX.state.banners || []).find((b) => b.id === id && b.kind === 'deco');
    const slide = old ? { src: old.src || '', bg: old.bg, deco: KX.clone(old.deco || { layers: [] }) } : { bg: '#F8EFE7', deco: { layers: [] } };
    const ar0 = old ? near(old.ar || 9 / 16) : 9 / 16;
    const ok = await KX.strip.studio(slide, ar0, { title: old ? '배너 고치기' : '배너 만들기', sub: '견본으로 시작하거나 글자 · 사진 · 스티커를 올려요 · 끌어서 옮기고 모서리 ●로 크기를 바꿔요', ok: '배너 저장', sizes: SIZES, stageH: 600 });
    if (!ok) return tell(null);
    // 이름: 가장 큰 글자 레이어
    const texts = (slide.deco.layers || []).filter((L) => L.type === 'text' && String(L.text || '').trim()).sort((a, b) => (b.s || 0) - (a.s || 0));
    const name = texts.length ? String(texts[0].text).replace(/\n/g, ' ').slice(0, 30) : '꾸민 배너';
    const ar = slide.ar || ar0;
    const bn = old || { id: KX.uid('bn'), kind: 'deco' };
    Object.assign(bn, { kind: 'deco', name, ar, bg: slide.bg, src: slide.src || '', deco: slide.deco, spec: { w: 1080, h: Math.round(1080 / ar) }, ts: Date.now() });
    if (!old) KX.state.banners.unshift(bn);
    await KX.save('banners');
    tell(bn.id);
  }
  boot();
})();
