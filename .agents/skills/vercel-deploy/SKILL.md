---
name: vercel-deploy
description: 전역 Vercel 웹 배포 스킬. Vercel CLI 설치/로그인, vercel.json 설정, 정적 사이트 및 서버리스 함수 배포, 환경변수, 도메인 관리, 문제 해결까지 포함. allowed-tools: Bash(vercel:*)
---

# vercel-deploy — 전역 Vercel 웹 배포 스킬

Vercel CLI를 사용해 웹 사이트를 Vercel에 배포하는 전용 스킬입니다. 설치/인증 → 설정 → 배포 → 검증 전 과정을 다룹니다.

## 1. CLI 설치 및 인증 (한 번만)

```powershell
# 1-1. Vercel CLI 설치 (전역)
npm install --global vercel@latest
vercel --version

# 1-2. 로그인 (브라우저 열림)
vercel login

# 1-3. 인증 확인
vercel whoami
# 예: rock8181-7841
```

Windows에서 `EPERM: operation not permitted, symlink` 에러가 발생하면 관리자 권한 PowerShell 또는 개발자 모드(심볼릭 링크 허용)를 사용하세요.

## 2. 프로젝트 링크 (배포 전, 한 번만)

프로젝트 루트에서 실행:

```powershell
vercel link
# 프로젝트 이름, 조직, 설정 확인 후 .vercel/ 프로젝션.json 생성
```

이미 링크된 프로젝트는 `.vercel/project.json`이 존재하며, `vercel deploy`만으로 배포 가능합니다.

## 3. vercel.json 설정 (정적 사이트 예시)

프로젝트 루트에 `vercel.json` 배치:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "version": 2,
  "builds": [
    { "src": "public/**", "use": "@vercel/static" }
  ],
  "routes": [
    { "src": "/", "dest": "/public/hero.html" },
    { "src": "/public/(.*)", "continue": true },
    { "src": "/(.*)", "status": 404 }
  ],
  "headers": [
    { "source": "/public/hero.html", "headers": [
      { "key": "X-Content-Type-Options", "value": "nosniff" },
      { "key": "X-Frame-Options", "value": "DENY" },
      { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }
    ]}
  ],
  "trailingSlash": false
}
```

정적 파일은 `public/` 디렉터리에 배치합니다. HTML/CSS/JS는 `@vercel/static` 빌드로 처리됩니다.

## 4. 배포

### 4-1. 프리뷰 배포 (테스트용)
```powershell
vercel deploy
# 임시 URL 반환 (예: https://openrouter-xxx.vercel.app)
```

### 4-2. 프로덕션 배포 (운영용)
```powershell
vercel deploy --prod
# production URL 반환 (예: https://openrouter-ten-sooty.vercel.app)
```

### 4-3. 배포 확인
```powershell
vercel whoami
vercel ls
vercel inspect <deployment-url>
vercel curl https://<your-url>
```

## 5. 환경변수

```powershell
# 추가
vercel env add <NAME>
# 목록
vercel env ls
# 제거
vercel env rm <NAME>
```

빌드 시점에 주입하려면 `.env.vercel` 또는 Vercel 대시보드에서 설정하세요.

## 6. 도메인 관리

```powershell
# 도메인 검색
vercel domains search <쿼리>
# 도메인 연결
vercel domains add <도메인>
# 인증서 자동 발급 (Vercel이 처리)
```

## 7. 문제 해결

| 증상 | 원인 | 해결 |
|------|------|------|
| `EPERM: symlink` | Windows 심볼릭 링크 권한 없음 | 관리자 권한 PowerShell 또는 개발자 모드 활성화 |
| `Not authenticated` | 로그인 안 됨 | `vercel login` 실행 |
| 루트 경로에서 index.md 서빙 | 정적 파일 경로 미지정 | `vercel.json`의 `routes`로 명시적 경로 매핑 |
| 308 리다이렉트 | `cleanUrls: true` + `.html` 확장자 | `cleanUrls` 제거 또는 확장자 없는 경로 사용 |
| Deployment Protection | 인증 필요 | `vercel curl <URL>` 또는 `--prod`로 인증 후 배포 |

## 8. 스킬 사용 예시 (자연어 트리거)

- "이 프로젝트를 Vercel에 배포해줘"
- "vercel.json 만들어주고 prod로 배포해줘"
- "Vercel 환경변수 추가해줘"
- "배포된 URL 접속 테스트해줘"

## 9. 설치 위치

- 전역: `C:\Users\rock8\.config\kilo\.agents\skills\vercel-deploy\SKILL.md`
- 프로젝트: `C:\work\openrouter\.agents\skills\vercel-deploy\SKILL.md`

## 참고

- Vercel get-started: https://vercel.com/get-started.md
- Vercel CLI docs: https://vercel.com/docs/cli
- Web Interface Guidelines: https://vercel.com/design/guidelines
