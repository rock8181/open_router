# 영상 9 심층 분석: 그림 한 장이 3D 영화로 — Three.js 시네마틱 스킬

> 2026-12-08 심층 분석 + 실제 사례 구현 완료. 원문 스크립트: `youtube-transcript/ai/3d-threejs-ai-64-ai-claudecode/transcript.md`

## 1. 영상 정보

| 항목 | 내용 |
|------|------|
| URL | https://youtube.com/shorts/eqEEx57zouU |
| 채널 | 찐AI |
| 주제 | 그림 한 장을 three.js 시네마틱 3D 장면으로 바꾸는 AI 스킬 (Three.js Cinematic Skill for Agents) |
| 핵심 | 영상 AI 없이 전부 three.js 코드로 브라우저에서 실시간 렌더링. 감독과 여러 번 고친 조명·카메라 값을 스킬에 담아 공개 |

## 2. 영상 핵심 내용

| 항목 | 내용 |
|------|------|
| 스킬 제작자 | Michael Heina (Three.js Cinematic Skill for Agents, MIT 라이선스, 무료 공개) |
| 사용 방법 | Claude Code·Codex·Cursor 같은 에이전트에 그림 한 장을 주면 그 장면을 시네마틱 3D(three.js)로 재구성 |
| 예제 예고편 | 'Last Autumn on Earth' — 64초, 12컷 |
| 기술 스택 | three.js r187 + GLSL, 약 4,500줄 |
| 차별점 | 일반적인 AI 3D가 게임 화면처럼 밋밋한 반면, 구름 사이 빛줄기·저녁 햇살·녹슨 금속·카메라 움직임을 감독과 반복 수정하며 맞춘 값이 스킬에 내장 |
| 편집 | 음악 박자에 맞춘 컷 편집, 프레임 단위 4K 렌더 |
| 검증 루프 | AI가 단계마다 화면을 캡처해 참고 그림과 비교하며 스스로 수정 |
| 제작 모델 | Claude Fable 5.2, Claude Opus 5.5 (영상 설명 기준) |

### 관련 링크
- GitHub: https://github.com/michaelheina/threejs-cinematic-skill-for-agents
- 라이브 데모: https://www.michaelheina.com/lab/last-autumn-on-earth/
- 예고편: https://www.michaelheina.com/lab/last-autumn-on-earth/last-autumn-on-earth-1080p.mp4

## 3. 배운 핵심 원칙

| 원칙 | 의미 | 근거 |
|------|------|------|
| 참조 이미지 기반 자기 교정 | AI가 결과 화면을 캡처해 원본 그림과 비교하며 반복 수정 | 영상 0:32~0:40 |
| "느낌"을 숫자로 | 빛줄기·햇살 각도·금속 거칠기 같은 감독의 값을 조정 가능한 파라미터로 | 영상 0:20~0:27 |
| 코드만으로 완결 | 이미지·영상 에셋 없이 절차적 지오메트리·셰이더로 장면 구성 | 영상 0:00~0:09 |
| 컷과 음악의 동기화 | 트레일러처럼 컷 전환과 음악 박자를 맞춤 | 영상 0:27~0:29 |
| 스킬로 패키징 | 노하우를 재사용 가능한 한 파일 스킬로 공유 | 영상 0:09~0:13 |

## 4. 실제 실행 기록 (본 프로젝트)

**결과물**: `practice/threejs-cinematic/` — three.js r187 기반 시네마틱 장면 3편 (외부 이미지·영상 에셋 0개)

| 영상의 내용 | 내 구현 |
|-------------|---------|
| 코드만으로 3D 장면 | three.js 프리미티브 지오메트리와 절차적 파티클로만 구성 |
| 시네마틱 카메라 | 여러 컷(샷)을 하드 컷으로 전환하며 컷마다 카메라 돌리/이동 |
| 분위기 조명 | 안개(FogExp2), 톤매핑(ACES), 방향광·반구광·스포트라이트 조합 |
| 자기 교정 루프 | 참조 그림 대신 장면별 의도(가을 숲·폭풍 등대·우주 정거장)에 맞춰 파라미터 조정 |
| 음악 동기화 | 컷 길이를 일정하게 두어 리듬감 있는 편집 구조 재현 |

### 실행 방법
```bash
# 웹 서버 기동 (포트 3000)
node web_server/src/server.js
# 브라우저에서 아래 3편 열기
# http://localhost:3000/practice/threejs-cinematic/01-autumn-forest.html
# http://localhost:3000/practice/threejs-cinematic/02-storm-lighthouse.html
# http://localhost:3000/practice/threejs-cinematic/03-space-station.html
```

## 5. 이 영상에서 따올 다음 단계
- [ ] 참조 이미지를 주고 AI가 렌더 캡처를 비교하며 스스로 보정하는 루프 만들어 보기
- [ ] GLSL 셰이더로 빛줄기(god rays) 후처리 직접 구현
- [ ] 컷 리스트와 음악 박자를 데이터로 관리하는 미니 편집기 만들기

## 6. 스터디 질문
1. AI가 만든 3D가 "게임 화면"과 "시네마틱"으로 갈리는 차이는 조명·카메라·재질 중 어디에서 오는가?
2. 참조 이미지와의 비교를 자동화하려면 렌더 캡처를 어떤 지표로 평가해야 하는가?
3. three.js r187에서 물리 기반 조명 단위가 바뀐 뒤 스포트라이트 강도는 어떻게 튜닝하는가?
