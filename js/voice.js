/* =========================================================================
   voice.js — 말로 주문하기 (AI 없이, 키오스크 안의 메뉴를 읽어서 알아들어요)
   · "연유라떼 따뜻하게 세 잔 담아줘" → 메뉴 · 옵션 · 수량을 찾아 장바구니에
   · 꼭 골라야 하는 옵션이 빠졌으면 물어봐요 (따뜻하게 / 시원하게 …)
   · 다 고르면 매장 / 포장 → 주문 확인 → 결제 수단 → 결제까지
   · 한국어 · English · 日本語 · 中文 — 손님이 쓴 말의 언어로 대답해요
   · 말하기: 브라우저 음성 인식(Web Speech) · 안 되면 글로 써도 돼요
   ========================================================================= */
(function () {
  'use strict';
  const KX = (window.KX = window.KX || {});
  const { $, h, esc, ui } = KX;
  const LANGS = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' };
  const LNAME = { ko: '한국어', en: 'English', ja: '日本語', zh: '中文' };

  /* ── 글자 다듬기 ─────────────────────────────────────────── */
  const N = (s) => String(s || '').toLowerCase().replace(/[^0-9a-z가-힣ぁ-んァ-ヶー一-龥]/g, '');
  // 쓴 글의 언어 알아채기
  function detect(t) {
    const s = String(t);
    if (/[가-힣]/.test(s)) return 'ko';
    if (/[ぁ-んァ-ヶ]/.test(s)) return 'ja';
    if (/[一-龥]/.test(s)) return 'zh';
    if (/[a-z]{2,}/i.test(s)) return 'en';
    return null;
  }

  /* ── 말 모음 (4개 언어) ─────────────────────────────────── */
  const M = {
    ko: {
      nf: '{x}는 지금 메뉴에 없어요.', nfSug: ' 비슷한 메뉴로 {l} 있어요.', already: '{x}는 이미 담았어요.', staffAsk: '직원에게 전할 말을 해 주세요.', staffSent: '직원에게 이렇게 전했어요.\n“{m}”\n곧 직원이 와서 도와드릴 거예요. 그동안 주문을 이어서 하셔도 돼요.', staffCall: '직원을 불렀어요. 곧 와서 도와드릴 거예요.', title: '말로 주문하기', sub: '메뉴 이름과 수량을 말해 주세요', mic: '눌러서 말하기', hear: '듣고 있어요…', noMic: '마이크를 쓸 수 없어요', noMicT: '이 화면에서는 마이크를 쓸 수 없어요. 아래 칸에 글로 써 주세요.', ph: '여기에 써도 돼요 (예: 연유라떼 따뜻하게 세 잔)', send: '보내기', sndOn: '소리 켜짐', sndOff: '소리 꺼짐', stop: '그만하기',
      cartN: '담은 메뉴 {n}개', cart0: '아직 담은 메뉴가 없어요',
      hi: '안녕하세요! 무엇을 드릴까요?\n예) “연유라떼 따뜻하게 세 잔 주세요”', again: '이어서 주문할게요. 무엇을 드릴까요?',
      added: '{x} {n}개를 담았어요.', more: '더 주문하실 게 있으세요?', soldout: '죄송해요, {x}는 지금 품절이에요.',
      askTemp: '{x}, {a} 드릴까요?', askOr: ' 드릴까요, ', askOpt: '{x} — {g} 어떻게 할까요?',
      empty: '아직 담은 메뉴가 없어요. 무엇을 드릴까요?', askType: '매장에서 드시고 가세요, 포장해 가세요?',
      take: '포장으로 ', dine: '매장에서 드시는 걸로 ', confirm: '주문 확인할게요.\n{l}\n모두 {t}이에요. 이대로 결제할까요?',
      askPay: '어떻게 결제하시겠어요?', payNow: '{m}로 결제할게요. ', payCard: '카드를 꽂아 주세요.', paySimple: '휴대폰 화면을 보여 주세요.', payCounter: '카운터에서 결제해 주세요.', payWait: '잠시만요.',
      cartList: '지금 담은 메뉴예요.\n{l}\n모두 {t}이에요. 더 주문하실 게 있으세요?', which: '어떤 메뉴를 말씀하신 걸까요?',
      skip: '알겠어요, 그 메뉴는 빼 둘게요. 다른 걸 주문하시겠어요?', retry: '알겠어요. 다시 말씀해 주세요.', change: '무엇을 바꿀까요? 빼실 메뉴나 더 드실 메뉴를 말씀해 주세요.',
      price: '{x}는 {t}이에요. 담아 드릴까요?', removed: '{x} 뺐어요. 더 바꾸실 게 있으세요?', notIn: '장바구니에 그 메뉴가 없어요.', cleared: '장바구니를 모두 비웠어요. 무엇을 드릴까요?',
      goOn: '네, 말씀해 주세요.', setTake: '포장으로 할게요. 무엇을 드릴까요?', setDine: '매장에서 드시는 걸로 할게요. 무엇을 드릴까요?',
      reco: '오늘은 {l} 인기예요. 하나 담아 드릴까요?', menu: '메뉴는 {l} 이렇게 있어요. 드시고 싶은 메뉴 이름을 말씀해 주세요.',
      help: '이렇게 말씀해 보세요.\n“아메리카노 아이스로 두 잔”\n“연유라떼 따뜻하게 하나”\n“장바구니 보여줘” · “결제할게요”', sorry: '죄송해요, 잘 못 알아들었어요.\n메뉴 이름과 수량을 말씀해 주세요. 예) 아메리카노 두 잔',
      iSpicy0: '{x}은(는) 맵지 않아요.', iSpicy: '{x}은(는) 매운 정도가 {n}단계예요. ({w})', iKcal: '{x}은(는) {n}kcal예요.', iKcal0: '{x}의 칼로리 정보는 아직 없어요.',
      iAl: '{x}에는 {l}이(가) 들어 있어요.\n알레르기가 있으시면 직원에게 꼭 한 번 더 확인해 주세요.', iAl0: '{x}에는 등록된 알레르기 정보가 없어요.\n알레르기가 있으시면 직원에게 꼭 확인해 주세요.',
      iAlYes: '네, {x}에는 {a}이(가) 들어 있어요.', iAlNo: '등록된 정보로는 {x}에 {a}이(가) 없어요.\n그래도 알레르기가 있으시면 직원에게 꼭 확인해 주세요.',
      iDesc0: '{x}은(는) {t}이에요. 자세한 설명은 아직 없어요.', iVegan: '네, {x}은(는) 비건 메뉴예요.', iVegan0: '{x}은(는) 비건 메뉴로 등록되어 있지 않아요.', iOpt: '{x}은(는) 이렇게 고를 수 있어요.\n{l}', iOpt0: '{x}은(는) 따로 고를 옵션이 없어요.', iMore: '\n하나 담아 드릴까요?',
      faqAsk: '혹시 “{q}” 물어보신 거예요?', sorry2: '제가 자꾸 못 알아듣네요. 직원에게 전해 드릴까요?\n아니면 메뉴 이름을 천천히 말씀해 주세요.',
      c: { staff: '직원에게 전하기', pay: '결제할게요', more: '더 주문할게요', cart: '장바구니 보여줘', dine: '매장에서 먹을게요', take: '포장할게요', yesPay: '네, 결제할게요', noChange: '아니요, 바꿀게요', yesOne: '네, 하나 담아 줘', no: '아니요', yesQ: '네, 맞아요' },
      hot: '따뜻하게', ice: '시원하게', sep: ', ', unit: '개'
    },
    en: {
      nf: "Sorry, we don't have {x}.", nfSug: ' Similar: {l}.', already: '{x} is already in your cart.', staffAsk: 'What would you like me to tell the staff?', staffSent: 'I passed this on to the staff:\n“{m}”\nSomeone will come to help you shortly. You can keep ordering meanwhile.', staffCall: "I've called a staff member. They'll be with you shortly.", title: 'Order by voice', sub: 'Say the menu name and how many', mic: 'Tap to speak', hear: 'Listening…', noMic: 'Microphone unavailable', noMicT: 'The microphone is not available here. Please type below.', ph: 'You can also type (e.g. two iced americanos)', send: 'Send', sndOn: 'Sound on', sndOff: 'Sound off', stop: 'Close',
      cartN: '{n} items in cart', cart0: 'Your cart is empty',
      hi: 'Hello! What would you like?\ne.g. “Two iced americanos, please”', again: "Let's continue. What would you like?",
      added: 'Added {n} × {x}.', more: 'Anything else?', soldout: 'Sorry, {x} is sold out right now.',
      askTemp: '{x} — would you like it {a}?', askOr: ' or ', askOpt: '{x} — which {g} would you like?',
      empty: 'Your cart is empty. What would you like?', askType: 'For here or to go?',
      take: 'To go. ', dine: 'For here. ', confirm: "Here's your order.\n{l}\nThe total is {t}. Shall I proceed to payment?",
      askPay: 'How would you like to pay?', payNow: 'Paying with {m}. ', payCard: 'Please insert your card.', paySimple: 'Please show your phone.', payCounter: 'Please pay at the counter.', payWait: 'One moment.',
      cartList: "Here's your cart.\n{l}\nThe total is {t}. Anything else?", which: 'Which one did you mean?',
      skip: "Okay, I'll skip that one. Anything else?", retry: 'Okay, please say it again.', change: 'What would you like to change? Tell me what to remove or add.',
      price: '{x} is {t}. Shall I add one?', removed: 'Removed {x}. Anything else to change?', notIn: "That item isn't in your cart.", cleared: 'Your cart is cleared. What would you like?',
      goOn: 'Sure, go ahead.', setTake: 'To go, got it. What would you like?', setDine: 'For here, got it. What would you like?',
      reco: 'Popular today: {l}. Shall I add one?', menu: 'We have {l}. Tell me the menu name you want.',
      help: 'Try saying:\n“Two iced americanos”\n“One hot condensed latte”\n“Show my cart” · “Checkout”', sorry: "Sorry, I didn't catch that.\nPlease say the menu name and how many. e.g. two americanos",
      iSpicy0: '{x} is not spicy.', iSpicy: '{x} is spice level {n}. ({w})', iKcal: '{x} has {n} kcal.', iKcal0: 'No calorie info for {x} yet.',
      iAl: '{x} contains {l}.\nIf you have allergies, please check with our staff.', iAl0: 'No allergen info is registered for {x}.\nIf you have allergies, please check with our staff.',
      iAlYes: 'Yes, {x} contains {a}.', iAlNo: 'By our records {x} has no {a}.\nIf you have allergies, please check with our staff.',
      iDesc0: '{x} is {t}. No description yet.', iVegan: 'Yes, {x} is vegan.', iVegan0: '{x} is not marked as vegan.', iOpt: 'Options for {x}:\n{l}', iOpt0: '{x} has no options.', iMore: '\nShall I add one?',
      faqAsk: 'Did you mean “{q}”?', sorry2: "Sorry, I keep missing it. Shall I tell the staff?\nOr say the menu name slowly.",
      c: { staff: 'Tell the staff', pay: 'Checkout', more: 'Order more', cart: 'Show my cart', dine: 'For here', take: 'To go', yesPay: 'Yes, pay now', noChange: 'No, change it', yesOne: 'Yes, add one', no: 'No', yesQ: 'Yes' },
      hot: 'hot', ice: 'iced', sep: ', ', unit: ''
    },
    ja: {
      nf: '{x}は今メニューにありません。', nfSug: ' 似たメニューは{l}です。', already: '{x}はもうカートに入っています。', staffAsk: 'スタッフに伝えたいことをどうぞ。', staffSent: 'スタッフにこう伝えました。\n「{m}」\nまもなくスタッフが参ります。その間もご注文いただけます。', staffCall: 'スタッフを呼びました。まもなく参ります。', title: '音声で注文', sub: 'メニュー名と数を話してください', mic: '押して話す', hear: '聞いています…', noMic: 'マイクが使えません', noMicT: 'この画面ではマイクが使えません。下の欄に入力してください。', ph: '入力もできます（例：アイスアメリカーノ2杯）', send: '送信', sndOn: '音声オン', sndOff: '音声オフ', stop: '閉じる',
      cartN: 'カート {n}点', cart0: 'カートは空です',
      hi: 'いらっしゃいませ！ご注文をどうぞ。\n例）「アイスアメリカーノを2杯ください」', again: '続けてご注文をどうぞ。',
      added: '{x}を{n}点カートに入れました。', more: 'ほかにご注文はありますか？', soldout: '申し訳ありません、{x}は売り切れです。',
      askTemp: '{x}は{a}になさいますか？', askOr: 'と', askOpt: '{x}の{g}はどうなさいますか？',
      empty: 'カートは空です。ご注文をどうぞ。', askType: '店内でお召し上がりですか、お持ち帰りですか？',
      take: 'お持ち帰りで、', dine: '店内で、', confirm: 'ご注文の確認です。\n{l}\n合計{t}です。お支払いに進みますか？',
      askPay: 'お支払い方法はどうなさいますか？', payNow: '{m}でお支払いします。', payCard: 'カードを差し込んでください。', paySimple: 'スマホの画面を見せてください。', payCounter: 'カウンターでお支払いください。', payWait: '少々お待ちください。',
      cartList: '現在のカートです。\n{l}\n合計{t}です。ほかにご注文は？', which: 'どちらのメニューですか？',
      skip: 'かしこまりました、そのメニューは外します。ほかにご注文は？', retry: 'もう一度お願いします。', change: '何を変更しますか？外すメニューや追加するメニューをどうぞ。',
      price: '{x}は{t}です。おひとつ入れますか？', removed: '{x}を外しました。ほかに変更は？', notIn: 'そのメニューはカートにありません。', cleared: 'カートを空にしました。ご注文をどうぞ。',
      goOn: 'はい、どうぞ。', setTake: 'お持ち帰りですね。ご注文をどうぞ。', setDine: '店内ですね。ご注文をどうぞ。',
      reco: '本日の人気は{l}です。おひとついかがですか？', menu: 'メニューは{l}があります。メニュー名をどうぞ。',
      help: 'こう話してみてください。\n「アイスアメリカーノ2杯」\n「ホットの練乳ラテひとつ」\n「カートを見せて」・「会計」', sorry: 'すみません、聞き取れませんでした。\nメニュー名と数をどうぞ。例）アメリカーノ2杯',
      c: { staff: 'スタッフに伝える', pay: 'お会計', more: '追加で注文', cart: 'カートを見せて', dine: '店内で', take: '持ち帰り', yesPay: 'はい、会計します', noChange: 'いいえ、変更します', yesOne: 'はい、ひとつ', no: 'いいえ', yesQ: 'はい' },
      hot: 'ホット', ice: 'アイス', sep: '、', unit: '点'
    },
    zh: {
      nf: '抱歉，没有{x}。', nfSug: ' 类似的有{l}。', already: '{x}已经在购物车里了。', staffAsk: '请说出要转告店员的话。', staffSent: '已转告店员：\n“{m}”\n店员马上过来帮您。您可以继续点餐。', staffCall: '已呼叫店员，马上就来。', title: '语音点餐', sub: '请说出菜品名称和数量', mic: '按住说话', hear: '正在听…', noMic: '无法使用麦克风', noMicT: '此画面无法使用麦克风，请在下方输入。', ph: '也可以输入（例：两杯冰美式）', send: '发送', sndOn: '声音开', sndOff: '声音关', stop: '关闭',
      cartN: '购物车 {n} 件', cart0: '购物车是空的',
      hi: '您好！请问要点什么？\n例：“两杯冰美式”', again: '请继续点餐。',
      added: '已加入 {x} {n} 份。', more: '还需要别的吗？', soldout: '抱歉，{x} 已售罄。',
      askTemp: '{x} 要{a}吗？', askOr: '还是', askOpt: '{x} 的{g}要哪种？',
      empty: '购物车是空的。请问要点什么？', askType: '堂食还是打包？',
      take: '打包，', dine: '堂食，', confirm: '确认一下您的订单。\n{l}\n共 {t}。现在付款吗？',
      askPay: '请问怎么付款？', payNow: '使用{m}付款。', payCard: '请插入银行卡。', paySimple: '请出示手机付款码。', payCounter: '请到柜台付款。', payWait: '请稍等。',
      cartList: '这是您的购物车。\n{l}\n共 {t}。还需要别的吗？', which: '请问是哪一个？',
      skip: '好的，这个先不点。还需要别的吗？', retry: '好的，请再说一遍。', change: '要修改什么？请说要删除或添加的菜品。',
      price: '{x} 是 {t}。要来一份吗？', removed: '已删除 {x}。还要修改吗？', notIn: '购物车里没有这个菜品。', cleared: '购物车已清空。请问要点什么？',
      goOn: '好的，请说。', setTake: '好的，打包。请问要点什么？', setDine: '好的，堂食。请问要点什么？',
      reco: '今天人气菜品：{l}。要来一份吗？', menu: '我们有{l}。请说出想要的菜品名称。',
      help: '可以这样说：\n“两杯冰美式”\n“一杯热的炼乳拿铁”\n“看看购物车” · “结账”', sorry: '抱歉，没听清楚。\n请说出菜品名称和数量。例：两杯美式',
      c: { staff: '转告店员', pay: '结账', more: '继续点餐', cart: '看看购物车', dine: '堂食', take: '打包', yesPay: '好的，付款', noChange: '不，要修改', yesOne: '好，来一份', no: '不用', yesQ: '是的' },
      hot: '热的', ice: '冰的', sep: '、', unit: '份'
    }
  };

  /* ── 숫자 (한 잔 · two · 2杯 · 两杯 …) ─────────────────── */
  const NUMW = { 한: 1, 하나: 1, 두: 2, 둘: 2, 세: 3, 셋: 3, 석: 3, 네: 4, 넷: 4, 넉: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10 };
  const ENW = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, couple: 2, single: 1, double: 2 };
  const CJK = { 一: 1, 二: 2, 两: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
  const JAW = { ひと: 1, ふた: 2, みっ: 3, よっ: 4, いつ: 5, むっ: 6, なな: 7, やっ: 8, ここの: 9 };
  const COUNTER = '(?:잔|개|컵|그릇|인분|접시|병|조각|판|세트|명|캔|봉지|팩|박스|마리|줄|스쿱)';
  function qtyOf(text) {
    const t = String(text);
    let m = t.match(/(\d{1,2})\s*(?:잔|개|컵|그릇|인분|접시|병|조각|판|세트|명|캔|杯|個|个|つ|本|皿|份|碗|瓶|点|x|×|cups?|pcs?)?/i);
    if (m) return Math.max(1, Math.min(50, Number(m[1])));
    m = t.match(new RegExp('(열\\s*(?:한|하나|두|둘|세|셋|네|넷|다섯|여섯|일곱|여덟|아홉)|한|하나|두|둘|세|셋|석|네|넷|넉|다섯|여섯|일곱|여덟|아홉|열)\\s*' + COUNTER));
    if (m) { const w = m[1].replace(/\s/g, ''); if (w.length > 1 && w[0] === '열' && NUMW[w.slice(1)]) return 10 + NUMW[w.slice(1)]; return NUMW[w] || 1; }
    m = t.match(/(?:^|\s)(하나|둘|셋|넷|다섯|여섯|일곱|여덟|아홉|열)(?:\s|$|요|만|씩)/); if (m) return NUMW[m[1]];
    m = t.match(/\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten|couple|single|double)\b/i);
    if (m && !(/^an?$/i.test(m[1]) && !/\b(an?)\s+\w/i.test(t))) return ENW[m[1].toLowerCase()];
    m = t.match(/([一二两兩三四五六七八九十])\s*(?:杯|個|个|つ|本|皿|份|碗|瓶|点)/); if (m) return CJK[m[1]];
    m = t.match(/(ひと|ふた|みっ|よっ|いつ|むっ|なな|やっ|ここの)つ/); if (m) return JAW[m[1]];
    return 0; // 말 안 했으면 0 (기본 1)
  }
  // 몇 번째 (첫 번째 · 2번 · first · 一番目 · 第一个 …)
  function ordinalOf(text, n) {
    const u = N(text);
    if (/마지막|맨뒤|뒤에꺼|뒤에거|끝에|last|最後|最后/.test(u)) return n - 1;
    const m = u.match(/(\d)(?:번|番|个|號|号)/); if (m) return Number(m[1]) - 1;
    const W = [['첫', '처음', '앞에꺼', '앞에거', 'first', '一番', '第一', '最初'], ['두번째', '둘째', 'second', '二番', '第二'], ['세번째', '셋째', 'third', '三番', '第三'], ['네번째', '넷째', 'fourth', '四番', '第四']];
    for (let i = 0; i < W.length; i++) if (W[i].some((w) => u.indexOf(w) > -1)) return i;
    return -1;
  }

  /* ── 옵션 비슷한 말 ─────────────────────────────────────── */
  const OPT_SYN = [
    { k: 'hot', test: /^hot$|핫|따뜻|热|ホット/i, w: ['따뜻하게', '따듯하게', '뜨겁게', '뜨거운거', '따뜻한거', '따뜻', '따듯', '뜨겁', '뜨거', '뜨건', '뜨끈', '따끈', '데워', '핫', 'hot', 'warm', '뜨아', 'ホット', '温か', 'あったか', '热', '温'] },
    { k: 'ice', test: /^iced?$|아이스|冰/i, w: ['시원하게', '차갑게', '차가운거', '시원한거', '아이스로', '아이스', '차갑', '차가', '시원', '찬거', '찬걸', '차게', '얼음', 'ice', 'iced', 'cold', '아아', 'アイス', '冷た', 'つめた', '冰', '冷'] },
    { test: /레귤러|regular|中杯|レギュラー/i, w: ['레귤러로', '작은거', '레귤러', '작은', '작게', '스몰', 'regular', 'small', 'medium', '톨', 'レギュラー', 'スモール', '小さ', '中杯', '小杯'] },
    { test: /라지|large|大杯|ラージ/i, w: ['라지로', '큰거로', '라지', '큰', '크게', '큰거', '큰사이즈', 'large', 'big', '그란데', '벤티', '사이즈업', 'ラージ', '大き', '大杯', '大的'] },
    { test: /샷|shot|ショット|浓缩/i, w: ['샷', '진하게', 'shot', 'strong', 'ショット', '濃いめ', '加浓', '浓缩'] },
    { test: /오트|oat|オーツ|燕麦/i, w: ['오트', '귀리', 'oat', 'オーツ', '燕麦'] },
    { test: /바닐라|vanilla|バニラ|香草/i, w: ['바닐라', 'vanilla', 'バニラ', '香草'] },
    { test: /순한|mild|控えめ|微辣/i, w: ['순한', '순하게', '안맵', '덜맵', '안매운', '마일드', 'mild', 'notspicy', '控えめ', '辛くない', '微辣', '不辣'] },
    { test: /매운맛|^hot$|辛口|特辣/i, w: ['매운', '맵게', '아주맵', '얼큰', 'spicy', 'veryspicy', '辛口', '辛め', '特辣', '很辣'] },
    { test: /곱빼기|大盛|加大/i, w: ['곱빼기', '곱배기', '많이', '양많', 'extra', 'bigportion', '大盛', '加大', '大份'] },
    { test: /계란|egg|卵|蛋/i, w: ['계란', '달걀', '반숙', 'egg', '卵', '蛋'] },
    { test: /고기|meat|肉/i, w: ['고기', 'meat', '肉'] },
    { test: /선물|gift|ギフト|礼品/i, w: ['선물', 'gift', 'ギフト', '礼品'] }
  ];
  const optWords = (o) => {
    const nm = o.name || {}, ws = ['ko', 'en', 'ja', 'zh'].map((l) => N(nm[l]));
    const raw = ['ko', 'en', 'ja', 'zh'].map((l) => nm[l] || '').join(' ');
    OPT_SYN.forEach((s) => { if (s.test.test(nm.ko || '') || s.test.test(nm.en || '') || s.test.test(raw)) s.w.forEach((w) => ws.push(N(w))); });
    return ws.filter((w, i, a) => w && a.indexOf(w) === i);
  };
  // 이 글에서 그 묶음(group)의 옵션 찾기 → 옵션 id 들
  function optsIn(text, g, ordinal) {
    const u = N(text), hit = [];
    g.options.forEach((o) => { if (o.soldOut) return; if (optWords(o).some((w) => u.indexOf(w) > -1)) hit.push(o); });
    // 한 개만 고르는 묶음인데 둘 다 잡히면 — 더 길게 맞은 말이 이겨요
    if (hit.length > 1 && (g.max || 1) <= 1) {
      const best = hit.map((o) => ({ o, l: Math.max.apply(null, optWords(o).filter((w) => u.indexOf(w) > -1).map((w) => w.length)) })).sort((a, b) => b.l - a.l);
      return [best[0].o.id];
    }
    if (!hit.length) {
      // 오타 ("따뜼하게", "시원하개") — 세 글자 넘는 말이 70% 넘게 닮았으면
      const sc = g.options.filter((o) => !o.soldOut).map((o) => ({ o, s: Math.max.apply(null, optWords(o).filter((w) => w.length >= 3).map((w) => likeness(u, w)).concat([0])) })).sort((a, b) => b.s - a.s);
      if (sc[0] && sc[0].s >= 0.7 && (!sc[1] || sc[0].s - sc[1].s >= 0.1)) return [sc[0].o.id];
    }
    if (!hit.length && ordinal) {
      const i = ordinalOf(text, g.options.length); if (i > -1 && g.options[i]) return [g.options[i].id];
      if (/아무거나|상관없|아무거|기본|알아서|any|whatever|default|どれでも|なんでも|随便|都行/.test(u)) return [g.options.find((o) => !o.soldOut).id];
    }
    return hit.map((o) => o.id);
  }

  /* ── 메뉴 찾기 ──────────────────────────────────────────── */
  const ABBR = { 아아: ['아메리카노', 'ice'], 뜨아: ['아메리카노', 'hot'], 아라: ['라떼', 'ice'], 뜨라: ['라떼', 'hot'] };
  function aliasesOf(it) {
    const nm = it.name || {}, ko = N(nm.ko);
    const a = [ko, N(nm.en), N(nm.ja), N(nm.zh), ko.replace(/라떼/g, '라테'), ko.replace(/라테/g, '라떼'), ko.replace(/커피$/, ''), N(nm.en).replace(/latte/g, 'late'), N(nm.en).replace(/s$/, '')];
    (it.alias || []).forEach((x) => a.push(N(x)));
    return a.filter((w, i, arr) => w && w.length >= 2 && arr.indexOf(w) === i);
  }
  const items = () => (KX.state.menu.items || []).filter((i) => !i.hidden);
  // 정확히 들어 있는 메뉴 이름들 (위치와 함께) — 긴 이름이 먼저 자리를 차지해요
  function exactHits(text) {
    let u = N(text);
    Object.keys(ABBR).forEach((k) => { if (u.indexOf(k) > -1) u = u.replace(k, N(ABBR[k][0]) + ABBR[k][1]); });
    const all = [];
    items().forEach((it) => aliasesOf(it).forEach((a) => { let p = u.indexOf(a); while (p > -1) { all.push({ it, a, p, e: p + a.length }); p = u.indexOf(a, p + 1); } }));
    all.sort((x, y) => y.a.length - x.a.length);
    const used = [], out = [];
    all.forEach((h0) => {
      if (used.some((r) => !(h0.e <= r[0] || h0.p >= r[1]))) {
        // 같은 자리에 같은 길이로 잡힌 다른 메뉴 → 헷갈림 후보
        const same = out.find((o) => o.p === h0.p && o.e === h0.e && o.it !== h0.it); if (same && (same.alt || []).indexOf(h0.it) < 0) (same.alt = same.alt || []).push(h0.it);
        return;
      }
      used.push([h0.p, h0.e]); out.push(h0);
    });
    return { u, hits: out.sort((x, y) => x.p - y.p) };
  }
  // 비슷한 메뉴 (오타 · 일부만 말함) — 두 글자씩 겹치는 정도
  const grams = (s) => { const g = []; for (let i = 0; i < s.length - 1; i++) g.push(s.slice(i, i + 2)); return g; };
  const GENERIC = ['커피', '음료', '메뉴', 'set', 'the', 'and', 'with'];
  function tokenHits(u) {
    const sc = [];
    items().forEach((it) => {
      let best = 0;
      ['ko', 'en', 'ja', 'zh'].forEach((l) => String((it.name || {})[l] || '').split(/[\s·,()/]+/).forEach((w) => { const t = N(w); if (t.length >= 2 && GENERIC.indexOf(t) < 0 && u.indexOf(t) > -1) best = Math.max(best, t.length); }));
      if (best) sc.push({ it, s: best });
    });
    if (!sc.length) return [];
    const top = Math.max.apply(null, sc.map((x) => x.s));
    return sc.filter((x) => x.s === top).map((x) => x.it);
  }
  function lev(a, b) {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let p = []; for (let j = 0; j <= n; j++) p[j] = j;
    for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[n];
  }
  // 문장 속에서 메뉴 이름과 가장 닮은 부분 (0~1)
  function likeness(u, a) {
    let best = 0;
    for (let L0 = Math.max(2, a.length - 1); L0 <= a.length + 1; L0++) for (let i = 0; i + L0 <= u.length; i++) { const w = u.slice(i, i + L0); best = Math.max(best, 1 - lev(w, a) / Math.max(w.length, a.length)); }
    return best;
  }
  function closest(text, pool) {
    const u = N(text);
    const sc = (pool || items()).map((it) => ({ it, s: Math.max.apply(null, aliasesOf(it).filter((a) => a.length >= 3).map((a) => likeness(u, a)).concat([0])) })).sort((a, b) => b.s - a.s);
    return sc;
  }
  function fuzzy(text) {
    const u = N(text); if (u.length < 2) return [];
    const cl = closest(text);
    if (cl.length && cl[0].s >= 0.6) return cl.filter((x) => x.s >= cl[0].s - 0.08).map((x) => x.it);
    const tk = tokenHits(u); if (tk.length) return tk;
    const ug = grams(u);
    const sc = items().map((it) => {
      let best = 0;
      aliasesOf(it).forEach((a) => { const ag = grams(a); if (!ag.length) return; best = Math.max(best, ag.filter((g) => ug.indexOf(g) > -1).length / ag.length); });
      return { it, s: best };
    }).filter((x) => x.s >= 0.5).sort((a, b) => b.s - a.s);
    if (!sc.length) return [];
    return sc.filter((x) => x.s >= sc[0].s - 0.12).map((x) => x.it);
  }
  // 원문(띄어쓰기 살아 있는 글)에서 이 메뉴 ~ 다음 메뉴 전까지 (수량 읽기용)
  function rawSpan(text, cur, next) {
    const raw = String(text), rx = (a) => new RegExp(a.split('').map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*'), 'i');
    const m0 = raw.match(rx(cur.a)); if (!m0) return '';
    const s = m0.index; let e = raw.length;
    if (next) { const m1 = raw.slice(s + m0[0].length).match(rx(next.a)); if (m1) e = s + m0[0].length + m1.index; }
    return { all: raw.slice(cur === null ? 0 : s, e), pre: raw.slice(0, s) };
  }
  // 한 문장에서 주문 줄 찾기 → [{ it | cands, alt, qty, text }]
  const CHUNK = /[,，、.]+|\s+(?:and|그리고|또|和|と)\s+|(?:이랑|랑|하고|에다가)(?=\s|$)/;
  function typoLines(text) {
    const out = [];
    String(text).split(CHUNK).forEach((ch) => {
      if (!ch || N(ch).length < 3 || exactHits(ch).hits.length) return;
      const cl = closest(ch);
      if (cl[0] && cl[0].s >= 0.66 && (!cl[1] || cl[0].s - cl[1].s >= 0.08)) out.push({ it: cl[0].it, qty: qtyOf(ch) || 1, text: N(ch) });
    });
    return out;
  }
  function parseLines(text) {
    const { u, hits } = exactHits(text);
    if (hits.length) {
      const extra = typoLines(text), unk = unknownNames(text);
      return hits.map((h0, i) => {
        const end = i + 1 < hits.length ? hits[i + 1].p : u.length;
        let piece = u.slice(h0.p, end);
        unk.forEach((x) => { const k = piece.indexOf(x.t); if (k > 0) piece = piece.slice(0, k); });
        const sp = rawSpan(text, h0, hits[i + 1]) || { all: '', pre: '' };
        // 수량은 메뉴 뒤에서 먼저, 없으면 (첫 메뉴만) 앞에서 — "two iced americanos"
        const q = qtyOf(sp.all) || (i === 0 ? qtyOf(sp.pre) : 0);
        // 앞에 붙은 짧은 말("iced", "아이스")은 첫 메뉴의 옵션으로 — 길면 다른 얘기라 빼요
        const pre = i === 0 ? N(sp.pre) : '';
        return { it: h0.it, alt: h0.alt, qty: q || 1, text: piece + (pre.length <= 14 ? pre : '') };
      }).concat(extra);
    }
    const f = fuzzy(text);
    // 수량은 그 메뉴 말 바로 뒤에서 ("아메리카노 세 잔 라떼 두 잔"의 라떼 → 두 잔)
    const qNear = () => { const ws = String(text).split(/\s+/); for (let i = 0; i < ws.length; i++) { const t = N(ws[i]); if (t.length >= 2 && (tokenHits(t).length || closest(ws[i])[0].s >= 0.66) && !unknownNames(ws[i]).length) return qtyOf(ws.slice(i).join(' ')) || qtyOf(text); } return qtyOf(text); };
    if (f.length === 1) return [{ it: f[0], qty: qNear() || 1, text: N(text) }];
    if (f.length > 1) return [{ cands: f.slice(0, 4), qty: qNear() || 1, text: N(text) }];
    return [];
  }

  // 메뉴처럼 들리는데 메뉴에 없는 이름 ("카페라떼, 연유라떼" 중 카페라떼) → [{ w, sug:[메뉴] }]
  const FOODW = () => { const a = []; items().forEach((it) => String((it.name || {}).ko || '').split(/\s+/).concat(String((it.name || {}).en || '').toLowerCase().split(/\s+/)).forEach((w) => { const t = N(w); if (t.length >= 2 && a.indexOf(t) < 0 && GENERIC.indexOf(t) < 0) a.push(t); })); return a.concat(['라떼', '라테', '커피', '아메리카노', '에스프레소', '모카', '카푸치노', '마키아또', '티', '에이드', '주스', '스무디', '프라페', 'latte', 'coffee', 'tea', 'ラテ', 'コーヒー', '拿铁', '咖啡']); };
  function unknownNames(text) {
    const fw = FOODW(), out = [];
    String(text).split(/[,，、.]+|\s+(?:and|그리고|또|和|と)\s+|(?:이랑|랑|하고|에다가|이하고)(?=\s|$)/).forEach((chunk) => {
      if (!chunk) return;
      chunk.split(/\s+/).forEach((w) => {
        if (exactHits(w).hits.length || typoLines(w).length) return;
        const t = N(w.replace(/(?:이라고는|라고는|이라고|라고|이랑|랑|하고|으로|로|은|는|이|가|을|를|도|만|요|이요)+$/, ''));
        if (t.length < 2 || out.some((o) => o.t === t)) return;
        // 여러 메뉴에 들어 있는 낱말(라떼)은 '없는 메뉴'가 아니라 '어떤 메뉴?'로 물어요
        if (items().some((it) => ['ko', 'en', 'ja', 'zh'].some((l) => String((it.name || {})[l] || '').split(/\s+/).some((x) => { const y = N(x); return y === t || y + 's' === t || y + 'es' === t; })))) return;
        if (fw.some((f) => t !== f && t.indexOf(f) > -1) || fw.indexOf(t) > -1 && !items().some((it) => aliasesOf(it).indexOf(t) > -1)) {
          if (items().some((it) => aliasesOf(it).some((a) => a === t))) return;
          out.push({ w: w.replace(/(?:이라고는|라고는|이라고|라고|이랑|랑|하고|으로|로|은|는|이|가|을|를|도|만|요|이요)+$/, ''), t, sug: fuzzy(w).slice(0, 3) });
        }
      });
    });
    return out;
  }
  KX.voiceUnknown = unknownNames;
  /* ── 말 뜻 (의도) — 4개 언어 함께 ───────────────────────── */
  const is = {
    yes: (u) => /^(네|넹|넵|예|응|어|엉|그래|그럼|좋아|맞아|오케이|ok|okay|yes|yeah|yep|yup|sure|please|ofcourse|ㅇㅇ|당연|부탁|해줘|해주세요|진행|결제해|그렇게|はい|ええ|うん|お願い|そう|是|对|對|好|可以|嗯|行|要)/.test(u),
    no: (u) => /^(아니|아뇨|아녜|ㄴㄴ|no|nope|nah|notnow|싫어|안할|안해|괜찮아|됐어|됐습니다|없어|없어요|없습니다|그만|いいえ|いや|けっこう|大丈夫|不|没有|沒有|算了)/.test(u),
    pay: (u) => /결제|계산|주문완료|주문할게|주문하기|주문끝|다됐|그게다|이게다|이거면|그거면|끝|됐어|됐습니다|없어|없습니다|그만|체크아웃|checkout|pay|thatsall|thatsit|done|finish|imdone|nothingelse|会計|支払|お支払|以上|それだけ|結構です|结账|結帳|付款|买单|買單|就这些|就這些|好了|没了/.test(u),
    more: (u) => /더|추가로|하나더|더주문|더시킬|더할|more|another|also|追加|ほかに|还要|再来|再點|再点/.test(u),
    remove: (u) => /빼|취소|삭제|지워|없애|제거|말고|remove|cancel|delete|takeoff|without|取り消|キャンセル|削除|外して|やめ|删|刪|取消|不要/.test(u),
    clear: (u) => /(전부|다|모두|싹|전체).*(빼|취소|삭제|지워|없애|비워)|처음부터|다시할|비워|clearall|removeall|cancelall|startover|全部取り消|全部キャンセル|全部删|清空|全部取消/.test(u),
    cart: (u) => /담은메뉴|담긴메뉴|담은거|담은것|뭐담|주문목록|주문한거|목록보여|내역|장바구니|뭐담|뭘담|담은거|담긴거|주문내역|뭐시켰|뭘시켰|지금까지|cart|myorder|basket|カート|注文内容|购物车|購物車|点了什么/.test(u),
    dine: (u) => /매장|먹고갈|먹고가|먹을게|여기서|안에서|홀에서|앉아서|dine|eatin|forhere|eathere|店内|ここで|堂食|在这|在這|这里吃/.test(u),
    take: (u) => /포장|가져갈|가져가|가지고갈|가지고가|들고갈|들고가|테이크아웃|싸주|싸가|싸갈|takeout|togo|takeaway|tota|持ち帰|お持ち帰|テイクアウト|打包|外带|外帶|带走|帶走/.test(u),
    reco: (u) => /추천|뭐가맛|맛있는거|인기|베스트|잘나가|뭐먹|뭘먹|recommend|popular|best|suggest|whatsgood|おすすめ|人気|推荐|推薦|热门|好吃/.test(u),
    price: (u) => !/얼마나(걸|기다|오래|매|맵|남|있|커|많)/.test(u) && /얼마|가격|몇원|howmuch|price|cost|いくら|値段|多少钱|多少錢|价格|價格/.test(u),
    menu: (u) => /메뉴뭐|뭐있|뭐가있|뭐팔|무슨메뉴|메뉴알려|메뉴판|whatdoyouhave|menu|メニュー|何がある|菜单|菜單|有什么/.test(u),
    help: (u) => /도와|어떻게|사용법|뭐라고말|모르겠|help|how|使い方|わから|帮助|幫助|怎么/.test(u),
    call: (u) => /직원|사람불|불러|staff|callsomeone|店員|スタッフ|服务员|服務員/.test(u),
    stop: (u) => /그만할래|나갈래|종료|닫아|꺼줘|close|exit|quit|bye|終了|閉じ|关闭|退出/.test(u)
  };
  // 자주 틀리게 쓰거나 잘못 들리는 말 → 바른 말 (띄어쓰기는 이미 빠진 상태예요)
  const TYPO = [['결재', '결제'], ['겔제', '결제'], ['결졔', '결제'], ['갤재', '결제'], ['게산', '계산'], ['개산', '계산'], ['장바구이', '장바구니'], ['장바구늬', '장바구니'], ['장바구리', '장바구니'], ['장박우니', '장바구니'],
    ['포쟝', '포장'], ['매짱', '매장'], ['메장', '매장'], ['테잌아웃', '테이크아웃'], ['테익아웃', '테이크아웃'], ['테이커아웃', '테이크아웃'], ['추쳔', '추천'], ['추전', '추천'], ['메누', '메뉴'], ['매뉴', '메뉴'],
    ['직언', '직원'], ['지권', '직원'], ['취쇼', '취소'], ['머거갈', '먹고갈'], ['먹구갈', '먹고갈'], ['가저갈', '가져갈'], ['갖어갈', '가져갈'], ['할께', '할게'], ['됬', '됐'], ['업서', '없어'], ['엄써', '없어'],
    ['아니여', '아니요'], ['그만할레', '그만할래'], ['비워조', '비워줘'], ['얼마에요', '얼마예요'], ['보여조', '보여줘']];
  const fixT = (u) => TYPO.reduce((a, p) => (a.indexOf(p[0]) > -1 ? a.split(p[0]).join(p[1]) : a), u);
  // 메뉴에 대해 묻는 말 (메뉴 이름과 함께 말했을 때)
  const INFO = {
    spicy: /매워|맵나|매운가|맵기|얼마나매|얼마나맵|안매|많이매|맵지|매콤해|spicy|辛い|辛さ|辛いですか|辣吗|辣不辣|多辣/,
    kcal: /칼로리|kcal|열량|살찌|calorie|カロリー|卡路里|热量|熱量/,
    al: /알레르기|알러지|알레르|알르레|알러|allerg|アレルギ|过敏|過敏/,
    vegan: /비건|채식|vegan|vegetarian|ビーガン|ヴィーガン|素食/,
    opt: /옵션|사이즈|크기|샷추가|추가할수|추가돼|추가되|고를수|size|option|サイズ|オプション|大小|选项|選項/,
    desc: /어떤맛|무슨맛|맛이어때|뭐예요|뭐에요|뭔가요|뭐야|뭐들어|설명|어떤거|어떤메뉴|whatis|whatsin|taste|どんな|何ですか|什么|是什么/
  };
  // 알레르기 재료를 부르는 다른 말
  const AL_W = { 계란: ['egg'], 달걀: ['egg'], 유제품: ['milk'], 우유: ['milk'], 글루텐: ['wheat'], 밀가루: ['wheat'], 견과: ['peanut', 'walnut', 'pinenut'], 땅콩: ['peanut'], 호두: ['walnut'], 새우: ['shrimp'], 돼지: ['pork'], 소고기: ['beef'], 쇠고기: ['beef'], 닭: ['chicken'], 갑각: ['crab', 'shrimp'], 복숭아: ['peach'], 토마토: ['tomato'], 대두: ['soy'], 두유: ['soy'], 메밀: ['buckwheat'], 오징어: ['squid'], 조개: ['shellfish'], 고등어: ['mackerel'], 잣: ['pinenut'], nut: ['peanut', 'walnut', 'pinenut'], peanut: ['peanut'], milk: ['milk'], dairy: ['milk'], egg: ['egg'], gluten: ['wheat'], wheat: ['wheat'], soy: ['soy'] };
  const STAFF_W = /(직원|사장|매니저|점원|알바|종업원|카운터|staff|employee|waiter|server|manager|someone|店員|スタッフ|お店の人|店长|店長|服务员|服務員|工作人员)/i;
  const RELAY_W = /(물어|여쭤|전해|달라|갖다|가져다|라고|고해|그래|전달|말해|말씀|알려|문의|요청|확인해|ask|tell|let.*know|check|聞い|伝え|確認|問い合わせ|问|告诉|转告|轉告|确认)/i;
  // 직원에게 말을 전해 달라는 부탁이면 → 손님 말 그대로 직원에게 (잘라 내면 뜻이 바뀔 수 있어요)
  function staffMsg(raw) {
    const t = String(raw).trim();
    if (!STAFF_W.test(t)) return null;
    if (RELAY_W.test(t)) return t;
    // 직원을 부르는 말만 빼고도 남는 내용이 있으면 (예: "직원한테 휴지 좀 달라고 해줘") 그 말을 그대로 전해요
    const rest = t.replace(new RegExp(STAFF_W.source, 'gi'), ' ')
      .replace(/(님|분|에게|한테|께|좀|여기|저기|요|주세요|줘|줄래|불러|부르|호출|와|오세요|와주|와 주|please|call|come|here|呼んで|来て|叫|来|一下)/gi, ' ')
      .replace(/[\s.,!?~…·“”"']+/g, '');
    return rest.length >= 2 ? t : null;
  }
  const PAYW = {
    card: /카드|신용|체크|card|credit|debit|カード|クレジット|刷卡|信用卡|银行卡|銀行卡/,
    simple: /간편|페이|pay|삼성|애플|카카오|네이버|토스|qr|큐알|바코드|휴대폰|폰|핸드폰|mobile|phone|apple|samsung|電子|スマホ|支付宝|支付寶|微信|alipay|wechat|扫码|掃碼|手机|手機/,
    coupon: /쿠폰|포인트|적립|기프티|coupon|point|voucher|クーポン|ポイント|优惠券|優惠券|积分|積分/,
    counter: /카운터|현금|직원|계산대|나중에|cash|counter|現金|レジ|カウンター|现金|柜台|櫃檯/
  };

  /* ── 화면 ──────────────────────────────────────────────── */
  let S = null; // 열린 대화 하나
  KX.voice = { open, parse: parseLines, qtyOf, detect };

  function open() {
    if (S) return;
    const api = KX.kiosk && KX.kiosk.vo; if (!api) return;
    api.ensureMenu();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    let L = LANGS[KX.lang] ? KX.lang : 'ko';
    const T = (k, v) => { let s0 = (M[L] || M.ko)[k]; if (s0 == null) s0 = M.ko[k]; if (v) Object.keys(v).forEach((x) => (s0 = s0.split('{' + x + '}').join(v[x]))); return s0; };
    const C = (k) => (M[L] || M.ko).c[k];
    const nm = (x) => (x && (x[L] || x.ko || KX.tx(x))) || '';
    const won = (n) => (L === 'ko' ? (KX.won ? KX.won(n) : n) + '원' : L === 'en' ? '₩' + (KX.won ? KX.won(n) : n) : (KX.won ? KX.won(n) : n) + (L === 'ja' ? 'ウォン' : '韩元'));
    const optSay = (o) => { const n = nm(o.name), k = (o.name && (o.name.ko || o.name.en)) || ''; if (/^hot$/i.test(k)) return T('hot'); if (/^ice(d)?$/i.test(k)) return T('ice'); return n; };
    const el = h('<div class="vo">' +
      '<div class="vo-lang"></div>' +
      '<div class="vo-log" aria-live="polite"></div>' +
      '<div class="vo-chips"></div>' +
      '<div class="vo-cw"><div class="vo-cl"></div><button type="button" class="vo-cart"><span></span><b class="tnum"></b><i></i></button></div>' +
      '<div class="vo-in">' +
        (SR ? '<button type="button" class="vo-mic">' + KX.ic('mic') + '<span></span><i></i></button>' : '') +
        '<form class="vo-f"><input class="inp"><button class="kb pri" type="submit"></button></form>' +
      '</div></div>');
    const s = ui.sheet({ title: T('title'), sub: T('sub'), mode: 'center', cls: 'k-vo', body: el, foot: '<button class="kb ghost" data-a="snd">' + KX.ic('volume') + '<span></span></button><button class="kb ghost" data-a="x"></button>', onClose: () => { stopRec(); try { speechSynthesis.cancel(); } catch (e) { /* 없음 */ } S = null; } });
    const log = $('.vo-log', el), chips = $('.vo-chips', el), inp = $('.vo-f input', el), mic = $('.vo-mic', el);
    S = { s, ph: 'order', q: [], cur: null, amb: null, hands: false, sound: true, rec: null, last: null };
    // 언어 바꾸기 (손님이 다른 말로 쓰면 자동으로도 바뀌어요)
    const paintLang = () => {
      const tt = s.el && s.el.querySelector('.sh-t, .sh-h h3, h3'); if (tt) tt.textContent = T('title');
      if (mic && !mic.classList.contains('dis')) $('span', mic).textContent = S.rec ? T('hear') : T('mic');
      inp.placeholder = T('ph'); $('.vo-f button', el).textContent = T('send');
      $('[data-a=snd] span', s.foot).textContent = S.sound ? T('sndOn') : T('sndOff'); $('[data-a=x]', s.foot).textContent = T('stop');
      $$l('.vo-lang button').forEach((b) => b.classList.toggle('on', b.dataset.l === L));
      paintCart();
    };
    const $$l = (q) => Array.prototype.slice.call(el.querySelectorAll(q));
    Object.keys(LANGS).forEach((k) => { const b = h('<button type="button" data-l="' + k + '">' + LNAME[k] + '</button>'); b.onclick = () => { setL(k); if (S.last) S.last(); }; $('.vo-lang', el).appendChild(b); });
    const setL = (k) => { if (!LANGS[k] || k === L) return; L = k; paintLang(); };

    /* 말풍선 */
    const bubble = (who, html) => { const b = h('<div class="vo-b ' + who + '">' + (who === 'bot' ? '<img src="' + KX.char('c02_wave') + '" alt="">' : '') + '<p></p></div>'); $('p', b).innerHTML = html; log.appendChild(b); log.scrollTop = log.scrollHeight; return b; };
    const setChips = (arr) => { chips.innerHTML = ''; (arr || []).forEach((c) => { const b = h('<button type="button" class="chip"></button>'); b.textContent = c; b.onclick = () => hear(c); chips.appendChild(b); }); };
    function paintCart() {
      const c = api.cart(), cl = $('.vo-cl', el); cl.innerHTML = '';
      c.forEach((x) => {
        const r = h('<div class="vo-cr"><span></span><em class="tnum"></em><button type="button" aria-label="빼기">' + KX.ic('trash') + '</button></div>');
        $('span', r).textContent = lineName(x, x.opts) + ' × ' + x.qty; $('em', r).textContent = won(x.unit * x.qty);
        $('button', r).onclick = (e) => { e.stopPropagation(); api.removeKey(x.key); paintCart(); };
        cl.appendChild(r);
      });
      if (!c.length) $('.vo-cw', el).classList.remove('open');
      $('.vo-cart i', el).innerHTML = c.length ? KX.ic('up') : '';
      paintCart0();
    }
    function paintCart0() { const c = api.cart(); $('.vo-cart span', el).textContent = c.length ? T('cartN', { n: c.reduce((a, x) => a + x.qty, 0) }) : T('cart0'); $('.vo-cart b', el).textContent = c.length ? won(api.total()) : ''; }
    const picks = () => api.picks().map((it) => nm(it.name));
    // 리젠이가 말해요 (글 + 소리) → 다 말하면, 손님이 마이크를 썼으면 다시 들어요
    function say(text, ch) {
      if (S.pre) { text = S.pre + '\n\n' + text; S.pre = ''; }
      text = String(text).replace(/([가-힣])(이\(가\)|은\(는\)|을\(를\))/g, (m, c, j) => c + j.split('(')[((c.charCodeAt(0) - 0xac00) % 28) ? 0 : 1].replace(')', ''));
      bubble('bot', esc(text).replace(/\n/g, '<br>'));
      setChips(ch); paintCart();
      const after = () => { if (S && S.hands && S.ph !== 'paying') listen(); };
      if (!S.sound || !('speechSynthesis' in window)) { setTimeout(after, 200); return; }
      try {
        speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/\n/g, ' ').replace(/[“”「」]/g, '')); u.lang = LANGS[L]; u.rate = 1.05;
        u.onend = after; u.onerror = after; speechSynthesis.speak(u);
      } catch (e) { after(); }
    }
    /* 듣기 */
    function stopRec() { if (S && S.rec) { try { S.rec.abort(); } catch (e) { /* 이미 끝남 */ } S.rec = null; } if (mic) mic.classList.remove('on'); }
    function listen() {
      if (!SR || !S || S.rec) return;
      const rec = new SR(); S.rec = rec;
      rec.lang = LANGS[L]; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
      mic.classList.add('on'); $('span', mic).textContent = T('hear');
      let fin = '';
      rec.onresult = (e) => { let t = ''; for (let i = e.resultIndex; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) fin = t; } inp.value = t; };
      rec.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') { S.hands = false; mic.classList.add('dis'); $('span', mic).textContent = T('noMic'); ui.toast(T('noMicT'), 'warn'); try { inp.focus(); } catch (x) { /* 무시 */ } } // 앱 안 미리보기 등 마이크 권한을 못 받는 곳 — 글로 쓰게 안내
      };
      rec.onend = () => {
        if (!S) return; S.rec = null; mic.classList.remove('on'); if (!mic.classList.contains('dis')) $('span', mic).textContent = T('mic');
        const t = (fin || '').trim(); inp.value = '';
        if (t) hear(t);
      };
      try { rec.start(); } catch (e) { S.rec = null; mic.classList.remove('on'); }
    }
    if (mic) mic.onclick = () => { if (S.rec) { stopRec(); S.hands = false; return; } S.hands = true; try { speechSynthesis.cancel(); } catch (e) { /* 없음 */ } listen(); };
    $('.vo-f', el).onsubmit = (e) => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; inp.value = ''; inp.blur(); hear(t); };
    $('[data-a=x]', s.foot).onclick = () => s.close();
    $('.vo-cart', el).onclick = () => { if (api.cart().length) $('.vo-cw', el).classList.toggle('open'); };
    $('[data-a=snd]', s.foot).onclick = (e) => { S.sound = !S.sound; e.currentTarget.classList.toggle('off', !S.sound); paintLang(); if (!S.sound) try { speechSynthesis.cancel(); } catch (x) { /* 없음 */ } };

    /* ── 대화 흐름 ── */
    const groupsOf = (it) => (it.groups || []).map((gid) => KX.state.menu.groups.find((g) => g.id === gid)).filter(Boolean);
    const lineName = (it, opts) => nm(it.name) + (opts.length ? ' (' + opts.map(optSay).join(T('sep')) + ')' : '');
    const cartLines = (pre) => api.cart().map((x) => (pre || '') + lineName(x, x.opts) + ' × ' + x.qty).join(pre ? '\n' : T('sep'));
    // 줄 하나 준비 — 말에 들어 있던 옵션은 미리 골라 두고, 꼭 골라야 하는데 빠진 것만 물을 목록에
    function prep(Ln) {
      const gs = groupsOf(Ln.it), sel = {};
      gs.forEach((g) => { sel[g.id] = optsIn(Ln.text, g, false).slice(0, Math.max(1, g.max || 1)); });
      return { it: Ln.it, qty: Ln.qty, gs, sel, need: gs.filter((g) => g.required && sel[g.id].length < Math.max(1, g.min || 1)) };
    }
    function askNext() {
      while (S.cur || S.q.length) {
        if (!S.cur) S.cur = S.q.shift();
        const Ln = S.cur;
        if (Ln.it.soldOut) { bubble('bot', esc(T('soldout', { x: nm(Ln.it.name) }))); S.cur = null; continue; }
        if (Ln.need.length) { askOpt(Ln, Ln.need[0]); return; }
        // 다 골랐으면 담기
        const opts = [];
        Ln.gs.forEach((g) => Ln.sel[g.id].forEach((oid) => { const o = g.options.find((x) => x.id === oid); if (o) opts.push({ g: g.id, id: o.id, name: o.name, price: o.price || 0 }); }));
        api.add(Ln.it, opts, Ln.qty);
        S.cur = null;
        const msg = T('added', { x: lineName(Ln.it, opts), n: Ln.qty });
        if (!S.q.length && S.want && S.want.pay) { bubble('bot', esc(msg)); checkout(); return; }
        if (!S.q.length) { S.ph = 'more'; S.last = () => say(T('more'), [C('pay'), C('more'), C('cart')]); say(msg + '\n' + T('more'), [C('pay'), C('more'), C('cart')]); return; }
        bubble('bot', esc(msg));
      }
      if (S.ph !== 'more') { S.ph = 'order'; }
    }
    function askOpt(Ln, g) {
      S.ph = 'opt';
      const os = g.options.filter((o) => !o.soldOut);
      const temp = os.some((o) => /^(hot|iced?)$/i.test((o.name && (o.name.ko || o.name.en)) || ''));
      const t = temp ? T('askTemp', { x: nm(Ln.it.name), a: os.map(optSay).join(T('askOr')) })
        : T('askOpt', { x: nm(Ln.it.name), g: nm(g.name) }) + '\n' + os.map((o) => nm(o.name) + (o.price ? ' (+' + won(o.price) + ')' : '')).join(' · ');
      S.last = () => askOpt(Ln, g);
      say(t, os.map(optSay));
    }
    function checkout() {
      if (!api.cart().length) { S.ph = 'order'; S.last = () => say(T('empty'), picks()); say(T('empty'), picks()); return; }
      const ot = api.orderTypes();
      if (S.want && S.want.type && ot[S.want.type]) { api.setType(S.want.type); return confirm(); }
      if (ot.dine && ot.take) { S.ph = 'type'; S.last = () => say(T('askType'), [C('dine'), C('take')]); S.last(); return; }
      api.setType(ot.take && !ot.dine ? 'take' : 'dine');
      confirm();
    }
    function confirm() {
      S.ph = 'confirm';
      S.last = () => say((api.type() === 'take' ? T('take') : T('dine')) + T('confirm', { l: cartLines(), t: won(api.total()) }), [C('yesPay'), C('noChange')]);
      S.last();
    }
    function askMethod() {
      const ms = api.methods();
      if (ms.length === 1) return pay(ms[0]);
      if (S.want && S.want.method && ms.indexOf(S.want.method) > -1) return pay(S.want.method);
      S.ph = 'method';
      S.last = () => say(T('askPay') + '\n' + ms.map((m) => api.methodName(m, L)).join(T('sep')), ms.map((m) => api.methodName(m, L)));
      S.last();
    }
    function pay(m) {
      S.ph = 'paying'; S.hands = false; stopRec();
      say(T('payNow', { m: api.methodName(m, L) }) + (m === 'card' ? T('payCard') : m === 'simple' ? T('paySimple') : m === 'counter' ? T('payCounter') : T('payWait')));
      setTimeout(() => { s.close(); api.pay(m); }, 1800);
    }
    function showCart() {
      if (!api.cart().length) { S.ph = 'order'; return say(T('empty'), picks()); }
      S.ph = 'more';
      S.last = () => say(T('cartList', { l: cartLines('· '), t: won(api.total()) }), [C('pay'), C('more')]);
      S.last();
    }
    // 메뉴를 찾은 경우
    function sayUnknown(text) {
      const unk = unknownNames(text); if (!unk.length) return false;
      bubble('bot', esc(unk.map((x) => T('nf', { x: x.w }) + (x.sug.length ? T('nfSug', { l: x.sug.map((it) => nm(it.name)).join(T('sep')) }) : '')).join('\n')));
      return true;
    }
    function order(lines, text) {
      S.miss = 0;
      if (text != null) {
        const u0 = N(text), w = (S.want = S.want || {});
        if (is.take(u0)) w.type = 'take'; else if (is.dine(u0)) w.type = 'dine';
        const pm = Object.keys(PAYW).find((k) => PAYW[k].test(u0));
        if (pm && api.methods().indexOf(pm) > -1) { w.method = pm; w.pay = true; }
        if (is.pay(u0) && !/없어|그만|done|finish/.test(u0)) w.pay = true;
        sayUnknown(text);
        if (0) bubble('bot', esc(unk.map((x) => T('nf', { x: x.w }) + (x.sug.length ? T('nfSug', { l: x.sug.map((it) => nm(it.name)).join(T('sep')) }) : '')).join('\n')));
      }
      const amb = lines.find((Ln) => Ln.cands || (Ln.alt && Ln.alt.length));
      if (amb) {
        const cands = amb.cands || [amb.it].concat(amb.alt);
        S.amb = { cands, qty: amb.qty, text: amb.text, rest: lines.filter((Ln) => Ln !== amb) };
        S.ph = 'which';
        S.last = () => say(T('which') + '\n' + cands.map((it) => nm(it.name)).join(T('sep')), cands.map((it) => nm(it.name)));
        S.last();
        return;
      }
      if (text != null && /모두|전부|다같이|둘다|세개다|다섯잔다|전체|all|both|everything|全部|都|みんな|全て/.test(N(text))) lines.forEach((Ln) => (Ln.text += N(text)));
      lines.forEach((Ln) => S.q.push(prep(Ln)));
      askNext();
    }
    /* ── 자주 묻는 질문 ── */
    const fq = (text) => (KX.faq ? KX.faq.match(text) : null);
    const mNames = () => api.methods().map((m) => api.methodName(m, L)).join(T('sep'));
    const faqText = (f) => KX.faq.answer(f, L, { wait: api.wait ? api.wait() : 5, methods: mNames() });
    const faqChips = (f) => (f.act === 'staff' ? [C('staff')].concat(picks().slice(0, 2)) : f.act === 'pay' ? (api.cart().length ? [C('pay'), C('more')] : picks()) : api.cart().length ? [C('pay'), C('more'), C('cart')] : picks());
    function faqSay(f) { KX.faq.hit(f); S.miss = 0; if (S.ph === 'faqq') S.ph = S.ph0 || 'order'; say(faqText(f), faqChips(f)); }
    // 다른 걸 묻는 중에 질문이 들어오면 → 답을 먼저 하고 묻던 걸 다시 물어요
    function faqPre(text) { const m = fq(text); if (m && m.s >= 0.85) { KX.faq.hit(m.f); S.pre = faqText(m.f); return true; } return false; }
    // 메뉴에 대해 묻는 말 → 메뉴 정보로 답해요 (모르는 건 지어내지 않아요)
    function infoOf(it, text, u) {
      if (!it || qtyOf(text)) return null;
      const x = nm(it.name), I0 = KX.I18N[L] || KX.I18N.ko, A = KX.ALLERGENS || [];
      const alName = (v) => { const a = A.find((y) => y.v === v); return a ? nm(a.l) : v; };
      const asked = []; Object.keys(AL_W).forEach((w) => { if (u.indexOf(N(w)) > -1) AL_W[w].forEach((v) => asked.indexOf(v) < 0 && asked.push(v)); });
      A.forEach((a) => { const k = N(a.l.ko); if (k.length >= 2 && u.indexOf(k) > -1 && asked.indexOf(a.v) < 0) asked.push(a.v); });
      const has = it.allergens || [];
      if (asked.length && /들어|있어|있나|넣|들었|포함|함유|contain|have|in it|入って|含|有没有|有/.test(u + text)) {
        const yes = asked.filter((v) => has.indexOf(v) > -1);
        return yes.length ? T('iAlYes', { x, a: yes.map(alName).join(T('sep')) }) : T('iAlNo', { x, a: asked.map(alName).join(T('sep')) });
      }
      if (INFO.al.test(u)) return has.length ? T('iAl', { x, l: has.map(alName).join(T('sep')) }) : T('iAl0', { x });
      if (INFO.spicy.test(u)) return it.spicy ? T('iSpicy', { x, n: it.spicy, w: I0.spicyL[it.spicy] || '' }) : T('iSpicy0', { x });
      if (INFO.kcal.test(u)) return it.kcal ? T('iKcal', { x, n: it.kcal }) : T('iKcal0', { x });
      if (INFO.vegan.test(u)) return (it.tags || []).indexOf('vegan') > -1 ? T('iVegan', { x }) : T('iVegan0', { x });
      if (INFO.opt.test(u)) { const gs = groupsOf(it); return gs.length ? T('iOpt', { x, l: gs.map((g) => '· ' + nm(g.name) + ': ' + g.options.filter((o) => !o.soldOut).map((o) => nm(o.name) + (o.price ? ' (+' + won(o.price) + ')' : '')).join(', ')).join('\n') }) : T('iOpt0', { x }); }
      if (INFO.desc.test(u)) { const d = it.desc && (it.desc[L] || (L === 'ko' ? '' : '') || it.desc.ko); return d ? x + ' — ' + d : T('iDesc0', { x, t: won(it.price) }); }
      return null;
    }
    // 손님 말 하나 처리
    function hear(raw) {
      if (!S) return;
      const text = String(raw).trim(); if (!text) return;
      bubble('me', esc(text));
      // 다른 언어로 말하면 그 언어로 대답 (숫자 · 짧은 말은 그대로)
      const dl = detect(text); if (dl && dl !== L && N(text).length >= 2) setL(dl);
      const u = fixT(N(text));
      if (is.stop(u) && !parseLines(text).length) { s.close(); return; }
      if (is.clear(u) && !parseLines(text).length) { api.clear(); S.q = []; S.cur = null; S.ph = 'order'; say(T('cleared'), picks()); return; }
      // 직원에게 전할 말 (메뉴 이름이 들어 있어도 먼저 — "미지근한 라떼가 되는지 물어봐 주세요")
      if (S.ph === 'staff') { S.ph = 'more'; api.call(text); say(T('staffSent', { m: text }), [C('more'), C('cart'), C('pay')]); return; }
      const sm = staffMsg(text);
      if (sm) { api.call(sm); S.ph = S.ph === 'opt' ? 'opt' : 'more'; say(T('staffSent', { m: sm }), [C('more'), C('cart'), C('pay')]); return; }
      if ((is.call(u) || /^(직원에게전하기|tellthestaff|スタッフに伝える|转告店员)$/.test(u)) && !parseLines(text).length) {
        if (/전하기|tell|伝える|转告/.test(u)) { S.ph = 'staff'; say(T('staffAsk')); return; }
        api.call(''); say(T('staffCall'), [C('more'), C('cart')]); return;
      }
      if (S.ph === 'faqq' && S.faqQ) {
        const f0 = S.faqQ; S.faqQ = null;
        if (is.yes(u) && !parseLines(text).length) { faqSay(f0); return; }
        S.ph = S.ph0 || 'order';
        if (is.no(u) && !parseLines(text).length) { KX.faq.miss(S.faqT || ''); S.miss = (S.miss || 0) + 1; say(S.miss >= 2 ? T('sorry2') : T('sorry'), [C('staff')].concat(picks())); return; }
      }
      // 지금 묻고 있는 것에 대한 대답
      if (S.ph === 'opt' && S.cur) {
        const g = S.cur.need[0], got = optsIn(text, g, true);
        const both = /둘다|둘모두|모두|전부|다같이|두잔다|두개다|세잔다|both|all|全部|两个都|都要|どちらも|両方/.test(u);
        let forOthers = false;
        S.q.forEach((Ln) => Ln.need.slice().forEach((g2) => { const o2 = optsIn(text, g2, false); if (o2.length && (both || g2 !== g || !got.length)) { Ln.sel[g2.id] = o2.slice(0, Math.max(1, g2.max || 1)); Ln.need = Ln.need.filter((x) => x !== g2); forOthers = true; } }));
        const qn = /\d|잔|개|컵|cups?|杯|つ|份|個|个/.test(text) ? qtyOf(text) : 0;
        if (got.length) {
          S.cur.sel[g.id] = got.slice(0, Math.max(1, g.max || 1)); S.cur.need.shift();
          if (/둘다|둘모두|모두|전부|다같이|다들|두잔다|두개다|세잔다|both|all|全部|两个都|都要|どちらも|両方|全部/.test(u) || S.q.length && /다(시원|따뜻|차갑|뜨겁|아이스|핫)/.test(u)) {
            const pick = (Ln) => { Ln.gs.forEach((g2) => { const o2 = optsIn(text, g2, false); if (o2.length) { Ln.sel[g2.id] = o2.slice(0, Math.max(1, g2.max || 1)); Ln.need = Ln.need.filter((x) => x !== g2); } }); };
            S.q.forEach(pick);
          }
          // 같은 말에 다른 옵션도 들어 있으면 같이 (예: '시원하게 큰 걸로')
          S.cur.need = S.cur.need.filter((g2) => { const o2 = optsIn(text, g2, false); if (o2.length) { S.cur.sel[g2.id] = o2; return false; } return true; });
          if (qn) S.cur.qty = qn;
          askNext(); return;
        }
        if (forOthers) { askOpt(S.cur, g); return; }
        if ((is.no(u) || is.remove(u)) && !parseLines(text).length) { S.cur = null; if (S.q.length) askNext(); else { S.ph = 'more'; say(T('skip'), [C('pay')]); } return; }
        if (!parseLines(text).length) { faqPre(text); askOpt(S.cur, g); return; }
      }
      if (S.ph === 'which' && S.amb) {
        const A = S.amb; let pick = null;
        const ex = exactHits(text).hits.find((h0) => A.cands.indexOf(h0.it) > -1); if (ex) pick = ex.it;
        if (!pick) { const cl = closest(text, A.cands); if (cl[0] && cl[0].s >= 0.5 && (!cl[1] || cl[0].s - cl[1].s >= 0.1)) pick = cl[0].it; }
        if (!pick) { const f = fuzzy(text).filter((it) => A.cands.indexOf(it) > -1); if (f.length === 1) pick = f[0]; }
        if (!pick) { const i = ordinalOf(text, A.cands.length); if (i > -1) pick = A.cands[i]; }
        if (pick) { S.amb = null; const q = qtyOf(text); order([{ it: pick, qty: q || A.qty, text: A.text + u }].concat(A.rest)); return; }
        if (is.no(u)) { S.amb = null; S.ph = 'order'; say(T('retry')); return; }
      }
      if (S.ph === 'type') {
        if (is.take(u)) { api.setType('take'); confirm(); return; }
        if (is.dine(u)) { api.setType('dine'); confirm(); return; }
      }
      if ((S.ph === 'type' || S.ph === 'confirm') && !parseLines(text).length && !is.yes(u) && !is.no(u) && !is.pay(u) && faqPre(text)) { if (S.last) S.last(); return; }
      if (S.ph === 'confirm') {
        if (is.yes(u) || is.pay(u) && !is.no(u)) { askMethod(); return; }
        if (is.no(u) || /바꿀|수정|변경|change|変更|修改/.test(u)) { S.ph = 'order'; say(T('change'), [C('cart')]); return; }
      }
      if (S.ph === 'method') {
        const ms = api.methods(), oi = ordinalOf(text, ms.length);
        const m = ms.find((k) => PAYW[k] && PAYW[k].test(u)) || (oi > -1 ? ms[oi] : null);
        if (m) { pay(m); return; }
        if (!parseLines(text).length) { faqPre(text); askMethod(); return; }
      }
      if (S.ph === 'priceq' && S.priceIt && !parseLines(text).length) {
        const it = S.priceIt; S.priceIt = null; S.ph = 'order';
        if (is.yes(u)) { order([{ it, qty: qtyOf(text) || 1, text: u }]); return; }
        if (is.no(u)) { S.ph = api.cart().length ? 'more' : 'order'; say(T('goOn'), api.cart().length ? [C('pay'), C('more'), C('cart')] : picks()); return; }
      }
      // 메뉴 이름이 들어 있으면 — 가격 묻기 · 빼기 · 담기
      let lines = parseLines(text);
      if (lines.length && /했는데|했잖아|라니까|말했|했어요|isaid|ialreadysaid|って言った|言いました|我说了|说过/.test(u)) {
        const inCart = (it) => it && (api.cart().some((c) => c.id === it.id) || (S.cur && S.cur.it === it) || S.q.some((x) => x.it === it));
        const dup = lines.filter((Ln) => Ln.it && api.cart().some((c) => c.id === Ln.it.id));
        if (dup.length) bubble('bot', esc(dup.map((Ln) => T('already', { x: nm(Ln.it.name) })).join('\n')));
        lines = lines.filter((Ln) => !inCart(Ln.it));
        if (!lines.length) { sayUnknown(text); if (S.cur && S.cur.need.length) { askOpt(S.cur, S.cur.need[0]); return; } S.ph = 'more'; say(T('more'), [C('pay'), C('more'), C('cart')]); return; }
      }
      if (lines.length) {
        if (!is.remove(u)) { const it0 = lines[0].it || (lines[0].cands && lines[0].cands[0]); const inf = infoOf(it0, text, u); if (inf) { S.miss = 0; S.ph = 'priceq'; S.priceIt = it0; say(inf + T('iMore'), [C('yesOne'), C('no')]); return; } }
        if (is.price(u) && !is.remove(u)) { const it = lines[0].it || lines[0].cands[0]; S.ph = 'priceq'; S.priceIt = it; say(T('price', { x: nm(it.name), t: won(it.price) }), [C('yesOne'), C('no')]); return; }
        if (is.remove(u)) {
          const done = lines.map((Ln) => { const it = Ln.it || (Ln.cands && Ln.cands[0]); return it && api.remove(it.id, qtyOf(text)) ? nm(it.name) : null; }).filter(Boolean);
          S.ph = 'more';
          say(done.length ? T('removed', { x: done.join(T('sep')) }) : T('notIn'), [C('cart'), C('pay')]);
          return;
        }
        order(lines, text); return;
      }
      // 메뉴 없이 — 자주 묻는 질문 · 장바구니 · 결제 · 매장/포장 · 추천 · 메뉴 안내 · 도움말
      const fm = fq(text);
      if (fm && fm.s >= 0.85) return faqSay(fm.f);
      if (is.cart(u)) return showCart();
      if (S.ph === 'more' && is.more(u) && !is.pay(u)) { S.ph = 'order'; say(T('goOn'), picks()); return; }
      if (S.ph === 'more' && (is.no(u) || is.pay(u))) return checkout();
      if (is.pay(u)) return checkout();
      if (is.take(u)) { api.setType('take'); if (api.cart().length && S.ph !== 'order') return confirm(); say(T('setTake'), picks()); return; }
      if (is.dine(u)) { api.setType('dine'); if (api.cart().length && S.ph !== 'order') return confirm(); say(T('setDine'), picks()); return; }
      if (is.reco(u)) { const p = picks(); return say(T('reco', { l: p.join(T('sep')) }), p); }
      if (is.menu(u)) { const cs = KX.state.menu.categories.map((c) => nm(c.name)); return say(T('menu', { l: cs.join(T('sep')) }), picks()); }
      if (is.help(u)) return say(T('help'), picks());
      if (S.ph === 'opt' && S.cur) { askOpt(S.cur, S.cur.need[0]); return; }
      const unk = unknownNames(text);
      if (unk.length) { const sug = []; unk.forEach((x) => x.sug.forEach((it) => sug.indexOf(it) < 0 && sug.push(it))); S.ph = 'order'; say(unk.map((x) => T('nf', { x: x.w }) + (x.sug.length ? T('nfSug', { l: x.sug.map((it) => nm(it.name)).join(T('sep')) }) : '')).join('\n'), sug.length ? sug.map((it) => nm(it.name)) : picks()); return; }
      if (fm && fm.s >= 0.7) { S.ph0 = S.ph === 'faqq' ? S.ph0 : S.ph; S.ph = 'faqq'; S.faqQ = fm.f; S.faqT = text; say(T('faqAsk', { q: fm.f.q }), [C('yesQ'), C('no')]); return; }
      if (KX.faq) KX.faq.miss(text);
      S.miss = (S.miss || 0) + 1;
      say(S.miss >= 2 ? T('sorry2') : T('sorry'), [C('staff')].concat(picks()));
    }
    // 시작 인사
    paintLang();
    say(api.cart().length ? T('again') : T('hi'), picks());
  }
})();
