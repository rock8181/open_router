# 02. GitHub 연동 — Netlify에 저장소 연결

## 1. Netlify 로그인

https://app.netlify.com 에 접속해 GitHub 계정으로 로그인합니다.

## 2. 새 사이트 추가

1. 대시보드에서 **"Add new site"** → **"Import an existing project"** 선택
2. **GitHub** 연결 옵션 선택
3. 배포할 저장소(`<사용자명>/<저장소명>`) 선택

## 3. 배포 설정 확인

| 항목 | 설정값 (정적 사이트 기준) |
|------|--------------------------|
| Build command | 비워둠 (정적 HTML은 불필요) |
| Publish directory | `/` 또는 `.` |
| Base directory | 비워둠 |

> Next.js 등 프레임워크 사용 시: Build command `npm run build`, Publish directory `.next` 등 프레임워크 출력 폴더 지정

## 4. 사이트 배포

**"Deploy site"** 클릭. 배포가 완료되면 `https://<사이트명>.netlify.app` 주소가 생성됩니다.

## 5. 배포 확인

생성된 URL로 접속해 `index.html` 내용이 정상적으로 표시되는지 확인합니다.

---

다음 단계: `03_빌드_배포_설정.md` — 빌드 명령어·출력 폴더 설정 및 자동 배포 확인