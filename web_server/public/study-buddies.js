(() => {
  'use strict';

  if (window.__studyBuddies) return;

  const SPRITE_SIZE = 16;
  const SCALES = [2, 3, 4];
  const STORAGE_KEY = 'study-buddies-pixel-scale';
  const EXCHANGE_MIN = 8000;
  const EXCHANGE_MAX = 11000;
  const BUBBLE_MIN = 4000;
  const BUBBLE_MAX = 5000;
  const MOBILE_WIDTH = 480;
  const EDGE = 4;
  const JUMP_HEIGHT = 14;
  const MAX_PARTICLES = 80;
  const ACTION_NAMES = ['walk', 'idle', 'dash', 'jump', 'flip', 'emote', 'talk', 'drag', 'fall'];
  const HIT_PAD = 14;
  const DRAG_LIFT = 10;
  const ACTION_POOL = ['idle', 'idle', 'dash', 'jump', 'jump', 'flip', 'emote', 'emote'];
  const ACTION_DURATION = {
    idle: [900, 1800],
    dash: [420, 620],
    jump: [620, 700],
    flip: [560, 640],
    emote: [800, 1100],
  };

  const scriptEl = document.currentScript;
  const cssHref = (() => {
    if (!scriptEl || !scriptEl.src) return '/study-buddies.css';
    try {
      return new URL('study-buddies.css', scriptEl.src).href;
    } catch {
      return '/study-buddies.css';
    }
  })();

  const COLOR_FALLBACK = {
    '--ink': '#211d18',
    '--ink-soft': '#4a4239',
    '--muted': '#756b5e',
    '--surface': '#ffffff',
    '--accent': '#b4552f',
    '--accent-strong': '#8a3a1f',
    '--on-accent': '#fffaf6',
  };

  const CAT_A = [
    '................',
    '...k........k...',
    '...kk......kk...',
    '...kkk....kkk...',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '...kkwkkkkwkk...',
    '...kkkknnkkkk...',
    '...kkkkkkkkkk...',
    '....kkkkkkkk....',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '...kk.kkkk.kk...',
    '...kk.kkkk.kk...',
    '................',
  ];

  const CAT_B = [
    '................',
    '...k........k...',
    '...kk......kk...',
    '...kkk....kkk...',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '...kkwkkkkwkk...',
    '...kkkknnkkkk...',
    '...kkkkkkkkkk...',
    '....kkkkkkkk....',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '....kk.kkk.kk...',
    '....kk.kkk.kk...',
    '................',
  ];

  const CAT_BLINK = [
    '................',
    '...k........k...',
    '...kk......kk...',
    '...kkk....kkk...',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '...kkkknnkkkk...',
    '...kkkkkkkkkk...',
    '....kkkkkkkk....',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '...kk.kkkk.kk...',
    '...kk.kkkk.kk...',
    '................',
  ];

  const CAT_JUMP = [
    '................',
    '...k........k...',
    '...kk......kk...',
    '...kkk....kkk...',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '...kkwkkkkwkk...',
    '...kkkknnkkkk...',
    '...kkkkkkkkkk...',
    '....kkkkkkkk....',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '...kkkkkkkkkk...',
    '....kkkkkkkk....',
    '................',
    '................',
  ];

  const GHOST_A = [
    '................',
    '.....oooooo.....',
    '....obbbbbbo....',
    '...obbbbbbbbo...',
    '...obebbbbebo...',
    '...obebbbbebo...',
    '...obbbbbbbbo...',
    '...obbbmmbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obobobobobo..',
    '...o.o.o.o.o.o..',
    '................',
  ];

  const GHOST_B = [
    '................',
    '.....oooooo.....',
    '....obbbbbbo....',
    '...obbbbbbbbo...',
    '...obebbbbebo...',
    '...obebbbbebo...',
    '...obbbbbbbbo...',
    '...obbbmmbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '....obobobobo...',
    '....o.o.o.o.o...',
    '................',
  ];

  const GHOST_BLINK = [
    '................',
    '.....oooooo.....',
    '....obbbbbbo....',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obebbbbebo...',
    '...obbbbbbbbo...',
    '...obbbmmbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obobobobobo..',
    '...o.o.o.o.o.o..',
    '................',
  ];

  const GHOST_JUMP = [
    '................',
    '.....oooooo.....',
    '....obbbbbbo....',
    '...obbbbbbbbo...',
    '...obebbbbebo...',
    '...obebbbbebo...',
    '...obbbbbbbbo...',
    '...obbbmmbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '...obbbbbbbbo...',
    '....obbbbbbo....',
    '.....obobobo....',
    '......o.o.o.....',
    '................',
  ];

  const BIRD_A = [
    '................',
    '................',
    '......aaaa......',
    '.....aaaaaa.....',
    '....aaeaaaa.....',
    '....aaaaaass....',
    '.....aaaaa......',
    '...aaaaaaaaa....',
    '..aaaaaaaaaaa...',
    '..aaassssaaaa...',
    '..aaassssaaaa...',
    '...aaaaaaaaa....',
    '....aaaaaaaa....',
    '.....ll.ll......',
    '....ll...ll.....',
    '................',
  ];

  const BIRD_B = [
    '................',
    '................',
    '......aaaa......',
    '.....aaaaaa.....',
    '....aaeaaaa.....',
    '....aaaaaass....',
    '.....aaaaa......',
    '...aaaaaaaaa....',
    '..aaaaaaaaaaa...',
    '..aaassssaaaa...',
    '..aaassssaaaa...',
    '...aaaaaaaaa....',
    '....aaaaaaaa....',
    '....ll...ll.....',
    '.....ll.ll......',
    '................',
  ];

  const BIRD_BLINK = [
    '................',
    '................',
    '......aaaa......',
    '.....aaaaaa.....',
    '....aaaaaaa.....',
    '....aaaaaass....',
    '.....aaaaa......',
    '...aaaaaaaaa....',
    '..aaaaaaaaaaa...',
    '..aaassssaaaa...',
    '..aaassssaaaa...',
    '...aaaaaaaaa....',
    '....aaaaaaaa....',
    '.....ll.ll......',
    '....ll...ll.....',
    '................',
  ];

  const BIRD_JUMP = [
    '................',
    '................',
    '......aaaa......',
    '.....aaaaaa.....',
    '....aaeaaaa.....',
    '....aaaaaass....',
    '.....aaaaa......',
    '...aaaaaaaaa....',
    '..aaaaaaaaaaa...',
    '..aaassssaaaa...',
    '..aaassssaaaa...',
    '...aaaaaaaaa....',
    '....aaaaaaaa....',
    '.....llll.......',
    '................',
    '................',
  ];

  const CHARACTER_DEFS = [
    {
      id: 'cat',
      name: '잉크 고양이',
      palette: { k: '--ink', w: '--surface', n: '--accent' },
      frames: [CAT_A, CAT_B],
      blink: CAT_BLINK,
      jump: CAT_JUMP,
    },
    {
      id: 'ghost',
      name: '종이 유령',
      palette: { b: '--surface', o: '--muted', e: '--ink', m: '--accent' },
      frames: [GHOST_A, GHOST_B],
      blink: GHOST_BLINK,
      jump: GHOST_JUMP,
    },
    {
      id: 'bird',
      name: '클레이 새',
      palette: { a: '--accent', s: '--accent-strong', e: '--on-accent', l: '--muted' },
      frames: [BIRD_A, BIRD_B],
      blink: BIRD_BLINK,
      jump: BIRD_JUMP,
    },
  ];

  const TOPICS = {
    hub: [
      ['오늘은 뭐부터 배워 볼까?', '허브 카드에서 골라 보자!'],
      ['문서 뷰어도 여기 있네.', '카드 누르면 바로 열려!'],
      ['서버 상태가 초록불이야.', '그럼 문서도 잘 열리겠다.'],
      ['본초칩 계산기 열어 봤어?', '허브 도구 카드에 있더라!'],
      ['트렌드는 몇 건 모였어?', '배지에 숫자로 적혀 있어.'],
      ['처음 왔으면 뭐부터 봐?', '목차부터 천천히 읽어 봐.'],
      ['허브에서 뭐 찾고 있어?', '문서랑 도구를 모아 뒀대.', '와, 한눈에 다 보이네!'],
      ['다크 모드도 여기서 켜?', '오른쪽 토글 한번 눌러 봐.'],
      ['카드가 정말 깔끔하네.', '괘선만 써서 더 조용하지.'],
    ],
    viewer: [
      ['검색창에 픽셀 쳐 봤어?', '태그로 좁히면 더 빨라!'],
      ['메모 남기고 저장해 뒀어?', '노트 아이콘 누르면 돼.'],
      ['다크 모드가 눈이 편해.', '오른쪽 토글로 바뀌더라.'],
      ['문서가 길면 목차를 써.', '오른쪽 목차가 길잡이야.'],
      ['코드 블록도 복사됐어?', '복사 버튼이 따로 있더라.'],
      ['어디까지 읽었는지 기억해?', '다시 와도 그대로 남아.'],
      ['이 문서 몇 분이면 읽어?', '68ch 폭이라 금방 읽어.', '오, 생각보다 빠르네!'],
      ['노트는 어디에 저장돼?', '계정마다 따로 쌓인대.'],
      ['긴 글은 천천히 읽자.', '급할수록 한 문단씩 읽자!'],
    ],
    hero: [
      ['여기가 사이트 첫 화면이야?', '응, 학습 사이트 소개야.'],
      ['그래프가 살랑살랑 움직여.', '그래프가 직접 그리는 거야.'],
      ['혹시 시작 버튼 찾았어?', '화면 가운데 큰 버튼이야!'],
      ['모션 줄이는 설정도 있네.', '눈이 편한 쪽으로 골라 봐.'],
      ['글씨가 세리프라 참 좋다.', '긴 글엔 세리프가 더 편해.'],
      ['배경이 종이 같아서 좋아.', '조용한 독서실 분위기지.'],
      ['여기서 어디로 가면 돼?', '아래로 내리면 카드가 있어.', '좋아, 바로 내려 볼게!'],
      ['첫 화면이 참 차분하다.', '강조색이 한 곳뿐이라서.'],
    ],
    ndvia: [
      ['엔비디아 리포트 열어 봤어?', '무려 165개 문서나 돼!'],
      ['필터로 언어를 골라 봐.', '태그를 누르면 줄어들어.'],
      ['표 안에 숫자가 정말 많다.', '숫자가 가지런히 정렬돼.'],
      ['다크 테마가 기본이란다.', '리포트는 다크가 편해.'],
      ['검색은 어디에 있는 거야?', '맨 위 입력창에 쳐 보면 돼.'],
      ['요약부터 읽는 게 좋더라.', '그다음 세부 섹션으로 가자.'],
      ['이 지표 숫자 진짜 맞아?', '출처 문서에 근거가 있어.', '와, 보고서가 자세하네!'],
      ['숫자는 tabular로 정렬!', '폭이 같아서 더 읽기 좋아.'],
    ],
    practice: [
      ['여기엔 실행 코드만 모았대.', 'study는 분석, practice는 실행!'],
      ['어떤 데모부터 열어 볼까?', '난이도 칩으로 골라 봐.'],
      ['링크 카드가 참 깔끔하다.', '언어별로 나뉘어 있어.'],
      ['직접 실행해 볼 수 있어?', '코드 따라 치며 배우자.'],
      ['폴더 이름 규칙이 있네.', 'NN 접두사로 정렬돼.'],
      ['실행 안 되면 어쩌지?', 'README 명령어부터 확인해.'],
      ['이 데모 어려워 보여.', '한 줄씩 보면 별거 아니야.', '천천히 따라 치면 되겠다!'],
      ['코드는 짧은 게 최고야.', '읽히는 코드가 좋은 코드지.'],
    ],
    login: [
      ['로그인 없이도 읽을 수 있지?', '공개 문서는 그냥 열려.'],
      ['비밀번호는 안전하게 저장돼?', '세션으로 안전하게 처리한대.'],
      ['오류 나면 빨갛게 보여.', '한 번 더 입력하면 돼!'],
      ['로그인하면 뭐가 달라져?', '개인 메모가 계속 따라다녀.'],
      ['세션 만료되면 어떻게 해?', '그럼 다시 로그인하면 돼.'],
      ['이메일만으로 로그인해?', '비밀번호 한 칸만 더 채우면 돼.'],
      ['여기 비번 저장해도 돼?', '브라우저 저장은 알아서 해.', '음, 일단은 직접 입력할게!'],
      ['카드가 딱 한 장이라 좋아.', '할 일이 하나뿐이라서!'],
    ],
    bonus: [
      ['주가 넣고 계산해 봤어?', 'DSR까지 바로 나와!'],
      ['계산기 숫자가 움직인다.', '버튼 누르면 애니메이션!'],
      ['리스크부터 먼저 체크하자.', '가족 수입도 같이 넣어 봐.'],
      ['계산 결과를 복사해 둘까?', '숫자는 다시 계산하면 돼.'],
      ['화면이 작아도 괜찮아?', '모바일에서도 잘 보여!'],
      ['한도가 생각보다 낮네.', 'LTV 규제 때문이래.'],
      ['이 계산기 믿어도 돼?', '은행 기준이라고는 안 했어.', '참고용으로만 써야겠다!'],
      ['숫자 색이 참 침착해.', '경고만 따뜻한 색이야.'],
    ],
    bonuschip: [
      ['원본이랑 똑같이 생겼다.', '요소 아이디까지 다 유지했대!'],
      ['여기에도 계산기 있어?', '응, 클론이라 다 갖췄어.'],
      ['라이브 페이지 이제 안 깨졌네.', '경로 고치고 나서 완벽해!'],
      ['원본 사이트 주소는 어디야?', 'bonuschip.app이야.'],
      ['디자인을 다시 만들었다며?', '조용한 독서실 스타일로!'],
      ['탭 메뉴까지 그대로네.', '학습 허브 링크만 더했어.'],
      ['클론 만드는 거 어려웠어?', '해시 맞추는 게 제일 빡셌지.', '와, 그래서 그렇게 똑같구나!'],
      ['버튼 누르면 반응도 같아.', '이벤트까지 따라 했으니까!'],
    ],
    trends: [
      ['오늘 트렌드 몇 건이야?', '수집기가 계속 쌓고 있대.'],
      ['AI 뉴스도 여기 모여?', '요약까지 다 붙여 준다!'],
      ['필터로 날짜를 좁혀 봐.', '최근 것부터 천천히 읽자.'],
      ['보고서는 어디에 저장돼?', 'doc report 폴더에 있어.'],
      ['새 소식 알림도 오나?', '주기적으로 다시 수집해.'],
      ['요약이 꽤나 정갈하네.', '모델이 다듬어서 그런가 봐.'],
      ['이 뉴스 내용 진짜야?', '출처 링크가 같이 있어.', '좋아, 원문도 읽어 볼게!'],
      ['오늘은 몇 개 새로 왔어?', '배지 숫자가 알려 줄 거야.'],
    ],
    default: [
      ['오늘은 어떤 글 읽을까?', '마음 가는 문서부터 골라!'],
      ['잠깐 쉬어 가는 중이야.', '같이 읽자, 아주 천천히.'],
      ['궁금한 건 바로 메모해 둬.', '나중에 다시 보면 돼.'],
      ['글씨가 참 편안하게 읽혀.', '여긴 조용한 독서실이라서!'],
      ['바닥 친구들 보이면 인사해.', '우린 조용히 걷고 있을게!'],
      ['오늘도 한 줄이라도 읽자.', '매일 조금씩이면 충분해.'],
      ['이 페이지 뭐 하는 곳이야?', '그냥 조용히 읽는 곳이야.', '마음에 드네, 자주 올게!'],
      ['창밖은 참 조용한가 봐.', '여긴 언제나 고요하지.'],
    ],
  };

  const GLYPHS = {
    spark: ['..#..', '..#..', '#####', '..#..', '..#..'],
    heart: ['.#.#.', '#####', '#####', '.###.', '..#..'],
    note: ['...##', '...#.', '...#.', '.###.', '.##..'],
    bang: ['..#..', '..#..', '..#..', '.....', '..#..'],
    line: ['#####'],
  };

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function easeInOut(p) {
    return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  }

  function detectTopic() {
    const path = window.location.pathname.toLowerCase();
    if (path.indexOf('bonuschip') !== -1) return 'bonuschip';
    if (path.indexOf('bonus') !== -1) return 'bonus';
    if (path.indexOf('hub') !== -1) return 'hub';
    if (path.indexOf('hero') !== -1) return 'hero';
    if (path.indexOf('ndvia') !== -1) return 'ndvia';
    if (path.indexOf('practice') !== -1) return 'practice';
    if (path.indexOf('login') !== -1) return 'login';
    if (path.indexOf('trends') !== -1) return 'trends';
    if (path === '/' || path.indexOf('index.html') !== -1) return 'viewer';
    return 'default';
  }

  const topicKey = detectTopic();
  const topicDialogues = TOPICS[topicKey] || TOPICS.default;

  function injectStyles() {
    if (document.querySelector('link[data-study-buddies-css]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = cssHref;
    link.setAttribute('data-study-buddies-css', '');
    document.head.appendChild(link);
  }

  function loadScale() {
    try {
      const saved = Number(window.localStorage.getItem(STORAGE_KEY));
      if (SCALES.indexOf(saved) !== -1) return saved;
    } catch {
      // 저장소를 쓸 수 없으면 기본값
    }
    return SCALES[0];
  }

  function saveScale(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // 저장 실패는 무시
    }
  }

  let pixelScale = loadScale();
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqDark = window.matchMedia('(prefers-color-scheme: dark)');

  injectStyles();

  const strip = document.createElement('div');
  strip.className = 'study-buddies';

  const stage = document.createElement('div');
  stage.className = 'study-buddies__stage';
  stage.setAttribute('aria-hidden', 'true');

  const particleCanvas = document.createElement('canvas');
  particleCanvas.className = 'study-buddies__particles';
  const particleCtx = particleCanvas.getContext('2d');
  stage.appendChild(particleCanvas);

  const bubbleEl = document.createElement('div');
  bubbleEl.className = 'study-buddies__bubble';
  stage.appendChild(bubbleEl);

  const scaleButton = document.createElement('button');
  scaleButton.type = 'button';
  scaleButton.className = 'study-buddies__scale';

  strip.appendChild(stage);
  strip.appendChild(scaleButton);
  document.body.appendChild(strip);

  const particles = [];
  let themeColors = {};

  function canvasSize() {
    return SPRITE_SIZE * pixelScale;
  }

  function stripHeight() {
    return window.innerWidth <= MOBILE_WIDTH ? 56 : 64;
  }

  function charTop() {
    return stripHeight() - canvasSize() - EDGE;
  }

  function particlePixel() {
    return Math.max(1, Math.round(pixelScale / 2));
  }

  function createCharacters() {
    const list = [];
    for (let index = 0; index < CHARACTER_DEFS.length; index += 1) {
      const def = CHARACTER_DEFS[index];
      const canvas = document.createElement('canvas');
      canvas.className = 'study-buddies__canvas';
      const spriteCanvas = document.createElement('canvas');
      spriteCanvas.width = SPRITE_SIZE;
      spriteCanvas.height = SPRITE_SIZE;
      const spriteCtx = spriteCanvas.getContext('2d');
      spriteCtx.imageSmoothingEnabled = false;
      const runtime = {
        id: def.id,
        name: def.name,
        def,
        canvas,
        ctx: canvas.getContext('2d'),
        spriteCanvas,
        spriteCtx,
        x: 0,
        dir: Math.random() < 0.5 ? -1 : 1,
        speed: 14 + Math.random() * 8,
        blinkUntil: 0,
        nextBlink: 0,
        walkTimer: 0,
        walkFrame: 0,
        action: 'walk',
        actionStartedAt: 0,
        actionUntil: 0,
        nextActionAt: 0,
        jumpStart: 0,
        jumpDuration: 1,
        landed: false,
        squashUntil: 0,
        squashX: 1,
        squashY: 1,
        offsetY: 0,
        rotation: 0,
        meetupUntil: 0,
        colors: {},
        lastKey: '',
        placed: false,
        enabled: true,
        index,
        dragging: false,
        falling: false,
        fallVy: 0,
        dragPointerId: null,
        dragGrabDX: 0,
        dragStartY: 0,
        dragStartLift: 0,
        dragLastX: 0,
        hit: null,
      };
      runtime.ctx.imageSmoothingEnabled = false;
      const hit = document.createElement('div');
      hit.className = 'study-buddies__hit';
      hit.setAttribute('aria-hidden', 'true');
      runtime.hit = hit;
      stage.appendChild(canvas);
      stage.appendChild(hit);
      list.push(runtime);
    }
    return list;
  }

  const characters = createCharacters();

  function setScale(next) {
    if (SCALES.indexOf(next) === -1) return false;
    pixelScale = next;
    saveScale(next);
    applyScale();
    positionAll();
    return true;
  }

  const api = {
    version: 2,
    characters,
    pixelScale,
    currentBubble: null,
    exchanges: 0,
    topic: topicKey,
    actions: {},
    actionNames: ACTION_NAMES.slice(),
    particles: 0,
    setScale(next) {
      return setScale(next);
    },
    actionOf(id) {
      return api.actions[id] || null;
    },
  };
  window.__studyBuddies = api;

  function resolveColors() {
    const styles = window.getComputedStyle(document.documentElement);
    for (const character of characters) {
      const colors = {};
      const palette = character.def.palette;
      for (const key of Object.keys(palette)) {
        const token = palette[key];
        const value = styles.getPropertyValue(token).trim();
        colors[key] = value || COLOR_FALLBACK[token] || COLOR_FALLBACK['--ink'];
      }
      character.colors = colors;
      character.lastKey = '';
    }
    themeColors = {
      spark: styles.getPropertyValue('--accent').trim() || COLOR_FALLBACK['--accent'],
      heart: styles.getPropertyValue('--accent').trim() || COLOR_FALLBACK['--accent'],
      note: styles.getPropertyValue('--muted').trim() || COLOR_FALLBACK['--muted'],
      bang: styles.getPropertyValue('--ink').trim() || COLOR_FALLBACK['--ink'],
      line: styles.getPropertyValue('--muted').trim() || COLOR_FALLBACK['--muted'],
    };
  }

  function syncHit(character) {
    if (!character.hit) return;
    const size = canvasSize();
    character.hit.style.left = (character.x - HIT_PAD).toFixed(1) + 'px';
    character.hit.style.top = (charTop() - HIT_PAD - character.offsetY).toFixed(1) + 'px';
    character.hit.style.display = character.enabled ? 'block' : 'none';
    character.hit.style.width = (size + HIT_PAD * 2) + 'px';
    character.hit.style.height = (size + HIT_PAD * 2) + 'px';
  }

  function applyScale() {
    const size = canvasSize();
    for (const character of characters) {
      character.canvas.width = size;
      character.canvas.height = size;
      character.canvas.style.width = size + 'px';
      character.canvas.style.height = size + 'px';
      character.ctx.imageSmoothingEnabled = false;
      character.canvas.style.top = charTop() + 'px';
      syncHit(character);
      character.x = clamp(character.x, EDGE, Math.max(EDGE, window.innerWidth - size - EDGE));
      character.lastKey = '';
    }
    const next = SCALES[(SCALES.indexOf(pixelScale) + 1) % SCALES.length];
    scaleButton.textContent = '▣ ' + pixelScale + 'x';
    scaleButton.setAttribute('aria-label', '픽셀 크기 ' + pixelScale + '배, 누르면 ' + next + '배');
    api.pixelScale = pixelScale;
  }

  function positionAll() {
    const width = window.innerWidth;
    const size = canvasSize();
    const ratios = [0.12, 0.42, 0.72];
    for (const character of characters) {
      if (!character.placed) {
        const ratio = ratios[character.index] || 0.5;
        character.x = clamp(width * ratio, EDGE, Math.max(EDGE, width - size - EDGE));
        character.placed = true;
      }
      character.x = clamp(character.x, EDGE, Math.max(EDGE, width - size - EDGE));
      character.canvas.style.left = character.x.toFixed(1) + 'px';
      syncHit(character);
    }
  }

  function resizeParticles() {
    var viewWidth = document.documentElement.clientWidth;
    particleCanvas.width = viewWidth;
    particleCanvas.height = stripHeight();
    particleCanvas.style.width = viewWidth + 'px';
    particleCanvas.style.height = stripHeight() + 'px';
    particleCtx.imageSmoothingEnabled = false;
  }

  function syncMobile() {
    const isMobile = window.innerWidth <= MOBILE_WIDTH;
    const third = characters[2];
    if (!third) return;
    third.enabled = !isMobile;
    third.canvas.style.display = third.enabled ? 'block' : 'none';
    if (third.hit) third.hit.style.display = third.enabled ? 'block' : 'none';
    if (!third.enabled && bubble && bubble.speakers.indexOf(third) !== -1) {
      hideBubble();
      scheduleExchange(performance.now());
    }
  }

  function pickFrame(character, ts) {
    if (mqReduced.matches) return 0;
    if (character.blinkUntil && character.action !== 'jump' && character.action !== 'flip') {
      return 2;
    }
    if (character.action === 'drag' || character.action === 'fall') return 3;
    if (character.action === 'jump') {
      return Math.floor((ts - character.actionStartedAt) / 130) % 2 === 0 ? 3 : 0;
    }
    if (character.action === 'flip') {
      return Math.floor((ts - character.actionStartedAt) / 90) % 2 === 0 ? 0 : 1;
    }
    if (character.action === 'idle') return 0;
    if (character.action === 'talk') {
      return Math.floor(ts / 240) % 2 === 0 ? 0 : 1;
    }
    if (character.action === 'emote') {
      return Math.floor(ts / 140) % 2 === 0 ? 0 : 1;
    }
    return character.walkFrame;
  }

  function rasterize(character, frameIndex) {
    const octx = character.spriteCtx;
    octx.clearRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    let rows;
    if (frameIndex === 2) rows = character.def.blink;
    else if (frameIndex === 3) rows = character.def.jump;
    else rows = character.def.frames[frameIndex];
    for (let y = 0; y < SPRITE_SIZE; y += 1) {
      const row = rows[y];
      for (let x = 0; x < SPRITE_SIZE; x += 1) {
        const color = character.colors[row[x]];
        if (!color) continue;
        octx.fillStyle = color;
        octx.fillRect(x, y, 1, 1);
      }
    }
  }

  function drawTransformed(character, ctx, source, rotation, sx, sy, dx, dy) {
    const size = SPRITE_SIZE * pixelScale;
    const mirror = character.dir < 0 ? -1 : 1;
    ctx.save();
    if (rotation) {
      ctx.translate(size / 2 + dx, size / 2 + dy);
      ctx.rotate(rotation);
      ctx.scale(sx * mirror, sy);
      ctx.drawImage(source, -size / 2, -size / 2, size, size);
    } else {
      ctx.translate(size / 2 + dx, size + dy);
      ctx.scale(sx * mirror, sy);
      ctx.drawImage(source, -size / 2, -size, size, size);
    }
    ctx.restore();
  }

  function drawCharacter(character, ts) {
    if (!character.enabled) return;
    const scale = pixelScale;
    const size = SPRITE_SIZE * scale;
    const frameIndex = pickFrame(character, ts);
    const nod = character.action === 'talk' ? Math.floor(ts / 240) % 2 : 0;
    const rotKey = Math.round(character.rotation * 16);
    const squashKey = Math.round(character.squashY * 40) + ':' + Math.round(character.squashX * 40);
    const dashKey = character.action === 'dash' ? 1 : 0;
    const key = [frameIndex, scale, character.dir, nod, rotKey, squashKey, dashKey].join(':');
    if (key === character.lastKey) return;
    character.lastKey = key;
    const ctx = character.ctx;
    ctx.clearRect(0, 0, size, size);
    rasterize(character, frameIndex);
    const off = character.spriteCanvas;
    if (character.action === 'dash') {
      ctx.globalAlpha = 0.16;
      drawTransformed(character, ctx, off, 0, 1, 1, -character.dir * scale * 2.5, 0);
      ctx.globalAlpha = 0.3;
      drawTransformed(character, ctx, off, 0, 1, 1, -character.dir * scale * 1.2, 0);
      ctx.globalAlpha = 1;
    }
    drawTransformed(character, ctx, off, character.rotation, character.squashX, character.squashY, 0, nod);
  }

  function headPoint(character) {
    const size = canvasSize();
    return {
      x: character.x + size / 2,
      y: charTop() + 2 * pixelScale - character.offsetY,
    };
  }

  function pushParticle(particle) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push(particle);
  }

  function spawnBurst(character) {
    if (mqReduced.matches) return;
    const head = headPoint(character);
    const size = canvasSize();
    const kinds = ['spark', 'spark', 'note', 'heart'];
    for (let i = 0; i < 3; i += 1) {
      const life = 0.5 + Math.random() * 0.4;
      pushParticle({
        glyph: kinds[Math.floor(Math.random() * kinds.length)],
        x: head.x + (Math.random() - 0.5) * size * 0.7,
        y: head.y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 18,
        vy: -10 - Math.random() * 8,
        gravity: 16,
        life,
        maxLife: life,
      });
    }
  }

  function spawnEmote(character) {
    if (mqReduced.matches) return;
    const head = headPoint(character);
    const kinds = ['heart', 'note', 'bang'];
    const life = 0.9;
    pushParticle({
      glyph: kinds[Math.floor(Math.random() * kinds.length)],
      x: head.x,
      y: head.y - 4,
      vx: (Math.random() - 0.5) * 6,
      vy: -14,
      gravity: 0,
      life,
      maxLife: life,
    });
  }

  function spawnDash(character) {
    if (mqReduced.matches) return;
    const size = canvasSize();
    const y = charTop() + size * 0.55;
    for (let i = 0; i < 2; i += 1) {
      const life = 0.2 + Math.random() * 0.12;
      pushParticle({
        glyph: 'line',
        x: character.x + size / 2 - character.dir * (size * (0.6 + i * 0.25)),
        y: y + i * 3,
        vx: -character.dir * 46,
        vy: 0,
        gravity: 0,
        life,
        maxLife: life,
      });
    }
  }

  function spawnLaunch(character) {
    if (mqReduced.matches) return;
    const size = canvasSize();
    const x = character.x + size / 2;
    const y = charTop() + size - pixelScale;
    for (let i = 0; i < 3; i += 1) {
      const life = 0.3 + Math.random() * 0.2;
      pushParticle({
        glyph: 'spark',
        x: x + (Math.random() - 0.5) * size * 0.5,
        y,
        vx: (Math.random() - 0.5) * 26,
        vy: -4 - Math.random() * 6,
        gravity: 30,
        life,
        maxLife: life,
      });
    }
  }

  function spawnLand(character) {
    if (mqReduced.matches) return;
    const size = canvasSize();
    const x = character.x + size / 2;
    const y = charTop() + size - pixelScale * 2;
    for (let i = 0; i < 4; i += 1) {
      const life = 0.3 + Math.random() * 0.25;
      const spread = i < 2 ? -1 : 1;
      pushParticle({
        glyph: 'spark',
        x: x + (Math.random() - 0.5) * size * 0.3,
        y,
        vx: spread * (16 + Math.random() * 16),
        vy: -8 - Math.random() * 6,
        gravity: 40,
        life,
        maxLife: life,
      });
    }
  }

  function spawnHearts(a, b) {
    if (mqReduced.matches) return;
    const size = canvasSize();
    const ax = a.x + size / 2;
    const bx = b.x + size / 2;
    const y = charTop() + 3 * pixelScale;
    for (let i = 0; i < 3; i += 1) {
      const life = 0.9 + i * 0.12;
      pushParticle({
        glyph: 'heart',
        x: ax + (bx - ax) * (0.25 + i * 0.25),
        y: y - 6 - i * 2,
        vx: (bx - ax) * 0.12,
        vy: -14 - i * 3,
        gravity: 6,
        life,
        maxLife: life,
      });
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const particle = particles[i];
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += particle.gravity * dt;
      particle.life -= dt;
      if (particle.life <= 0) particles.splice(i, 1);
    }
  }

  function drawShadow(ctx, character) {
    const size = canvasSize();
    const cx = Math.round(character.x + size / 2);
    const y = Math.round(charTop() + size - 1);
    const lift = Math.min(1, character.offsetY / 18);
    const half = Math.max(2, Math.round(size * 0.28 * (1 - lift * 0.5)));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    for (let dx = -half; dx <= half; dx += 1) {
      const edge = Math.abs(dx) / half;
      ctx.globalAlpha = 0.2 * (1 - edge * 0.85) * (1 - lift * 0.4);
      ctx.fillRect(cx + dx, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  function drawGlyph(ctx, glyph, x, y, px, color, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    for (let gy = 0; gy < glyph.length; gy += 1) {
      const row = glyph[gy];
      for (let gx = 0; gx < row.length; gx += 1) {
        if (row[gx] === '.') continue;
        ctx.fillRect(Math.round(x + gx * px), Math.round(y + gy * px), px, px);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawParticleLayer() {
    const ctx = particleCtx;
    if (!ctx) return;
    ctx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);
    for (const character of characters) {
      if (character.enabled) drawShadow(ctx, character);
    }
    const px = particlePixel();
    for (const particle of particles) {
      const glyph = GLYPHS[particle.glyph];
      if (!glyph) continue;
      const alpha = clamp(particle.life / particle.maxLife, 0, 1);
      const color = themeColors[particle.glyph] || COLOR_FALLBACK['--ink'];
      drawGlyph(ctx, glyph, particle.x, particle.y, px, color, alpha);
    }
  }

  let bubble = null;
  let nextExchangeAt = 0;
  let exchangeCount = 0;
  let lastDialogueIndex = -1;

  function scheduleExchange(fromTs) {
    nextExchangeAt = fromTs + EXCHANGE_MIN + Math.random() * (EXCHANGE_MAX - EXCHANGE_MIN);
  }

  function updateApiBubble() {
    if (!bubble) {
      api.currentBubble = null;
      return;
    }
    api.currentBubble = {
      speaker: bubble.speakers[bubble.phase].id,
      text: bubble.lines[bubble.phase],
      lines: bubble.lines.slice(),
      phase: bubble.phase + 1,
    };
  }

  function positionBubble(character) {
    if (!bubble || !character || !character.enabled) return;
    const margin = 8;
    const width = bubble.width || bubbleEl.offsetWidth || 0;
    const center = character.x + canvasSize() / 2;
    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    const left = clamp(center - width / 2, margin, maxLeft);
    bubbleEl.style.left = left.toFixed(1) + 'px';
    bubbleEl.style.bottom = (canvasSize() + 10) + 'px';
  }

  function renderBubble() {
    if (!bubble) return;
    bubbleEl.textContent = bubble.lines[bubble.phase];
    bubbleEl.classList.add('is-visible');
    bubble.width = bubbleEl.offsetWidth || 0;
    positionBubble(bubble.speakers[bubble.phase]);
    updateApiBubble();
  }

  function hideBubble() {
    bubble = null;
    bubbleEl.classList.remove('is-visible');
    api.currentBubble = null;
  }

  function startTalk(character, ts, duration) {
    if (!character || !character.enabled || character.dragging || character.falling) return;
    if (character.meetupUntil > ts) return;
    character.action = 'talk';
    character.actionStartedAt = ts;
    character.actionUntil = ts + duration;
    spawnBurst(character);
  }

  function startAction(character, ts, forced) {
    if (!character || !character.enabled || character.dragging || character.falling) return;
    if (character.meetupUntil > ts) return;
    const name = forced || ACTION_POOL[Math.floor(Math.random() * ACTION_POOL.length)];
    const range = ACTION_DURATION[name] || [600, 900];
    const duration = range[0] + Math.random() * (range[1] - range[0]);
    character.action = name;
    character.actionStartedAt = ts;
    character.actionUntil = ts + duration;
    character.landed = false;
    if (name === 'jump' || name === 'flip') {
      character.jumpStart = ts;
      character.jumpDuration = duration;
      spawnLaunch(character);
    } else if (name === 'emote') {
      spawnEmote(character);
    } else if (name === 'dash') {
      spawnDash(character);
    }
  }

  function endAction(character, ts) {
    const wasAir = character.action === 'jump' || character.action === 'flip';
    if (wasAir && !character.landed) {
      character.landed = true;
      character.squashUntil = ts + 150;
      spawnLand(character);
    }
    character.action = 'walk';
    character.offsetY = 0;
    character.rotation = 0;
    character.nextActionAt = ts + 1400 + Math.random() * 1800;
  }

  function runMeetup(ts) {
    if (mqReduced.matches) return;
    const active = characters.filter((c) => c.enabled && !c.dragging && !c.falling);
    if (active.length < 2) return;
    let a = active[Math.floor(Math.random() * active.length)];
    let b = active[Math.floor(Math.random() * active.length)];
    while (b === a) b = active[Math.floor(Math.random() * active.length)];
    a.dir = b.x >= a.x ? 1 : -1;
    b.dir = -a.dir;
    const until = ts + 720;
    for (const character of [a, b]) {
      character.meetupUntil = until;
      character.action = 'jump';
      character.actionStartedAt = ts;
      character.actionUntil = until;
      character.jumpStart = ts;
      character.jumpDuration = 540;
      character.landed = false;
    }
    spawnHearts(a, b);
  }

  function applyPhaseActions(ts) {
    if (!bubble) return;
    const speaker = bubble.speakers[bubble.phase];
    const listener = bubble.pair[0] === speaker ? bubble.pair[1] : bubble.pair[0];
    startTalk(speaker, ts, bubble.phaseDuration);
    if (listener && listener !== speaker && Math.random() < 0.35) {
      startAction(listener, ts, 'emote');
    }
  }

  function startExchange(ts) {
    const active = characters.filter((c) => c.enabled && !c.dragging && !c.falling);
    if (!active.length) return;
    const dialogues = topicDialogues;
    let index = Math.floor(Math.random() * dialogues.length);
    if (dialogues.length > 1 && index === lastDialogueIndex) {
      index = (index + 1) % dialogues.length;
    }
    lastDialogueIndex = index;
    const lines = dialogues[index].slice();
    const first = active[Math.floor(Math.random() * active.length)];
    let second = first;
    if (active.length > 1) {
      second = active[Math.floor(Math.random() * active.length)];
      while (second === first) {
        second = active[Math.floor(Math.random() * active.length)];
      }
    }
    const speakers = lines.map((line, lineIndex) => (lineIndex % 2 === 0 ? first : second));
    const duration = BUBBLE_MIN + Math.random() * (BUBBLE_MAX - BUBBLE_MIN);
    bubble = {
      lines,
      speakers,
      pair: [first, second],
      phase: 0,
      phaseDuration: duration / lines.length,
      start: ts,
      hideAt: ts + duration,
      width: 0,
    };
    exchangeCount += 1;
    api.exchanges = exchangeCount;
    scheduleExchange(ts);
    applyPhaseActions(ts);
    renderBubble();
    if (exchangeCount % 3 === 0) runMeetup(ts);
  }

  function updateBubble(ts) {
    if (!bubble) {
      if (ts >= nextExchangeAt) startExchange(ts);
      return;
    }
    if (ts >= bubble.hideAt) {
      const speaker = bubble.speakers[bubble.phase];
      hideBubble();
      if (speaker && speaker.action === 'talk') {
        speaker.action = 'walk';
        speaker.nextActionAt = ts + 1400 + Math.random() * 1800;
      }
      if (ts >= nextExchangeAt) nextExchangeAt = ts + 1000;
      return;
    }
    const phase = Math.min(
      bubble.lines.length - 1,
      Math.floor((ts - bubble.start) / bubble.phaseDuration)
    );
    if (phase !== bubble.phase) {
      bubble.phase = phase;
      renderBubble();
      applyPhaseActions(ts);
    }
    positionBubble(bubble.speakers[bubble.phase]);
  }

  function updateCharacter(character, ts, dt, reduced, width, size) {
    if (!character.enabled) return;

    if (reduced) {
      character.walkFrame = 0;
      if (character.falling) {
        character.falling = false;
        character.offsetY = 0;
        character.action = 'walk';
      }
      if (!character.dragging) character.offsetY = 0;
      character.rotation = 0;
      character.squashX = 1;
      character.squashY = 1;
      character.canvas.style.left = character.x.toFixed(1) + 'px';
      character.canvas.style.transform = character.offsetY > 0.05
        ? 'translateY(' + (-character.offsetY).toFixed(1) + 'px)'
        : '';
      syncHit(character);
      return;
    }

    if (character.dragging) {
      character.rotation = 0;
      character.squashY = 1.06;
      character.squashX = 0.94;
      character.canvas.style.left = character.x.toFixed(1) + 'px';
      character.canvas.style.transform =
        'translateY(' + (-character.offsetY).toFixed(1) + 'px) scale(1.08)';
      syncHit(character);
      return;
    }

    if (character.falling) {
      character.fallVy += 1100 * dt;
      character.offsetY -= character.fallVy * dt;
      character.squashY = 1.08;
      character.squashX = 0.93;
      if (character.offsetY <= 0) {
        character.offsetY = 0;
        character.falling = false;
        character.action = 'walk';
        character.squashUntil = ts + 150;
        character.nextActionAt = ts + 1400 + Math.random() * 1800;
        spawnLand(character);
      }
      character.canvas.style.left = character.x.toFixed(1) + 'px';
      character.canvas.style.transform = character.offsetY > 0.05
        ? 'translateY(' + (-character.offsetY).toFixed(1) + 'px)'
        : '';
      syncHit(character);
      return;
    }

    if (character.nextBlink === 0) {
      character.nextBlink = ts + 2000 + Math.random() * 4000;
    }
    if (!character.blinkUntil && ts >= character.nextBlink) {
      character.blinkUntil = ts + 150;
      character.nextBlink = ts + 2500 + Math.random() * 4500;
    }
    if (character.blinkUntil && ts >= character.blinkUntil) {
      character.blinkUntil = 0;
    }

    if (character.action === 'walk') {
      if (ts >= character.nextActionAt) startAction(character, ts, null);
    } else if (ts >= character.actionUntil) {
      endAction(character, ts);
    }

    const maxX = Math.max(EDGE, width - size - EDGE);
    let speed = 0;
    if (character.action === 'walk') speed = character.speed;
    else if (character.action === 'dash') speed = character.speed * 3.4;
    else if (character.action === 'jump' || character.action === 'flip') speed = character.speed * 0.7;
    if (speed > 0) {
      character.x += character.dir * speed * dt;
      if (character.x <= EDGE) {
        character.x = EDGE;
        character.dir = 1;
      } else if (character.x >= maxX) {
        character.x = maxX;
        character.dir = -1;
      }
      character.walkTimer += dt;
      const frameTime = character.action === 'dash' ? 0.09 : 0.2;
      if (character.walkTimer >= frameTime) {
        character.walkTimer = 0;
        character.walkFrame = character.walkFrame ? 0 : 1;
      }
    }

    character.offsetY = 0;
    character.rotation = 0;
    if (character.action === 'jump' || character.action === 'flip') {
      const p = clamp((ts - character.jumpStart) / character.jumpDuration, 0, 1);
      character.offsetY = JUMP_HEIGHT * 4 * p * (1 - p);
      if (character.action === 'flip') {
        character.rotation = Math.PI * 2 * easeInOut(p);
      }
      if (p >= 1 && !character.landed) {
        character.landed = true;
        character.squashUntil = ts + 150;
        spawnLand(character);
      }
    } else if (character.action === 'emote') {
      const span = Math.max(1, character.actionUntil - character.actionStartedAt);
      const p = clamp((ts - character.actionStartedAt) / span, 0, 1);
      character.offsetY = 2 * Math.abs(Math.sin(p * Math.PI * 2));
    }

    if (character.squashUntil > ts) {
      const k = (character.squashUntil - ts) / 150;
      character.squashY = 1 - 0.18 * k;
      character.squashX = 1 + 0.18 * k;
    } else if ((character.action === 'jump' || character.action === 'flip') && character.offsetY > 1) {
      const stretch = Math.min(0.1, character.offsetY / 160);
      character.squashY = 1 + stretch;
      character.squashX = 1 - stretch * 0.6;
    } else {
      character.squashY = 1;
      character.squashX = 1;
    }

    character.canvas.style.left = character.x.toFixed(1) + 'px';
    character.canvas.style.transform = character.offsetY > 0.05
      ? 'translateY(' + (-character.offsetY).toFixed(1) + 'px)'
      : '';
    syncHit(character);
  }

  function syncApi() {
    for (const character of characters) {
      api.actions[character.id] = character.action;
    }
    api.particles = particles.length;
  }

  function update(ts, dt) {
    const reduced = mqReduced.matches;
    const width = window.innerWidth;
    const size = canvasSize();
    for (const character of characters) {
      updateCharacter(character, ts, dt, reduced, width, size);
    }
    updateBubble(ts);
    if (!reduced) updateParticles(dt);
    for (const character of characters) {
      drawCharacter(character, ts);
    }
    drawParticleLayer();
    syncApi();
  }

  let rafId = 0;
  let lastTs = 0;
  let started = false;

  function tick(ts) {
    if (document.hidden) {
      rafId = 0;
      return;
    }
    const dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;
    update(ts, dt);
    rafId = window.requestAnimationFrame(tick);
  }

  function start() {
    if (started) return;
    started = true;
    lastTs = performance.now();
    for (const character of characters) {
      character.nextActionAt = lastTs + 1500 + Math.random() * 2500;
    }
    scheduleExchange(lastTs);
    rafId = window.requestAnimationFrame(tick);
  }

  function stop() {
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function endDrag(character, ts) {
    character.dragging = false;
    character.dragPointerId = null;
    if (character.hit) character.hit.classList.remove('is-dragging');
    character.squashX = 1;
    character.squashY = 1;
    if (character.offsetY > 2 && !mqReduced.matches) {
      character.falling = true;
      character.fallVy = 0;
      character.action = 'fall';
    } else {
      character.offsetY = 0;
      character.action = 'walk';
      character.squashUntil = ts + 150;
      character.nextActionAt = ts + 1400 + Math.random() * 1800;
      spawnLand(character);
    }
    character.lastKey = '';
  }

  for (const character of characters) {
    if (!character.hit) continue;
    character.hit.addEventListener('pointerdown', (event) => {
      if (!character.enabled || character.dragging) return;
      if (characters.some((c) => c !== character && c.dragging)) return;
      event.preventDefault();
      const ts = performance.now();
      character.dragging = true;
      character.falling = false;
      character.action = 'drag';
      character.dragPointerId = event.pointerId;
      character.dragGrabDX = event.clientX - character.x;
      character.dragStartY = event.clientY;
      character.dragStartLift = Math.max(character.offsetY, DRAG_LIFT);
      character.offsetY = character.dragStartLift;
      character.dragLastX = event.clientX;
      character.meetupUntil = 0;
      character.squashUntil = 0;
      character.hit.classList.add('is-dragging');
      if (bubble && bubble.speakers.indexOf(character) !== -1) {
        hideBubble();
        scheduleExchange(ts);
      }
      try {
        character.hit.setPointerCapture(event.pointerId);
      } catch {
        // 캡처 실패 시에도 move/up 리스너는 동작한다
      }
      character.lastKey = '';
      syncHit(character);
    });
    character.hit.addEventListener('pointermove', (event) => {
      if (!character.dragging || event.pointerId !== character.dragPointerId) return;
      event.preventDefault();
      const size = canvasSize();
      const maxX = Math.max(EDGE, window.innerWidth - size - EDGE);
      character.x = clamp(event.clientX - character.dragGrabDX, EDGE, maxX);
      const dx = event.clientX - character.dragLastX;
      if (dx > 2) character.dir = 1;
      else if (dx < -2) character.dir = -1;
      if (Math.abs(dx) > 2) character.dragLastX = event.clientX;
      const maxLift = Math.max(DRAG_LIFT, window.innerHeight * 0.45);
      character.offsetY = clamp(
        character.dragStartLift + (character.dragStartY - event.clientY),
        DRAG_LIFT,
        maxLift
      );
      character.canvas.style.left = character.x.toFixed(1) + 'px';
      character.canvas.style.transform =
        'translateY(' + (-character.offsetY).toFixed(1) + 'px)' +
        (mqReduced.matches ? '' : ' scale(1.08)');
      syncHit(character);
    });
    const release = (event) => {
      if (!character.dragging || event.pointerId !== character.dragPointerId) return;
      event.preventDefault();
      endDrag(character, performance.now());
    };
    character.hit.addEventListener('pointerup', release);
    character.hit.addEventListener('pointercancel', release);
  }

  scaleButton.addEventListener('click', () => {
    const next = SCALES[(SCALES.indexOf(pixelScale) + 1) % SCALES.length];
    setScale(next);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop();
    } else if (started) {
      lastTs = performance.now();
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    }
  });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      syncMobile();
      positionAll();
      resizeParticles();
      for (const character of characters) {
        character.canvas.style.top = charTop() + 'px';
      }
      if (bubble) {
        bubble.width = bubbleEl.offsetWidth || 0;
        positionBubble(bubble.speakers[bubble.phase]);
      }
    }, 120);
  });

  const themeObserver = new MutationObserver(() => {
    resolveColors();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-tone', 'class'],
  });

  if (mqDark.addEventListener) {
    mqDark.addEventListener('change', resolveColors);
  }
  if (mqReduced.addEventListener) {
    mqReduced.addEventListener('change', () => {
      for (const character of characters) character.lastKey = '';
    });
  }

  resolveColors();
  syncMobile();
  applyScale();
  resizeParticles();
  positionAll();
  for (const character of characters) {
    drawCharacter(character, performance.now());
  }
  drawParticleLayer();

  window.setTimeout(start, 1000);
})();
