# Craft Anything 실습: DCInside 갤러리 목록 클론

Craft Anything(주소만 넣으면 사이트를 다시 만드는 4단계 워크플로)을 이 저장소에서 실제로 돌린 기록입니다.
대상: <https://gall.dcinside.com/board/lists/?id=internet_site> (인터넷-사이트 갤러리, 2026-12-09 캡처)

## 4단계 매핑

| 단계 | 원본 영상에서의 의미 | 이 실습에서의 구현 |
|------|----------------------|--------------------|
| 1. 분석 | 데스크톱·태블릿·휴대폰 스크린샷, 색·글꼴·간격 추출 | `original/snapshot.html` + 원본 CSS 4종 다운로드 → `spec/design-tokens.json`(88개 토큰) + `spec/spec.md`(구간 인벤토리·DOM 개요·컴포넌트 명세) |
| 2. 제작 | 분석을 보고 새 프로젝트를 계획·코딩 | `site/`에 오프라인 정적 클론 (index.html 571줄, style.css 약 2000줄, app.js) |
| 3. 자기검증 | 결과물을 원본 옆에 놓고 유사도 점수 매기고 차이 추적 | `verify/compare.js` - 구간 커버리지 30 + 구조 일치 30 + 디자인 토큰 40 = 100점 |
| 4. 수정 루프 | 똑같아질 때까지 반복 수정 | 1차 90.8점 → 차이 7건 수정 → **2차 100.0점** |

## 구조

```
craft-anything-dcinside/
├── original/            원본 캡처 (snapshot.html + css/)
├── spec/                분석 산출물 (design-tokens.json, spec.md)
├── site/                클론 사이트 (index.html, css/style.css, js/app.js)
├── verify/              비교 스크립트 (compare.js) + 보고서 (report.md) + 픽스처/미리보기
├── scripts/             데이터 파이프라인 (fetch-documents.js, build-rows.js)
└── data/                Supabase 문서 스냅샷 (documents.json)
```

## 실행 방법

```powershell
# 클론 사이트 로컬 서빙 (정적 사이트라 아무 정적 서버나 가능)
node -e "const h=require('http'),f=require('fs'),p=require('path');const root='practice/craft-anything-dcinside/site';h.createServer((q,s)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';f.readFile(p.join(root,u),(e,d)=>{if(e){s.statusCode=404;s.end('404');return}s.end(d)})}).listen(8099)"
# http://localhost:8099/ 접속

# 유사도 검증 (85점 이상이면 exit 0, --json으로 전체 항목 출력)
node practice/craft-anything-dcinside/verify/compare.js

# Supabase documents 스냅샷 갱신 (루트 .env 필요, 200건)
node practice/craft-anything-dcinside/scripts/fetch-documents.js
```

`site/index.html`은 `file://`로 직접 열어도 동작한다(외부 리소스 0개).

## 데이터 파이프라인

`scripts/fetch-documents.js`는 루트 `.env`를 직접 파싱해 Supabase REST(`/rest/v1/documents`)에서 문서 목록을 받아 `data/documents.json`을 만든다. 저장 항목은 메타데이터(root, path, title, tags, updatedAt, size)와 본문 정리 후 120자 발췌뿐이며 전체 본문과 비밀 키는 저장·출력하지 않는다. 스크립트가 출력 파일에 키 값이 없는지 스스로 검사한다.

## 콘텐츠 교체: Supabase documents

원본 사이트의 글 대신 이 저장소의 실제 데이터(Supabase `documents`, 200건)로 목록을 채운다. `scripts/build-rows.js`가 `site/index.html`의 마커 구간(`DOCS_*`)만 재생성하며, 두 번 실행해도 결과가 동일하다(멱등).

- 교체 범위: 메인 목록 50행, 개념글 리스트(10건)·이미지 캡션, 공지·설문 행, 우측 박스 3개(실시간 베스트·디시미디어·개념글)
- 매핑: 말머리=`root`(doc/study/open_router), 제목=`title`, 댓글 수=`tags.length`, 글쓴이=`root`, 작성일=`updatedAt`(YY/MM/DD), 조회·추천=경로 해시 기반 결정값
- 재생성: `node practice/craft-anything-dcinside/scripts/build-rows.js` (데이터 갱신 후 실행)

## 검증 결과 (2026-12-09)

| 항목 | 점수 |
|------|------|
| 구간 커버리지 (CLONE 11구간) | 30 / 30 |
| 구조 일치 (행·컬럼·탭·페이징·GNB·사이드바) | 30 / 30 |
| 디자인 토큰 일치 | 40 / 40 (88/88) |
| **합계** | **100 / 100 (PASS)** |

추가 확인: 전 HTML 클래스가 CSS에 정의됨(168개), 태그 균형, `node --check app.js`, http 참조 0건, headless Edge 렌더(라이트/다크) 콘솔 에러 없음, 로컬 서버 HTTP 200/200/200/404.

### ego-lite 실제 브라우저 검증 (v2.2.1, 2라운드)

| 라운드 | 확인 | 결과 |
|--------|------|------|
| 1 | `http://localhost:8099/` 렌더, 50행 모두 Supabase 문서, 다크 토글 on/off, 페이징 1→2, 탭 전환, 스크린샷 | 통과. 단 **우측 사이드바·공지 행에 원본 사이트 글 잔재 발견** → 생성기 확장 수정 |
| 2 | 잔재 문자열 10종 검사, 개념글 10건, 공지 `[200]`·26/12/09·조회 200, 우측 박스 5/3/6건, 다크 모드 스크린샷 | 통과. 잔재 0건 |

ego-lite 스크린샷: `%TEMP%\kilo\ego-dcinside-20261209\` (light.png, dark.png, light-2.png, dark-2.png)

## 배운 점

- 자기검증 루프(점수 → 차이 목록 → 수정)가 클론 품질을 결정한다. 1차 결과물도 통과 기준(85)은 넘었지만, 행 수 53→15, GNB 14→8 같은 구조 차이가 점수로 드러나서 수정 우선순위가 명확했다.
- 브라우저 스크린샷 도구가 없는 환경에서는 "파싱한 DOM 구조 + 디자인 토큰" 비교로 픽셀 비교를 대체할 수 있다.
- 원본 CSS를 직접 확보하는 것이 추측보다 정확하다. 다크모드처럼 런타임에 주입되는 스타일은 캡처에 없을 수 있어 한계로 기록해야 한다.
- 학습 목적 클론이므로 DCInside 로고·이미지·실사용자 콘텐츠는 재사용하지 않았고, 배포·서비스 위장도 하지 않는다.
- 정적 비교 점수(compare.js 100점)만으로는 부족했다. 원본 텍스트가 사이드바에 남아 있는 문제는 ego-lite로 실제 화면을 열어서야 발견됐다. 점수는 구조·토큰만 보므로 내용 잔재는 별도 검사가 필요하다.
