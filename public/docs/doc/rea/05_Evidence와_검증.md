# Evidence 기록과 검증

## 1. Evidence 구조

REA Evidence는 다음 정보를 포함한다.

- `evidence_id`
- 대상 파일의 SHA-256
- `operation`
- `provider`
- `normalized_result`
- `limitations`
- `coverage`
- Evidence 관계

결론을 낼 때 Evidence ID와 대상 digest를 함께 남긴다.

예:

```text
Evidence: ev_81d4aa77b2fa870923f70c22809c6640227908d437a3cbe59cefa287cdaf89f6
대상 digest: 96453fe389e361332d80f268ee477101aeb6e4328f27c72b7a0bc4ae5e7dc814
Operation: analyze_javascript_application
```

## 2. 결과 분류

모든 발견은 다음 세 범주로 나누어 기록한다.

| 범주 | 의미 |
|------|------|
| 관측 | REA가 artifact나 runtime에서 직접 확인한 사실 |
| 추론 | 관측된 패턴을 바탕으로 가능한 설명 |
| 미확인 | 도구 범위 밖이거나 partial coverage로 확인 불가 |

예를 들어 다음은 관측이다.

- `app.asar` digest가 특정 값이다.
- 메인 런타임에 BrowserWindow 생성 노드 4개가 있다.
- 메인 런타임에 IPC handler 356개가 보인다.

다음은 추론 또는 미확인이다.

- Orca가 이 설정 때문에 exit code 9로 종료했다.
- 356개 handler가 모두 런타임에 등록됐다.
- 특정 창이 현재 프로세스에서 열렸다.

## 3. Resource constraint

REA가 `resource_constraint`를 보고하면 다음을 확인한다.

- 무엇이 제한됐는지
- 어떤 partial Evidence가 이미 만들어졌는지
- retained Evidence ID가 있는지
- 전체 분석을 반복할 필요가 있는지

같은 분석을 반복해 동일한 결과만 받는 대신, 특정 모듈이나 page view로 후속 조사한다.

## 4. CLI Evidence 저장

CLI 출력이 크면 파일로 저장한다.

```powershell
rea analyze-javascript-application "C:\absolute\path\to\app.asar" --format json `
  > "C:\work\openrouter\analysis-output.json"
```

Evidence 파일에는 소스 범위와 artifact digest가 포함될 수 있으므로 저장소에 커밋하기 전 비밀 값과 로컬 경로를 검토한다.

## 5. 비교

두 버전을 비교할 때는 각 버전을 한 번 분석한 Evidence를 사용한다.

- 완전한 양쪽 source coverage가 있어야 added/removed를 주장할 수 있다.
- minified identifier나 module ordinal은 영구 identity로 사용하지 않는다.
- 소스 차이는 런타임 동작 차이의 후보일 뿐 원인 증거가 아니다.
- runtime 동작을 비교하려면 Electron/브라우저/process scenario Evidence가 필요하다.

## 6. 완성도 확인

결론 전에 다음 질문을 기록한다.

- 원본 artifact identity가 확실한가?
- static Evidence인가 runtime Evidence인가?
- 분석 범위가 전체인지 선별인지?
- partial/timeout이 있었는가?
- 미확인 항목은 명시됐는가?
- 다른 해석과 반증 Evidence가 검토됐는가?
