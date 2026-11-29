# Kilo Cloud 연동 가이드

https://app.kilo.ai/cloud 에 만든 콘텐츠를 이 저장소의 문서 뷰어와 연동하여 조정하고 사용하는 방법을 정리한 가이드입니다.

---

## 1. 개요

| 항목 | 내용 |
|------|------|
| 클라우드 URL | https://app.kilo.ai/cloud |
| 연동 대상 | OpenRouter 학습 문서 뷰어 (`/index.html`) |
| 문서 루트 | `kilo-cloud` |
| 뷰어 경로 | `/index.html` → 사이드바 `kilo-cloud` 선택 |
| API | `/api/documents?root=kilo-cloud`, `/api/view?root=kilo-cloud&file=<파일>` |

이 저장소는 정적 문서 뷰어로, `public/docs/<root>/` 폴더의 마크다운 파일을 읽어 브라우저에서 표시합니다. Kilo Cloud에 만든 문서를 이 뷰어에서 보려면 해당 문서를 `public/docs/kilo-cloud/` 아래에 두고 인덱스 JSON(`api-documents-kilo-cloud-.json`)을 갱신하면 됩니다.

---

## 2. Kilo Cloud 조정 방법 (클라우드 측)

Kilo Cloud(https://app.kilo.ai/cloud)는 Next.js 기반 웹 애플리케이션입니다. 로그인 후 대시보드에서 다음 항목을 조정할 수 있습니다.

### 2.1 대시보드 진입
1. https://app.kilo.ai/cloud 접속
2. 로그인 (계정 없으면 회원가입)
3. 대시보드 메인 화면에서 프로젝트/에이전트 목록 확인

### 2.2 조정 가능한 항목
| 항목 | 설명 | 조정 위치 |
|------|------|-----------|
| 프로젝트 이름/설명 | 클라우드 프로젝트 식별자 | 대시보드 > 프로젝트 설정 |
| 에이전트 모델 | 사용 LLM 모델 선택 | 에이전트 설정 > 모델 |
| 시스템 프롬프트 | 에이전트 행동 지침 | 에이전트 설정 > 프롬프트 |
| 도구 연결 | 외부 API, MCP 서버 연동 | 에이전트 설정 > 도구 |
| 저장소 연동 | GitHub/코드 저장소 연결 | 연동 > Git 연동 |
| 배포 설정 | 프로덕션 배포 옵션 | 배포 > 설정 |

### 2.3 문서/콘텐츠 내보내기
이 저장소와 연동하려면 Kilo Cloud에서 만든 문서를 마크다운(.md) 형식으로 내보내야 합니다.

1. 대시보드 > 문서/지식 베이스 메뉴 이동
2. 내보내기할 문서 선택
3. `마크다운 다운로드` 또는 `내보내기` 클릭
4. 다운로드된 .md 파일을 `public/docs/kilo-cloud/`에 저장

---

## 3. 사용 방법 (문서 뷰어 측)

### 3.1 뷰어 접속
- 로컬: `http://localhost:3000/index.html`
- 배포: https://openrouter-ten-sooty.vercel.app/index.html

### 3.2 kilo-cloud 루트 선택
1. 뷰어 왼쪽 사이드바에서 `kilo-cloud` 버튼 클릭
2. 문서 목록이 로드되면 원하는 문서 클릭
3. 뷰어 패널에서 문서 내용 확인

### 3.3 주요 기능
| 기능 | 설명 |
|------|------|
| 그리드/목록 뷰 | 툴바에서 보기 모드 전환 |
| 정렬 | 이름/수정일/크기 순 정렬 |
| 검색 | 상단 검색 입력으로 문서 검색 |
| 즐겨찾기 | 문서 카드의 ☆ 버튼으로 즐겨찾기 |
| 테마 전환 | 🌙 버튼으로 다크/라이트 모드 |
| 복사 | 뷰어의 복사 버튼으로 내용 클립보드 복사 |
| 단축키 | `?` 단축키 도움말, `/` 검색, `Esc` 닫기 |

---

## 4. 이 저장소와 연동 방법

### 4.1 문서 추가 절차

Kilo Cloud에서 만든 문서를 이 저장소 뷰어에 연동하려면 다음 순서로 진행합니다.

#### 단계 1: 문서 내보내기
Kilo Cloud 대시보드에서 문서를 마크다운(.md)로 다운로드합니다.

#### 단계 2: 로컬 저장소에 저장
```powershell
# kilo-cloud 문서 폴더 생성 (최초 1회)
New-Item -ItemType Directory -Path "public/docs/kilo-cloud" -Force

# 다운로드한 문서 복사
Copy-Item -LiteralPath "다운로드\문서이름.md" -Destination "public/docs/kilo-cloud\문서이름.md"
```

#### 단계 3: 인덱스 JSON 갱신
`public/api-documents-kilo-cloud-.json` 파일을 생성/갱신하여 뷰어가 문서 목록을 인식하도록 합니다.

예시:
```json
[
    {
        "name": "01_클라우드_개요.md",
        "type": "file",
        "path": "01_클라우드_개요.md",
        "root": "kilo-cloud",
        "size": 2048,
        "modifiedAt": "2026-11-29T00:00:00.000Z",
        "extension": ".md"
    }
]
```

#### 단계 4: 뷰어에서 확인
1. `http://localhost:3000/index.html` 접속
2. 사이드바에서 `kilo-cloud` 선택
3. 추가된 문서 목록과 내용 확인

### 4.2 API 엔드포인트

| 엔드포인트 | 설명 | 예시 |
|------------|------|------|
| `GET /api/documents?root=kilo-cloud` | kilo-cloud 문서 목록 조회 | `/api/documents?root=kilo-cloud` |
| `GET /api/documents?root=kilo-cloud&dir=<폴더>` | 특정 폴더 문서 조회 | `/api/documents?root=kilo-cloud&dir=프로젝트A` |
| `GET /api/view?root=kilo-cloud&file=<파일>` | 개별 문서 내용 조회 | `/api/view?root=kilo-cloud&file=01_개요.md` |

### 4.3 자동화 스크립트 (선택)

Kilo Cloud에서 정기적으로 문서를 동기화하려면 아래 형태의 스크립트를 사용합니다.

```powershell
# sync-kilo-cloud.ps1 (예시)
$cloudExportPath = "C:\Users\rock8\Downloads\kilo-export"
$targetPath = "C:\work\openrouter\public\docs\kilo-cloud"

Get-ChildItem -LiteralPath $cloudExportPath -Filter *.md | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $targetPath -Force
}

# 인덱스 JSON 재생성은 수동 또는 별도 스크립트로 처리
```

---

## 5. 병렬 팀 워크 (팀 협업 워크플로우)

여러 팀원이 Kilo Cloud와 이 저장소를 함께 사용할 때 권장되는 워크플로우입니다.

### 5.1 역할 분담
| 역할 | 책임 | 도구 |
|------|------|------|
| 콘텐츠 작성자 | Kilo Cloud에서 문서 작성/수정 | https://app.kilo.ai/cloud |
| 연동 관리자 | 문서를 이 저장소에 추가 및 인덱스 갱신 | `public/docs/kilo-cloud/`, `api-documents-kilo-cloud-.json` |
| 뷰어 운영자 | 문서 뷰어 배포 및 운영 | Vercel, `vercel.json` |
| 검토자 | 뷰어에서 문서 내용 검토 및 피드백 | `/index.html` |

### 5.2 협업 플로우
```
1. 작성자: Kilo Cloud에서 문서 작성 → 내보내기(.md)
   ↓
2. 연동 관리자: 로컬 저장소에 .md 추가 → api-documents-kilo-cloud-.json 갱신
   ↓
3. 연동 관리자: Git 커밋 및 푸시
   ↓
4. 뷰어 운영자: Vercel 자동 배포 (Git 연동 시)
   ↓
5. 검토자: https://openrouter-ten-sooty.vercel.app/index.html 에서 검토
   ↓
6. 피드백 → 1번 단계로 반복
```

### 5.3 Git 브랜치 전략
| 브랜치 | 용도 |
|--------|------|
| `main` | 프로덕션 배포 브랜치 (안정화된 문서만) |
| `dev` | 개발/연동 테스트 브랜치 |
| `feature/kilo-cloud-<이름>` | 특정 문서 추가 작업용 |

### 5.4 충돌 방지 규칙
- `public/docs/kilo-cloud/` 내 파일은 작성자별로 접두사 사용 권장 (예: `홍길동_01_개요.md`)
- 인덱스 JSON(`api-documents-kilo-cloud-.json`) 동시 수정 시 마지막 푸시 우선
- 대용량 이진 파일(이미지 등)은 `public/docs/kilo-cloud/assets/` 하위에 저장

---

## 6. 배포 (Vercel)

이 저장소는 이미 Vercel에 배포되어 있습니다.

- 배포 URL: https://openrouter-ten-sooty.vercel.app/
- 문서 뷰어: https://openrouter-ten-sooty.vercel.app/index.html
- kilo-cloud 뷰어: https://openrouter-ten-sooty.vercel.app/index.html (사이드바에서 kilo-cloud 선택)

재배포가 필요하면:
```powershell
vercel --prod
```

자세한 배포 가이드는 `./doc/02_vercel_deploy_guide.md`를 참조하세요.

---

## 7. 문제 해결

| 증상 | 원인 | 해결 |
|------|------|------|
| kilo-cloud 사이드바 버튼 없음 | `index.html`에 nav 버튼 미등록 | `public/index.html`에 `<button data-root="kilo-cloud">` 추가 |
| 문서 목록이 비어 있음 | `api-documents-kilo-cloud-.json` 누락 또는 잘못된 형식 | JSON 파일 생성 및 경로 확인 |
| 문서 클릭 시 404 | `public/docs/kilo-cloud/<파일>` 누락 | 파일 존재 확인 및 경로 대소문자 확인 |
| 클라우드 접속 불가 | 인증 필요 또는 서버 점검 | https://app.kilo.ai/cloud 로그인 상태 확인 |

---

## 8. 관련 문서

- [개발 가이드 목차](./index.md)
- [Vercel 배포 가이드](./02_vercel_deploy_guide.md)
- [기본 사용 가이드](./01_기본_사용_가이드.md)
- [API 문서](../web_server/API_DOCS.md)

---

> **참고**: https://app.kilo.ai/cloud는 로그인이 필요한 대시보드입니다. 구체적인 UI 요소(버튼 이름, 메뉴 경로)는 클라우드 측 업데이트에 따라 변경될 수 있으며, 이 가이드는 일반적인 연동 패턴을 기준으로 작성되었습니다.
