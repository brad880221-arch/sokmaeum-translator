/* 속마음 번역기 — 100% 브라우저에서 동작하는 뉘앙스 해독 엔진
   서버·로그인·API 키 없음. 입력 문장은 외부로 전송되지 않습니다. */
(function () {
  'use strict';

  /* =====================================================================
     1. 기본 데이터
     ===================================================================== */

  var RELATIONS = {
    work:   { id: 'work',   short: '직장',   speech: 'formal', tension: 4,  affection: -3, sincerity: 0 },
    client: { id: 'client', short: '거래처', speech: 'formal', tension: 8,  affection: -6, sincerity: 2 },
    crush:  { id: 'crush',  short: '썸·연인', speech: 'casual', tension: -4, affection: 8,  sincerity: 0 },
    friend: { id: 'friend', short: '친구',   speech: 'casual', tension: -6, affection: 4,  sincerity: 0 }
  };

  var STYLES = [
    { name: '정중 · 칼답형', sub: '오해 없이, 필요한 것만' },
    { name: '유연 · 완곡형', sub: '관계를 남기면서' },
    { name: '위트 · 분위기 전환형', sub: '무거워지지 않게' }
  ];

  var PRESETS = [
    { rel: 'work',   text: '확인 후 공유드리겠습니다.' },
    { rel: 'friend', text: '아 그렇구나 ㅎㅎ' },
    { rel: 'client', text: '시간 되실 때 잠깐 통화 가능하실까요?' },
    { rel: 'work',   text: '음... 방향성은 좋은데 조금만 더 다듬어 볼까요?' },
    { rel: 'friend', text: '나중에 시간 될 때 보자!' },
    { rel: 'work',   text: '바쁜데 이거 좀 부탁해도 될까?' },
    { rel: 'crush',  text: '괜찮아요, 신경 쓰지 마세요.' },
    { rel: 'crush',  text: '오늘은 좀 피곤해서... 다음에 보면 안 될까?' }
  ];

  /* ---------------------------------------------------------------------
     해독 사전 — 관계·맥락과 무관한 '문장 자체의 성질'을 먼저 읽습니다.
     --------------------------------------------------------------------- */

  var INTENTS = {
    confirm_share: {
      verdict: '일단 보류 · 시간 벌기',
      surface: '확인해서 정리한 뒤 알려주겠다는 말',
      soft: '지금 바로 답할 수 없는 상황이라, 가장 안전한 말로 자리를 지킨 거예요. \'공유드리겠습니다\'에는 책임지고 다시 연락하겠다는 뜻이 담겨 있으니 기다릴 가치는 있어요. 다만 언제인지는 아직 정해지지 않았습니다.',
      spicy: '\'지금은 답하기 싫다\'를 가장 예쁘게 포장한 문장이에요. 확인만 해두고 잊어버릴 확률이 꽤 높습니다. 기다리지 말고 \'언제까지 가능하세요?\'를 붙이세요. 기한을 안 붙이면 이 대화는 여기서 끝납니다.',
      tip: '기한을 붙이면 회신율이 확 올라갑니다.',
      bias: { sincerity: 62, affection: 46, tension: 56, nunchi: 60, urgency: 38 },
      replies: {
        formal: [
          '네, 확인 부탁드립니다. 오늘 17시까지 회신 주시면 일정 잡아두겠습니다.',
          '네, 천천히 보시고요. 제가 참고할 자료를 먼저 정리해서 보내드릴게요. 언제쯤 편하실까요?',
          '확인 후 공유 접수 완료했습니다 😄 기다리는 동안 커피 한 잔 충전하세요.'
        ],
        casual: [
          'ㅇㅋ 확인하고 알려줘. 오늘 안에만 부탁해.',
          '응 천천히 봐도 돼~ 궁금한 거 있으면 내가 먼저 물어볼게.',
          '확인 후 공유… 이거 완전 자동응답 아니야? ㅋㅋ 기다릴게'
        ]
      }
    },

    soft_reject: {
      verdict: '칭찬으로 포장한 재작업',
      surface: '방향은 좋으니 조금만 다듬자는 제안',
      soft: '완전히 아니라는 건 아니에요. 다만 지금 그대로는 통과시키기 어렵다는 뜻이 담겨 있습니다. \'조금만\'은 대개 \'다시\'와 같은 무게예요.',
      spicy: '좋다고 먼저 말한 건 배려가 아니라 쿠션이에요. 결론은 \'이대로는 안 된다\'입니다. \'조금만\'에 속아 살짝 고쳐 오면 한 번 더 돌아옵니다. 어디를, 어떤 기준으로 바꿔야 하는지 먼저 물어보세요.',
      tip: '수정 범위를 문장으로 확인하지 않으면 두 번, 세 번 반복됩니다.',
      bias: { sincerity: 58, affection: 48, tension: 66, nunchi: 78, urgency: 52 },
      replies: {
        formal: [
          '말씀 감사합니다. 기준을 정확히 맞추고 싶어서요, 고칠 부분 두 가지만 우선순위로 짚어주실 수 있을까요?',
          '방향은 살리고 디테일만 다듬어 보겠습니다. 제가 이해한 기준을 한 줄로 정리해 먼저 확인받아도 될까요?',
          '다듬기 모드 켰습니다 ✏️ \'조금만\'의 범위를 몰라서, 일단 제일 자신 있는 부분부터 고쳐 올릴게요.'
        ],
        casual: [
          'ㅇㅋ 어디를 어떻게 고치면 되는지 두 개만 콕 집어줘. 바로 반영할게.',
          '방향 살리는 거지? 그럼 디테일만 만질게. 내가 이해한 거 먼저 말해볼까?',
          '다듬기 모드 ON ✏️ 근데 \'조금만\'이 몇 센티인지 알려줘야 손이 움직여 ㅋㅋ'
        ]
      }
    },

    ask_call: {
      verdict: '말로 하면 짧아질 이야기',
      surface: '잠깐 통화할 수 있는지 묻는 말',
      soft: '문자로는 설명이 길어질 것 같아서, 목소리로 빠르게 정리하고 싶은 거예요. \'잠깐\'이 실제로는 10~20분일 수 있다는 것만 기억해 두세요.',
      spicy: '타이핑하기 귀찮거나, 글로 남기면 곤란한 이야기라는 뜻일 수 있어요. 받기 전에 \'무슨 건인지\' 한 줄만 물어보세요. 그 한 줄이 30분을 아껴줍니다.',
      tip: '통화 전에 안건 한 줄을 받아두면 준비가 됩니다.',
      bias: { sincerity: 60, affection: 52, tension: 58, nunchi: 55, urgency: 62 },
      replies: {
        formal: [
          '네, 가능합니다. 15시 이후면 언제든 괜찮습니다. 안건만 한 줄 알려주시면 준비해 두겠습니다.',
          '네, 편하실 때 걸어주세요. 제가 지금 회의 중이라 15시 이후가 더 좋습니다 :)',
          '통화 환영입니다 📞 다만 \'잠깐\'이 몇 분인지만 미리 알려주시면 마음의 준비를 하겠습니다.'
        ],
        casual: [
          'ㅇㅋ 지금은 안 되고 3시 이후에 가능해. 무슨 건인지 먼저 알려줘.',
          '응 좋아~ 나 지금 회의라 3시 넘어서 걸어줄래?',
          '콜 📞 근데 \'잠깐\'이 3분인지 30분인지에 따라 내 표정이 달라져 ㅋㅋ'
        ]
      }
    },

    defer_meet: {
      verdict: '거절은 아니지만 약속도 아님',
      surface: '나중에 시간 되면 보자는 말',
      soft: '지금 당장은 어렵지만, 관계를 끊고 싶지는 않다는 뜻이에요. 다만 \'나중\'은 달력에 없는 날이라는 게 문제입니다.',
      spicy: '이건 약속이 아니라 인사예요. 상대는 이 문장을 백 번쯤 써봤고, 실제로 만난 적은 거의 없습니다. 만나고 싶다면 \'다음 주 목요일 저녁 어때?\'처럼 날짜를 직접 찍으세요.',
      tip: '날짜를 안 찍으면 이 대화는 다시 오지 않습니다.',
      bias: { sincerity: 44, affection: 50, tension: 48, nunchi: 68, urgency: 26 },
      replies: {
        formal: [
          '네, 그럼 제가 다음 주 중으로 후보 두 개 보내드리겠습니다. 가능한 쪽만 알려주세요.',
          '좋아요, 편하실 때 말씀 주세요~ 저는 목요일 저녁이나 주말 오후가 좋습니다.',
          '\'나중\' = 우주의 어느 날 🌌 제가 후보 날짜 두 개 던져볼게요. 선택은 가볍게!'
        ],
        casual: [
          'ㅇㅋ 그럼 다음 주 목요일이나 금요일 중에 골라줘.',
          '응~ 나는 목요일 저녁이나 주말 오후 다 좋아. 편한 쪽으로 말해줘.',
          '\'나중\'이 우주 어딘가에 있다길래 🚀 내가 목요일이랑 토요일 두 개 잡아왔어 ㅋㅋ'
        ]
      }
    },

    excuse_defer: {
      verdict: '사정 있는 거절',
      surface: '컨디션이 안 좋으니 다음으로 미루자는 말',
      soft: '당신이 싫어서가 아니라 오늘 몸이 안 따라주는 거예요. 다만 대안 날짜를 말하지 않은 건 미안함을 숨긴 흔적이에요.',
      spicy: '\'안 될까?\'는 허락을 구하는 말이 아니라 이미 정해둔 결론이에요. 피곤은 진짜일 수 있지만, 이번 한 번으로 끝나지 않는다는 보장은 없습니다. 다음 날짜를 상대가 정하게 두지 말고 당신이 찍어 주세요.',
      tip: '대안 날짜를 먼저 주는 쪽이 관계의 주도권을 잡습니다.',
      bias: { sincerity: 52, affection: 54, tension: 58, nunchi: 66, urgency: 24 },
      replies: {
        formal: [
          '네, 오늘은 푹 쉬세요. 다음 주 화요일이나 목요일 저녁은 어떠세요?',
          '그럴 수 있죠, 컨디션 먼저 챙기세요. 저는 다음 주 내내 괜찮으니 편하실 때 정해주세요.',
          '피곤 면제권 발급합니다 🛌 대신 다음엔 커피는 제가 살게요.'
        ],
        casual: [
          'ㅇㅋ 푹 쉬어. 그럼 다음 주 화요일 어때?',
          '응응 쉬어~ 나 다음 주엔 다 돼. 편할 때 말해줘.',
          '피곤 면제권 발급 🛌 대신 다음엔 네가 커피 사기!'
        ]
      }
    },

    ask_favor: {
      verdict: '부탁 앞에 붙은 \'바쁜데\'',
      surface: '부탁 하나 하고 싶다는 말',
      soft: '상대가 바쁜 걸 알고 있어서 조심스러운 거예요. \'좀\'과 \'될까\'는 부담을 낮추려는 장치이고, 실제로는 꽤 중요한 부탁일 수 있습니다.',
      spicy: '\'바쁜데\'는 이미 거절하기 어렵게 만드는 장치예요. 부탁의 크기와 기한을 말하지 않았으니, 받는 쪽은 한 시간일지 하루일지 모릅니다. \'뭐가, 언제까지, 어느 정도\'를 물어보세요.',
      tip: '부탁은 크기와 기한을 먼저 물으면 대부분 줄어듭니다.',
      bias: { sincerity: 56, affection: 52, tension: 62, nunchi: 60, urgency: 58 },
      replies: {
        formal: [
          '네, 어떤 건지요? 범위와 마감만 알려주시면 가능 여부 바로 말씀드리겠습니다.',
          '바쁘신데 챙겨주셔서 감사해요. 제 상황 먼저 설명드리고, 무리되는 부분은 편하게 말씀 주세요.',
          '부탁 접수 대기 중입니다 🙋 \'뭐·언제까지·얼마나\' 세 개만 알려주시면 바로 처리하겠습니다.'
        ],
        casual: [
          'ㅇㅋ 뭔데? 언제까지인지만 알려줘.',
          '응 말해봐~ 근데 나 이번 주 빡세서, 큰 거면 미리 말해줘.',
          '부탁 접수 🙋 뭐·언제까지·얼마나 세 개만 알려주면 바로 달린다 ㅋㅋ'
        ]
      }
    },

    reassure: {
      verdict: '\'괜찮다\'의 두 가지 뜻',
      surface: '별일 아니니 넘어가자는 말',
      soft: '정말 괜찮을 수도 있고, 지금은 더 말하고 싶지 않을 수도 있어요. 문장이 짧고 마침표로 끝났다면 뒤쪽일 확률이 올라갑니다.',
      spicy: '\'괜찮다\'는 대개 \'괜찮지 않지만 네가 더 신경 쓰는 건 원하지 않는다\'입니다. 여기서 넘어가면 정말 넘어간 걸로 기록됩니다. 다음 대화에서 한 번 더 꺼내보세요.',
      tip: '이럴 때는 사과보다 \'그때 어땠는지\'를 묻는 게 낫습니다.',
      bias: { sincerity: 50, affection: 52, tension: 70, nunchi: 80, urgency: 30 },
      replies: {
        formal: [
          '네, 알겠습니다. 그래도 불편하셨던 부분이 있으면 언제든 말씀 주세요.',
          '말씀 감사해요. 괜찮다고 하셨지만, 혹시 제가 놓친 게 있으면 편하실 때 알려주세요.',
          '괜찮다 1회 접수했습니다 🙏 대신 다음엔 \'진짜 괜찮은지\' 한 번만 더 물어볼게요.'
        ],
        casual: [
          'ㅇㅋ 근데 진짜 괜찮아? 나는 아니어도 된다고 생각해.',
          '응 알겠어~ 근데 나중에라도 서운했던 거 있으면 말해줘.',
          '괜찮다는 말 접수 🙏 근데 나 그거 안 믿어서 한 번만 더 물어볼게 ㅎㅎ'
        ]
      }
    },

    ack_laugh: {
      verdict: '웃음으로 덮은 무관심',
      surface: '그렇구나, 알았다는 짧은 반응',
      soft: '대화는 이어가고 싶지만 지금은 할 말이 별로 없는 상태예요. ㅎㅎ는 부드럽게 마무리하려는 신호입니다.',
      spicy: '관심이 식었거나, 더 캐묻기 귀찮다는 뜻이에요. ㅎㅎ는 대화를 닫는 버튼입니다. 여기서 설명을 더 늘어놓으면 읽지 않습니다. 질문 하나로 바꿔 던지세요.',
      tip: '상대가 답을 안 하면 정보를 더 주지 말고 질문을 주세요.',
      bias: { sincerity: 40, affection: 44, tension: 44, nunchi: 72, urgency: 30 },
      replies: {
        formal: [
          '네, 참고하겠습니다. 더 궁금한 점 있으시면 말씀 주세요.',
          'ㅎㅎ 네네, 제가 너무 길게 말했나 봐요. 한 줄로 다시 정리하면 \'이번 주 안에 가능\'입니다.',
          'ㅎㅎ 감지했습니다 😅 제 설명이 길었죠. 다음엔 세 줄로 오겠습니다.'
        ],
        casual: [
          'ㅇㅇ 알겠어. 근데 하나만 더 물어볼게.',
          'ㅎㅎ 그치? 근데 진짜 궁금한 건 따로 있어 ㅋㅋ',
          'ㅎㅎ로 대화 종료하시겠습니까? [예] [아니오] ㅋㅋㅋ'
        ]
      }
    },

    ack: {
      verdict: '무난한 수락',
      surface: '알겠다는 확인',
      soft: '특별한 감정 없이 확인한 문장이에요. 다만 존댓말로 짧게 끝났다면 살짝 선을 그은 것일 수도 있습니다.',
      spicy: '알겠다는 말은 맞는데, 온도가 중간이에요. 여기서 한 번 더 물어보면 대개 본심이 나옵니다.',
      tip: '짧은 수락 뒤에는 한 번만 더 물어보세요.',
      bias: { sincerity: 46, affection: 48, tension: 42, nunchi: 58, urgency: 44 },
      replies: {
        formal: [
          '네, 알겠습니다. 진행하면서 궁금한 점 있으면 바로 여쭙겠습니다.',
          '네~ 그럼 그 방향으로 가볍게 진행해 볼게요. 중간에 한 번만 확인받겠습니다.',
          '알겠습니다 접수 ✅ 다음 단계는 제가 굴러가겠습니다.'
        ],
        casual: [
          'ㅇㅋ 그렇게 가자.',
          '응 그럼 그렇게 하자~ 중간에 한 번만 말해줘.',
          '오케이 접수 ✅ 이제 내가 굴러갈게 ㅋㅋ'
        ]
      }
    },

    praise: {
      verdict: '칭찬 — 뒤에 요청이 숨어 있을 수 있음',
      surface: '잘했다는 칭찬',
      soft: '진심으로 좋게 본 거예요. 다만 \'다만\'이나 \'그런데\'가 뒤에 붙는다면 칭찬은 다음 요청의 도입부입니다.',
      spicy: '칭찬은 대개 앞으로의 부탁을 부드럽게 만들기 위해 먼저 나옵니다. 기분 좋게 받되, 뒤에 뭐가 오는지 끝까지 들으세요.',
      tip: '칭찬 뒤의 \'그런데\'가 진짜 본론입니다.',
      bias: { sincerity: 66, affection: 62, tension: 46, nunchi: 52, urgency: 44 },
      replies: {
        formal: [
          '감사합니다. 어느 부분이 좋으셨는지 알려주시면 다음에 더 맞춰가겠습니다.',
          '그렇게 봐주셔서 감사해요. 다음에도 같은 방향으로 가면 될까요?',
          '칭찬은 저장해 두고 힘들 때 꺼내 쓰겠습니다 😌 다음 미션도 주세요.'
        ],
        casual: [
          'ㅋㅋ 고마워. 어디가 좋았는지 알려주면 다음에 또 그렇게 할게.',
          '헐 고마워~ 그럼 다음에도 이 스타일로 가면 되지?',
          '칭찬 저장 완료 😌 힘들 때 꺼내 쓸게. 다음 거 가져와 ㅋㅋ'
        ]
      }
    },

    apology: {
      verdict: '사과 — 원인보다 태도',
      surface: '미안하다는 말',
      soft: '관계를 잃고 싶지 않다는 마음이 먼저 보여요. 다만 무엇이 잘못됐는지가 빠져 있으면 같은 일이 반복될 수 있습니다.',
      spicy: '\'미안\'만 있고 \'무엇을, 어떻게\'가 없으면 그건 사과가 아니라 분위기 정리예요. 같은 일이 또 생깁니다. 재발 방지 한 문장을 요구하세요.',
      tip: '사과는 원인 + 다음 행동이 붙을 때 완성됩니다.',
      bias: { sincerity: 64, affection: 56, tension: 64, nunchi: 58, urgency: 46 },
      replies: {
        formal: [
          '말씀 감사합니다. 편하실 때 어떤 부분이 문제였는지 한 가지만 짚어주시면 다시는 안 생기게 하겠습니다.',
          '먼저 말씀 주셔서 감사해요. 제가 놓친 부분이 있었던 것 같습니다. 천천히 듣고 싶어요.',
          '사과 접수했습니다 🤝 대신 다음엔 \'미안\' 대신 \'이렇게 바꿀게\'로 와주세요.'
        ],
        casual: [
          'ㅇㅋ 괜찮아. 근데 다음엔 뭐가 문제였는지도 같이 말해줘.',
          '고마워 말해줘서. 나도 내가 뭘 놓쳤는지 듣고 싶어.',
          '사과 접수 🤝 다음엔 미안 대신 \'이렇게 바꿀게\'로 오면 더 좋아 ㅋㅋ'
        ]
      }
    },

    affection: {
      verdict: '애정 — 확인받고 싶은 마음',
      surface: '좋다는 표현',
      soft: '지금 이 사람은 확신을 원하고 있어요. 표현 자체가 목적이니, 답은 길 필요 없고 확실해야 합니다.',
      spicy: '이 말은 정보가 아니라 확인 요청이에요. \'나도\' 없이 넘어가면 하루 종일 해석합니다. 짧아도 확답을 주세요.',
      tip: '애정 표현엔 논리보다 확답이 효과적입니다.',
      bias: { sincerity: 78, affection: 84, tension: 56, nunchi: 50, urgency: 46 },
      replies: {
        formal: [
          '그렇게 말씀해 주시니 저도 좋습니다. 저도 같은 마음입니다.',
          '저도요. 표현이 서툴러서 그렇지, 늘 고맙게 생각하고 있어요.',
          '그 말 듣고 심장이 두 칸 올라갔습니다 ❤️ 오늘 하루 잘 보내세요.'
        ],
        casual: [
          '나도 좋아. 오늘 저녁에 통화하자.',
          '나도 그래서 그런 말 자주 하잖아 ㅎㅎ 오늘도 보고 싶어.',
          '접수했습니다 ❤️ 번호표 뽑고 대기 중이었어 ㅋㅋ'
        ]
      }
    },

    complaint: {
      verdict: '불만 — 앞에 붙은 쿠션을 걷어내야 함',
      surface: '불편함을 돌려 말하는 중',
      soft: '직접 화내고 싶지는 않지만, 알아줬으면 하는 마음이 커요. 구체적인 사건 하나만 짚어주면 풀릴 가능성이 높습니다.',
      spicy: '\'별거 아니에요\' \'제가 예민해서\'로 시작하는 문장은 대개 별거 맞습니다. 논리로 반박하면 두 배가 됩니다. 내가 뭘 놓쳤는지 먼저 물으세요.',
      tip: '불만에는 해명보다 \'내가 놓친 게 뭐냐\'는 질문이 먼저입니다.',
      bias: { sincerity: 60, affection: 42, tension: 74, nunchi: 82, urgency: 50 },
      replies: {
        formal: [
          '불편하셨던 부분 말씀 감사합니다. 제가 놓친 게 무엇인지 먼저 듣고 싶습니다.',
          '제가 설명이 부족했던 것 같아요. 어느 순간이 가장 불편하셨는지 알려주시면 그 부분부터 고치겠습니다.',
          '제가 뭘 놓쳤는지 한 가지만 알려주세요 🙏 변명은 그다음에 하겠습니다.'
        ],
        casual: [
          '미안, 내가 뭘 놓친 건지 말해줄래? 변명 안 할게.',
          '아 나 그거 놓쳤나 봐. 언제부터 그랬는지 말해주면 고칠게.',
          '내가 뭘 놓쳤는지 한 개만 알려줘 🙏 변명은 그다음에 ㅋㅋ'
        ]
      }
    },

    short_cold: {
      verdict: '짧고 정중한 문장 = 가장 큰 신호',
      surface: '짧게 알겠다고 한 확인',
      soft: '정중하지만 온도는 낮아요. 마침표 하나로 끝나는 답은 대개 \'더 말하고 싶지 않다\'는 뜻입니다.',
      spicy: '\'알겠습니다.\'는 한국 직장에서 가장 강한 불만 표현입니다. 화난 게 아니라 정리된 상태예요. 여기서 업무 얘기를 더 하면 안 되고, 관계를 먼저 푸세요.',
      tip: '이 문장을 받으면 일 얘기 말고 안부를 먼저 물으세요.',
      bias: { sincerity: 42, affection: 26, tension: 80, nunchi: 88, urgency: 18 },
      replies: {
        formal: [
          '네, 알겠습니다. 혹시 제가 놓친 부분이 있으면 편하게 말씀 주세요.',
          '네, 제 설명이 부족했던 것 같습니다. 잠깐 통화 가능하실까요?',
          '알겠습니다. 세 글자에 담긴 게 많아 보여서, 커피 한 잔 두고 뵙겠습니다 ☕'
        ],
        casual: [
          'ㅇㅋ 알겠어. 근데 왜 그렇게 차가워 ㅋㅋ 무슨 일 있어?',
          '응 알겠어~ 근데 뭔가 있어 보여. 잠깐 얘기할까?',
          '알겠습니다… 이거 3글자에 우주가 담겨 있는데? 커피 마시자 ☕'
        ]
      }
    },

    work_general: {
      verdict: '업무 메시지 · 중립 톤',
      surface: '업무 내용을 전달하는 말',
      soft: '업무적으로 필요한 말은 다 있는데, 감정은 일부러 빼둔 문장이에요. 이건 무관심이 아니라 선을 그은 겁니다.',
      spicy: '군더더기가 없다는 건 관계를 최소화하겠다는 뜻일 수 있어요. 답장은 같은 밀도로 짧게, 대신 필요한 것만 정확히 주세요.',
      tip: '업무 톤에는 감정을 얹기보다 정확도를 올리는 게 낫습니다.',
      bias: { sincerity: 56, affection: 36, tension: 50, nunchi: 50, urgency: 50 },
      replies: {
        formal: [
          '네, 확인했습니다. 필요한 부분 정리해서 오늘 안으로 회신드리겠습니다.',
          '네, 말씀 주신 내용 기준으로 정리해 보겠습니다. 추가로 필요한 자료 있으면 말씀 주세요.',
          '확인했습니다 ✅ 제가 맡은 부분은 오늘 안에 끝내두겠습니다.'
        ],
        casual: [
          'ㅇㅋ 확인했어. 오늘 안에 정리해서 보낼게.',
          '응 알겠어~ 필요한 거 있으면 말해줘.',
          '확인 ✅ 오늘 안에 처리해둘게'
        ]
      }
    },

    question: {
      verdict: '질문 — 답을 기다리는 중',
      surface: '궁금한 것을 묻는 말',
      soft: '질문 자체는 가볍지만, 답이 늦으면 실망으로 바뀌어요. 모르면 모른다고 빨리 말하는 게 낫습니다.',
      spicy: '질문의 진짜 목적은 답이 아니라 \'언제 답을 주는지\'일 수 있어요. 늦게 정확히보다 빠르게 한 줄이 낫습니다.',
      tip: '답이 늦을 것 같으면 시간부터 알려주세요.',
      bias: { sincerity: 54, affection: 46, tension: 50, nunchi: 48, urgency: 56 },
      replies: {
        formal: [
          '네, 확인해서 바로 답변드리겠습니다. 오늘 16시까지 연락드릴게요.',
          '좋은 질문이에요. 제가 아는범위에서 먼저 정리해서 보내드리고, 확실한 부분은 다시 확인할게요.',
          '답변 준비 중입니다 🔍 16시까지 한 번에 정리해서 드릴게요.'
        ],
        casual: [
          'ㅇㅋ 확인해서 알려줄게. 4시까지.',
          '응 내가 아는 데까지 먼저 말해줄게. 확실한 건 다시 확인해서 알려줄게.',
          '확인 중 🔍 4시까지 한 번에 정리해서 줄게'
        ]
      }
    },

    thanks: {
      verdict: '감사 — 대개 대화의 마침표',
      surface: '고맙다는 인사',
      soft: '정말 고마워서 한 말일 수도, 대화를 매듭짓는 인사일 수도 있어요. 어느 쪽이어도 손해는 없습니다.',
      spicy: '업무에서 \'감사합니다\'는 대개 대화 종료 신호예요. 여기서 할 말을 더 붙이면 상대는 또 답해야 합니다. 짧게 받고 끝내세요.',
      tip: '짧게 받아주면 관계가 편해집니다.',
      bias: { sincerity: 58, affection: 56, tension: 40, nunchi: 46, urgency: 32 },
      replies: {
        formal: [
          '네, 감사합니다. 필요한 것 있으면 언제든 말씀 주세요.',
          '제가 더 감사하죠. 다음에도 편하게 말씀 주세요 :)',
          '감사는 제가 받는 게 맞는데요 😄 좋은 하루 보내세요!'
        ],
        casual: [
          'ㅇㅋ 고마워~ 다음에 봐.',
          '응 나도 고마워! 다음에 또 불러.',
          '고맙긴 ㅋㅋ 다음에 밥이나 사 ㅎㅎ'
        ]
      }
    },

    playful: {
      verdict: '웃음 — 지금 이 대화가 즐거움',
      surface: '재미있다는 반응',
      soft: '편하게 웃고 있어요. 이 상태에서는 부탁이나 무거운 이야기도 조금 더 잘 받아줍니다.',
      spicy: '웃음이 많다고 마음이 열린 건 아니에요. 지금은 기분이 좋다는 것만 확실합니다. 진짜 이야기는 이 다음에 꺼내세요.',
      tip: '웃음 다음 한 마디가 관계를 결정합니다.',
      bias: { sincerity: 56, affection: 60, tension: 34, nunchi: 44, urgency: 36 },
      replies: {
        formal: [
          'ㅎㅎ 저도 웃었습니다. 좋은 하루 보내세요!',
          'ㅋㅋ 그쵸, 저도 같은 생각이었어요. 다음에 또 이런 얘기해요.',
          'ㅋㅋㅋ 저장했습니다. 다음 모임에서 써먹을게요 😄'
        ],
        casual: [
          'ㅋㅋㅋㅋ 진짜 웃기다. 다음에 또 해줘.',
          'ㅋㅋㅋ 그치? 나도 지금 빵 터졌어.',
          'ㅋㅋㅋㅋ 이거 캡처했어. 나중에 협박용으로 쓸게 ㅎㅎ'
        ]
      }
    },

    sad: {
      verdict: '울먹 — 도와달라는 신호',
      surface: '힘들다는 표현',
      soft: '지금 필요한 건 해결책보다 같이 있어주는 말이에요. 조언은 조금 뒤에 하세요.',
      spicy: 'ㅠㅠ는 도움 요청이에요. 그런데 해결책부터 주면 \'내 말 안 들었네\'가 됩니다. 먼저 \'많이 힘들었겠다\' 한 마디.',
      tip: '공감 한 문장이 조언 세 문장보다 먼저입니다.',
      bias: { sincerity: 66, affection: 58, tension: 60, nunchi: 64, urgency: 44 },
      replies: {
        formal: [
          '많이 힘드셨겠습니다. 지금은 잠깐 쉬셔도 괜찮습니다.',
          '그 마음 충분히 이해돼요. 제가 들을 준비 되어 있으니 편할 때 말씀 주세요.',
          '많이 힘드셨겠어요 🫂 오늘은 아무것도 안 하셔도 됩니다.'
        ],
        casual: [
          '헐 많이 힘들었겠다. 지금 뭐 해?',
          '아이고… 나한테 다 말해. 듣고 있을게.',
          '많이 힘들었겠다 🫂 오늘은 아무것도 하지 마. 내가 커피 사러 갈게.'
        ]
      }
    },

    generic: {
      verdict: '평범한 문장 · 신호가 약함',
      surface: '특별한 감정 없이 전달된 말',
      soft: '눈에 띄는 신호가 적은 문장이에요. 이럴 때는 과하게 해석하지 말고 그대로 받는 게 안전합니다.',
      spicy: '아무 신호도 없다는 건 관심이 없다는 뜻은 아니에요. 다만 여기서 의미를 캐내려 하면 오히려 어색해집니다. 다음 말을 기다리세요.',
      tip: '해석할 신호가 적을 때는 짧게 받아주는 게 좋습니다.',
      bias: { sincerity: 52, affection: 46, tension: 46, nunchi: 50, urgency: 44 },
      replies: {
        formal: [
          '네, 확인했습니다. 필요한 부분 있으면 말씀 주세요.',
          '네, 말씀 주신 대로 보겠습니다. 궁금한 점 있으면 여쭙겠습니다.',
          '확인 ✅ 편하게 말씀 주세요.'
        ],
        casual: [
          'ㅇㅋ 알겠어.',
          '응 알았어~ 다음에 또 얘기하자.',
          'ㅇㅋ 접수 ㅋㅋ'
        ]
      }
    }
  };

  /* =====================================================================
     2. 신호 추출
     ===================================================================== */

  var RE = {
    formal: /(습니다|ㅂ니다|니다|드리겠|드립니다|드려요|시겠|십시오|바랍니다|하오|하게|겠습니다)/g,
    honorific: /(님|씨|부장|과장|팀장|대표|사장|실장|선배|교수|차장|원장)/g,
    polite: /(요(?=[\s,.)!?~]|$)|까요|나요|죠|세요|십니까|실까요|시겠)/g,
    casual: /(ㅇㅇ|ㄴㄴ|ㅋㅋ|ㅎㅎ|넵|넹|응|콜|됨|임|함|잼)/g,
    laugh: /(ㅎㅎ|ㅋㅋ|ㅋ|ㅎ)/g,
    sad: /(ㅠㅠ|ㅜㅜ|ㅠ|ㅜ)/g,
    ellipsis: /(\.{2,}|…|··|·{2,})/g,
    exclaim: /[!！]/g,
    tilde: /[~～]/g,
    question: /\?/g,
    hedge: /(좀|혹시|그냥|그게|그거|뭐|일단|아마|아무래도|듯|같아|같습니다|같아요|싶|아닐까|정도|쯤|약간)/g,
    defer: /(나중|다음에|다음 번|이따|조만간|시간 되|시간 될|여유|바쁘|바쁜|차후|뒤에|나중에)/g,
    neg: /(어렵|힘들|곤란|안 될|안될|아쉽|불가|무리|쉽지 않|고민|부담|싫|별로)/g,
    revise: /(다듬|수정|보완|다시|고쳐|바꿔|재검토|완성도|한 번 더|한번 더|손보)/g,
    affection: /(보고싶|보고 싶|좋아|예쁘|귀엽|사랑|잘자|굿밤|생각나|기다릴|설레|심장|안아|같이 있고)/g,
    praise: /(좋|훌륭|멋지|잘하|대단|최고|감동|완벽|굿|짱|성공적)/g,
    work: /(확인|공유|보고|회의|일정|자료|컨펌|진행|마감|담당|업무|보고서|기획|회신|첨부|챙기|정리|품의|결재|납기|프로젝트|공정|일정표|야근|퇴근|출근|보고드)/g,
    gratitude: /(감사|고맙|수고|덕분)/g,
    apology: /(죄송|미안|송구|잘못)/g,
    urgent: /(지금|바로|급|오늘까지|오늘 중|오늘 안|오늘내로|최대한|빨리|ASAP|내일까지|즉시|당장|오전까지|퇴근 전|마감)/g,
    excuse: /(피곤|컨디션|사정|일이 있|약속이 있|몸이|아파|아프|바빠서|늦어서)/g,
    call: /(통화|전화|콜|연락)/g,
    meet: /(보자|볼까|만나|보면|시간 괜찮|한잔|밥|커피|데이트|보실)/g,
    ask: /(부탁|해도 될까|해줄|해 줄|가능할까|가능하실|될까요|될까|줄 수|주실|괜찮을까|괜찮으실|여쭤|여쭙)/g,
    ack: /(그렇구나|그렇네|아하|알겠|네넵|넵|넹|오케이|오키|ㅇㅋ)/g,
    reassure: /(괜찮아요|괜찮습니다|괜찮다|괜찮아|신경 쓰지 마|신경쓰지마|별거 아니|별거아니|됐어요|됐습니다|괜찮을 거야)/g,
    short: /^(응|어|넵|넹|ㅇㅋ|ㅇㅇ|콜|알겠|네)[.!~]*$/
  };

  function count(text, re) {
    var m = text.match(re);
    return m ? m.length : 0;
  }

  function features(raw) {
    var t = String(raw || '').trim();
    var compact = t.replace(/\s+/g, '');
    var f = {
      raw: t,
      len: compact.length,
      formal: count(t, RE.formal),
      honorific: count(t, RE.honorific),
      polite: count(t, RE.polite),
      casual: count(t, RE.casual),
      laugh: count(t, RE.laugh),
      sad: count(t, RE.sad),
      ellipsis: count(t, RE.ellipsis),
      exclaim: count(t, RE.exclaim),
      tilde: count(t, RE.tilde),
      question: count(t, RE.question),
      hedge: count(t, RE.hedge),
      defer: count(t, RE.defer),
      neg: count(t, RE.neg),
      revise: count(t, RE.revise),
      affection: count(t, RE.affection),
      praise: count(t, RE.praise),
      work: count(t, RE.work),
      gratitude: count(t, RE.gratitude),
      apology: count(t, RE.apology),
      urgent: count(t, RE.urgent),
      excuse: count(t, RE.excuse),
      call: count(t, RE.call),
      meet: count(t, RE.meet),
      ask: count(t, RE.ask),
      ack: count(t, RE.ack),
      reassure: count(t, RE.reassure),
      veryShort: RE.short.test(compact) || compact.length <= 3,
      onlyPeriod: /^[^.!?]*[.]$/.test(compact)
    };
    f.honorificTone = f.formal + f.polite;
    return f;
  }

  /* =====================================================================
     3. 의도 판별 — 위에서부터 먼저 맞는 규칙이 이깁니다.
     ===================================================================== */

  function detectIntent(f) {
    var t = f.raw;

    if (f.reassure && !f.question) return 'reassure';
    if (f.excuse && (f.meet || f.defer)) return 'excuse_defer';
    if (f.defer && f.meet) return 'defer_meet';
    if (f.revise && (f.praise || f.neg)) return 'soft_reject';
    if (f.neg && !f.revise && (f.defer || f.hedge || f.ask)) return 'soft_reject';
    if (f.call && (f.ask || f.question || f.tilde || f.polite)) return 'ask_call';
    if (f.ask) return 'ask_favor';
    if (f.apology) return 'apology';
    if (f.affection) return 'affection';
    if (f.praise && !f.neg) return 'praise';
    if (f.gratitude) return 'thanks';
    if (f.work && /(확인|체크)/.test(t) && /(공유|드리|알려|보내|회신)/.test(t)) return 'confirm_share';
    if (f.len <= 10 && f.onlyPeriod && f.formal >= 1 && !f.laugh && !f.question) return 'short_cold';
    if (f.ack && f.laugh) return 'ack_laugh';
    if (f.ack) return 'ack';
    if (f.sad) return 'sad';
    if (f.question) return 'question';
    if (f.work) return 'work_general';
    if (f.laugh >= 2) return 'playful';
    if (f.veryShort) return 'short_cold';
    if (f.len <= 12 && f.onlyPeriod && (f.formal || f.polite)) return 'short_cold';
    return 'generic';
  }

  /* =====================================================================
     4. 점수 계산
     ===================================================================== */

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(n))); }

  function metrics(f, rel, intentId) {
    var b = (INTENTS[intentId] || INTENTS.generic).bias;
    var lenFactor = Math.min(1, f.len / 55);
    var formal = Math.min(3, f.honorificTone);
    var warm = f.laugh + f.tilde + f.exclaim;

    var sincerity = b.sincerity + lenFactor * 14 + formal * 3 + f.gratitude * 4
      + f.affection * 6 - f.hedge * 2 + f.work * 1.5;
    var affection = b.affection + f.affection * 9 + f.laugh * 5 + f.tilde * 3
      + f.exclaim * 3 - formal * 4 + f.praise * 2;
    var tension = b.tension + f.hedge * 4 + f.ellipsis * 14 + f.question * 6
      + formal * 3 - f.laugh * 2 + f.neg * 3 + f.excuse * 4;
    var nunchi = b.nunchi + f.hedge * 3 + f.ellipsis * 8 + f.defer * 5
      + f.neg * 4 + f.reassure * 4 + (f.formal > 0 && f.len <= 10 ? 6 : 0);
    var urgency = b.urgency + f.exclaim * 9 + f.urgent * 8
      + ((f.len <= 8 && intentId !== 'short_cold' && intentId !== 'ack') ? 5 : 0) - f.hedge;

    sincerity += rel.sincerity;
    affection += rel.affection;
    tension += rel.tension;

    return {
      sincerity: clamp(sincerity, 8, 97),
      affection: clamp(affection, 6, 97),
      tension: clamp(tension, 8, 96),
      nunchi: clamp(nunchi, 12, 96),
      urgency: clamp(urgency, 8, 96)
    };
  }

  function temperature(m) {
    var t = m.sincerity * 0.3 + m.affection * 0.3 + (100 - m.tension) * 0.4;
    var deg = Math.round(8 + t * 0.34);
    var word = deg >= 30 ? '따뜻함' : deg >= 22 ? '미지근함' : deg >= 15 ? '서늘함' : '차가움';
    return { deg: deg, word: word };
  }

  function gaugeNotes(m) {
    return {
      sincerity: m.sincerity >= 75 ? '말과 속이 크게 어긋나지 않아요'
        : m.sincerity >= 55 ? '말은 맞지만 결이 살짝 흐려요'
        : '말보다 상황을 같이 봐야 하는 문장이에요',
      affection: m.affection >= 70 ? '호감이 문장에 묻어나요'
        : m.affection >= 45 ? '편안하지만 거리는 있어요'
        : '거리를 두려는 신호가 보여요',
      tension: m.tension >= 70 ? '조심스럽거나 불편한 기류예요'
        : m.tension >= 45 ? '무난한 정도의 긴장이에요'
        : '편하게 말하는 중이에요',
      nunchi: m.nunchi >= 75 ? '한 번 더 읽어야 하는 문장이에요'
        : m.nunchi >= 50 ? '적당히 눈치가 필요한 문장이에요'
        : '그대로 받아들여도 괜찮아요',
      urgency: m.urgency >= 70 ? '빠른 답이 필요한 문장이에요'
        : m.urgency >= 45 ? '오늘 안에 답하면 좋아요'
        : '급하지 않아요'
    };
  }

  function signalsOf(f) {
    var out = [];
    if (f.honorificTone >= 2) out.push({ k: '존댓말·격식', cls: 'cool' });
    else if (f.honorificTone >= 1) out.push({ k: '존댓말', cls: 'cool' });
    if (f.casual >= 2) out.push({ k: '반말·줄임말' });
    if (f.laugh > 0) out.push({ k: 'ㅎㅎ·ㅋㅋ ' + f.laugh + '회' });
    if (f.sad > 0) out.push({ k: 'ㅠㅠ ' + f.sad + '회' });
    if (f.ellipsis > 0) out.push({ k: '말줄임 …', cls: 'hot' });
    if (f.hedge >= 2) out.push({ k: '완곡어 ' + f.hedge + '회', cls: 'hot' });
    if (f.defer > 0) out.push({ k: '미루는 표현', cls: 'hot' });
    if (f.neg > 0) out.push({ k: '부정·유보어', cls: 'hot' });
    if (f.revise > 0) out.push({ k: '재작업 신호', cls: 'hot' });
    if (f.exclaim > 0) out.push({ k: '느낌표 ' + f.exclaim + '회' });
    if (f.tilde > 0) out.push({ k: '물결표 ~' });
    if (f.question > 0) out.push({ k: '질문형' });
    if (f.affection > 0) out.push({ k: '애정 표현' });
    if (f.gratitude > 0) out.push({ k: '감사 표현' });
    if (f.apology > 0) out.push({ k: '사과 표현' });
    if (f.work > 0) out.push({ k: '업무 맥락', cls: 'cool' });
    if (f.urgent > 0) out.push({ k: '급한 표현', cls: 'hot' });
    if (f.excuse > 0) out.push({ k: '사정·핑계' });
    if (!out.length) out.push({ k: '뚜렷한 신호 없음' });
    return out.slice(0, 7);
  }

  /* =====================================================================
     5. 상태 + 렌더
     ===================================================================== */

  var state = { rel: 'work', taste: 'soft', result: null };

  var $ = function (sel) { return document.querySelector(sel); };
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  var el = {
    text: $('#text'), counter: $('#counter'), go: $('#go'),
    result: $('#result'), verdictChip: $('#verdictChip'), tempBadge: $('#tempBadge'),
    surfaceText: $('#surfaceText'), innerText: $('#innerText'), tipText: $('#tipText'),
    tasteTag: $('#tasteTag'), signals: $('#signals'), replies: $('#replies'),
    presetList: $('#presetList'), toast: $('#toast')
  };

  var toastTimer = null;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove('show'); }, 2200);
  }

  function renderPresets() {
    el.presetList.innerHTML = '';
    PRESETS.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'preset';
      b.textContent = p.text.length > 22 ? p.text.slice(0, 21) + '…' : p.text;
      b.title = p.text + ' (' + RELATIONS[p.rel].short + ')';
      b.addEventListener('click', function () {
        el.text.value = p.text;
        setRelation(p.rel);
        updateCounter();
        run();
        el.result.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      el.presetList.appendChild(b);
    });
  }

  function setRelation(id) {
    state.rel = id;
    $$('.rel').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.rel === id));
    });
  }

  function setTaste(id) {
    state.taste = id;
    $$('.taste-btn').forEach(function (b) {
      var on = b.dataset.taste === id;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (state.result) paint();
  }

  function updateCounter() {
    el.counter.textContent = el.text.value.length + ' / 300';
  }

  function analyze(text, relId) {
    var rel = RELATIONS[relId] || RELATIONS.work;
    var f = features(text);
    var intentId = detectIntent(f);
    var intent = INTENTS[intentId];
    var m = metrics(f, rel, intentId);
    var replies = intent.replies[rel.speech] || intent.replies.formal;
    return {
      text: f.raw, rel: rel, f: f, intentId: intentId, intent: intent,
      metrics: m, temp: temperature(m), notes: gaugeNotes(m),
      signals: signalsOf(f), replies: replies
    };
  }

  function paint() {
    var r = state.result;
    if (!r) return;
    var spicy = state.taste === 'spicy';

    el.verdictChip.textContent = r.intent.verdict;
    el.tempBadge.textContent = '속마음 온도 ' + r.temp.deg + '° · ' + r.temp.word;
    el.surfaceText.textContent = r.text;
    el.innerText.textContent = spicy ? r.intent.spicy : r.intent.soft;
    el.tipText.textContent = r.intent.tip;
    el.tasteTag.textContent = spicy ? '🌶️ 매운맛' : '🍚 순한맛';

    ['sincerity', 'affection', 'tension', 'nunchi', 'urgency'].forEach(function (k) {
      var v = document.getElementById('v-' + k);
      if (v) v.textContent = r.metrics[k];
    });
    ['sincerity', 'affection', 'tension'].forEach(function (k) {
      var bar = document.querySelector('.gauge[data-g="' + k + '"] .bar i');
      if (bar) bar.style.width = r.metrics[k] + '%';
    });
    ['sincerity', 'affection', 'tension', 'nunchi', 'urgency'].forEach(function (k) {
      var n = document.getElementById('n-' + k);
      if (n) n.textContent = r.notes[k];
    });

    el.signals.innerHTML = '';
    r.signals.forEach(function (s) {
      var sp = document.createElement('span');
      sp.className = 'sig' + (s.cls ? ' ' + s.cls : '');
      sp.textContent = s.k;
      el.signals.appendChild(sp);
    });

    el.replies.innerHTML = '';
    r.replies.forEach(function (txt, i) {
      var box = document.createElement('div');
      box.className = 'reply';
      box.dataset.style = i;
      var head = document.createElement('div');
      head.className = 'reply-head';
      var tagWrap = document.createElement('div');
      var tag = document.createElement('span');
      tag.className = 'reply-tag';
      tag.textContent = STYLES[i].name;
      var sub = document.createElement('span');
      sub.className = 'reply-sub';
      sub.textContent = STYLES[i].sub;
      tagWrap.appendChild(tag);
      tagWrap.appendChild(sub);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-btn';
      btn.textContent = '복사';
      btn.addEventListener('click', function () { copyText(txt, btn); });
      head.appendChild(tagWrap);
      head.appendChild(btn);
      var p = document.createElement('p');
      p.className = 'reply-text';
      p.textContent = txt;
      box.appendChild(head);
      box.appendChild(p);
      el.replies.appendChild(box);
    });

    el.result.hidden = false;
  }

  function copyText(txt, btn) {
    var done = function () {
      if (btn) {
        var old = btn.textContent;
        btn.textContent = '복사됨';
        btn.classList.add('done');
        setTimeout(function () { btn.textContent = old; btn.classList.remove('done'); }, 1600);
      }
      toast('답장을 복사했어요. 붙여넣기만 하면 됩니다.');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done).catch(function () { legacyCopy(txt, done); });
    } else {
      legacyCopy(txt, done);
    }
  }

  function legacyCopy(txt, done) {
    var ta = document.createElement('textarea');
    ta.value = txt;
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('복사가 막혔어요. 길게 눌러 직접 복사해 주세요.'); }
    document.body.removeChild(ta);
  }

  function syncUrl() {
    var r = state.result;
    if (!r) return;
    try {
      var p = new URLSearchParams();
      p.set('t', r.text);
      p.set('r', state.rel);
      p.set('m', state.taste);
      history.replaceState(null, '', location.pathname + '?' + p.toString());
    } catch (e) { /* noop */ }
  }

  function run(scroll) {
    var text = el.text.value.trim();
    if (!text) {
      el.text.classList.add('shake');
      setTimeout(function () { el.text.classList.remove('shake'); }, 420);
      el.text.focus();
      toast('번역할 문장을 먼저 입력해 주세요.');
      return;
    }
    state.result = analyze(text, state.rel);
    paint();
    syncUrl();
    if (scroll !== false) {
      setTimeout(function () {
        el.result.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }

  /* =====================================================================
     6. 결과 카드 PNG
     ===================================================================== */

  var CANVAS_FONT = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    var lines = [];
    var paragraphs = String(text).split('\n');
    paragraphs.forEach(function (para) {
      if (para === '') { lines.push(''); return; }
      var line = '';
      var tokens = para.split(/(\s+)/);
      tokens.forEach(function (tok) {
        var test = line + tok;
        if (ctx.measureText(test).width > maxWidth && line !== '') {
          lines.push(line.replace(/\s+$/, ''));
          line = tok.replace(/^\s+/, '');
          while (ctx.measureText(line).width > maxWidth && line.length > 1) {
            var cut = line.length;
            while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxWidth) cut--;
            lines.push(line.slice(0, cut));
            line = line.slice(cut);
          }
        } else {
          line = test;
        }
      });
      if (line.trim() !== '') lines.push(line.replace(/\s+$/, ''));
    });
    return lines;
  }

  function fitLines(ctx, text, maxWidth, startSize, minSize, maxLines, weight) {
    var size = startSize;
    while (size >= minSize) {
      ctx.font = weight + ' ' + size + 'px ' + CANVAS_FONT;
      var lines = wrapLines(ctx, text, maxWidth);
      if (lines.length <= maxLines) return { lines: lines, size: size };
      size -= 2;
    }
    ctx.font = weight + ' ' + minSize + 'px ' + CANVAS_FONT;
    var last = wrapLines(ctx, text, maxWidth);
    last = last.slice(0, maxLines);
    if (wrapLines(ctx, text, maxWidth).length > maxLines) {
      last[maxLines - 1] = last[maxLines - 1].replace(/…$/, '') + '…';
    }
    return { lines: last, size: minSize };
  }

  function drawCard() {
    var r = state.result;
    if (!r) return null;
    var W = 1080, H = 1350;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var x = c.getContext('2d');

    var g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#141326');
    g.addColorStop(0.52, '#241a46');
    g.addColorStop(1, '#3c1c40');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);

    var glow = x.createRadialGradient(900, 120, 0, 900, 120, 520);
    glow.addColorStop(0, 'rgba(255,95,143,0.30)');
    glow.addColorStop(1, 'rgba(255,95,143,0)');
    x.fillStyle = glow;
    x.fillRect(0, 0, W, H);

    var glow2 = x.createRadialGradient(120, 1180, 0, 120, 1180, 480);
    glow2.addColorStop(0, 'rgba(109,94,252,0.32)');
    glow2.addColorStop(1, 'rgba(109,94,252,0)');
    x.fillStyle = glow2;
    x.fillRect(0, 0, W, H);

    var pad = 76;
    var spicy = state.taste === 'spicy';
    var innerW = W - pad * 2;

    // 상단 라벨
    x.fillStyle = '#a99ee6';
    x.font = '700 21px ' + CANVAS_FONT;
    if ('letterSpacing' in x) x.letterSpacing = '5px';
    x.fillText('속마음 번역기', pad, 94);
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    // 판정 칩
    x.font = '800 28px ' + CANVAS_FONT;
    var chipText = r.intent.verdict;
    var chipW = Math.min(innerW, x.measureText(chipText).width + 48);
    x.fillStyle = 'rgba(255,255,255,0.10)';
    roundRect(x, pad, 126, chipW, 54, 27); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 2; x.stroke();
    x.fillStyle = '#ffe6f0';
    x.fillText(chipText, pad + 24, 162);

    // 겉말 카드
    var sy0 = 208;
    x.fillStyle = 'rgba(255,255,255,0.055)';
    roundRect(x, pad, sy0, innerW, 138, 22); x.fill();
    x.fillStyle = '#9d93c9';
    x.font = '700 19px ' + CANVAS_FONT;
    x.fillText('겉말', pad + 30, sy0 + 40);
    var surf = fitLines(x, r.text, innerW - 60, 30, 22, 2, '500');
    x.fillStyle = '#e7e2ff';
    x.font = '500 ' + surf.size + 'px ' + CANVAS_FONT;
    var sy = sy0 + 78;
    surf.lines.forEach(function (line) {
      x.fillText(line, pad + 30, sy);
      sy += surf.size * 1.4;
    });

    // 화살표
    x.fillStyle = '#8b81c0';
    x.font = '700 26px ' + CANVAS_FONT;
    x.fillText('↓', pad + 30, 378);

    // 속마음
    x.fillStyle = '#ff9fbe';
    x.font = '700 19px ' + CANVAS_FONT;
    x.fillText('속마음 · ' + (spicy ? '매운맛' : '순한맛'), pad, 410);

    var bodyText = spicy ? r.intent.spicy : r.intent.soft;
    var body = fitLines(x, bodyText, innerW, 36, 24, 6, '600');
    x.fillStyle = '#ffffff';
    x.font = '600 ' + body.size + 'px ' + CANVAS_FONT;
    var by = 450;
    body.lines.forEach(function (line) {
      x.fillText(line, pad, by);
      by += body.size * 1.5;
    });

    // 온도계
    var gy = Math.max(by + 34, 700);
    var gauges = [
      { k: '진심도', v: r.metrics.sincerity, c1: '#6d5efc', c2: '#a97bff' },
      { k: '호감도', v: r.metrics.affection, c1: '#ff5f8f', c2: '#ff9c6b' },
      { k: '긴장도', v: r.metrics.tension, c1: '#1fc8b3', c2: '#5b8dff' }
    ];
    gauges.forEach(function (gg, i) {
      var yy = gy + i * 66;
      x.font = '700 23px ' + CANVAS_FONT;
      x.fillStyle = '#cfc7ee';
      x.fillText(gg.k, pad, yy);
      x.fillStyle = '#ffffff';
      x.font = '800 25px ' + CANVAS_FONT;
      x.fillText(String(gg.v), pad + 122, yy);
      var bx = pad + 190, bw = innerW - 190;
      x.fillStyle = 'rgba(255,255,255,0.13)';
      roundRect(x, bx, yy - 15, bw, 14, 7); x.fill();
      var lg = x.createLinearGradient(bx, 0, bx + bw, 0);
      lg.addColorStop(0, gg.c1); lg.addColorStop(1, gg.c2);
      x.fillStyle = lg;
      roundRect(x, bx, yy - 15, Math.max(14, bw * gg.v / 100), 14, 7); x.fill();
    });

    // 지수
    var ix = gy + 3 * 66 + 16;
    var halfW = (innerW - 20) / 2;
    x.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(x, pad, ix, halfW, 88, 18); x.fill();
    roundRect(x, pad + halfW + 20, ix, halfW, 88, 18); x.fill();
    x.fillStyle = '#9d93c9';
    x.font = '700 19px ' + CANVAS_FONT;
    x.fillText('눈치 지수', pad + 24, ix + 32);
    x.fillText('긴급도', pad + halfW + 44, ix + 32);
    x.fillStyle = '#ffffff';
    x.font = '800 36px ' + CANVAS_FONT;
    x.fillText(String(r.metrics.nunchi), pad + 24, ix + 72);
    x.fillText(String(r.metrics.urgency), pad + halfW + 44, ix + 72);

    // 답장 한 줄
    var ry = ix + 88 + 18;
    x.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(x, pad, ry, innerW, 118, 20); x.fill();
    x.fillStyle = '#8ee8d9';
    x.font = '700 18px ' + CANVAS_FONT;
    x.fillText('이렇게 답해보세요 — ' + STYLES[0].name, pad + 26, ry + 34);
    var rep = fitLines(x, r.replies[0], innerW - 52, 25, 19, 2, '600');
    x.fillStyle = '#f2eeff';
    x.font = '600 ' + rep.size + 'px ' + CANVAS_FONT;
    var ryy = ry + 72;
    rep.lines.forEach(function (line) {
      x.fillText(line, pad + 26, ryy);
      ryy += rep.size * 1.4;
    });

    // 푸터
    x.fillStyle = '#a89ecb';
    x.font = '600 20px ' + CANVAS_FONT;
    x.fillText('속마음 번역기 · 겉말 뒤의 진심 읽기', pad, H - 44);
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.textAlign = 'right';
    x.fillStyle = '#8d84b3';
    x.font = '600 19px ' + CANVAS_FONT;
    x.fillText('github.com/brad880221-arch/sokmaeum-translator', W - pad, H - 44);
    x.textAlign = 'left';

    return c;
  }

  function savePng() {
    if (!state.result) return;
    var btn = $('#savePng');
    btn.disabled = true;
    var done = function (canvas) {
      canvas.toBlob(function (blob) {
        if (!blob) { btn.disabled = false; toast('이미지를 만들지 못했어요.'); return; }
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = '속마음번역-' + state.result.intentId + '.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        btn.disabled = false;
        toast('결과 카드를 저장했어요. 친구에게 보내보세요!');
      }, 'image/png');
    };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { done(drawCard()); });
    } else {
      done(drawCard());
    }
  }

  /* =====================================================================
     7. 이벤트
     ===================================================================== */

  $$('.rel').forEach(function (b) {
    b.addEventListener('click', function () {
      setRelation(b.dataset.rel);
      if (state.result) { state.result = analyze(el.text.value.trim() || state.result.text, state.rel); paint(); syncUrl(); }
    });
  });

  $$('.taste-btn').forEach(function (b) {
    b.addEventListener('click', function () { setTaste(b.dataset.taste); syncUrl(); });
  });

  el.text.addEventListener('input', updateCounter);
  el.text.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); run(); }
  });

  el.go.addEventListener('click', function () { run(); });
  $('#shuffle').addEventListener('click', function () {
    var p = PRESETS[Math.floor(Math.random() * PRESETS.length)];
    el.text.value = p.text;
    setRelation(p.rel);
    updateCounter();
    run();
  });
  $('#savePng').addEventListener('click', savePng);
  $('#shareLink').addEventListener('click', function () {
    syncUrl();
    copyText(location.href, null);
  });

  /* 처음 방문: 주소에 결과가 담겨 있으면 바로 복원 */
  function boot() {
    renderPresets();
    updateCounter();
    var p = new URLSearchParams(location.search);
    var t = p.get('t');
    var r = p.get('r');
    var m = p.get('m');
    if (r && RELATIONS[r]) setRelation(r);
    if (m === 'spicy' || m === 'soft') setTaste(m);
    if (t) {
      el.text.value = t.slice(0, 300);
      updateCounter();
      run(false);
      setTimeout(function () { el.result.scrollIntoView({ block: 'start' }); }, 200);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
