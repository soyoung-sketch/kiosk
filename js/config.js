/* =========================================================
   config.js — 서버 주소 모음. 비어 있으면 데모 모드(이 기기 안에서만 동작)
   ========================================================= */
window.KX_CONFIG = {
  aiUrl: '',        // [API] POST {question, context} → {text}  (서버에서 Claude API 호출. 키는 절대 브라우저에 두지 마세요)
  translateUrl: '', // [API] POST {text, to} → {text}
  taxSendUrl: ''    // [API] POST {email, from, to} → 서버가 매출 자료를 메일로 발송
};
