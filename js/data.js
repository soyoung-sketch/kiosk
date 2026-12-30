/* =========================================================
   data.js — 색상, 템플릿, 샘플 메뉴, 화면 문구(4개 언어), 매출 계산
   ========================================================= */
(function () {
  'use strict';
  const KX = window.KX;
  const D = (KX.DATA = {});

  /* ---------- 대표 5색 + 확장 팔레트 ---------- */
  D.palette = [
    { id: 'terracotta', name: '테라코타', hex: '#D9653B', for: '음식점 · 한식 · 고깃집', main: true },
    { id: 'espresso', name: '에스프레소', hex: '#A0673F', for: '카페 · 베이커리', main: true },
    { id: 'sage', name: '세이지 그린', hex: '#3E8E63', for: '샐러드 · 건강식 · 비건', main: true },
    { id: 'cobalt', name: '블루', hex: '#3461FF', for: '전 업종 · 문구 · 리테일', main: true },
    { id: 'charcoal', name: '차콜', hex: '#2B2F36', for: '미니멀 · 바 · 프리미엄', main: true },
    { id: 'tomato', name: '토마토', hex: '#E5484D', hex2: '', for: '분식 · 매운 음식' },
    { id: 'butter', name: '버터', hex: '#E2A23B', for: '베이커리 · 브런치' },
    { id: 'rose', name: '로즈', hex: '#D9667E', for: '디저트 · 꽃집' },
    { id: 'lavender', name: '라벤더', hex: '#7A6CF0', for: '뷰티 · 키즈' },
    { id: 'teal', name: '틸', hex: '#1B998B', for: '약국 · 헬스' },
    { id: 'olive', name: '올리브', hex: '#7C8A3A', for: '와인 · 비스트로' },
    { id: 'ocean', name: '오션', hex: '#1E88C7', for: '스시 · 해산물' },
    { id: 'plum', name: '플럼', hex: '#8E4B8F', for: '칵테일 · 라운지' },
    { id: 'mocha', name: '모카', hex: '#A47148', for: '로스터리 · 티하우스' },
    { id: 'slate', name: '슬레이트', hex: '#5B6B82', for: '오피스 · 무인매장' }
  ];
  /* 바탕 톤 — 밝은 바탕 + 같은 계열의 '진한 타일'(dk) 한 쌍
     아이리젠 홈페이지 벤토처럼: 흰 타일 · 진한 타일 · 포인트 타일 세 가지로 화면을 짭니다 */
  D.tones = {
    white: { name: '퓨어 화이트', bg: '#FFFFFF', card: '#F4F4F6', ink: '#111214', ink2: '#2C2E33', line: '#E7E8EB', line2: '#EEEFF2', gray: '#6B6F78', dk1: '#2A2B30', dk2: '#111113' },
    cool: { name: '클라우드', bg: '#F3F5FA', card: '#FFFFFF', ink: '#0B1222', ink2: '#273149', line: '#E4E8F0', line2: '#EEF1F7', gray: '#5B6578', dk1: '#0D1A44', dk2: '#070F2B' },
    warm: { name: '웜 리넨', bg: '#F5F0EA', card: '#FFFFFF', ink: '#1B1410', ink2: '#3A2E27', line: '#E9E0D5', line2: '#F0E9E1', gray: '#75685E', dk1: '#33241C', dk2: '#1A120E' },
    cream: { name: '버터 크림', bg: '#F7F3EA', card: '#FFFFFF', ink: '#1D1810', ink2: '#3B3324', line: '#EAE2D0', line2: '#F1EBDD', gray: '#776D5C', dk1: '#33291B', dk2: '#1A140C' },
    mint: { name: '세이지 민트', bg: '#EFF5F1', card: '#FFFFFF', ink: '#0E1D16', ink2: '#24372E', line: '#DCE8E0', line2: '#E7F0EA', gray: '#5A6E64', dk1: '#14392A', dk2: '#0A1F17' },
    mono: { name: '모노 화이트', bg: '#F3F3F2', card: '#FFFFFF', ink: '#111214', ink2: '#2A2C31', line: '#E5E5E3', line2: '#EEEEEC', gray: '#67696E', dk1: '#26282D', dk2: '#111214' },
    blush: { name: '로즈 블러시', bg: '#F9F1F0', card: '#FFFFFF', ink: '#221416', ink2: '#3D2A2C', line: '#EFDFDD', line2: '#F5EAE8', gray: '#7A6563', dk1: '#3F2228', dk2: '#1F1013' }
  };

  /* ---------- 화면 전환 효과 ---------- */
  D.effects = [
    { v: 'fade', l: '부드럽게 (페이드)' }, { v: 'slide', l: '밀어내기 (슬라이드)' }, { v: 'kenburns', l: '천천히 확대 (켄번스)' },
    { v: 'zoom', l: '줌 인' }, { v: 'blur', l: '블러 전환' }, { v: 'flip', l: '카드 뒤집기 (3D)' },
    { v: 'wipe', l: '와이프' }, { v: 'circle', l: '원형으로 열기' }, { v: 'random', l: '랜덤' }
  ];

  /* ---------- 고객 화면 문구 (4개 언어) ---------- */
  // 알레르기 유발 식품 (식약처 표시 대상 기준)
  KX.ALLERGENS = [
    ['egg', '알류', 'Egg', '卵', '蛋'], ['milk', '우유', 'Milk', '乳', '牛奶'], ['buckwheat', '메밀', 'Buckwheat', 'そば', '荞麦'], ['peanut', '땅콩', 'Peanut', '落花生', '花生'],
    ['soy', '대두', 'Soy', '大豆', '大豆'], ['wheat', '밀', 'Wheat', '小麦', '小麦'], ['mackerel', '고등어', 'Mackerel', 'さば', '鲭鱼'], ['crab', '게', 'Crab', 'かに', '蟹'],
    ['shrimp', '새우', 'Shrimp', 'えび', '虾'], ['pork', '돼지고기', 'Pork', '豚肉', '猪肉'], ['peach', '복숭아', 'Peach', 'もも', '桃'], ['tomato', '토마토', 'Tomato', 'トマト', '番茄'],
    ['sulfite', '아황산류', 'Sulfites', '亜硫酸塩', '亚硫酸盐'], ['walnut', '호두', 'Walnut', 'くるみ', '核桃'], ['chicken', '닭고기', 'Chicken', '鶏肉', '鸡肉'], ['beef', '쇠고기', 'Beef', '牛肉', '牛肉'],
    ['squid', '오징어', 'Squid', 'いか', '鱿鱼'], ['shellfish', '조개류', 'Shellfish', '貝類', '贝类'], ['pinenut', '잣', 'Pine nut', '松の実', '松子']
  ].map((a) => ({ v: a[0], l: { ko: a[1], en: a[2], ja: a[3], zh: a[4] } }));
  KX.I18N = {
    ko: {
      queue: '지금 대기', teams: '{n}팀', eta: '예상 {n}분', sum: '주문 내역', back: '뒤로', menuT: '메뉴', recommend: '추천', count: '{n}개 메뉴', ordered: '주문하기', scrollMore: '더 보기', touch: '화면을 터치해 주문하세요', start: '주문하기', dine: '매장에서 즐길게요', take: '포장할게요', dineS: '매장', takeS: '포장', dineT: '매장에서 먹기', takeT: '포장하기', where: '어디에서 드시나요?',
      home: '처음으로', lang: '언어', cart: '장바구니', total: '합계', order: '주문하기', items: '{n}개', empty: '아직 담은 메뉴가 없어요', add: '담기', addN: '{p}원 담기',
      allergy: '알레르기', spicy: '매운 정도', spicyL: ['안 매워요', '조금 매워요', '매워요', '아주 매워요'], soldout: '품절', soldoutMsg: '죄송해요, 지금은 품절된 메뉴예요', required: '필수', optional: '선택', chooseUpTo: '최대 {n}개', needOpt: '"{g}"을(를) 골라 주세요',
      ptT: '포인트 적립', ptS: '휴대폰 번호만 넣으면 바로 가입돼요', ptBtn: '번호 넣기', ptHave: '{p}P 있어요', ptUse: '포인트 쓰기', ptUsing: '{p}P 쓰는 중', ptEarn: '이번 주문 +{p}P', ptChange: '바꾸기', ptNum: '휴대폰 번호를 눌러 주세요', ptOk: '적립하기', ptNew: '처음 오셨네요! 가입됐어요', ptWel: '가입 축하 {p}P를 드렸어요', ptAgree: '기재하신 휴대폰 번호는 포인트 적립용으로만 사용됩니다.', ptBad: '휴대폰 번호를 다시 확인해 주세요', ptDone: '+{p}P 적립 · 남은 포인트 {b}P', ptMin: '{p}P부터 쓸 수 있어요', ptOff: '안 쓰기', ptClr: '전체 지움', ptNo: '취소', qty: '수량', pay: '결제하기', payHow: '결제 방법을 골라 주세요', card: '신용·체크카드', simple: '간편결제', coupon: '쿠폰·포인트', counter: '카운터에서 결제',
      insertCard: '카드를 꽂아 주세요', scanQR: '휴대폰 결제 화면을 스캔해 주세요', paying: '결제 중이에요…', done: '주문이 완료됐어요!', orderNo: '주문번호', doneSub: '번호가 불리면 카운터에서 받아 가세요',
      backIn: '{n}초 후 처음 화면으로 돌아가요', still: '아직 주문 중이신가요?', stillSub: '{n}초 뒤 처음 화면으로 돌아가요', cont: '계속 주문', reset: '처음으로',
      together: '함께 드시면 좋아요', all: '전체', best: '인기', newb: 'NEW', spicy: '매운맛', vegan: '비건', call: '직원 호출', called: '직원을 불렀어요. 잠시만 기다려 주세요', okb: '확인', 
      ask: '리젠이에게 물어보기', help: '도움말', voiceBtn: '말로 주문하기', a11y: '쉬운 모드', a11yOn: '쉬운 모드가 켜졌어요', open: '영업 중', close: '영업 종료', clear: '비우기', check: '주문 확인', receipt: '영수증 받기', receiptS: '주문 내역과 번호가 함께 나와요', ticketOnly: '번호표만 받기', ticketS: '주문 번호만 작게 나와요', receiptTake: '영수증을 꼭 챙겨 주세요', ticketTake: '번호표를 꼭 챙겨 주세요', noReceipt: '괜찮아요',
      kcal: 'kcal', bestTitle: '오늘의 추천 메뉴', pickTab: '오늘의 추천', placeEmpty: '메뉴를 담아 주세요', minus: '빼기', plus: '더하기', delete: '삭제'
    },
    en: {
      queue: 'Waiting now', teams: '{n} groups', eta: 'About {n} min', sum: 'Your order', back: 'Back', menuT: 'Menu', recommend: 'Pick', count: '{n} items', ordered: 'Order', scrollMore: 'More', touch: 'Touch the screen to order', start: 'Start order', dine: 'For here', take: 'Take out', dineS: 'Dine-in', takeS: 'To-go', dineT: 'Eat here', takeT: 'Take out', where: 'Where will you eat?',
      home: 'Home', lang: 'Language', cart: 'Cart', total: 'Total', order: 'Order', items: '{n} items', empty: 'Your cart is empty', add: 'Add', addN: 'Add · ₩{p}',
      allergy: 'Allergens', spicy: 'Spiciness', spicyL: ['Not spicy', 'Mild', 'Spicy', 'Very spicy'], soldout: 'Sold out', soldoutMsg: 'Sorry, this item is sold out', required: 'Required', optional: 'Optional', chooseUpTo: 'Up to {n}', needOpt: 'Please choose "{g}"',
      ptT: 'Earn points', ptS: 'Join instantly with just your phone number', ptBtn: 'Enter number', ptHave: 'You have {p}P', ptUse: 'Use points', ptUsing: 'Using {p}P', ptEarn: 'This order +{p}P', ptChange: 'Change', ptNum: 'Enter your phone number', ptOk: 'Earn points', ptNew: 'Welcome! You are now a member', ptWel: 'Welcome bonus {p}P added', ptAgree: 'Your phone number is used only for earning points.', ptBad: 'Please check the phone number', ptDone: '+{p}P earned · Balance {b}P', ptMin: 'Usable from {p}P', ptOff: 'Don\'t use', ptClr: 'Clear', ptNo: 'Cancel', qty: 'Quantity', pay: 'Pay', payHow: 'Choose how to pay', card: 'Credit / Debit card', simple: 'Mobile pay', coupon: 'Coupon / Points', counter: 'Pay at counter',
      insertCard: 'Insert your card', scanQR: 'Scan your phone payment code', paying: 'Processing payment…', done: 'Order complete!', orderNo: 'Order No.', doneSub: 'Pick up at the counter when your number is called',
      backIn: 'Back to start in {n}s', still: 'Still ordering?', stillSub: 'Returning to start in {n}s', cont: 'Continue', reset: 'Start over',
      together: 'Goes well with', all: 'All', best: 'Best', newb: 'NEW', spicy: 'Spicy', vegan: 'Vegan', call: 'Call staff', called: 'A staff member is on the way', okb: 'OK', 
      ask: 'Ask Regeni', help: 'Help', voiceBtn: 'Order by voice', a11y: 'Easy mode', a11yOn: 'Easy mode is on', open: 'Open now', close: 'Closed', clear: 'Clear', check: 'Review order', receipt: 'Print receipt', receiptS: 'Order details with your number', ticketOnly: 'Number only', ticketS: 'Just a small ticket with your number', receiptTake: 'Please take your receipt', ticketTake: 'Please take your number ticket', noReceipt: 'No thanks',
      kcal: 'kcal', bestTitle: "Today's picks", pickTab: "Today's picks", placeEmpty: 'Add something first', minus: 'Less', plus: 'More', delete: 'Remove'
    },
    ja: {
      queue: 'ただいまの待ち', teams: '{n}組', eta: '約{n}分', sum: 'ご注文内容', back: '戻る', menuT: 'メニュー', recommend: 'おすすめ', count: '{n}品', ordered: '注文する', scrollMore: 'もっと見る', touch: '画面をタッチしてご注文ください', start: '注文する', dine: '店内で', take: 'テイクアウト', dineS: '店内', takeS: '持ち帰り', dineT: '店内で食べる', takeT: '持ち帰り', where: 'お召し上がりはどちらで？',
      home: 'はじめに', lang: '言語', cart: 'カート', total: '合計', order: '注文する', items: '{n}点', empty: 'カートは空です', add: '追加', addN: '₩{p} 追加',
      allergy: 'アレルギー', spicy: '辛さ', spicyL: ['辛くない', '少し辛い', '辛い', 'とても辛い'], soldout: '売り切れ', soldoutMsg: '申し訳ありません、売り切れです', required: '必須', optional: '任意', chooseUpTo: '最大{n}個', needOpt: '「{g}」を選んでください',
      ptT: 'ポイント', ptS: '電話番号だけですぐ登録できます', ptBtn: '番号を入力', ptHave: '{p}Pあります', ptUse: 'ポイントを使う', ptUsing: '{p}P使用中', ptEarn: '今回 +{p}P', ptChange: '変更', ptNum: '電話番号を入力してください', ptOk: 'ためる', ptNew: 'はじめまして！登録しました', ptWel: '登録特典 {p}P をプレゼント', ptAgree: 'ご入力の電話番号はポイント付与にのみ使用されます。', ptBad: '電話番号をご確認ください', ptDone: '+{p}P 獲得・残り {b}P', ptMin: '{p}Pから使えます', ptOff: '使わない', ptClr: 'クリア', ptNo: 'キャンセル', qty: '数量', pay: 'お会計', payHow: 'お支払い方法を選んでください', card: 'クレジットカード', simple: 'スマホ決済', coupon: 'クーポン・ポイント', counter: 'カウンターで支払う',
      insertCard: 'カードを挿入してください', scanQR: 'スマホの決済画面をかざしてください', paying: '決済中です…', done: 'ご注文ありがとうございます！', orderNo: '注文番号', doneSub: '番号が呼ばれたらカウンターでお受け取りください',
      backIn: '{n}秒後に最初の画面に戻ります', still: 'まだご注文中ですか？', stillSub: '{n}秒後に最初の画面に戻ります', cont: '続ける', reset: '最初から',
      together: 'ご一緒にいかがですか', all: 'すべて', best: '人気', newb: 'NEW', spicy: '辛口', vegan: 'ヴィーガン', call: 'スタッフ呼び出し', called: 'スタッフを呼びました', okb: 'OK', 
      ask: 'リジェニに聞く', help: 'ヘルプ', voiceBtn: '音声で注文', a11y: 'かんたんモード', a11yOn: 'かんたんモードをオンにしました', open: '営業中', close: '営業終了', clear: '空にする', check: '注文確認', receipt: 'レシート', receiptS: '注文内容と番号を印刷します', ticketOnly: '番号札だけ', ticketS: '注文番号だけを印刷します', receiptTake: 'レシートをお取りください', ticketTake: '番号札をお取りください', noReceipt: '不要です',
      kcal: 'kcal', bestTitle: '本日のおすすめ', pickTab: '本日のおすすめ', placeEmpty: 'メニューを追加してください', minus: '減らす', plus: '増やす', delete: '削除'
    },
    zh: {
      queue: '当前等候', teams: '{n}组', eta: '约{n}分钟', sum: '订单明细', back: '返回', menuT: '菜单', recommend: '推荐', count: '{n}道', ordered: '下单', scrollMore: '更多', touch: '请触摸屏幕点餐', start: '开始点餐', dine: '店内享用', take: '打包带走', dineS: '堂食', takeS: '外带', dineT: '堂食', takeT: '外带', where: '您在哪里用餐？',
      home: '首页', lang: '语言', cart: '购物车', total: '合计', order: '下单', items: '{n}件', empty: '购物车是空的', add: '加入', addN: '加入 ₩{p}',
      allergy: '过敏原', spicy: '辣度', spicyL: ['不辣', '微辣', '中辣', '特辣'], soldout: '售罄', soldoutMsg: '抱歉，该菜品已售罄', required: '必选', optional: '可选', chooseUpTo: '最多{n}项', needOpt: '请选择“{g}”',
      ptT: '积分', ptS: '只需输入手机号即可注册', ptBtn: '输入号码', ptHave: '有 {p}P', ptUse: '使用积分', ptUsing: '正在使用 {p}P', ptEarn: '本单 +{p}P', ptChange: '更改', ptNum: '请输入手机号', ptOk: '累积积分', ptNew: '欢迎！已注册会员', ptWel: '已赠送注册积分 {p}P', ptAgree: '您填写的手机号仅用于积分累积。', ptBad: '请确认手机号', ptDone: '+{p}P 已累积 · 余额 {b}P', ptMin: '{p}P 起可用', ptOff: '不使用', ptClr: '清除', ptNo: '取消', qty: '数量', pay: '结账', payHow: '请选择支付方式', card: '信用卡/借记卡', simple: '移动支付', coupon: '优惠券/积分', counter: '到柜台支付',
      insertCard: '请插入银行卡', scanQR: '请扫描手机付款码', paying: '正在支付…', done: '下单成功！', orderNo: '订单号', doneSub: '叫号后请到柜台取餐',
      backIn: '{n}秒后返回首页', still: '还在点餐吗？', stillSub: '{n}秒后返回首页', cont: '继续点餐', reset: '重新开始',
      together: '推荐搭配', all: '全部', best: '人气', newb: 'NEW', spicy: '辣', vegan: '纯素', call: '呼叫店员', called: '已呼叫店员，请稍候', okb: '确定', 
      ask: '问问小Regeni', help: '帮助', voiceBtn: '语音点餐', a11y: '简易模式', a11yOn: '已开启简易模式', open: '营业中', close: '已打烊', clear: '清空', check: '确认订单', receipt: '打印小票', receiptS: '打印订单明细和取餐号', ticketOnly: '只要取餐号', ticketS: '只打印取餐号', receiptTake: '请取走小票', ticketTake: '请取走取餐号', noReceipt: '不用了',
      kcal: 'kcal', bestTitle: '今日推荐', pickTab: '今日推荐', placeEmpty: '请先选择菜品', minus: '减少', plus: '增加', delete: '删除'
    }
  };

  /* ---------- 샘플 메뉴 (업종별) ---------- */
  // 샐러드 · 디저트는 투명 사진 하나로 같이 써요 (카드 바탕 · 그림자는 화면에서 넣어요)
  // 접시가 온전히 보이는 사진(브런치 · 와플)은 jpg 그대로, 나머지 카페 · 샐러드는 투명 사진(-cut) 하나로 써요
  const WHOLE = 'avocado_toast basil_pesto_pasta berry_french_toast berry_waffle breakfast_burrito breakfast_platter chicken_caesar_salad chicken_club_sandwich chicken_panini croque_monsieur egg_salad_sandwich eggs_benedict granola_yogurt_bowl ham_cheese_sandwich quiche_salad ricotta_fruit_salad rose_pasta shrimp_avocado_toast smoked_salmon_bagel'.split(' ');
  const SLIM = (v) => { const m = /^assets\/menu\/(salad|cafe)\/([a-z_]+)\.jpg$/.exec(v); return m && WHOLE.indexOf(m[2]) < 0 ? 'assets/menu/' + m[1] + '-cut/' + m[2] + '.webp' : v; };
  const M = (f) => SLIM('assets/menu/' + f + '.jpg');
  const L = (a) => ({ ko: a[0], en: a[1], ja: a[2], zh: a[3] });
  const OG = {
    spicy: { id: 'og-spicy', name: L(['맵기', 'Spice level', '辛さ', '辣度']), required: true, min: 1, max: 1, options: [{ id: 'o1', name: L(['순한맛', 'Mild', '控えめ', '微辣']), price: 0 }, { id: 'o2', name: L(['보통', 'Medium', '普通', '中辣']), price: 0 }, { id: 'o3', name: L(['매운맛', 'Hot', '辛口', '特辣']), price: 0 }] },
    size: { id: 'og-size', name: L(['양', 'Portion', '量', '份量']), required: true, min: 1, max: 1, options: [{ id: 'o4', name: L(['보통', 'Regular', '普通', '普通']), price: 0 }, { id: 'o5', name: L(['곱빼기', 'Large', '大盛り', '加大']), price: 2000 }] },
    side: { id: 'og-side', name: L(['토핑 추가', 'Add toppings', 'トッピング', '加料']), required: false, min: 0, max: 3, options: [{ id: 'o6', name: L(['반숙 계란', 'Soft egg', '半熟卵', '溏心蛋']), price: 1000 }, { id: 'o7', name: L(['고수', 'Cilantro', 'パクチー', '香菜']), price: 0 }, { id: 'o8', name: L(['고기 추가', 'Extra meat', '肉増し', '加肉']), price: 3000 }, { id: 'o9', name: L(['공기밥', 'Rice', 'ご飯', '米饭']), price: 1000 }] },
    temp: { id: 'og-temp', name: L(['온도', 'Temperature', '温度', '温度']), required: true, min: 1, max: 1, options: [{ id: 'o10', name: L(['HOT', 'HOT', 'HOT', '热']), price: 0 }, { id: 'o11', name: L(['ICE', 'ICED', 'ICE', '冰']), price: 0 }] },
    cup: { id: 'og-cup', name: L(['사이즈', 'Size', 'サイズ', '杯型']), required: true, min: 1, max: 1, options: [{ id: 'o12', name: L(['레귤러', 'Regular', 'レギュラー', '中杯']), price: 0 }, { id: 'o13', name: L(['라지', 'Large', 'ラージ', '大杯']), price: 700 }] },
    shot: { id: 'og-shot', name: L(['추가 옵션', 'Extras', '追加', '加料']), required: false, min: 0, max: 3, options: [{ id: 'o14', name: L(['샷 추가', 'Extra shot', 'ショット追加', '加浓缩']), price: 500 }, { id: 'o15', name: L(['오트 우유로 변경', 'Oat milk', 'オーツミルク', '燕麦奶']), price: 500 }, { id: 'o16', name: L(['바닐라 시럽', 'Vanilla syrup', 'バニラシロップ', '香草糖浆']), price: 300 }, { id: 'o17', name: L(['덜 달게', 'Less sweet', '甘さ控えめ', '少糖']), price: 0 }] },
    dress: { id: 'og-dress', name: L(['드레싱', 'Dressing', 'ドレッシング', '酱汁']), required: true, min: 1, max: 1, options: [{ id: 'o18', name: L(['오리엔탈', 'Oriental', 'オリエンタル', '和风']), price: 0 }, { id: 'o19', name: L(['레몬 요거트', 'Lemon yogurt', 'レモンヨーグルト', '柠檬酸奶']), price: 0 }, { id: 'o20', name: L(['발사믹', 'Balsamic', 'バルサミコ', '意大利黑醋']), price: 0 }] },
    protein: { id: 'og-protein', name: L(['단백질 추가', 'Add protein', 'たんぱく質追加', '加蛋白质']), required: false, min: 0, max: 2, options: [{ id: 'o21', name: L(['닭가슴살', 'Chicken breast', 'サラダチキン', '鸡胸肉']), price: 2500 }, { id: 'o22', name: L(['두부', 'Tofu', '豆腐', '豆腐']), price: 1500 }, { id: 'o23', name: L(['새우', 'Shrimp', 'エビ', '虾']), price: 3000 }] },
    wrap: { id: 'og-wrap', name: L(['포장', 'Gift wrap', 'ラッピング', '包装']), required: false, min: 0, max: 1, options: [{ id: 'o24', name: L(['선물 포장', 'Gift wrap', 'ギフト包装', '礼品包装']), price: 1000 }] },
    rice: { id: 'og-rice', name: L(['공깃밥', 'Rice', 'ご飯', '米饭']), required: false, min: 0, max: 1, options: [{ id: 'o37', name: L(['공깃밥 추가', 'Add a bowl of rice', 'ご飯追加', '加一碗米饭']), price: 1000 }] },
    ramen: { id: 'og-ramen', name: L(['면 익힘', 'Noodle firmness', '麺のかたさ', '面的软硬']), required: true, min: 1, max: 1, options: [{ id: 'o34', name: L(['보통', 'Regular', 'ふつう', '普通']), price: 0 }, { id: 'o35', name: L(['꼬들하게', 'Firm', 'かため', '偏硬']), price: 0 }, { id: 'o36', name: L(['부드럽게', 'Soft', 'やわらかめ', '偏软']), price: 0 }] },
    tteok: { id: 'og-tteok', name: L(['사리 추가', 'Add extras', 'トッピング追加', '加料']), required: false, min: 0, max: 3, options: [{ id: 'o25', name: L(['라면사리', 'Ramyeon noodles', 'ラーメン麺', '拉面']), price: 1000 }, { id: 'o26', name: L(['삶은 달걀', 'Boiled egg', 'ゆで卵', '水煮蛋']), price: 1000 }, { id: 'o27', name: L(['치즈', 'Cheese', 'チーズ', '芝士']), price: 1500 }] },
    noodle: { id: 'og-noodle', name: L(['곱빼기', 'Large portion', '大盛り', '加量']), required: false, min: 0, max: 1, options: [{ id: 'o28', name: L(['곱빼기로', 'Make it large', '大盛りにする', '加量']), price: 1000 }] },
    bset: { id: 'og-bset', name: L(['단품 · 세트', 'Single or set', '単品・セット', '单点·套餐']), required: true, min: 1, max: 1, options: [{ id: 'o29', name: L(['단품', 'Single', '単品', '单点']), price: 0 }, { id: 'o30', name: L(['세트 (감자튀김 + 콜라)', 'Set (fries + cola)', 'セット（ポテト＋コーラ）', '套餐（薯条＋可乐）']), price: 3000 }] },
    btop: { id: 'og-btop', name: L(['추가 토핑', 'Extra toppings', 'トッピング', '加料']), required: false, min: 0, max: 3, options: [{ id: 'o31', name: L(['치즈 한 장', 'Extra cheese', 'チーズ1枚', '加芝士']), price: 700 }, { id: 'o32', name: L(['베이컨', 'Bacon', 'ベーコン', '培根']), price: 1200 }, { id: 'o33', name: L(['패티 추가', 'Extra patty', 'パティ追加', '加肉饼']), price: 2000 }] }
  };
  /* [id, cat, 이름[4], 가격, 사진, 배지, 설명[ko,en], 옵션그룹, kcal] */
  const SETS = {
    restaurant: {
      cats: [['c1', L(['대표 메뉴', 'Signature', '看板メニュー', '招牌'])], ['c2', L(['국수', 'Noodles', '麺', '面'])], ['c3', L(['밥', 'Rice', 'ご飯もの', '米饭'])], ['c4', L(['사이드', 'Sides', 'サイド', '小吃'])], ['c5', L(['음료', 'Drinks', 'ドリンク', '饮品'])]],
      items: [
        ['m1', 'c1', ['소고기 쌀국수', 'Beef pho', '牛肉フォー', '牛肉河粉'], 11000, 'pho-bo', ['best'], ['12시간 우린 진한 사골 육수', '12-hour slow-simmered beef broth'], ['size', 'side'], 620],
        ['m2', 'c1', ['분짜 한 상', 'Bun cha set', 'ブンチャーセット', '烤肉米线套餐'], 13500, 'bun-cha', ['best'], ['숯불 돼지고기와 새콤달콤 소스', 'Charcoal pork with sweet & tangy dip'], ['side'], 710],
        ['m3', 'c1', ['큐브 스테이크', 'Cube steak', 'サイコロステーキ', '骰子牛排'], 18900, 'bo-luc-lac', ['new'], ['센 불에 볶아낸 부드러운 소고기', 'Wok-seared tender beef cubes'], ['spicy'], 680],
        ['m4', 'c2', ['매운 소고기 국수', 'Spicy beef noodle', '辛口牛肉麺', '香辣牛肉面'], 12000, 'bun-bo-hue', ['spicy'], ['레몬그라스 향 매콤한 국물', 'Lemongrass spicy broth'], ['spicy', 'size', 'side'], 640],
        ['m5', 'c2', ['비빔 쌀국수', 'Dry noodle bowl', '混ぜ麺', '拌米粉'], 11500, 'mi-quang', [], ['자작한 소스에 비벼 먹는 국수', 'Noodles tossed in rich sauce'], ['spicy', 'side'], 590],
        ['m6', 'c2', ['호이안 국수', 'Cao lau', 'カオラウ', '高楼面'], 12500, 'cao-lau', [], ['쫄깃한 면과 돼지고기 고명', 'Chewy noodles with pork'], ['side'], 610],
        ['m7', 'c3', ['치킨 라이스', 'Chicken rice', 'チキンライス', '鸡饭'], 10500, 'com-ga', ['best'], ['닭 육수로 지은 고슬한 밥', 'Rice cooked in chicken stock'], ['size'], 650],
        ['m8', 'c3', ['숯불 돼지 덮밥', 'Grilled pork rice', '炭火豚丼', '炭烤猪肉饭'], 11000, 'com-tam', [], ['달콤짭짤한 숯불 돼지고기', 'Sweet & savory grilled pork'], ['size', 'side'], 720],
        ['m9', 'c3', ['치킨 커리', 'Chicken curry', 'チキンカレー', '鸡肉咖喱'], 12000, 'ca-ri-ga', ['spicy'], ['코코넛 밀크 커리', 'Coconut milk curry'], ['spicy'], 690],
        ['m10', 'c4', ['짜조 (4P)', 'Fried spring rolls', '揚げ春巻き', '炸春卷'], 6500, 'cha-gio', ['best'], ['바삭하게 튀긴 스프링롤', 'Crispy fried rolls'], [], 380],
        ['m11', 'c4', ['월남쌈 (4P)', 'Fresh rolls', '生春巻き', '越南春卷'], 7000, 'goi-cuon', ['vegan'], ['새우와 채소를 라이스페이퍼에', 'Shrimp & veggies in rice paper'], [], 240],
        ['m12', 'c4', ['반쎄오', 'Banh xeo', 'バインセオ', '越南煎饼'], 9500, 'banh-xeo', ['new'], ['바삭한 베트남식 부침개', 'Crispy Vietnamese pancake'], [], 520],
        ['m13', 'c5', ['코코넛 주스', 'Coconut juice', 'ココナッツジュース', '椰子汁'], 5000, 'nuoc-dua', [], ['', ''], [], 120],
        ['m14', 'c5', ['아이스티', 'Iced tea', 'アイスティー', '冰茶'], 3000, 'tra-da', [], ['', ''], [], 60],
        ['m15', 'c5', ['맥주', 'Beer', 'ビール', '啤酒'], 5500, 'bia', [], ['', ''], [], 150]
      ]
    },
    cafe: (function () {
      // 사진: assets/menu/cafe/<이름>.jpg — 온도 'HI' 는 HOT·ICE 사진이 둘 다 있어서 온도를 고르면 사진이 바뀌어요
      // [id, 분류, 한국어, 영어, 가격, 사진이름, 온도(HI·H·I·''), 배지, 설명, 옵션그룹]
      const C = (a) => a;
      const rows = [
        // 커피
        C(['k101', 'c1', '아메리카노', 'Americano', 4000, 'americano', 'HI', ['best'], '고소하고 깔끔한 기본 커피', ['cup', 'shot']]),
        C(['k102', 'c1', '카페라떼', 'Caffe latte', 4500, 'cafe_latte', 'HI', [], '에스프레소에 부드러운 우유', ['cup', 'shot']]),
        C(['k103', 'c1', '바닐라라떼', 'Vanilla latte', 5000, 'vanilla_latte', 'HI', ['best'], '달콤한 바닐라 향 라떼', ['cup', 'shot']]),
        C(['k104', 'c1', '헤이즐넛라떼', 'Hazelnut latte', 5000, 'hazelnut_latte', 'HI', [], '고소한 헤이즐넛 시럽 라떼', ['cup', 'shot']]),
        C(['k105', 'c1', '카라멜마끼아또', 'Caramel macchiato', 5300, 'caramel_macchiato', 'HI', [], '카라멜 소스를 듬뿍 올린 라떼', ['cup', 'shot']]),
        C(['k106', 'c1', '카페모카', 'Caffe mocha', 5000, 'cafe_mocha', 'HI', [], '진한 초콜릿과 에스프레소', ['cup', 'shot']]),
        C(['k107', 'c1', '연유라떼', 'Condensed milk latte', 5000, 'condensed_milk_latte', 'HI', ['best'], '진한 커피에 달콤한 연유 한 스푼', ['cup', 'shot']]),
        C(['k108', 'c1', '카푸치노', 'Cappuccino', 4500, 'cappuccino', 'H', [], '풍성한 우유 거품을 올린 커피', ['cup', 'shot']]),
        C(['k109', 'c1', '콜드브루', 'Cold brew', 4800, 'cold_brew', 'I', [], '오랜 시간 천천히 내린 콜드브루', ['cup', 'shot']]),
        C(['k110', 'c1', '콜드브루 라떼', 'Cold brew latte', 5300, 'cold_brew_latte', 'I', [], '콜드브루에 고소한 우유', ['cup', 'shot']]),
        C(['k111', 'c1', '아인슈페너', 'Einspanner', 5500, 'einspanner', 'I', ['new'], '쫀득한 크림을 올린 진한 커피', ['cup', 'shot']]),
        // 라떼 · 논커피
        C(['k201', 'c2', '초코라떼', 'Chocolate latte', 5000, 'chocolate_latte', 'HI', [], '진하고 달콤한 초콜릿 라떼', ['cup']]),
        C(['k202', 'c2', '녹차라떼', 'Green tea latte', 5000, 'green_tea_latte', 'HI', [], '향긋한 녹차와 우유', ['cup']]),
        C(['k203', 'c2', '말차라떼', 'Matcha latte', 5500, 'matcha_latte', 'HI', ['new'], '진한 말차를 곱게 풀어낸 라떼', ['cup']]),
        C(['k204', 'c2', '흑임자라떼', 'Black sesame latte', 5500, 'black_sesame_latte', 'HI', [], '고소한 흑임자 라떼', ['cup']]),
        C(['k205', 'c2', '자색고구마라떼', 'Purple sweet potato latte', 5500, 'purple_sweet_potato_latte', 'HI', [], '달콤한 자색고구마 라떼', ['cup']]),
        C(['k206', 'c2', '타로라떼', 'Taro latte', 5500, 'taro_latte', 'HI', [], '부드럽고 달콤한 타로 라떼', ['cup']]),
        C(['k207', 'c2', '토피넛라떼', 'Toffee nut latte', 5300, 'toffee_nut_latte', 'HI', [], '고소한 토피넛 시럽 라떼', ['cup']]),
        C(['k208', 'c2', '딸기라떼', 'Strawberry latte', 5800, 'strawberry_latte', 'I', ['best'], '생딸기 청을 듬뿍 넣은 라떼', ['cup']]),
        // 에이드
        C(['k301', 'c3', '레몬에이드', 'Lemonade', 5300, 'lemon_ade', '', ['best'], '상큼한 레몬과 탄산', ['cup']]),
        C(['k302', 'c3', '자몽에이드', 'Grapefruit ade', 5800, 'grapefruit_ade', '', [], '쌉싸름하고 상큼한 자몽', ['cup']]),
        C(['k303', 'c3', '청포도에이드', 'Green grape ade', 5500, 'green_grape_ade', '', [], '달콤한 청포도와 탄산', ['cup']]),
        C(['k304', 'c3', '오렌지에이드', 'Orange ade', 5500, 'orange_ade', '', [], '새콤달콤 오렌지 에이드', ['cup']]),
        C(['k305', 'c3', '블루레몬에이드', 'Blue lemonade', 5500, 'blue_lemon_ade', '', [], '눈이 시원한 파란 레몬 에이드', ['cup']]),
        C(['k306', 'c3', '유자에이드', 'Yuzu ade', 5500, 'yuzu_ade', '', [], '향긋한 유자와 탄산', ['cup']]),
        C(['k307', 'c3', '오미자에이드', 'Omija ade', 5500, 'omija_ade', '', [], '다섯 가지 맛 오미자 에이드', ['cup']]),
        C(['k308', 'c3', '패션후르츠에이드', 'Passion fruit ade', 5800, 'passion_fruit_ade', '', [], '톡톡 씹히는 패션후르츠', ['cup']]),
        C(['k309', 'c3', '딸기에이드', 'Strawberry ade', 5800, 'strawberry_ade', '', [], '딸기 청과 시원한 탄산', ['cup']]),
        // 스무디
        C(['k401', 'c4', '딸기 스무디', 'Strawberry smoothie', 5800, 'strawberry_smoothie', '', ['best'], '딸기를 통째로 갈아 만든 스무디', ['cup']]),
        C(['k402', 'c4', '망고 스무디', 'Mango smoothie', 5800, 'mango_smoothie', '', [], '달콤한 망고 스무디', ['cup']]),
        C(['k403', 'c4', '블루베리 스무디', 'Blueberry smoothie', 5800, 'blueberry_smoothie', '', [], '새콤한 블루베리 스무디', ['cup']]),
        C(['k404', 'c4', '키위 스무디', 'Kiwi smoothie', 5800, 'kiwi_smoothie', '', [], '상큼한 키위 스무디', ['cup']]),
        C(['k405', 'c4', '복숭아 스무디', 'Peach smoothie', 5800, 'peach_smoothie', '', [], '달콤한 복숭아 스무디', ['cup']]),
        C(['k406', 'c4', '유자 스무디', 'Yuzu smoothie', 5800, 'yuzu_smoothie', '', [], '향긋한 유자 스무디', ['cup']]),
        C(['k407', 'c4', '플레인 요거트 스무디', 'Plain yogurt smoothie', 5500, 'plain_yogurt_smoothie', '', [], '새콤한 요거트 스무디', ['cup']]),
        C(['k408', 'c4', '딸기 요거트 스무디', 'Strawberry yogurt smoothie', 6300, 'strawberry_yogurt_smoothie', '', [], '딸기와 요거트의 만남', ['cup']]),
        C(['k409', 'c4', '망고 요거트 스무디', 'Mango yogurt smoothie', 6300, 'mango_yogurt_smoothie', '', [], '망고와 요거트의 만남', ['cup']]),
        C(['k410', 'c4', '블루베리 요거트 스무디', 'Blueberry yogurt smoothie', 6300, 'blueberry_yogurt_smoothie', '', [], '블루베리와 요거트의 만남', ['cup']]),
        // 프라페
        C(['k501', 'c5', '자바칩 프라페', 'Java chip frappe', 6300, 'java_chip_frappe', '', ['best'], '바삭한 초코칩이 씹히는 프라페', ['cup']]),
        C(['k502', 'c5', '모카 프라페', 'Mocha frappe', 6000, 'mocha_frappe', '', [], '커피와 초콜릿 프라페', ['cup']]),
        C(['k503', 'c5', '카라멜 프라페', 'Caramel frappe', 6000, 'caramel_frappe', '', [], '달콤한 카라멜 프라페', ['cup']]),
        C(['k504', 'c5', '바닐라 프라페', 'Vanilla frappe', 5800, 'vanilla_frappe', '', [], '부드러운 바닐라 프라페', ['cup']]),
        C(['k505', 'c5', '초코 프라페', 'Chocolate frappe', 6000, 'chocolate_frappe', '', [], '진한 초콜릿 프라페', ['cup']]),
        C(['k506', 'c5', '쿠키앤크림 프라페', 'Cookies & cream frappe', 6300, 'cookies_and_cream_frappe', '', [], '쿠키를 듬뿍 갈아 넣은 프라페', ['cup']]),
        C(['k507', 'c5', '민트초코 프라페', 'Mint chocolate frappe', 6300, 'mint_chocolate_frappe', '', [], '시원한 민트와 초콜릿', ['cup']]),
        C(['k508', 'c5', '녹차 프라페', 'Green tea frappe', 6000, 'green_tea_frappe', '', [], '향긋한 녹차 프라페', ['cup']]),
        C(['k509', 'c5', '토피넛 프라페', 'Toffee nut frappe', 6000, 'toffee_nut_frappe', '', [], '고소한 토피넛 프라페', ['cup']]),
        // 티
        C(['k601', 'c6', '얼그레이', 'Earl Grey', 4500, 'earl_grey', 'HI', [], '은은한 베르가못 향 홍차', ['cup']]),
        C(['k602', 'c6', '캐모마일', 'Chamomile', 4500, 'chamomile', 'HI', [], '편안한 꽃향기 허브티', ['cup']]),
        C(['k603', 'c6', '페퍼민트', 'Peppermint', 4500, 'peppermint', 'HI', [], '상쾌한 민트 허브티', ['cup']]),
        C(['k604', 'c6', '루이보스', 'Rooibos', 4500, 'rooibos', 'HI', [], '카페인 없는 구수한 루이보스', ['cup']]),
        C(['k605', 'c6', '유자차', 'Yuzu tea', 4800, 'yuzu_tea', 'HI', ['best'], '달콤 향긋한 유자청 차', ['cup']]),
        C(['k606', 'c6', '레몬차', 'Lemon tea', 4800, 'lemon_tea', 'HI', [], '새콤한 레몬청 차', ['cup']]),
        C(['k607', 'c6', '자몽차', 'Grapefruit tea', 4800, 'grapefruit_tea', 'HI', [], '쌉싸름한 자몽청 차', ['cup']]),
        C(['k608', 'c6', '진저레몬티', 'Ginger lemon tea', 5000, 'ginger_lemon_tea', 'HI', [], '생강과 레몬으로 따뜻하게', ['cup']]),
        C(['k609', 'c6', '복숭아 아이스티', 'Peach iced tea', 4500, 'peach_iced_tea', '', [], '달콤한 복숭아 향 아이스티', ['cup']]),
        C(['k610', 'c6', '레몬 아이스티', 'Lemon iced tea', 4500, 'lemon_iced_tea', '', [], '상큼한 레몬 아이스티', ['cup']]),
        // 주스
        C(['k701', 'c7', '오렌지주스', 'Orange juice', 5500, 'orange_juice', '', [], '오렌지를 그대로 짜 낸 주스', ['cup']]),
        C(['k702', 'c7', '딸기주스', 'Strawberry juice', 6000, 'strawberry_juice', '', [], '생딸기를 갈아 만든 주스', ['cup']]),
        C(['k703', 'c7', '딸기바나나주스', 'Strawberry banana juice', 6300, 'strawberry_banana_juice', '', ['best'], '딸기와 바나나를 함께', ['cup']]),
        C(['k704', 'c7', '바나나주스', 'Banana juice', 5500, 'banana_juice', '', [], '든든한 바나나 우유 주스', ['cup']]),
        C(['k705', 'c7', '키위주스', 'Kiwi juice', 6000, 'kiwi_juice', '', [], '새콤달콤 키위 주스', ['cup']]),
        C(['k706', 'c7', '토마토주스', 'Tomato juice', 5500, 'tomato_juice', '', [], '건강한 토마토 주스', ['cup']]),
        C(['k707', 'c7', '수박주스', 'Watermelon juice', 6300, 'watermelon_juice', '', ['new'], '시원한 생수박 주스', ['cup']]),
        // 밀크티 · 버블티
        C(['k801', 'c8', '흑당 버블티', 'Brown sugar bubble tea', 6000, 'brown_sugar_bubble_tea', '', ['best'], '쫄깃한 타피오카 펄과 흑당', ['cup']]),
        C(['k802', 'c8', '타로 버블티', 'Taro bubble tea', 6000, 'taro_bubble_tea', '', [], '달콤한 타로와 타피오카 펄', ['cup']]),
        C(['k803', 'c8', '밀크티', 'Milk tea', 5000, 'milk_tea', 'HI', [], '진하게 우린 홍차와 우유', ['cup']]),
        // 디저트
        C(['k901', 'c9', '크루아상', 'Croissant', 3800, 'croissant', '', [], '버터 향 가득한 바삭한 크루아상', []]),
        C(['k902', 'c9', '뺑오쇼콜라', 'Pain au chocolat', 4200, 'pain_au_chocolat', '', [], '초콜릿을 넣은 페이스트리', []]),
        C(['k903', 'c9', '블루베리 머핀', 'Blueberry muffin', 3800, 'blueberry_muffin', '', [], '블루베리가 톡톡 씹히는 머핀', []]),
        C(['k904', 'c9', '티라미수', 'Tiramisu', 6500, 'tiramisu', '', ['best'], '마스카포네 크림과 에스프레소', []]),
        C(['k905', 'c9', '치즈케이크', 'Cheesecake', 6500, 'cheesecake', '', [], '진하고 부드러운 치즈케이크', []]),
        C(['k906', 'c9', '딸기 생크림 케이크', 'Strawberry shortcake', 7000, 'strawberry_shortcake', '', ['best'], '생딸기와 생크림 케이크', []]),
        C(['k907', 'c9', '초코 브라우니', 'Chocolate brownie', 4500, 'chocolate_brownie', '', [], '꾸덕한 초콜릿 브라우니', []]),
        C(['k908', 'c9', '초코칩 쿠키', 'Chocolate chip cookie', 3000, 'chocolate_chip_cookie', '', [], '초코칩이 가득한 쿠키', []]),
        C(['k909', 'c9', '마카롱 세트', 'Assorted macarons', 9000, 'assorted_macarons', '', [], '여러 가지 맛 마카롱 모둠', []]),
        C(['k910', 'c9', '베리 와플', 'Berry waffle', 8500, 'berry_waffle', '', [], '베리와 크림을 올린 와플', []]),
        C(['k911', 'c9', '허니버터 브레드', 'Honey butter toast', 7500, 'honey_butter_toast', '', [], '꿀과 버터를 듬뿍 바른 토스트', []]),
        C(['k912', 'c9', '딸기잼 크림 스콘', 'Strawberry cream scone', 4500, 'strawberry_cream_scone', '', [], '딸기잼과 크림을 곁들인 스콘', []]),
        C(['k913', 'c9', '까눌레', 'Canelé', 3500, 'canele', '', [], '겉은 바삭 속은 촉촉한 까눌레', []]),
        C(['k914', 'c9', '레드벨벳 케이크', 'Red velvet cake', 6800, 'red_velvet_cake', '', [], '크림치즈 프로스팅 레드벨벳', []]),
        C(['k915', 'c9', '생크림 롤케이크', 'Cream roll cake', 5500, 'cream_roll_cake', '', [], '부드러운 생크림 롤케이크', []]),
        C(['k916', 'c9', '에그타르트', 'Egg tart', 3500, 'egg_tart', '', [], '바삭한 타르트에 부드러운 커스터드', []]),
        C(['k917', 'c9', '레몬 타르트', 'Lemon tart', 5500, 'lemon_tart', '', [], '상큼한 레몬 크림 타르트', []]),
        C(['k918', 'c9', '크렘브륄레', 'Crème brûlée', 6000, 'creme_brulee', '', ['new'], '바삭한 설탕 막 아래 커스터드', []]),
        // 브런치
        C(['k1001', 'c10', '치킨 클럽 샌드위치', 'Chicken club sandwich', 9500, 'chicken_club_sandwich', '', [], '닭가슴살과 베이컨을 겹겹이', []]),
        C(['k1002', 'c10', '햄치즈 샌드위치', 'Ham & cheese sandwich', 7500, 'ham_cheese_sandwich', '', [], '햄과 치즈의 기본 샌드위치', []]),
        C(['k1003', 'c10', '에그 샐러드 샌드위치', 'Egg salad sandwich', 7500, 'egg_salad_sandwich', '', [], '부드러운 에그 샐러드 샌드위치', []]),
        C(['k1004', 'c10', '아보카도 토스트', 'Avocado toast', 9500, 'avocado_toast', '', ['best'], '잘 익은 아보카도를 올린 토스트', []]),
        C(['k1005', 'c10', '에그 베네딕트', 'Eggs Benedict', 12500, 'eggs_benedict', '', [], '수란과 홀랜다이즈 소스', []]),
        C(['k1006', 'c10', '베리 프렌치토스트', 'Berry French toast', 11000, 'berry_french_toast', '', [], '베리를 듬뿍 올린 프렌치토스트', []]),
        C(['k1007', 'c10', '훈제연어 베이글', 'Smoked salmon bagel', 10500, 'smoked_salmon_bagel', '', [], '훈제연어와 크림치즈 베이글', []]),
        C(['k1008', 'c10', '크로크무슈', 'Croque monsieur', 9000, 'croque_monsieur', '', [], '햄과 치즈를 구운 프랑스식 토스트', []]),
        C(['k1009', 'c10', '치킨 파니니', 'Chicken panini', 9500, 'chicken_panini', '', [], '바삭하게 눌러 구운 치킨 파니니', []]),
        C(['k1010', 'c10', '브런치 플래터', 'Breakfast platter', 14500, 'breakfast_platter', '', ['best'], '달걀 · 소시지 · 빵을 한 접시에', []]),
        C(['k1011', 'c10', '리코타 과일 샐러드', 'Ricotta fruit salad', 11000, 'ricotta_fruit_salad', '', [], '리코타 치즈와 제철 과일', []]),
        C(['k1012', 'c10', '치킨 시저 샐러드', 'Chicken Caesar salad', 11500, 'chicken_caesar_salad', '', [], '구운 닭가슴살 시저 샐러드', []]),
        C(['k1013', 'c10', '키쉬 샐러드', 'Quiche & salad', 11000, 'quiche_salad', '', [], '고소한 키쉬와 샐러드', []]),
        C(['k1014', 'c10', '바질 페스토 파스타', 'Basil pesto pasta', 13500, 'basil_pesto_pasta', '', [], '향긋한 바질 페스토 파스타', []]),
        C(['k1015', 'c10', '로제 파스타', 'Rosé pasta', 13500, 'rose_pasta', '', [], '부드러운 토마토 크림 파스타', []]),
        C(['k1016', 'c10', '새우 아보카도 토스트', 'Shrimp avocado toast', 12000, 'shrimp_avocado_toast', '', ['new'], '탱글한 새우와 아보카도', []]),
        C(['k1017', 'c10', '그래놀라 요거트 볼', 'Granola yogurt bowl', 8500, 'granola_yogurt_bowl', '', [], '그래놀라와 과일을 올린 요거트', []]),
        C(['k1018', 'c10', '브렉퍼스트 부리토', 'Breakfast burrito', 9500, 'breakfast_burrito', '', [], '달걀과 감자를 넣은 부리토', []])
      ];
      const P = (n) => (n.indexOf('emoji:') === 0 ? n : SLIM('assets/menu/cafe/' + n + '.jpg'));
      return {
        cats: [
          ['c1', L(['커피', 'Coffee', 'コーヒー', '咖啡'])], ['c2', L(['라떼 · 논커피', 'Lattes', 'ラテ', '拿铁'])], ['c3', L(['에이드', 'Ades', 'エード', '气泡饮'])],
          ['c4', L(['스무디', 'Smoothies', 'スムージー', '奶昔'])], ['c5', L(['프라페', 'Frappes', 'フラッペ', '冰沙'])], ['c6', L(['티', 'Tea', 'ティー', '茶'])],
          ['c7', L(['주스', 'Juice', 'ジュース', '果汁'])], ['c8', L(['밀크티 · 버블티', 'Milk tea', 'ミルクティー', '奶茶'])], ['c9', L(['디저트', 'Dessert', 'デザート', '甜点'])],
          ['c10', L(['브런치', 'Brunch', 'ブランチ', '早午餐'])]
        ],
        items: rows.map((r) => {
          const t = r[6], hot = P(r[5] + (t === 'HI' || t === 'H' ? '_hot' : '')), ice = P(r[5] + (t === 'HI' || t === 'I' ? '_ice' : ''));
          const img = t === 'H' ? hot : t ? ice : P(r[5]);
          // [id, cat, 이름[4], 가격, 사진, 배지, 설명, 옵션그룹, kcal, 온도별 사진]
          return [r[0], r[1], [r[2], r[3], r[3], r[3]], r[4], img, r[7], [r[8], ''], (t === 'HI' ? ['temp'] : []).concat(r[9]), 0, t === 'HI' ? { o10: hot, o11: ice } : null];
        })
      };
    })(),
    // 2026-12 image/이미지 메뉴/kiosk_transparent_salad_24 폴더의 사진 · 이름 · 가격 · 설명 (열량은 확인된 값만, 0 = 표시 안 함)
    salad: {
      cats: [['c1', L(['샐러드볼', 'Salad bowls', 'サラダボウル', '沙拉碗'])], ['c2', L(['랩', 'Wraps', 'ラップ', '卷饼'])], ['c4', L(['롤', 'Rice paper rolls', '生春巻き', '春卷'])], ['c3', L(['주스', 'Juices', 'ジュース', '果汁'])]],
      items: [
        ['m2', 'c1', ['그릴 새우볼', 'Grilled shrimp bowl', 'グリルシュリンプボウル', '烤虾沙拉碗'], 12900, 'salad/shrimp_bowl', ['best'], ['노릇하게 구운 새우에 아보카도와 퀴노아를 곁들였어요.', 'Grilled shrimp with avocado & quinoa'], ['dress', 'protein'], 450],
        ['m1', 'c1', ['두부 그린볼', 'Tofu green bowl', '豆腐グリーンボウル', '豆腐绿碗'], 10900, 'salad/tofu_bowl', ['vegan', 'best'], ['구운 두부와 아삭한 오이에 아몬드와 흑임자로 고소함을 더했어요.', 'Seared tofu, cucumber, almonds & black sesame'], ['dress', 'protein'], 410],
        ['m3', 'c1', ['오징어 그릴볼', 'Grilled squid bowl', 'イカのグリルボウル', '烤鱿鱼沙拉碗'], 12500, 'salad/squid_bowl', [], ['그릴에 구운 오징어와 방울토마토에 상큼한 레몬을 곁들였어요.', 'Grilled squid, cherry tomatoes & lemon'], ['dress', 'protein'], 430],
        ['s104', 'c1', ['치킨 시저볼', 'Chicken Caesar bowl', 'チキンシーザーボウル', '鸡肉凯撒沙拉碗'], 11500, 'salad/chicken_caesar_bowl', ['new'], ['구운 닭가슴살과 로메인에 파르메산 치즈와 바삭한 크루통을 올렸어요.', 'Grilled chicken, romaine, parmesan & croutons'], ['dress', 'protein'], 0],
        ['s105', 'c1', ['연어 아보카도볼', 'Salmon avocado bowl', 'サーモンアボカドボウル', '三文鱼牛油果碗'], 13900, 'salad/salmon_avocado_bowl', ['new'], ['도톰한 생연어와 부드러운 아보카도에 풋콩과 적양파를 곁들였어요.', 'Fresh salmon, avocado, edamame & red onion'], ['dress', 'protein'], 0],
        ['s106', 'c1', ['불고기 현미볼', 'Bulgogi brown rice bowl', 'プルコギ玄米ボウル', '烤牛肉糙米碗'], 12900, 'salad/bulgogi_bowl', ['new'], ['고소한 현미밥에 달큰한 소불고기와 버섯을 올렸어요.', 'Brown rice with beef bulgogi & mushrooms'], ['dress', 'protein'], 0],
        ['s201', 'c2', ['치킨 시저 랩', 'Chicken Caesar wrap', 'チキンシーザーラップ', '鸡肉凯撒卷饼'], 8500, 'salad/chicken_caesar_wrap', ['best'], ['구운 닭가슴살과 로메인, 토마토를 시저 드레싱과 함께 말았어요.', 'Grilled chicken, romaine & tomato with Caesar dressing'], [], 0],
        ['s202', 'c2', ['스파이시 새우 랩', 'Spicy shrimp wrap', 'スパイシーシュリンプラップ', '香辣虾卷饼'], 9500, 'salad/spicy_shrimp_wrap', ['spicy'], ['탱글한 새우와 아삭한 적양배추에 매콤한 칠리 마요를 더했어요.', 'Shrimp & red cabbage with chili mayo'], [], 0],
        ['s203', 'c2', ['불고기 치즈 랩', 'Bulgogi cheese wrap', 'プルコギチーズラップ', '烤牛肉芝士卷饼'], 9500, 'salad/bulgogi_cheese_wrap', [], ['소불고기와 볶은 양파에 체더치즈를 녹여 통밀 토르티야에 말았어요.', 'Bulgogi, onion & melted cheddar in whole wheat'], [], 0],
        ['s204', 'c2', ['에그 베이컨 랩', 'Egg bacon wrap', 'エッグベーコンラップ', '鸡蛋培根卷饼'], 7900, 'salad/egg_bacon_wrap', [], ['부드러운 스크램블 에그와 바삭한 베이컨에 토마토를 더했어요.', 'Scrambled eggs, crispy bacon & tomato'], [], 0],
        ['s205', 'c2', ['연어 아보카도 랩', 'Salmon avocado wrap', 'サーモンアボカドラップ', '三文鱼牛油果卷饼'], 10500, 'salad/salmon_avocado_wrap', [], ['훈제연어와 아보카도, 크림치즈를 시금치 토르티야에 말았어요.', 'Smoked salmon, avocado & cream cheese in spinach tortilla'], [], 0],
        ['s206', 'c2', ['단호박 두부 랩', 'Pumpkin tofu wrap', 'かぼちゃ豆腐ラップ', '南瓜豆腐卷饼'], 8500, 'salad/pumpkin_tofu_wrap', [], ['달콤한 단호박과 구운 두부, 적양배추를 통밀 토르티야에 말았어요.', 'Sweet pumpkin, seared tofu & red cabbage'], [], 0],
        ['m4', 'c4', ['프레시 롤', 'Fresh rolls', '生春巻き', '鲜蔬春卷'], 7900, 'salad/fresh_roll', ['vegan'], ['아삭한 오이와 당근, 적양배추, 파프리카를 라이스페이퍼에 말았어요.', 'Cucumber, carrot, red cabbage & bell pepper in rice paper'], [], 260],
        ['s302', 'c4', ['통새우 롤', 'Shrimp rolls', 'えび生春巻き', '鲜虾春卷'], 8900, 'salad/shrimp_roll', ['best'], ['통새우와 가는 쌀국수에 싱그러운 잎채소와 당근을 곁들였어요.', 'Whole shrimp, rice noodles, greens & carrot'], [], 0],
        ['s303', 'c4', ['닭가슴살 롤', 'Chicken rolls', 'チキン生春巻き', '鸡胸肉春卷'], 8500, 'salad/chicken_roll', [], ['구운 닭가슴살과 오이, 노란 파프리카를 라이스페이퍼에 말았어요.', 'Grilled chicken, cucumber & yellow pepper'], [], 0],
        ['s304', 'c4', ['훈제연어 롤', 'Smoked salmon rolls', 'スモークサーモン生春巻き', '烟熏三文鱼春卷'], 9900, 'salad/salmon_roll', [], ['훈제연어와 크림치즈에 아삭한 오이와 양파를 더했어요.', 'Smoked salmon, cream cheese, cucumber & onion'], [], 0],
        ['s305', 'c4', ['크래미 아보카도 롤', 'Crab stick avocado rolls', 'カニカマアボカド生春巻き', '蟹柳牛油果春卷'], 8900, 'salad/crab_avocado_roll', [], ['결이 부드러운 게맛살과 아보카도에 채 썬 당근을 더했어요.', 'Crab stick, avocado & shredded carrot'], [], 0],
        ['s306', 'c4', ['소불고기 롤', 'Bulgogi rolls', 'プルコギ生春巻き', '烤牛肉春卷'], 8900, 'salad/bulgogi_roll', [], ['달짝지근한 소불고기와 적양배추를 함께 말아 고소한 참깨를 더했어요.', 'Beef bulgogi, red cabbage & sesame'], [], 0],
        ['s401', 'c3', ['오렌지 주스', 'Orange juice', 'オレンジジュース', '橙汁'], 4900, 'salad/orange_juice', ['best'], ['오렌지 과육이 씹히는 상큼한 주스예요.', 'Refreshing orange juice with pulp'], [], 0],
        ['s402', 'c3', ['케일 사과 주스', 'Kale apple juice', 'ケールりんごジュース', '羽衣甘蓝苹果汁'], 5500, 'salad/kale_apple_juice', [], ['싱그러운 케일에 청사과의 새콤달콤한 맛을 더했어요.', 'Fresh kale with green apple'], [], 0],
        ['s403', 'c3', ['딸기 바나나 주스', 'Strawberry banana juice', 'いちごバナナジュース', '草莓香蕉汁'], 5900, 'salad/strawberry_banana_juice', [], ['새콤한 딸기와 잘 익은 바나나를 부드럽게 갈았어요.', 'Strawberries blended with ripe banana'], [], 0],
        ['s404', 'c3', ['망고 파인애플 주스', 'Mango pineapple juice', 'マンゴーパインジュース', '芒果菠萝汁'], 5900, 'salad/mango_pineapple_juice', [], ['달콤한 망고에 상큼한 파인애플을 더해 진하게 갈았어요.', 'Sweet mango blended with pineapple'], [], 0],
        ['s405', 'c3', ['블루베리 바나나 주스', 'Blueberry banana juice', 'ブルーベリーバナナジュース', '蓝莓香蕉汁'], 5900, 'salad/blueberry_banana_juice', [], ['블루베리와 바나나를 함께 갈아 부드럽고 달콤해요.', 'Blueberries blended with banana'], [], 0],
        ['s406', 'c3', ['수박 주스', 'Watermelon juice', 'すいかジュース', '西瓜汁'], 5500, 'salad/watermelon_juice', [], ['시원한 수박 주스에 한입 크기의 수박 과육을 넣었어요.', 'Chilled watermelon juice with fruit pieces'], [], 0]
      ]
    },
    western: {
      cats: [['c1', L(['버거', 'Burgers', 'バーガー', '汉堡'])], ['c2', L(['피자 · 파스타', 'Pizza & pasta', 'ピザ・パスタ', '披萨·意面'])], ['c3', L(['사이드 · 음료', 'Sides & drinks', 'サイド・ドリンク', '小吃·饮品'])]],
      items: [
        ['m1', 'c1', ['클래식 치즈버거', 'Classic cheeseburger', 'チーズバーガー', '经典芝士汉堡'], 8900, 'burger', ['best'], ['두툼한 수제 패티', 'Thick handmade patty'], ['side'], 780],
        ['m2', 'c2', ['마르게리타 피자', 'Margherita pizza', 'マルゲリータ', '玛格丽特披萨'], 15900, 'margherita', ['best'], ['', ''], [], 890],
        ['m3', 'c2', ['토마토 스파게티', 'Tomato spaghetti', 'トマトスパゲッティ', '番茄意面'], 12900, 'spaghetti', [], ['', ''], ['spicy'], 640],
        ['m4', 'c2', ['반미 피자', 'Banh mi pizza', 'バインミーピザ', '法棍披萨'], 9900, 'banhmi-pizza', ['new'], ['', ''], [], 560],
        ['m5', 'c3', ['스프링롤', 'Spring rolls', '春巻き', '春卷'], 5900, 'cha-gio', [], ['', ''], [], 380],
        ['m6', 'c3', ['맥주', 'Beer', 'ビール', '啤酒'], 5500, 'bia', [], ['', ''], [], 150],
        ['m7', 'c3', ['아이스티', 'Iced tea', 'アイスティー', '冰茶'], 3000, 'tra-da', [], ['', ''], [], 60]
      ]
    },
    // 2026-12 image/이미지 메뉴/kiosk_transparent_gimbap_36 폴더의 사진 · 이름 · 가격 · 설명
    hansik: {
      cats: [['c1', L(['김밥', 'Gimbap', 'キンパ', '紫菜包饭'])], ['c2', L(['찌개 · 국물', 'Stews & soups', 'チゲ・スープ', '汤·炖锅'])], ['c3', L(['돈까스 · 정식', 'Cutlets & set meals', 'とんかつ・定食', '炸猪排·套餐'])], ['c4', L(['볶음밥 · 덮밥', 'Rice dishes', 'チャーハン・丼', '炒饭·盖饭'])], ['c5', L(['면류', 'Noodles', '麺類', '面类'])], ['c6', L(['분식 · 간식', 'Snacks', '軽食', '小吃'])]],
      items: [
        ['h101', 'c1', ['야채김밥', 'Vegetable gimbap', '野菜キンパ', '蔬菜紫菜包饭'], 3500, 'assets/menu/hansik-cut/veggie_gimbap.webp', ['best'], ['시금치와 당근, 단무지, 우엉, 오이, 달걀을 넣어 알록달록하게 말았어요.', 'Colorful roll with spinach, carrot & egg'], [], 0],
        ['h102', 'c1', ['참치마요김밥', 'Tuna mayo gimbap', 'ツナマヨキンパ', '金枪鱼蛋黄酱紫菜包饭'], 4500, 'assets/menu/hansik-cut/tuna_gimbap.webp', [], ['고소한 참치에 부드러운 마요네즈를 버무려 김밥 속을 채웠어요.', 'Filled with creamy tuna mayo'], [], 0],
        ['h103', 'c1', ['소불고기김밥', 'Bulgogi gimbap', 'プルコギキンパ', '烤牛肉紫菜包饭'], 5000, 'assets/menu/hansik-cut/bulgogi_gimbap.webp', ['new'], ['달짝지근한 소불고기와 아삭한 채소를 김으로 돌돌 말았어요.', 'Sweet soy beef with crisp vegetables'], [], 0],
        ['h104', 'c1', ['치즈김밥', 'Cheese gimbap', 'チーズキンパ', '芝士紫菜包饭'], 4000, 'assets/menu/hansik-cut/cheese_gimbap.webp', [], ['아삭한 채소에 부드러운 치즈를 더해 고소하게 말았어요.', 'Mild cheese and crisp vegetables'], [], 0],
        ['h105', 'c1', ['멸추김밥', 'Anchovy & chili gimbap', 'じゃこ唐辛子キンパ', '小鱼辣椒紫菜包饭'], 4500, 'assets/menu/hansik-cut/anchovy_gimbap.webp', ['spicy'], ['짭조름한 멸치볶음에 매콤한 청양고추를 더해 김밥에 넣었어요.', 'Savory anchovies with a chili kick'], [], 0],
        ['h106', 'c1', ['새우튀김김밥', 'Fried shrimp gimbap', '海老フライキンパ', '炸虾紫菜包饭'], 5000, 'assets/menu/hansik-cut/shrimp_gimbap.webp', [], ['바삭하게 튀긴 새우와 아삭한 채소를 밥과 김으로 감쌌어요.', 'Crispy shrimp rolled in rice & seaweed'], [], 0],
        ['h201', 'c2', ['김치찌개', 'Kimchi stew', 'キムチチゲ', '泡菜汤'], 8000, 'assets/menu/hansik-cut/kimchi_stew.webp', ['best', 'spicy'], ['잘 익은 김치에 돼지고기와 두부를 넣어 칼칼하게 끓였어요.', 'Aged kimchi, pork & tofu'], ['rice'], 0],
        ['h202', 'c2', ['된장찌개', 'Soybean paste stew', 'テンジャンチゲ', '大酱汤'], 7500, 'assets/menu/hansik-cut/soybean_stew.webp', [], ['구수한 된장 국물에 두부와 채소를 넣어 보글보글 끓였어요.', 'Tofu & vegetables in soybean broth'], ['rice'], 0],
        ['h203', 'c2', ['순두부찌개', 'Soft tofu stew', '純豆腐チゲ', '嫩豆腐汤'], 8000, 'assets/menu/hansik-cut/soft_tofu_stew.webp', ['spicy'], ['얼큰한 국물에 부드럽고 몽글몽글한 순두부를 넣었어요.', 'Silky tofu in spicy broth'], ['rice'], 0],
        ['h204', 'c2', ['부대찌개', 'Sausage & ham stew', 'プデチゲ', '部队锅'], 8500, 'assets/menu/hansik-cut/army_stew.webp', ['spicy'], ['얼큰한 국물에 햄과 소시지를 넣어 짭조름한 맛을 더했어요.', 'Ham & sausage in spicy broth'], ['rice'], 0],
        ['h205', 'c2', ['육개장', 'Spicy beef soup', 'ユッケジャン', '香辣牛肉汤'], 8500, 'assets/menu/hansik-cut/yukgaejang.webp', ['spicy'], ['결대로 찢은 소고기와 대파를 넣고 얼큰하게 끓였어요.', 'Shredded beef & green onion'], ['rice'], 0],
        ['h206', 'c2', ['떡만둣국', 'Rice cake & dumpling soup', '餅入り餃子スープ', '年糕饺子汤'], 8000, 'assets/menu/hansik-cut/dumpling_soup.webp', [], ['따뜻한 국물에 쫄깃한 떡과 속을 채운 만두를 담았어요.', 'Chewy rice cakes and filled dumplings'], [], 0],
        ['h301', 'c3', ['등심돈까스', 'Pork loin cutlet', 'ロースとんかつ', '里脊炸猪排'], 8500, 'assets/menu/bunsik-cut/pork_cutlet.webp', [], ['바삭하게 튀긴 돼지 등심에 밥과 채 썬 양배추를 곁들였어요.', 'Crispy pork loin with rice & cabbage'], [], 0],
        ['h302', 'c3', ['치즈돈까스', 'Cheese cutlet', 'チーズとんかつ', '芝士炸猪排'], 10000, 'assets/menu/hansik-cut/cheese_cutlet.webp', [], ['바삭한 돈까스 속에 부드러운 치즈를 채우고 밥을 곁들였어요.', 'Filled with melting cheese'], [], 0],
        ['h303', 'c3', ['왕돈까스', 'King-size cutlet', '特大とんかつ', '超大炸猪排'], 10500, 'assets/menu/hansik-cut/king_cutlet.webp', [], ['넓게 튀긴 돈까스에 새콤달콤한 경양식 소스를 얹어 밥과 함께 담았어요.', 'Wide cutlet in tangy brown sauce'], [], 0],
        ['h304', 'c3', ['제육볶음', 'Spicy stir-fried pork', '豚肉の辛炒め', '辣炒猪肉'], 8500, 'assets/menu/hansik-cut/spicy_pork.webp', ['spicy'], ['돼지고기와 채소를 매콤한 양념에 볶아 따뜻한 밥을 곁들였어요.', 'Pork & vegetables in spicy sauce, with rice'], [], 0],
        ['h305', 'c3', ['소불고기', 'Bulgogi', 'プルコギ', '韩式烤牛肉'], 9500, 'assets/menu/hansik-cut/bulgogi.webp', [], ['간장 양념에 재운 소고기를 달큰하게 볶아 밥과 함께 담았어요.', 'Soy-marinated beef, with rice'], [], 0],
        ['h306', 'c3', ['오징어볶음', 'Spicy stir-fried squid', 'イカの辛炒め', '辣炒鱿鱼'], 9000, 'assets/menu/hansik-cut/spicy_squid.webp', ['spicy'], ['쫄깃한 오징어와 채소를 매콤하게 볶아 밥을 곁들였어요.', 'Chewy squid in spicy sauce, with rice'], [], 0],
        ['h401', 'c4', ['야채볶음밥', 'Vegetable fried rice', '野菜チャーハン', '蔬菜炒饭'], 6500, 'assets/menu/hansik-cut/veggie_rice.webp', [], ['잘게 썬 채소와 밥을 함께 볶아 고소하고 담백해요.', 'Light and savory'], [], 0],
        ['h402', 'c4', ['새우볶음밥', 'Shrimp fried rice', '海老チャーハン', '虾仁炒饭'], 8000, 'assets/menu/hansik-cut/shrimp_rice.webp', [], ['탱글한 새우와 채소를 넣고 밥을 고슬고슬하게 볶았어요.', 'Fried rice with plump shrimp'], [], 0],
        ['h403', 'c4', ['김치볶음밥', 'Kimchi fried rice', 'キムチチャーハン', '泡菜炒饭'], 7000, 'assets/menu/bunsik-cut/kimchi_rice.webp', [], ['잘 익은 김치와 밥을 볶아 달걀프라이를 올렸어요.', 'Topped with a fried egg'], [], 0],
        ['h404', 'c4', ['오므라이스', 'Omelet rice', 'オムライス', '蛋包饭'], 7500, 'assets/menu/hansik-cut/omurice.webp', [], ['볶음밥을 부드러운 달걀로 감싸고 새콤달콤한 케첩을 뿌렸어요.', 'Soft omelet over fried rice'], [], 0],
        ['h405', 'c4', ['참치마요덮밥', 'Tuna mayo rice bowl', 'ツナマヨ丼', '金枪鱼蛋黄酱盖饭'], 7000, 'assets/menu/hansik-cut/tuna_bowl.webp', [], ['따뜻한 밥 위에 고소한 참치를 올리고 마요네즈를 뿌렸어요.', 'Tuna and mayo over warm rice'], [], 0],
        ['h406', 'c4', ['비빔밥', 'Bibimbap', 'ビビンバ', '拌饭'], 7500, 'assets/menu/hansik-cut/bibimbap.webp', ['best'], ['알록달록한 나물과 밥을 매콤한 고추장에 비벼 드세요.', 'Vegetables, egg & gochujang over rice'], [], 0],
        ['h501', 'c5', ['잔치국수', 'Janchi noodle soup', 'にゅうめん', '宴会汤面'], 5500, 'assets/menu/bunsik-cut/janchi_noodles.webp', [], ['따뜻한 육수에 가느다란 소면을 담고 채소 고명을 올렸어요.', 'Thin noodles in warm broth'], ['noodle'], 0],
        ['h502', 'c5', ['비빔국수', 'Spicy mixed noodles', 'ビビン麺', '辣拌面'], 6000, 'assets/menu/hansik-cut/bibim_noodles.webp', ['spicy'], ['새콤달콤하고 매콤한 양념에 소면을 비벼 오이와 삶은 달걀을 올렸어요.', 'Thin noodles in sweet & spicy sauce'], ['noodle'], 0],
        ['h503', 'c5', ['얼큰라면', 'Spicy ramyeon', '辛口ラーメン', '香辣拉面'], 4000, 'assets/menu/bunsik-cut/ramyeon.webp', ['spicy'], ['칼칼한 국물에 꼬불꼬불한 면과 달걀을 넣어 끓였어요.', 'Curly noodles with egg in spicy broth'], [], 0],
        ['h504', 'c5', ['쫄면', 'Jjolmyeon', 'チョルミョン', '韩式筋面'], 6500, 'assets/menu/bunsik-cut/jjolmyeon.webp', ['spicy'], ['쫄깃한 면과 아삭한 채소를 새콤매콤한 양념에 비벼 드세요.', 'Chewy noodles with crisp vegetables'], ['noodle'], 0],
        ['h505', 'c5', ['어묵우동', 'Fishcake udon', 'おでんうどん', '鱼糕乌冬面'], 5500, 'assets/menu/bunsik-cut/fishcake_udon.webp', [], ['따뜻한 국물에 도톰한 우동 면과 쫄깃한 어묵을 담았어요.', 'Thick udon and fishcake in warm broth'], ['noodle'], 0],
        ['h506', 'c5', ['물냉면', 'Cold buckwheat noodles', '水冷麺', '水冷面'], 7500, 'assets/menu/hansik-cut/cold_noodles.webp', ['new'], ['시원하고 새콤한 육수에 가늘고 쫄깃한 냉면을 말았어요.', 'Chewy noodles in icy, tangy broth'], ['noodle'], 0],
        ['h601', 'c6', ['국물떡볶이', 'Tteokbokki in broth', 'スープトッポッキ', '汤汁辣炒年糕'], 4500, 'assets/menu/bunsik-cut/soup_tteokbokki.webp', ['spicy'], ['매콤달콤한 국물에 쫄깃한 떡과 어묵, 삶은 달걀을 담았어요.', 'Rice cakes, fishcake & egg in sweet-spicy broth'], ['tteok'], 0],
        ['h602', 'c6', ['치즈떡볶이', 'Cheese tteokbokki', 'チーズトッポッキ', '芝士辣炒年糕'], 5500, 'assets/menu/bunsik-cut/cheese_tteokbokki.webp', [], ['매콤한 떡볶이 위에 모차렐라 치즈를 사르르 녹였어요.', 'Topped with melted mozzarella'], ['tteok'], 0],
        ['h603', 'c6', ['라볶이', 'Rabokki', 'ラポッキ', '拉面炒年糕'], 5500, 'assets/menu/bunsik-cut/rabokki.webp', ['spicy'], ['떡과 꼬들꼬들한 라면을 매콤달콤한 양념에 함께 끓였어요.', 'Rice cakes and ramyeon in spicy sauce'], ['tteok'], 0],
        ['h604', 'c6', ['찰순대', 'Sundae (blood sausage)', 'スンデ', '韩式血肠'], 4500, 'assets/menu/bunsik-cut/sundae.webp', [], ['쫄깃한 껍질 안에 탱글탱글한 당면을 채웠어요.', 'Chewy sausage filled with glass noodles'], [], 0],
        ['h605', 'c6', ['모둠튀김', 'Mixed fritters', '天ぷら盛り合わせ', '炸物拼盘'], 5000, 'assets/menu/bunsik-cut/mixed_fritters.webp', [], ['새우와 채소, 달콤한 고구마를 바삭하게 튀겨 한데 담았어요.', 'Shrimp, vegetable & sweet potato'], [], 0],
        ['h606', 'c6', ['군만두', 'Pan-fried dumplings', '焼き餃子', '煎饺'], 4000, 'assets/menu/bunsik-cut/dumplings.webp', [], ['속을 채운 만두를 겉이 바삭해지도록 노릇하게 구웠어요.', 'Golden, crispy outside'], [], 0]
      ]
    },
    // 2026-12 image/이미지 메뉴/kiosk_transparent_ramen_24 폴더의 사진 · 이름 · 가격 · 설명
    ramen: {
      cats: [['c1', L(['정통 라멘', 'Classic ramen', '定番ラーメン', '经典拉面'])], ['c2', L(['별미 라멘', 'Specialty ramen', '変わりラーメン', '特色拉面'])], ['c3', L(['덮밥 · 사이드', 'Rice bowls & sides', '丼・サイド', '盖饭·小食'])], ['c4', L(['토핑 · 음료', 'Toppings & drinks', 'トッピング・ドリンク', '加料·饮品'])]],
      items: [
        ['r101', 'c1', ['돈코츠라멘', 'Tonkotsu ramen', '豚骨ラーメン', '豚骨拉面'], 9500, 'assets/menu/ramen-cut/tonkotsu.webp', ['best'], ['돼지뼈를 고아 낸 뽀얀 국물이 면에 고소하게 배어들어요.', 'Creamy, slow-simmered pork bone broth'], ['ramen'], 0],
        ['r102', 'c1', ['쇼유라멘', 'Shoyu ramen', '醤油ラーメン', '酱油拉面'], 9000, 'assets/menu/ramen-cut/shoyu.webp', [], ['맑은 육수에 간장으로 감칠맛을 더한 라멘이에요.', 'Clear broth seasoned with soy sauce'], ['ramen'], 0],
        ['r103', 'c1', ['시오라멘', 'Shio ramen', '塩ラーメン', '盐味拉面'], 9000, 'assets/menu/ramen-cut/shio.webp', [], ['맑은 닭 육수에 소금으로 간을 해 뒷맛이 깔끔해요.', 'Clean, light chicken broth with salt'], ['ramen'], 0],
        ['r104', 'c1', ['미소라멘', 'Miso ramen', '味噌ラーメン', '味噌拉面'], 10000, 'assets/menu/ramen-cut/miso.webp', ['best'], ['구수한 일본 된장 국물에 달콤한 옥수수와 버터를 올렸어요.', 'Miso broth with sweet corn & butter'], ['ramen'], 0],
        ['r105', 'c1', ['매운 돈코츠라멘', 'Spicy tonkotsu ramen', '辛豚骨ラーメン', '香辣豚骨拉面'], 10500, 'assets/menu/ramen-cut/spicy_tonkotsu.webp', [], ['진한 돼지뼈 국물에 고추기름을 둘러 칼칼한 맛을 더했어요.', 'Rich pork broth with chili oil'], ['ramen'], 0],
        ['r106', 'c1', ['흑마늘 돈코츠라멘', 'Black garlic tonkotsu', '黒マー油豚骨ラーメン', '黑蒜豚骨拉面'], 11000, 'assets/menu/ramen-cut/black_garlic.webp', ['new'], ['뽀얀 돈코츠 국물에 흑마늘 기름을 둘러 깊은 향을 더했어요.', 'Tonkotsu with fragrant black garlic oil'], ['ramen'], 0],
        ['r201', 'c2', ['차슈 듬뿍 라멘', 'Extra chashu ramen', 'チャーシュー麺', '叉烧拉面'], 12500, 'assets/menu/ramen-cut/chashu_ramen.webp', ['best'], ['얇게 썬 차슈를 면 위에 둥글게 겹쳐 올렸어요.', 'Covered in thin slices of chashu'], ['ramen'], 0],
        ['r202', 'c2', ['탄탄멘', 'Tantanmen', '担々麺', '担担面'], 11000, 'assets/menu/ramen-cut/tantanmen.webp', [], ['고소하고 매콤한 참깨 국물에 다진 고기와 청경채를 곁들였어요.', 'Spicy sesame broth, minced meat & bok choy'], ['ramen'], 0],
        ['r203', 'c2', ['토리파이탄', 'Tori paitan ramen', '鶏白湯ラーメン', '鸡白汤拉面'], 10500, 'assets/menu/ramen-cut/tori_paitan.webp', [], ['닭을 푹 고아 낸 뽀얀 국물에 부드러운 닭가슴살을 올렸어요.', 'Creamy chicken broth with tender breast'], ['ramen'], 0],
        ['r204', 'c2', ['마제소바', 'Mazesoba', 'まぜそば', '日式拌面'], 11000, 'assets/menu/ramen-cut/mazesoba.webp', [], ['다진 고기와 부추, 김, 달걀노른자를 면과 함께 비벼 드세요.', 'Brothless noodles to mix with egg yolk'], ['ramen'], 0],
        ['r205', 'c2', ['츠케멘', 'Tsukemen', 'つけ麺', '蘸面'], 11500, 'assets/menu/ramen-cut/tsukemen.webp', ['new'], ['따로 담아낸 진한 국물에 면을 살짝 찍어 드세요.', 'Dip the noodles in rich broth'], ['ramen'], 0],
        ['r206', 'c2', ['냉라멘', 'Cold ramen', '冷やしラーメン', '冷拉面'], 10000, 'assets/menu/ramen-cut/cold_ramen.webp', [], ['차가운 육수에 아삭한 오이와 상큼한 레몬을 곁들였어요.', 'Chilled broth, cucumber & lemon'], ['ramen'], 0],
        ['r301', 'c3', ['차슈덮밥', 'Chashu rice bowl', 'チャーシュー丼', '叉烧饭'], 8500, 'assets/menu/ramen-cut/chashu_rice.webp', [], ['따뜻한 밥 위에 달짝지근한 간장 양념이 밴 차슈를 올렸어요.', 'Soy-glazed chashu over rice'], [], 0],
        ['r302', 'c3', ['가라아게동', 'Karaage rice bowl', '唐揚げ丼', '日式炸鸡饭'], 8500, 'assets/menu/ramen-cut/karaage_rice.webp', [], ['바삭한 닭튀김을 따뜻한 밥에 얹고 소스를 뿌렸어요.', 'Crispy chicken over rice'], [], 0],
        ['r303', 'c3', ['가츠동', 'Katsudon', 'カツ丼', '炸猪排饭'], 9000, 'assets/menu/ramen-cut/katsudon.webp', [], ['돈가스와 양파를 달걀로 부드럽게 익혀 밥 위에 얹었어요.', 'Pork cutlet & egg over rice'], [], 0],
        ['r304', 'c3', ['야키교자', 'Pan-fried gyoza', '焼き餃子', '日式煎饺'], 4500, 'assets/menu/ramen-cut/gyoza.webp', ['best'], ['속을 채운 만두의 밑면을 노릇하고 바삭하게 구웠어요.', 'Crispy-bottomed dumplings'], [], 0],
        ['r305', 'c3', ['닭가라아게', 'Chicken karaage', '鶏の唐揚げ', '日式炸鸡'], 6000, 'assets/menu/ramen-cut/karaage.webp', [], ['밑간한 닭고기에 얇은 튀김옷을 입혀 바삭하게 튀겼어요.', 'Marinated, lightly battered chicken'], [], 0],
        ['r306', 'c3', ['타코야키', 'Takoyaki', 'たこ焼き', '章鱼小丸子'], 5500, 'assets/menu/ramen-cut/takoyaki.webp', [], ['문어를 넣어 동글게 구운 반죽에 소스와 가다랑어포를 올렸어요.', 'Octopus balls with bonito flakes'], [], 0],
        ['r401', 'c4', ['반숙 맛달걀', 'Marinated soft egg', '味付け玉子', '溏心卤蛋'], 1500, 'assets/menu/ramen-cut/ajitama.webp', [], ['달걀을 반숙으로 익혀 간장 양념에 재웠어요.', 'Soft-boiled egg in soy marinade'], [], 0],
        ['r402', 'c4', ['차슈 추가', 'Extra chashu', 'チャーシュー追加', '加叉烧'], 3000, 'assets/menu/ramen-cut/extra_chashu.webp', [], ['부드럽게 익힌 돼지고기 차슈를 라멘에 더해 드세요.', 'Tender braised pork slices'], [], 0],
        ['r403', 'c4', ['면 추가', 'Extra noodles', '替え玉', '加面'], 2000, 'assets/menu/ramen-cut/extra_noodles.webp', [], ['남은 라멘 국물에 따로 삶은 면을 넣어 드세요.', 'Add to your remaining broth'], [], 0],
        ['r404', 'c4', ['라무네', 'Ramune', 'ラムネ', '弹珠汽水'], 3500, 'assets/menu/ramen-cut/ramune.webp', [], ['구슬이 든 유리병에 담긴 달콤하고 톡 쏘는 일본식 탄산음료예요.', 'Japanese soda in a marble bottle'], [], 0],
        ['r405', 'c4', ['아이스 우롱차', 'Iced oolong tea', 'アイス烏龍茶', '冰乌龙茶'], 2500, 'assets/menu/ramen-cut/oolong_tea.webp', [], ['은은하게 우린 우롱차를 얼음과 함께 시원하게 즐겨 보세요.', 'Lightly brewed and chilled'], [], 0],
        ['r406', 'c4', ['유자에이드', 'Yuzu ade', '柚子エード', '柚子气泡饮'], 4000, 'assets/menu/ramen-cut/yuzu_ade.webp', [], ['향긋한 유자와 톡톡 튀는 탄산이 어우러진 상큼한 에이드예요.', 'Fragrant yuzu with sparkling bubbles'], [], 0]
      ]
    },
    // 2026-12 image/이미지 메뉴/kiosk_transparent_bunsik_24 · fastfood_24 폴더의 사진 · 이름 · 가격 · 설명
    bunsik: {
      cats: [['c1', L(['떡볶이', 'Tteokbokki', 'トッポッキ', '炒年糕'])], ['c2', L(['김밥 · 주먹밥', 'Gimbap', 'キンパ', '紫菜包饭'])], ['c3', L(['면 · 식사', 'Noodles & meals', '麺・食事', '面·正餐'])], ['c4', L(['튀김 · 간식', 'Fritters & snacks', '揚げ物・おやつ', '炸物·小吃'])]],
      items: [
        ['b101', 'c1', ['국물떡볶이', 'Tteokbokki in broth', 'スープトッポッキ', '汤汁辣炒年糕'], 4500, 'assets/menu/bunsik-cut/soup_tteokbokki.webp', ['best'], ['매콤달콤한 국물에 쫄깃한 떡과 어묵, 삶은 달걀을 담았어요.', 'Chewy rice cakes, fish cake & egg in sweet-spicy broth'], ['spicy', 'tteok'], 0],
        ['b102', 'c1', ['치즈떡볶이', 'Cheese tteokbokki', 'チーズトッポッキ', '芝士辣炒年糕'], 5500, 'assets/menu/bunsik-cut/cheese_tteokbokki.webp', [], ['매콤한 떡볶이 위에 모차렐라 치즈를 사르르 녹였어요.', 'Topped with melted mozzarella'], ['spicy', 'tteok'], 0],
        ['b103', 'c1', ['로제떡볶이', 'Rosé tteokbokki', 'ロゼトッポッキ', '玫瑰奶油年糕'], 6000, 'assets/menu/bunsik-cut/rose_tteokbokki.webp', ['new'], ['부드럽고 매콤한 로제 크림소스에 떡과 소시지를 넣었어요.', 'Rice cakes & sausage in creamy rosé sauce'], ['spicy', 'tteok'], 0],
        ['b104', 'c1', ['짜장떡볶이', 'Black bean tteokbokki', 'ジャージャートッポッキ', '炸酱年糕'], 5000, 'assets/menu/bunsik-cut/jajang_tteokbokki.webp', [], ['쫄깃한 떡에 달큰하고 구수한 짜장 소스를 입혔어요.', 'Rice cakes in savory black bean sauce'], ['tteok'], 0],
        ['b105', 'c1', ['라볶이', 'Rabokki', 'ラッポッキ', '拉面炒年糕'], 5500, 'assets/menu/bunsik-cut/rabokki.webp', [], ['떡과 꼬들꼬들한 라면을 매콤달콤한 양념에 함께 끓였어요.', 'Rice cakes & ramyeon in sweet-spicy sauce'], ['spicy', 'tteok'], 0],
        ['b106', 'c1', ['궁중떡볶이', 'Royal soy tteokbokki', '宮中トッポッキ', '宫廷炒年糕'], 6000, 'assets/menu/bunsik-cut/royal_tteokbokki.webp', [], ['소고기와 채소, 떡을 달짝지근한 간장 양념에 볶았어요.', 'Beef, vegetables & rice cakes in soy glaze'], ['tteok'], 0],
        ['b201', 'c2', ['야채김밥', 'Vegetable gimbap', '野菜キンパ', '蔬菜紫菜包饭'], 3500, 'assets/menu/bunsik-cut/veggie_gimbap.webp', ['best'], ['아삭한 채소와 고소한 밥을 김으로 돌돌 말았어요.', 'Crunchy vegetables rolled in seaweed & rice'], [], 0],
        ['b202', 'c2', ['참치마요김밥', 'Tuna mayo gimbap', 'ツナマヨキンパ', '金枪鱼蛋黄酱紫菜包饭'], 4500, 'assets/menu/bunsik-cut/tuna_gimbap.webp', [], ['참치에 부드러운 마요네즈를 버무려 김밥 속을 채웠어요.', 'Filled with creamy tuna mayo'], [], 0],
        ['b203', 'c2', ['치즈김밥', 'Cheese gimbap', 'チーズキンパ', '芝士紫菜包饭'], 4000, 'assets/menu/bunsik-cut/cheese_gimbap.webp', [], ['아삭한 채소에 부드러운 치즈를 더해 고소하게 말았어요.', 'Vegetables with mild cheese'], [], 0],
        ['b204', 'c2', ['돈가스김밥', 'Pork cutlet gimbap', 'とんかつキンパ', '炸猪排紫菜包饭'], 5000, 'assets/menu/bunsik-cut/cutlet_gimbap.webp', [], ['바삭하게 튀긴 돈가스를 채소와 함께 김밥에 넣었어요.', 'Crispy pork cutlet & vegetables'], [], 0],
        ['b205', 'c2', ['계란말이김밥', 'Egg-wrapped gimbap', '卵焼きキンパ', '蛋卷紫菜包饭'], 4500, 'assets/menu/bunsik-cut/egg_gimbap.webp', ['new'], ['김밥 겉을 부드러운 계란말이로 한 겹 더 감쌌어요.', 'Wrapped in a soft egg roll'], [], 0],
        ['b206', 'c2', ['김가루주먹밥', 'Seaweed rice balls', '韓国のりおにぎり', '海苔饭团'], 3500, 'assets/menu/bunsik-cut/rice_balls.webp', [], ['동글동글하게 뭉친 밥에 고소한 김가루를 입혔어요.', 'Round rice balls coated in seaweed flakes'], [], 0],
        ['b301', 'c3', ['얼큰라면', 'Spicy ramyeon', 'ピリ辛ラーメン', '香辣拉面'], 4000, 'assets/menu/bunsik-cut/ramyeon.webp', [], ['칼칼한 국물에 꼬불꼬불한 면과 달걀을 넣어 끓였어요.', 'Curly noodles & egg in spicy broth'], ['spicy', 'noodle'], 0],
        ['b302', 'c3', ['어묵우동', 'Fish cake udon', 'おでんうどん', '鱼糕乌冬面'], 5500, 'assets/menu/bunsik-cut/fishcake_udon.webp', [], ['따뜻한 국물에 도톰한 우동 면과 쫄깃한 어묵을 담았어요.', 'Thick udon & fish cake in warm broth'], ['noodle'], 0],
        ['b303', 'c3', ['쫄면', 'Spicy chewy noodles', 'チョルミョン', '筋道拌面'], 6500, 'assets/menu/bunsik-cut/jjolmyeon.webp', [], ['탱탱한 쫄면과 아삭한 채소를 새콤매콤한 양념에 비벼 드세요.', 'Chewy noodles & vegetables in tangy sauce'], ['noodle'], 0],
        ['b304', 'c3', ['잔치국수', 'Banquet noodles', 'チャンチグクス', '喜面'], 5500, 'assets/menu/bunsik-cut/janchi_noodles.webp', [], ['따뜻한 육수에 가느다란 소면을 담고 채소 고명을 올렸어요.', 'Thin noodles in warm broth with toppings'], ['noodle'], 0],
        ['b305', 'c3', ['김치볶음밥', 'Kimchi fried rice', 'キムチチャーハン', '泡菜炒饭'], 7000, 'assets/menu/bunsik-cut/kimchi_rice.webp', ['best'], ['잘 익은 김치와 밥을 볶아 달걀프라이를 올렸어요.', 'Topped with a fried egg'], [], 0],
        ['b306', 'c3', ['등심돈가스', 'Pork loin cutlet', 'ロースとんかつ', '里脊炸猪排'], 8500, 'assets/menu/bunsik-cut/pork_cutlet.webp', [], ['바삭하게 튀긴 돼지 등심에 밥과 채 썬 양배추를 곁들였어요.', 'Crispy pork loin with rice & cabbage'], [], 0],
        ['b401', 'c4', ['모둠튀김', 'Assorted fritters', '天ぷら盛り合わせ', '什锦炸物'], 5000, 'assets/menu/bunsik-cut/mixed_fritters.webp', ['best'], ['새우와 채소, 달콤한 고구마를 바삭하게 튀겨 한데 담았어요.', 'Shrimp, vegetables & sweet potato'], [], 0],
        ['b402', 'c4', ['김말이튀김', 'Fried seaweed rolls', 'のり巻き揚げ', '炸紫菜卷'], 3500, 'assets/menu/bunsik-cut/seaweed_rolls.webp', [], ['당면을 김으로 감싸 노릇노릇하게 튀겼어요.', 'Glass noodles wrapped in seaweed'], [], 0],
        ['b403', 'c4', ['군만두', 'Pan-fried dumplings', '焼き餃子', '煎饺'], 4000, 'assets/menu/bunsik-cut/dumplings.webp', [], ['속을 채운 만두를 겉이 바삭해지도록 구웠어요.', 'Golden and crispy outside'], [], 0],
        ['b404', 'c4', ['찰순대', 'Korean blood sausage', 'スンデ', '糯米血肠'], 4500, 'assets/menu/bunsik-cut/sundae.webp', [], ['쫄깃한 껍질 속에 탱글탱글한 당면이 가득한 찰순대예요.', 'Stuffed with glass noodles'], [], 0],
        ['b405', 'c4', ['꼬치어묵', 'Fish cake skewers', 'おでん串', '鱼糕串'], 2000, 'assets/menu/bunsik-cut/fishcake_skewers.webp', [], ['꼬치에 접어 끼운 어묵을 따끈한 국물과 함께 즐겨 보세요.', 'Served with warm broth'], [], 0],
        ['b406', 'c4', ['떡꼬치', 'Rice cake skewers', 'トッコチ', '年糕串'], 2500, 'assets/menu/bunsik-cut/tteok_skewers.webp', [], ['꼬치에 끼운 떡을 노릇하게 구워 매콤달콤한 소스를 발랐어요.', 'Grilled rice cakes in sweet-spicy sauce'], [], 0]
      ]
    },
    fastfood: {
      cats: [['c1', L(['버거', 'Burgers', 'バーガー', '汉堡'])], ['c2', L(['치킨 · 핫도그', 'Chicken & hot dogs', 'チキン・ホットドッグ', '炸鸡·热狗'])], ['c3', L(['사이드', 'Sides', 'サイド', '小食'])], ['c4', L(['음료 · 디저트', 'Drinks & desserts', 'ドリンク・デザート', '饮品·甜品'])]],
      items: [
        ['f101', 'c1', ['클래식 치즈버거', 'Classic cheeseburger', 'クラシックチーズバーガー', '经典芝士汉堡'], 4900, 'assets/menu/fastfood-cut/cheeseburger.webp', ['best'], ['소고기 패티에 치즈를 녹여 고소한 맛을 살렸어요.', 'Beef patty with melted cheese'], ['bset', 'btop'], 0],
        ['f102', 'c1', ['더블 치즈버거', 'Double cheeseburger', 'ダブルチーズバーガー', '双层芝士汉堡'], 6900, 'assets/menu/fastfood-cut/double_cheeseburger.webp', ['best'], ['소고기 패티와 치즈를 두 겹으로 쌓아 풍미가 진해요.', 'Double beef, double cheese'], ['bset', 'btop'], 0],
        ['f103', 'c1', ['불고기버거', 'Bulgogi burger', 'プルコギバーガー', '烤肉汉堡'], 4500, 'assets/menu/fastfood-cut/bulgogi_burger.webp', [], ['달짝지근한 불고기 소스를 입힌 패티에 아삭한 양상추를 더했어요.', 'Sweet bulgogi patty & lettuce'], ['bset', 'btop'], 0],
        ['f104', 'c1', ['크리스피 치킨버거', 'Crispy chicken burger', 'クリスピーチキンバーガー', '香脆鸡腿堡'], 5900, 'assets/menu/fastfood-cut/chicken_burger.webp', [], ['바삭하게 튀긴 치킨과 아삭한 양상추를 부드러운 번에 담았어요.', 'Crispy chicken & fresh lettuce'], ['bset', 'btop'], 0],
        ['f105', 'c1', ['통새우버거', 'Whole shrimp burger', 'まるごとエビバーガー', '整虾汉堡'], 6500, 'assets/menu/fastfood-cut/shrimp_burger.webp', ['new'], ['부드러운 번 사이로 바삭한 튀김옷과 탱글한 통새우가 씹혀요.', 'Crispy patty with whole shrimp'], ['bset', 'btop'], 0],
        ['f106', 'c1', ['베이컨 에그버거', 'Bacon egg burger', 'ベーコンエッグバーガー', '培根鸡蛋汉堡'], 5900, 'assets/menu/fastfood-cut/bacon_egg_burger.webp', [], ['짭조름한 베이컨과 부드러운 달걀프라이를 번 사이에 넣었어요.', 'Smoky bacon & fried egg'], ['bset', 'btop'], 0],
        ['f201', 'c2', ['후라이드 치킨', 'Fried chicken', 'フライドチキン', '炸鸡'], 7500, 'assets/menu/fastfood-cut/fried_chicken.webp', ['best'], ['닭고기에 튀김옷을 입혀 겉은 바삭하고 속은 촉촉하게 튀겼어요.', 'Crispy outside, juicy inside'], [], 0],
        ['f202', 'c2', ['양념 순살치킨', 'Sweet & spicy boneless chicken', 'ヤンニョムチキン', '甜辣无骨炸鸡'], 7900, 'assets/menu/fastfood-cut/sauced_chicken.webp', [], ['바삭하게 튀긴 순살치킨을 매콤달콤한 양념에 버무렸어요.', 'Boneless chicken in sweet-spicy sauce'], [], 0],
        ['f203', 'c2', ['버팔로윙', 'Buffalo wings', 'バッファローウィング', '水牛城辣鸡翅'], 6500, 'assets/menu/fastfood-cut/buffalo_wings.webp', [], ['닭날개에 새콤하면서도 매콤한 버팔로 소스를 입혔어요.', 'Tangy, spicy buffalo sauce'], [], 0],
        ['f204', 'c2', ['치킨텐더', 'Chicken tenders', 'チキンテンダー', '鸡柳'], 4900, 'assets/menu/fastfood-cut/chicken_tenders.webp', [], ['길쭉한 닭안심에 고소한 튀김옷을 입혀 바삭하게 튀겼어요.', 'Crispy breaded tenderloin'], [], 0],
        ['f205', 'c2', ['클래식 핫도그', 'Classic hot dog', 'クラシックホットドッグ', '经典热狗'], 3900, 'assets/menu/fastfood-cut/hotdog.webp', [], ['길쭉한 빵에 소시지를 넣고 케첩과 머스터드를 뿌렸어요.', 'Sausage, ketchup & mustard'], [], 0],
        ['f206', 'c2', ['칠리치즈 핫도그', 'Chili cheese hot dog', 'チリチーズドッグ', '辣酱芝士热狗'], 4900, 'assets/menu/fastfood-cut/chili_hotdog.webp', ['new'], ['소시지 위에 매콤한 칠리와 고소한 치즈를 올렸어요.', 'Spicy chili & savory cheese'], [], 0],
        ['f301', 'c3', ['감자튀김', 'French fries', 'フライドポテト', '薯条'], 2500, 'assets/menu/fastfood-cut/fries.webp', ['best'], ['길쭉하게 썬 감자를 노릇노릇하고 바삭하게 튀겼어요.', 'Golden and crispy'], [], 0],
        ['f302', 'c3', ['치즈 감자튀김', 'Cheese fries', 'チーズポテト', '芝士薯条'], 3500, 'assets/menu/fastfood-cut/cheese_fries.webp', [], ['바삭한 감자튀김에 부드럽고 고소한 치즈 소스를 뿌렸어요.', 'Fries with creamy cheese sauce'], [], 0],
        ['f303', 'c3', ['어니언링', 'Onion rings', 'オニオンリング', '洋葱圈'], 3200, 'assets/menu/fastfood-cut/onion_rings.webp', [], ['둥글게 썬 양파에 튀김옷을 입혀 달큰하고 바삭해요.', 'Sweet, crunchy battered onion'], [], 0],
        ['f304', 'c3', ['치즈스틱', 'Cheese sticks', 'チーズスティック', '芝士条'], 3000, 'assets/menu/fastfood-cut/cheese_sticks.webp', [], ['바삭한 튀김옷 속에 따뜻하게 녹은 치즈가 들어 있어요.', 'Warm melted cheese inside'], [], 0],
        ['f305', 'c3', ['치킨너겟', 'Chicken nuggets', 'チキンナゲット', '鸡块'], 3500, 'assets/menu/fastfood-cut/nuggets.webp', [], ['한입 크기로 빚은 닭고기를 노릇하게 튀겼어요.', 'Bite-size golden chicken'], [], 0],
        ['f306', 'c3', ['코울슬로', 'Coleslaw', 'コールスロー', '凉拌卷心菜'], 2300, 'assets/menu/fastfood-cut/coleslaw.webp', [], ['잘게 썬 양배추와 당근을 새콤달콤한 드레싱에 버무렸어요.', 'Cabbage & carrot in tangy dressing'], [], 0],
        ['f401', 'c4', ['콜라', 'Cola', 'コーラ', '可乐'], 2000, 'assets/menu/fastfood-cut/cola.webp', [], ['달콤하고 톡 쏘는 콜라를 시원하게 즐겨 보세요.', 'Ice-cold and fizzy'], [], 0],
        ['f402', 'c4', ['사이다', 'Lemon-lime soda', 'サイダー', '雪碧汽水'], 2000, 'assets/menu/fastfood-cut/cider.webp', [], ['레몬과 라임 향이 어우러진 청량한 탄산음료예요.', 'Refreshing lemon-lime soda'], [], 0],
        ['f403', 'c4', ['레몬에이드', 'Lemonade', 'レモンエード', '柠檬气泡饮'], 3500, 'assets/menu/fastfood-cut/lemonade.webp', [], ['상큼한 레몬과 톡톡 튀는 탄산이 어우러진 에이드예요.', 'Fresh lemon with sparkling bubbles'], [], 0],
        ['f404', 'c4', ['딸기 밀크셰이크', 'Strawberry milkshake', 'いちごミルクシェイク', '草莓奶昔'], 4500, 'assets/menu/fastfood-cut/strawberry_shake.webp', ['best'], ['달콤한 딸기와 고소한 우유를 함께 갈아 부드럽고 진해요.', 'Strawberries blended with milk'], [], 0],
        ['f405', 'c4', ['바닐라 소프트콘', 'Vanilla soft serve', 'バニラソフトクリーム', '香草甜筒'], 2000, 'assets/menu/fastfood-cut/soft_cone.webp', [], ['바삭한 콘에 부드러운 바닐라 아이스크림을 올렸어요.', 'Soft vanilla ice cream in a crispy cone'], [], 0],
        ['f406', 'c4', ['초코 선데', 'Chocolate sundae', 'チョコサンデー', '巧克力圣代'], 3200, 'assets/menu/fastfood-cut/choco_sundae.webp', [], ['부드러운 아이스크림 위에 달콤한 초콜릿 소스를 뿌렸어요.', 'Ice cream with chocolate sauce'], [], 0]
      ]
    },
    // 2026-12 image/이미지 메뉴/kiosk_transparent_stationery_24 폴더의 사진 · 이름 · 가격 · 설명 (사진은 투명 바탕)
    retail: {
      cats: [['c1', L(['필기구', 'Writing', '筆記用具', '书写工具'])], ['c2', L(['노트 · 메모', 'Paper goods', 'ノート・メモ', '笔记本·便签'])], ['c3', L(['미술용품', 'Art supplies', '画材', '美术用品'])], ['c4', L(['사무용품', 'Office supplies', '事務用品', '办公用品'])]],
      items: [
        ['t101', 'c1', ['블랙 젤펜', 'Black gel pen', 'ブラックゲルペン', '黑色中性笔'], 1500, 'assets/menu/stationery-cut/gel_pen.webp', ['best'], ['검은색 잉크와 미끄럼을 줄이는 요철 그립이 특징인 노크식 젤펜이에요.', 'Click gel pen with a textured grip'], [], 0],
        ['t102', 'c1', ['하늘색 샤프', 'Sky blue mechanical pencil', '水色シャープペン', '天蓝自动铅笔'], 2000, 'assets/menu/stationery-cut/sharp_pencil.webp', [], ['하늘색 몸통에 손가락이 닿는 부분을 골지로 마감한 샤프예요.', 'Sky blue body with a ribbed grip'], [], 0],
        ['t103', 'c1', ['연필 세트', 'Pencil set', '鉛筆セット', '铅笔套装'], 1500, 'assets/menu/stationery-cut/pencil_set.webp', [], ['끝에 지우개가 달린 노란색 나무 연필 3자루가 한 세트예요.', 'Three yellow wooden pencils with erasers'], [], 0],
        ['t104', 'c1', ['파스텔 형광펜 세트', 'Pastel highlighter set', 'パステル蛍光ペンセット', '粉彩荧光笔套装'], 4500, 'assets/menu/stationery-cut/highlighter_set.webp', ['best'], ['노랑, 분홍, 민트, 보라 4색으로 중요한 문장을 구분해 보세요.', 'Four pastels: yellow, pink, mint & purple'], [], 0],
        ['t105', 'c1', ['지우개', 'Eraser', '消しゴム', '橡皮'], 800, 'assets/menu/stationery-cut/eraser.webp', [], ['파란 종이 케이스를 씌운 흰색 지우개로 연필 자국을 지워요.', 'White eraser in a blue paper sleeve'], [], 0],
        ['t106', 'c1', ['민트 수정테이프', 'Mint correction tape', 'ミント修正テープ', '薄荷绿修正带'], 2000, 'assets/menu/stationery-cut/correction_tape.webp', [], ['투명창으로 남은 테이프를 확인할 수 있는 민트색 수정테이프예요.', 'See the remaining tape through the clear window'], [], 0],
        ['t201', 'c2', ['스프링 노트', 'Spiral notebook', 'リングノート', '线圈笔记本'], 2500, 'assets/menu/stationery-cut/spiral_notebook.webp', ['best'], ['하늘색 표지를 뒤로 접어 좁은 책상에서도 필기할 수 있어요.', 'Folds flat for small desks'], [], 0],
        ['t202', 'c2', ['밴드 다이어리', 'Band diary', 'バンド手帳', '绑带手账'], 7900, 'assets/menu/stationery-cut/band_diary.webp', ['new'], ['연보라색 밴드로 표지를 고정하고 리본으로 읽던 쪽을 표시해요.', 'Elastic band closure & ribbon bookmark'], ['wrap'], 0],
        ['t203', 'c2', ['점착 메모지', 'Sticky notes', '付箋メモ', '便利贴'], 1500, 'assets/menu/stationery-cut/sticky_memo.webp', [], ['할 일을 적어 책상이나 모니터 옆에 붙이는 노란색 정사각 메모지예요.', 'Yellow square notes for your desk or monitor'], [], 0],
        ['t204', 'c2', ['모눈 메모패드', 'Grid memo pad', '方眼メモパッド', '方格便签本'], 2500, 'assets/menu/stationery-cut/grid_pad.webp', [], ['민트색 모눈에 맞춰 계산식을 쓰거나 도안을 그려 보세요.', 'Mint grid for sums and sketches'], [], 0],
        ['t205', 'c2', ['인덱스 탭', 'Index tabs', 'インデックス付箋', '索引贴'], 2000, 'assets/menu/stationery-cut/index_tabs.webp', [], ['파스텔 6색으로 책이나 노트에서 다시 볼 페이지를 표시해요.', 'Six pastel tabs to mark your pages'], [], 0],
        ['t206', 'c2', ['미니 수첩', 'Mini notebook', 'ミニ手帳', '迷你记事本'], 1800, 'assets/menu/stationery-cut/mini_notebook.webp', [], ['작은 꽃무늬가 있는 분홍색 수첩으로 위로 넘기며 쓸 수 있어요.', 'Pink flip-up notebook with a flower'], [], 0],
        ['t301', 'c3', ['색연필 세트', 'Color pencil set', '色鉛筆セット', '彩色铅笔套装'], 6000, 'assets/menu/stationery-cut/color_pencils.webp', ['best'], ['여러 색의 색연필을 한눈에 고를 수 있는 남색 케이스에 담았어요.', 'Colorful pencils in a navy case'], ['wrap'], 0],
        ['t302', 'c3', ['사인펜 세트', 'Marker set', 'サインペンセット', '水彩笔套装'], 5000, 'assets/menu/stationery-cut/marker_set.webp', [], ['반투명 케이스에 여러 색의 사인펜을 세워 두고 골라 쓸 수 있어요.', 'Markers standing in a clear case'], ['wrap'], 0],
        ['t303', 'c3', ['고체 수채물감', 'Watercolor palette', '固形水彩絵の具', '固体水彩颜料'], 8500, 'assets/menu/stationery-cut/watercolor.webp', ['new'], ['12색 고체 물감과 색을 섞는 칸이 한 팔레트에 담겨 있어요.', '12 colors with mixing wells'], ['wrap'], 0],
        ['t304', 'c3', ['수채화 붓 세트', 'Watercolor brush set', '水彩筆セット', '水彩画笔套装'], 4500, 'assets/menu/stationery-cut/brush_set.webp', [], ['가는 선부터 넓은 면까지 그릴 수 있는 붓 3자루를 모았어요.', 'Three brushes from fine to wide'], ['wrap'], 0],
        ['t305', 'c3', ['스케치북', 'Sketchbook', 'スケッチブック', '素描本'], 3000, 'assets/menu/stationery-cut/sketchbook.webp', [], ['수채화 풍경 표지와 위쪽 스프링이 있는 가로형 스케치북이에요.', 'Landscape sketchbook with a top spiral'], [], 0],
        ['t306', 'c3', ['마스킹테이프 세트', 'Masking tape set', 'マスキングテープセット', '和纸胶带套装'], 3900, 'assets/menu/stationery-cut/masking_tape.webp', [], ['체크, 도트, 꽃무늬 테이프 3종으로 카드와 다이어리를 꾸며 보세요.', 'Check, dot & flower tapes'], ['wrap'], 0],
        ['t401', 'c4', ['문구 가위', 'Scissors', 'はさみ', '剪刀'], 3000, 'assets/menu/stationery-cut/scissors.webp', [], ['주황색 손잡이가 달린 문구 가위로 색종이나 인쇄물을 오려요.', 'Craft scissors with orange handles'], [], 0],
        ['t402', 'c4', ['스테이플러', 'Stapler', 'ホッチキス', '订书机'], 4500, 'assets/menu/stationery-cut/stapler.webp', [], ['여러 장의 서류를 한 번에 묶는 파란색 탁상용 스테이플러예요.', 'Blue desktop stapler'], [], 0],
        ['t403', 'c4', ['테이프 디스펜서', 'Tape dispenser', 'テープカッター', '胶带座'], 4000, 'assets/menu/stationery-cut/tape_dispenser.webp', [], ['투명 테이프를 필요한 만큼 당겨 자를 수 있는 민트색 디스펜서예요.', 'Mint dispenser for clear tape'], [], 0],
        ['t404', 'c4', ['고체풀', 'Glue stick', 'スティックのり', '固体胶'], 1000, 'assets/menu/stationery-cut/glue_stick.webp', [], ['밑부분을 돌려 필요한 만큼 꺼내 쓰는 스틱형 종이용 풀이에요.', 'Twist-up glue for paper'], [], 0],
        ['t405', 'c4', ['컬러 집게클립', 'Color binder clips', 'カラーダブルクリップ', '彩色长尾夹'], 2500, 'assets/menu/stationery-cut/binder_clips.webp', [], ['분홍, 하늘, 노랑 3색 집게로 서류를 주제별로 나눠 보관해요.', 'Pink, blue & yellow clips'], [], 0],
        ['t406', 'c4', ['지퍼 필통', 'Zipper pencil case', 'ファスナーペンケース', '拉链笔袋'], 5500, 'assets/menu/stationery-cut/pencil_case.webp', ['best'], ['필기구와 지우개를 한곳에 담을 수 있는 연보라빛 패브릭 필통이에요.', 'Lavender fabric pencil case'], ['wrap'], 0]
      ]
    }
  };
  // 배경 없는 음료 그림 (인기 메뉴 등에 사용) — 메뉴id@메뉴세트
  const CUTS = {};
  [['m1', 'egg-cream'], ['m2', 'coconut-latte'], ['m3', 'iced-latte'], ['m4', 'cold-brew'], ['m5', 'smoothie'], ['m6', 'peach-tea'], ['m7', 'coconut-cooler']].forEach((c) => (CUTS[c[0] + '@cafe'] = 'assets/cut/' + c[1] + '.svg'));
  D.menuSets = { cafe: '카페', hansik: '한식 · 김밥', ramen: '라멘집', restaurant: '음식점 (아시안 키친)', salad: '샐러드', bunsik: '분식', fastfood: '패스트푸드', western: '양식 · 펍', retail: '문구 · 리테일' };
  // 예전에 만든 카페 메뉴에 기본 커피(아메리카노 · 카페라떼 …)가 없으면 한 번만 넣어 줘요
  D.addCoffee = function (st) {
    if (!st || !st.menu || st._coffee2) return false;
    st._coffee2 = true;
    const cat = (st.menu.categories || []).find((c) => c.name && c.name.ko === '커피');
    if (!cat || !(st.menu.items || []).some((i) => i.name && i.name.ko === '연유 라떼')) return true;
    const fresh = D.buildMenu('cafe');
    ['m13', 'm14', 'm15', 'm16'].forEach((id, k) => {
      const it = fresh.items.find((x) => x.id === id);
      if (!it || st.menu.items.some((x) => x.name && x.name.ko === it.name.ko)) return;
      it.id = st.menu.items.some((x) => x.id === id) ? 'mc' + Date.now().toString(36) + k : id;
      it.cat = cat.id; it.order = 2 + k * 0.1;
      st.menu.items.push(it);
    });
    fresh.groups.forEach((g) => { if (!st.menu.groups.some((x) => x.id === g.id)) st.menu.groups.push(g); });
    return true;
  };
  // 2026-12 image/이미지 메뉴 폴더로 카페 메뉴를 새로 꾸몄어요 — 예전 카페 견본 메뉴면 한 번만 바꿔 줘요 (예전 메뉴는 _menuBak 에 보관)
  D.cafe3 = function (st) {
    if (!st || !st.menu) return false;
    if (st._cafe3) { // 이미 바꾼 매장: 블루베리 스무디 사진만 새로 넣어 줘요
      const b = (st.menu.items || []).find((i) => i.id === 'k403' && i.img === 'emoji:🫐');
      if (b) { b.img = SLIM('assets/menu/cafe/blueberry_smoothie.jpg'); return true; }
      return false;
    }
    st._cafe3 = true; st._coffee2 = true;
    const names = (st.menu.items || []).map((i) => i.name && i.name.ko);
    if (names.indexOf('에그 크림 커피') < 0 && names.indexOf('아메리카노') < 0) return true; // 카페 견본이 아니면 그대로
    st._menuBak = { categories: st.menu.categories, items: st.menu.items, groups: st.menu.groups };
    const fresh = D.buildMenu('cafe');
    const groups = (st.menu.groups || []).slice();
    fresh.groups.forEach((g) => { if (!groups.some((x) => x.id === g.id)) groups.push(g); });
    st.menu.categories = fresh.categories; st.menu.items = fresh.items; st.menu.groups = groups;
    // 예전 메뉴를 가리키던 곳(넓은 카드 등)은 비워서 새 메뉴에서 다시 고르게
    const pm = st.pages && st.pages.menu; if (pm && pm.feat) pm.feat.item = '';
    // 홈 화면 위젯이 예전 메뉴를 가리키면 새 메뉴로 (새 메뉴 위젯 → 말차라떼)
    const ids = new Set(fresh.items.map((i) => i.id));
    const walk = (o) => { if (!o || typeof o !== 'object') return; if (typeof o.item === 'string' && o.item && !ids.has(o.item)) { o.item = 'k203'; if (o.title && o.title.ko) o.title = { ko: '말차라떼' }; } Object.values(o).forEach(walk); };
    walk(st.home); walk(st.pages);
    return true;
  };
  // 2026-12 샐러드 메뉴를 새 사진 24종으로 바꿨어요 — 예전 샐러드 견본을 쓰던 매장은 한 번만 바꿔 줘요 (예전 메뉴는 _menuBakS 에 보관)
  D.salad2 = function (st) {
    if (!st || !st.menu || st._salad2) return false;
    st._salad2 = true;
    const MP = { 'dau-hu': 'tofu_bowl', 'tom-nuong': 'shrimp_bowl', 'muc-nuong': 'squid_bowl', 'sinh-to': 'kale_apple_juice', 'nuoc-suoi': 'orange_juice' };
    const old = st.menu.items || [], has = (n) => old.some((i) => i.name && i.name.ko === n);
    const mine = has('두부 그린볼') && has('그릴 새우볼');
    if (mine) {
      st._menuBakS = KX.clone({ categories: st.menu.categories, items: old, groups: st.menu.groups });
      const fresh = D.buildMenu('salad'), byName = {}; old.forEach((i) => { if (i.name) byName[i.name.ko] = i; });
      const gone = ['반미 랩', '그린 스무디', '코코넛 워터', '생수'];
      const names = new Set(fresh.items.map((i) => i.name.ko));
      // 이름이 같은 메뉴는 가격 · 품절 같은 설정을 그대로 두고 사진과 설명만 바꿔요
      const items = fresh.items.map((f) => { const o = byName[f.name.ko]; return o ? Object.assign({}, o, { cat: f.cat, img: f.img, cut: '', imgs: undefined, desc: o.desc && o.desc.ko ? o.desc : f.desc }) : f; });
      // 직접 만든 메뉴는 그대로 남겨요
      old.forEach((i) => { const n = i.name && i.name.ko; if (!names.has(n) && gone.indexOf(n) < 0) items.push(i); });
      items.forEach((i, k) => (i.order = k));
      const cats = fresh.categories.slice(); (st.menu.categories || []).forEach((c) => { if (!cats.some((x) => x.id === c.id)) cats.push(c); });
      const groups = (st.menu.groups || []).slice(); fresh.groups.forEach((g) => { if (!groups.some((x) => x.id === g.id)) groups.push(g); });
      const goneIds = new Set(old.filter((i) => i.name && gone.indexOf(i.name.ko) > -1).map((i) => i.id));
      st.menu.categories = cats; st.menu.items = items; st.menu.groups = groups;
      const fix = (o) => { if (!o || typeof o !== 'object') return; if (typeof o.item === 'string' && goneIds.has(o.item)) o.item = items[0].id; Object.values(o).forEach(fix); };
      fix(st.pages);
    }
    // 없앤 예전 사진을 쓰던 곳(홈 화면 사진 등)은 새 사진으로
    const swap = (o) => { if (!o || typeof o !== 'object') return; Object.keys(o).forEach((k) => { const v = o[k]; if (typeof v === 'string') { const m = /^assets\/menu\/([a-z-]+)\.jpg$/.exec(v), n = m && (MP[m[1]] || (mine && m[1] === 'goi-cuon' ? 'fresh_roll' : '')); if (n) o[k] = 'assets/menu/salad/' + n + '.jpg'; } else swap(v); }); };
    swap(st);
    return true;
  };
  // 2026-12 문구 상품을 새 사진 24종으로 바꿨어요 — 예전 문구 견본(그림글자)을 쓰던 매장은 한 번만 바꿔 줘요 (예전 상품은 _menuBakR 에 보관)
  const RT = { t0: '2027 다이어리\n입고했어요', c0: '14,900원 / 선물 포장', title: L(['다이어리\n신상 입고', 'New diaries\nare in', '新作手帳\n入荷', '新款手账\n上新']), chips: L(['7,900원 / 선물 포장', '₩7,900 / Gift wrap', '₩7,900', '₩7,900']) };
  D.retail2 = function (st) {
    if (!st || !st.menu || st._retail2) return false;
    st._retail2 = true;
    const old = st.menu.items || [], gone = ['젤 볼펜 0.5', '형광펜 5색 세트', '샤프 + 지우개', '도트 노트 A5', '2027 다이어리', '리젠이 스티커팩', '마스킹 테이프', '선물 상자', '포토 엽서 세트'];
    const mine = (i) => !(i.name && gone.indexOf(i.name.ko) > -1);
    if (old.filter((i) => !mine(i)).length < 3) return true; // 문구 견본이 아니면 그대로
    st._menuBakR = KX.clone({ categories: st.menu.categories, items: old, groups: st.menu.groups });
    const fresh = D.buildMenu('retail'), goneIds = new Set(old.filter((i) => !mine(i)).map((i) => i.id));
    // 직접 만든 상품 · 분류는 그대로 남겨요
    const items = fresh.items.concat(old.filter(mine)); items.forEach((i, k) => (i.order = k));
    const oc = st.menu.categories || [], cats = fresh.categories.concat(oc.filter((c) => !fresh.categories.some((x) => x.id === c.id)));
    const groups = (st.menu.groups || []).slice(); fresh.groups.forEach((g) => { if (!groups.some((x) => x.id === g.id)) groups.push(g); });
    st.menu.categories = cats; st.menu.items = items; st.menu.groups = groups;
    const fix = (o) => {
      if (!o || typeof o !== 'object') return;
      if (typeof o.item === 'string' && goneIds.has(o.item)) o.item = 't202';
      if (o.title && o.title.ko === RT.t0) { o.title = KX.clone(RT.title); if (o.chips && o.chips.ko === RT.c0) o.chips = KX.clone(RT.chips); if (!o.photo && !o.item) o.item = 't202'; }
      Object.values(o).forEach(fix);
    };
    fix(st.pages);
    return true;
  };
  // 저장된 화면의 샐러드 · 음료 · 디저트 사진 주소도 투명 사진으로 (한 번만)
  // 로고를 아이리젠 홈페이지 원본으로 한 번만 바꿔요 (쓰던 로고는 logoBak — 편집의 '원래대로')
  D.brand1 = function (st) {
    const s = st && st.store; if (!s || s._brand1) return false; s._brand1 = 1;
    if (s.logo) { if (s.logoBak) s.logoBak0 = s.logoBak; s.logoBak = s.logo; }
    s.logo = 'assets/brand/iregen-logo.svg';
    Object.values(st.pages || {}).forEach((pg) => ((pg && pg.widgets) || []).forEach((w) => {
      if (w.type !== 'logo') return; const p = w.props = w.props || {};
      if (p.showN == null && !p.nameT) p.showN = false; if (p.showS == null && !p.subT) p.showS = false; if (p.lz == null) p.lz = 50;
    }));
    return true;
  };
  D.slim1 = function (st) {
    if (!st || st._slim1) return false; st._slim1 = true;
    const go = (o) => { if (!o || typeof o !== 'object') return; Object.keys(o).forEach((k) => { const v = o[k]; if (typeof v === 'string') { if (v.length < 80) o[k] = SLIM(v); } else go(v); }); };
    go(st); return true;
  };
  D.buildMenu = function (setId) {
    const s = SETS[setId] || SETS.cafe;
    const used = new Set();
    const items = s.items.map((a, i) => {
      a[7].forEach((g) => used.add(g));
      return { id: a[0], cat: a[1], name: L(a[2]), price: a[3], img: a[4].indexOf('emoji:') === 0 || a[4].indexOf('assets/') === 0 ? a[4] : M(a[4]), badges: a[5], cut: CUTS[a[0] + '@' + (SETS[setId] ? setId : 'cafe')] || '', desc: { ko: a[6][0], en: a[6][1] }, groups: a[7].map((g) => OG[g].id), soldOut: false, hidden: false, kcal: a[8], order: i, imgs: a[9] || undefined };
    });
    return {
      categories: s.cats.map((c) => ({ id: c[0], name: c[1] })),
      items,
      groups: Array.from(used).map((g) => KX.clone(OG[g]))
    };
  };

  /* ---------- 배너(자동 생성) 프리셋 — 템플릿 슬라이드로 사용 ---------- */
  const BN = (o) => Object.assign({ w: 1080, h: 1920, layout: 'bottom' }, o);

  /* ---------- 템플릿 ----------
     홈 화면 격자: 가로 24칸 × 세로 40칸. 위젯은 서로 붙여 놓으면 타일 사이에 20px 틈이 생겨요(벤토).
     bleed:true → 틈 없이 화면 끝까지 */
  const W = (type, x, y, w, h, props) => ({ id: KX.uid('w'), type, x, y, w, h, props: props || {} });
  const slides = (arr) => arr.map((s) => (typeof s === 'string' ? { src: M(s) } : { banner: s }));
  D.templates = [
    {
      id: 'cafe-modern', name: '카페 · 모던', industry: '카페', menuSet: 'cafe', desc: '따뜻한 톤 바탕 · 차콜 포인트 · 신메뉴 배너가 들어간 모던 카페',
      theme: { accent: '#2B2F36', tone: 'warm', wtint: 'acc' }, bg: { type: 'tone' },
      widgets: () => [
        // 화면 전체 배경 사진 (맨 뒤)
        Object.assign(W('rotator', 0, 0, 24, 40, { slides: [1, 2, 3].map((n) => ({ src: 'assets/bg/regen2-' + n + '.webp' })), interval: 6, effect: 'kenburns', radius: 0, dots: false, caption: false, bleed: true, bgfull: true }), { z: -1 }),
        W('lang', 9, 1, 10, 1.5, { style: 'pills', align: 'end' }),
        W('help', 19, 1, 4, 1.5, {}),
        W('ordertype', 1, 22.5, 22, 8.5, { shape: 'round', rad: 44, look: 'dark-white', style: 'tiles', showC: true, showS: true, showI: true, showA: true }),
        // 신메뉴 배너
        Object.assign(W('promo', 1, 31, 22, 6, { skin: 'dark', code: { ko: 'NEW MENU' }, title: { ko: '말차라떼' }, sub: { ko: '오늘부터 만나보세요' }, item: 'k203', fz: 0.7 }), { z: 1 }),
        W('a11y', 15, 37, 4, 2, {}),
        W('call', 19, 37, 4, 2, {})
      ]
    },
    {
      id: 'sig', name: '시그니처 카페 · 모노', industry: '카페', menuSet: 'cafe', desc: '대표 컨셉 — 흰 바탕 위 차콜 · 라이트 그레이 타일의 미니멀 카페',
      theme: { accent: '#2A2B30', tone: 'white' }, bg: { type: 'tone' },
      widgets: () => [
        // 화면 전체 배경 사진 (맨 뒤) — 위쪽 로고·가운데 메뉴가 보이고, 아래 빈 면에 버튼이 올라가요
        Object.assign(W('rotator', 0, 0, 24, 40, { slides: [1, 2, 3].map((n) => ({ src: 'assets/bg/regen2-' + n + '.webp' })), interval: 6, effect: 'kenburns', radius: 0, dots: false, caption: false, bleed: true, bgfull: true }), { z: -1 }),
        W('lang', 9, 1, 10, 1.5, { style: 'pills', align: 'end' }),
        W('help', 19, 1, 4, 1.5, {}),
        W('ordertype', 1, 24.5, 22, 6, { style: 'tiles', look: 'dark-white' }),
        W('best', 1, 30.5, 22, 6.5, { count: 4, skin: 'white', look: 'cards' }),
        W('a11y', 15, 37, 4, 2, {}),
        W('call', 19, 37, 4, 2, {})
      ]
    },
    {
      id: 'cafe1', name: '카페 · 에스프레소', industry: '카페', menuSet: 'cafe', desc: '부드러운 크림 바탕과 큰 시계, 천천히 확대되는 사진',
      theme: { accent: '#8A5A3B', tone: 'cream' }, bg: { type: 'tone' },
      widgets: () => [
        W('logo', 1, 1, 12, 3, { tone: 'dark', lz: 50, showN: false, showS: false }),
        W('hours', 15, 1, 8, 3, {}),
        W('clock', 1, 4, 22, 6, { style: 'big' }),
        W('rotator', 1, 10, 22, 16, { slides: slides(['ca-phe-sua', 'ca-phe-trung', BN({ w: 1080, h: 820, bg: { type: 'grad', from: '#8A5A3B', to: '#C99A6B', angle: 160 }, eyebrow: 'WINTER SEASON', title: '포근한 겨울엔\n에그 크림 커피', sub: '구름처럼 폭신한 크림 한 잔', photo: M('ca-phe-trung'), layout: 'left' }), 'banh-flan']), interval: 6, effect: 'fade', radius: 44, dots: true, caption: true }),
        W('best', 1, 26, 22, 7, { count: 3, skin: 'white' }),
        W('start', 1, 33, 16, 5, { skin: 'acc', action: 'choose' }),
        W('lang', 17, 33, 6, 5, { style: 'tile' }),
        W('a11y', 1, 38, 4, 2, {})
      ]
    },
    {
      id: 'cafe2', name: '카페 · 미니멀 모노', industry: '카페', menuSet: 'cafe', desc: '큰 글씨 하나로 분위기를 — 여백이 많은 갤러리 스타일',
      theme: { accent: '#2B2F36', tone: 'mono' }, bg: { type: 'tone' },
      widgets: () => [
        W('logo', 1, 1, 12, 3, { tone: 'dark', lz: 50, showN: false, showS: false }),
        W('clock', 17, 1, 6, 3, { style: 'mini' }),
        W('text', 1, 5, 22, 8, { eyebrow: L(['SPECIALTY COFFEE · SINCE 2026', 'SPECIALTY COFFEE · SINCE 2026', 'SPECIALTY COFFEE · SINCE 2026', 'SPECIALTY COFFEE · SINCE 2026']), text: L(['Good coffee,\ngood day.', 'Good coffee,\ngood day.', 'Good coffee,\ngood day.', 'Good coffee,\ngood day.']), size: 120, weight: 800, align: 'left', color: 'ink' }),
        W('photo', 1, 13, 13, 18, { src: M('ca-phe-sua'), radius: 44, fit: 'cover' }),
        W('photo', 14, 13, 9, 9, { src: M('banh-flan'), radius: 44, fit: 'cover' }),
        W('queue', 14, 22, 9, 9, { skin: 'dark' }),
        W('notice', 0, 31, 24, 2, { bleed: true, text: L(['오늘 원두 · 에티오피아 예가체프  ·  텀블러 지참 시 300원 할인  ·  ', "Today's bean · Ethiopia Yirgacheffe  ·  ₩300 off with your tumbler  ·  ", '本日の豆・エチオピア イルガチェフェ  ·  タンブラー持参で300ウォン引き  ·  ', '今日咖啡豆 · 埃塞俄比亚耶加雪菲  ·  自带杯减300韩元  ·  ']), tone: 'dark', speed: 30 }),
        W('start', 1, 34, 16, 5, { skin: 'dark', action: 'choose' }),
        W('lang', 17, 34, 6, 5, { style: 'tile' })
      ]
    },
    {
      id: 'bakery1', name: '베이커리 · 버터 브런치', industry: '베이커리 · 디저트', menuSet: 'cafe', desc: '버터빛 포인트와 둥근 시계, 디저트가 돋보이는 구성',
      theme: { accent: '#E2A23B', tone: 'cream' }, bg: { type: 'tone' },
      widgets: () => [
        W('logo', 1, 1, 12, 3, { tone: 'dark', lz: 50, showN: false, showS: false }),
        W('lang', 14, 1, 9, 3, { style: 'pills' }),
        W('rotator', 1, 4, 22, 18, { slides: slides([BN({ w: 1080, h: 960, bg: { type: 'grad', from: '#F6D58E', to: '#E2A23B', angle: 150 }, eyebrow: 'FRESH BAKED', title: '매일 아침\n갓 구운 반미', sub: '오전 10시 전 주문 시 커피 500원 할인', photo: M('banh-mi'), layout: 'left', ink: '#2A1E08' }), 'banh-flan', 'kem-dua', 'che']), interval: 5, effect: 'flip', radius: 44, dots: true, caption: true }),
        W('clock', 1, 22, 9, 9, { style: 'analog', skin: 'white' }),
        W('hours', 10, 22, 13, 4, { style: 'tile' }),
        W('queue', 10, 26, 13, 5, { skin: 'dark' }),
        W('start', 1, 31, 22, 6, { skin: 'acc', action: 'choose' }),
        W('a11y', 1, 38, 4, 2, {}),
        W('call', 19, 38, 4, 2, {})
      ]
    },
    {
      id: 'salad1', name: '샐러드 · 프레시 그린', industry: '샐러드 · 건강식', menuSet: 'salad', desc: '초록 면 위에 흰 글자, 칼로리가 잘 보이는 산뜻한 구성',
      theme: { accent: '#3E8E63', tone: 'mint' }, bg: { type: 'tone' },
      widgets: () => [
        W('shape', 0, 0, 24, 21, { bleed: true, color: '#2F7A52', color2: '#7CC49A', radius: 0, opacity: 1 }),
        W('logo', 1, 1, 12, 3, { tone: 'light', lz: 50, showN: false, showS: false }),
        W('clock', 17, 1, 6, 3, { style: 'mini', tone: 'light' }),
        W('text', 1, 5, 15, 7, { eyebrow: L(['FRESH DAILY', 'FRESH DAILY', 'FRESH DAILY', 'FRESH DAILY']), text: L(['오늘도\n가볍고 든든하게', 'Light, fresh\nand filling', '今日も\n軽やかに', '今天也\n轻盈又饱足']), size: 76, weight: 800, align: 'left', color: 'white' }),
        W('regen', 16, 5, 7, 8, { pose: 'c04_heart', bubble: L(['샐러드 추천해 드릴게요!', 'Let me pick a salad!', 'おすすめしますよ！', '我来推荐沙拉！']) }),
        W('rotator', 1, 13, 22, 14, { slides: slides(['salad/salmon_avocado_bowl', 'salad/shrimp_bowl', 'salad/bulgogi_bowl']), interval: 4, effect: 'circle', radius: 44, dots: true, caption: true }),
        W('best', 1, 27, 22, 7, { count: 3, skin: 'white' }),
        W('ordertype', 1, 34, 22, 5, { style: 'tiles' })
      ]
    },
    {
      id: 'hansik1', name: '한식 · 소반 한 상', industry: '한식', menuSet: 'hansik', desc: '한지 바탕에 나무 소반, 비빔밥 둘레로 찌개 · 김밥을 차려 놓은 한 상',
      theme: { accent: '#2F5286', tone: 'cream' }, bg: { type: 'tone' },
      widgets: () => [
        W('shape', 0, 0, 24, 25, { color: '#F6EBD6', color2: '#E6D2AE', radius: 0, opacity: 1, bleed: true }),
        W('shape', 1, 8, 22, 17, { color: '#B67B4C', color2: '#7A4726', radius: 408, opacity: 1 }),
        W('shape', 2, 9, 20, 15, { color: '#7C4A29', color2: '#5C3419', radius: 360, opacity: 1 }),
        W('photo', 0, 8, 9, 8, { src: 'assets/menu/hansik-cut/soybean_stew.webp', fit: 'contain', radius: 0, shadow: false }),
        W('photo', 15, 8, 9, 8, { src: 'assets/menu/hansik-cut/veggie_gimbap.webp', fit: 'contain', radius: 0, shadow: false }),
        W('photo', 0, 17, 9, 8, { src: 'assets/menu/hansik-cut/bulgogi.webp', fit: 'contain', radius: 0, shadow: false }),
        W('photo', 15, 17, 9, 8, { src: 'assets/menu/bunsik-cut/dumplings.webp', fit: 'contain', radius: 0, shadow: false }),
        W('photo', 6, 11, 12, 11, { src: 'assets/menu/hansik-cut/bibimbap.webp', fit: 'contain', radius: 0, shadow: false }),
        W('logo', 1, 1, 12, 3, { tone: 'dark', lz: 50, showN: false, showS: false }),
        W('clock', 17, 1, 6, 3, { style: 'mini', tone: 'dark' }),
        W('text', 1, 3, 22, 5, { eyebrow: L(['정성껏 차린 집밥', 'HOMESTYLE KOREAN', '心をこめた家庭の味', '用心做的家常饭']), text: L(['오늘도 든든한 한 상', 'A hearty Korean table', '今日もしっかり一膳', '今天也吃好一餐']), size: 104, weight: 800, align: 'center', color: 'ink', colorF: 'serif', hl: false }),
        W('best', 1, 25, 22, 6, { count: 3, skin: 'white' }),
        W('ordertype', 1, 31, 22, 6, { style: 'tiles' }),
        W('lang', 1, 37, 6, 3, { style: 'globe' }),
        W('a11y', 15, 37, 4, 3, {}),
        W('call', 19, 37, 4, 3, {})
      ]
    },
    {
      id: 'rest1', name: '라멘집 · 따뜻한 한 상', industry: '라멘 · 일식', menuSet: 'ramen', desc: '짙은 밤빛 바탕에 붉은 해, 그 위로 라멘 한 그릇 — 붓글씨 제목',
      theme: { accent: '#D9502B', tone: 'warm' }, bg: { type: 'tone' },
      widgets: () => [
        W('shape', 0, 0, 24, 24, { color: '#3A211A', color2: '#150B08', radius: 0, opacity: 1, bleed: true }),
        W('shape', 5, 7, 14, 13, { color: '#F0592C', color2: '#C2321A', radius: 330, opacity: 1 }),
        W('photo', 3, 8, 18, 15, { src: 'assets/menu/ramen-cut/tonkotsu.webp', fit: 'contain', radius: 0, shadow: false }),
        W('photo', 0, 17, 8, 7, { src: 'assets/menu/ramen-cut/gyoza.webp', fit: 'contain', radius: 0, shadow: false }),
        W('photo', 17, 17, 7, 7, { src: 'assets/menu/ramen-cut/ajitama.webp', fit: 'contain', radius: 0, shadow: false }),
        W('logo', 1, 1, 12, 3, { tone: 'light', lz: 50, showN: false, showS: false }),
        W('clock', 17, 1, 6, 3, { style: 'mini', tone: 'light' }),
        W('text', 1, 3, 22, 6, { eyebrow: L(['', '', '', '']), text: L(['오늘도 정성껏 끓인 한 그릇', 'A bowl made with care', '今日も心をこめた一杯', '今天也用心煮好一碗']), size: 146, weight: 500, align: 'center', color: 'white', colorF: 'brush', hl: false }),
        W('best', 1, 24, 22, 7, { count: 3, skin: 'white' }),
        W('ordertype', 1, 31, 22, 6, { style: 'tiles' }),
        W('lang', 1, 37, 6, 3, { style: 'globe' }),
        W('a11y', 15, 37, 4, 3, {}),
        W('call', 19, 37, 4, 3, {})
      ]
    },
    {
      id: 'rest2', name: '음식점 · 모던 그리드', industry: '음식점', menuSet: 'restaurant', desc: '신메뉴 타일 · 시계 · 날씨 · 인기메뉴를 바둑판처럼',
      theme: { accent: '#E5484D', tone: 'mono' }, bg: { type: 'tone' },
      widgets: () => [
        W('logo', 1, 1, 14, 3, { tone: 'dark', lz: 50, showN: false, showS: false }),
        W('lang', 17, 1, 6, 3, { style: 'globe' }),
        W('promo', 1, 4, 22, 13, { skin: 'dark', code: L(['NEW MENU', 'NEW MENU', 'NEW MENU', 'NEW MENU']), title: L(['센 불에 볶은\n큐브 스테이크', 'Wok-seared\ncube steak', '強火で炒めた\nサイコロステーキ', '大火爆炒\n骰子牛排']), sub: L(['오늘부터 새로 나왔어요', 'New from today', '本日から登場', '今日上新']), chips: L(['18,900원 / 매콤 / 단백질 가득', '₩18,900 / Spicy / Protein', '₩18,900 / ピリ辛', '₩18,900 / 微辣']), photo: M('bo-luc-lac'), item: 'm3' }),
        W('clock', 1, 17, 11, 7, { style: 'tile', skin: 'white' }),
        W('queue', 12, 17, 11, 7, { skin: 'dark' }),
        W('best', 1, 24, 22, 8, { count: 3, skin: 'white' }),
        W('start', 1, 32, 22, 6, { skin: 'acc', action: 'choose' }),
        W('hours', 1, 38, 11, 2, {}),
        W('a11y', 19, 38, 4, 2, {})
      ]
    },
    {
      id: 'retail1', name: '문구 · 셀프 계산대', industry: '문구 · 리테일', menuSet: 'retail', desc: '커다란 블루 면과 뛰어오르는 리젠이 — 셀프 계산대에 딱',
      theme: { accent: '#3461FF', tone: 'cool' }, bg: { type: 'tone' },
      widgets: () => [
        W('logo', 1, 1, 12, 3, { tone: 'dark', lz: 50, showN: false, showS: false }),
        W('clock', 17, 1, 6, 3, { style: 'mini' }),
        W('shape', 1, 4, 22, 17, { color: '#4B74FF', color2: '#2149E8', radius: 44, opacity: 1 }),
        W('text', 2, 6, 13, 10, { eyebrow: L(['SELF CHECKOUT', 'SELF CHECKOUT', 'SELF CHECKOUT', 'SELF CHECKOUT']), text: L(['필요한 건\n여기서\n셀프 계산!', 'Grab it,\nscan it,\ndone!', 'セルフで\nかんたん\nお会計！', '自助结账\n简单\n又快速！']), size: 80, weight: 850, align: 'left', color: 'white' }),
        W('regen', 13, 7, 10, 14, { pose: 'c05_jump', bubble: L(['', '', '', '']) }),
        W('promo', 1, 21, 11, 8, { skin: 'white', code: L(['NEW ARRIVAL', 'NEW ARRIVAL', 'NEW ARRIVAL', 'NEW ARRIVAL']), title: KX.clone(RT.title), sub: L(['', '', '', '']), chips: KX.clone(RT.chips), photo: '', item: 't202' }),
        W('clock', 12, 21, 11, 8, { style: 'tile', skin: 'dark' }),
        W('start', 1, 29, 22, 6, { skin: 'dark', action: 'menu', label: L(['상품 고르기', 'Browse items', '商品を選ぶ', '选择商品']) }),
        W('lang', 1, 36, 14, 3, { style: 'pills' }),
        W('call', 17, 36, 6, 3, {})
      ]
    },
    {
      id: 'bunsik1', name: '분식 · 빨간 국물', industry: '분식', menuSet: 'bunsik', desc: '빨간 면 위에 떡볶이 한 그릇이 크게 — 정겨운 동글 글씨',
      theme: { accent: '#E5382C', tone: 'cream' }, bg: { type: 'tone' },
      widgets: () => [
        W('shape', 0, 0, 24, 23, { color: '#F2493A', color2: '#CB1F1A', radius: 0, opacity: 1, bleed: true }),
        W('shape', 12, 5, 11, 11, { color: '#FFC83D', color2: '#FFB01F', radius: 320, opacity: 1 }),
        W('photo', 8, 7, 16, 15, { src: 'assets/menu/bunsik-cut/soup_tteokbokki.webp', fit: 'contain', radius: 0, shadow: false }),
        W('photo', 0, 14, 9, 8, { src: 'assets/menu/bunsik-cut/veggie_gimbap.webp', fit: 'contain', radius: 0, shadow: false }),
        W('logo', 1, 1, 12, 3, { tone: 'light', lz: 50, showN: false, showS: false }),
        W('clock', 17, 1, 6, 3, { style: 'mini', tone: 'light' }),
        W('text', 1, 4, 15, 9, { eyebrow: L(['BUNSIK', 'BUNSIK', 'BUNSIK', 'BUNSIK']), text: L(['떡볶이\n한 그릇\n어때요?', 'How about\nsome\ntteokbokki?', 'トッポッキ\n一杯\nいかが？', '来一碗\n辣炒\n年糕？']), size: 112, weight: 500, align: 'left', color: 'white', colorF: 'cute', hl: false }),
        W('notice', 0, 22, 24, 2, { bleed: true, text: L(['떡볶이엔 역시 튀김 · 김밥 · 어묵  ·  포장도 됩니다  ·  ', 'Tteokbokki goes best with fritters & gimbap  ·  Takeout available  ·  ', 'トッポッキには天ぷら・キンパ・おでん  ·  お持ち帰りOK  ·  ', '炒年糕配炸物·紫菜包饭·鱼糕  ·  可外带  ·  ']), tone: 'accent', speed: 28 }),
        W('best', 1, 25, 22, 7, { count: 3, skin: 'white' }),
        W('ordertype', 1, 32, 22, 6, { style: 'tiles' }),
        W('lang', 1, 38, 14, 2, { style: 'pills' }),
        W('a11y', 19, 38, 4, 2, {})
      ]
    },
    {
      id: 'fast1', name: '패스트푸드 · 빅 버거', industry: '패스트푸드', menuSet: 'fastfood', desc: '노란 면에 커다란 BURGER 글자와 더블 치즈버거 — 포스터처럼',
      theme: { accent: '#E8590C', tone: 'mono' }, bg: { type: 'tone' },
      widgets: () => [
        W('shape', 0, 0, 24, 24, { color: '#FFCB2E', color2: '#FFA412', radius: 0, opacity: 1, bleed: true }),
        W('text', 0, 4, 24, 7, { eyebrow: L(['', '', '', '']), text: L(['BURGER', 'BURGER', 'BURGER', 'BURGER']), size: 254, weight: 500, align: 'center', color: 'white', colorF: 'bold', hl: false }),
        W('photo', 3, 7, 18, 14, { src: 'assets/menu/fastfood-cut/double_cheeseburger.webp', fit: 'contain', radius: 0, shadow: false }),
        W('photo', 0, 14, 8, 8, { src: 'assets/menu/fastfood-cut/fries.webp', fit: 'contain', radius: 0, shadow: false }),
        W('photo', 16, 13, 8, 9, { src: 'assets/menu/fastfood-cut/cola.webp', fit: 'contain', radius: 0, shadow: false }),
        W('logo', 1, 1, 12, 3, { tone: 'dark', lz: 50, showN: false, showS: false }),
        W('clock', 17, 1, 6, 3, { style: 'mini', tone: 'dark' }),
        W('text', 1, 21, 22, 3, { eyebrow: L(['', '', '', '']), text: L(['패티도 치즈도 두 겹, 진하게 한 입', 'Double beef, double cheese', 'パティもチーズも二段重ね', '双层牛肉 双层芝士']), size: 50, weight: 850, align: 'center', color: '#1B1410', hl: false }),
        W('start', 1, 25, 22, 5, { skin: 'dark', action: 'choose' }),
        W('best', 1, 30, 22, 7, { count: 3, skin: 'white' }),
        W('lang', 1, 37, 14, 3, { style: 'pills' }),
        W('call', 17, 37, 6, 3, {})
      ]
    }
  ];

  /* ---------- 처음 상태 ---------- */
  D.defaultState = function () {
    const t = D.templates.find((x) => x.id === 'sig') || D.templates[0];
    return {
      v: 19,
      store: {
        name: '리젠커피', logo: 'assets/brand/iregen-logo.svg', _brand1: 1, bizNo: '123-45-67890', owner: '홍길동', tel: '02-123-4567', address: '서울특별시 중구 세종대로 110',
        lat: 35.8714, lon: 128.6014, city: '대구', weatherMode: 'auto', wxAuto: 1, idleSec: 90, orderTypes: { dine: true, take: true },
        langs: ['ko', 'en', 'ja', 'zh'], hours: { open: '08:00', close: '22:00' }, adminId: 'admin', adminPw: '1234', alert: { sound: true, popup: true, desk: true, phoneOn: false, phone: '', hook: '' },
        taxEmail: '', voice: false, receipt: true, startNo: 101
      },
      templateId: t.id,
      theme: KX.clone(t.theme),
      pages: {
        home: { bg: t.bg, widgets: t.widgets() },
        menu: { cols: 3, feature: true, showPromo: false, promo: { slides: [], interval: 5, effect: 'slide' }, showKcal: true, upsell: true, showDesc: true },
        pay: { methods: ['card', 'simple', 'coupon', 'counter'] },
        done: { message: L(['맛있게 즐기세요!', 'Enjoy your coffee!', 'ごゆっくりどうぞ！', '请慢用！']), pose: 'c16_party', returnSec: 12 }
      },
      menu: D.buildMenu(t.menuSet),
      banners: [],
      // 공지사항 (관리자 > 공지사항에서 써요)
      notices: [
        { id: 'nt1', tag: 'event', pin: true, on: true, ts: Date.now() - 864e5, title: { ko: '평일 오후 3–5시 음료 20% 할인', en: '20% off drinks, weekdays 3–5 PM' }, body: { ko: '평일 오후 3시부터 5시까지 모든 음료를 20% 할인해 드려요.\n다른 할인과는 함께 쓸 수 없어요.' } },
        { id: 'nt2', tag: 'info', on: true, ts: Date.now() - 3 * 864e5, title: { ko: '12월 25일은 오후 1시에 문을 열어요', en: 'Opening at 1 PM on Dec 25' }, body: { ko: '크리스마스 당일은 오후 1시부터 9시까지 영업해요.' } },
        { id: 'nt3', tag: 'notice', on: true, ts: Date.now() - 6 * 864e5, title: { ko: '텀블러를 가져오시면 300원 할인', en: '₩300 off with your own tumbler' }, body: { ko: '개인 컵이나 텀블러를 가져오시면 음료 값에서 300원을 빼 드려요.' } }
      ],
      orders: [],
      calls: [],
      members: [],
      nextNo: 101
    };
  };

  /* =========================================================
     매출 — 데모 과거 매출(날짜마다 항상 같은 값) + 실제 키오스크 주문
     [API] 서버가 있으면 sales.day()를 GET /api/sales?date= 로 교체
     ========================================================= */
  const seed = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; };
  const cache = {};
  const S = (D.sales = {});
  S.clearCache = () => Object.keys(cache).forEach((k) => delete cache[k]);
  S.day = function (date) {
    const key = KX.ymd(date);
    const today = KX.ymd(new Date());
    if (key > today) return { date: key, total: 0, count: 0, items: {}, hours: new Array(24).fill(0), pay: {}, dine: 0, take: 0 };
    if (cache[key] && key !== today) return cache[key];
    const st = KX.state, items = st.menu.items.filter((i) => !i.hidden);
    const r = seed(key + '|' + st.store.name);
    const d = new Date(key + 'T00:00:00');
    const dow = d.getDay();
    const isCafe = /sig|cafe|bakery/.test(st.templateId);
    const wk = [1.25, 0.85, 0.9, 0.95, 1.0, 1.2, 1.35][dow];
    const ageDays = (Date.now() - d.getTime()) / 864e5;
    const trend = 1 + (120 - Math.min(120, ageDays)) / 600; // 최근으로 올수록 조금씩 성장
    let count = Math.round((62 + r() * 26) * wk * trend);
    const hourW = isCafe ? [0, 0, 0, 0, 0, 0, 0, .2, .9, 1.2, 1.0, .9, 1.3, 1.4, 1.0, .9, .8, .6, .5, .4, .3, .1, 0, 0]
      : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .2, .7, 1.6, 1.5, .6, .3, .3, .6, 1.4, 1.5, 1.0, .5, .1, 0];
    const now = new Date();
    let cutoff = 24;
    if (key === today) { cutoff = now.getHours() + now.getMinutes() / 60; const sumAll = hourW.reduce((a, b) => a + b, 0); const sumTo = hourW.reduce((a, b, i) => a + (i + 1 <= cutoff ? b : i < cutoff ? b * (cutoff - i) : 0), 0); count = Math.round(count * sumTo / sumAll); }
    const res = { date: key, total: 0, count: 0, items: {}, hours: new Array(24).fill(0), pay: { card: 0, simple: 0, coupon: 0, counter: 0 }, dine: 0, take: 0, demo: true };
    if (!items.length) return res;
    const pop = items.map((it, i) => (it.badges.indexOf('best') > -1 ? 3 : 1) * (1 + ((i * 7) % 5) / 5));
    const popSum = pop.reduce((a, b) => a + b, 0);
    const hourSum = hourW.reduce((a, b, i) => a + (i < cutoff ? b : 0), 0) || 1;
    for (let n = 0; n < count; n++) {
      let x = r() * hourSum, hr = 0; for (let i = 0; i < 24; i++) { if (i >= cutoff) break; x -= hourW[i]; if (x <= 0) { hr = i; break; } }
      const lines = 1 + Math.floor(r() * 2.4);
      let amt = 0;
      for (let l = 0; l < lines; l++) {
        let y = r() * popSum, idx = 0; for (let i = 0; i < pop.length; i++) { y -= pop[i]; if (y <= 0) { idx = i; break; } }
        const it = items[idx], q = r() < 0.18 ? 2 : 1;
        res.items[it.id] = (res.items[it.id] || 0) + q; amt += it.price * q + (r() < 0.3 ? 1000 : 0) * q;
      }
      res.total += amt; res.count++; res.hours[hr] += amt;
      const p = r(); res.pay[p < 0.62 ? 'card' : p < 0.88 ? 'simple' : p < 0.95 ? 'coupon' : 'counter'] += amt;
      if (r() < 0.62) res.dine += 1; else res.take += 1;
    }
    if (key !== today) cache[key] = res;
    return res;
  };
  /* 실제 주문 + 데모 합치기 */
  S.dayFull = function (date) {
    const key = KX.ymd(date);
    const base = KX.clone(S.day(date));
    (KX.state.orders || []).filter((o) => KX.ymd(o.ts) === key && o.status !== 'cancel').forEach((o) => {
      base.total += o.total; base.count++; base.hours[new Date(o.ts).getHours()] += o.total;
      base.pay[o.pay] = (base.pay[o.pay] || 0) + o.total; base[o.type === 'take' ? 'take' : 'dine']++;
      o.lines.forEach((l) => { base.items[l.id] = (base.items[l.id] || 0) + l.qty; });
    });
    return base;
  };
  S.range = function (from, to) {
    const out = { total: 0, count: 0, items: {}, hours: new Array(24).fill(0), pay: {}, days: [], dine: 0, take: 0 };
    const d = new Date(KX.ymd(from) + 'T00:00:00'), end = new Date(KX.ymd(to) + 'T00:00:00');
    while (d <= end) {
      const x = S.dayFull(d);
      out.total += x.total; out.count += x.count; out.dine += x.dine; out.take += x.take; out.days.push({ date: x.date, total: x.total, count: x.count });
      Object.keys(x.items).forEach((k) => (out.items[k] = (out.items[k] || 0) + x.items[k]));
      x.hours.forEach((v, i) => (out.hours[i] += v));
      Object.keys(x.pay).forEach((k) => (out.pay[k] = (out.pay[k] || 0) + x.pay[k]));
      d.setDate(d.getDate() + 1);
    }
    return out;
  };
  S.top = function (rng, n) {
    const items = KX.state.menu.items;
    return Object.keys(rng.items).map((id) => ({ id, qty: rng.items[id], item: items.find((i) => i.id === id) })).filter((x) => x.item).sort((a, b) => b.qty - a.qty).slice(0, n || 5);
  };
})();
