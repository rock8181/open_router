# 개발 단톡방 데모 — LangGraph 감독자 패턴

감독(계획·완료기준) → 개발자(코드) → 검수자(테스트·리뷰) → 감독 판정으로 도는
멀티에이전트 개발 루프 데모다. 통과하면 사람 승인 게이트, 실패하면 최대 3회까지
재작업, 초과하면 사람에게 에스컬레이션한다.

## 실행 (오프라인, 가짜 모델)

```bash
pip install -r requirements.txt
python demo.py
```

환경변수가 없으면 `FakeListChatModel`의 미리 정한 응답으로 돈다.
예제 과제는 "VOC 답변 프롬프트에 근거 인용 규칙 추가"이고,
1차 검수 실패 → 2차 수정 → 통과 → 승인까지의 transcript가 출력된다.

## 사내 LLM API로 교체

사내 개발 PC에서 환경변수만 넣으면 같은 코드가 사내 API로 돈다.
엔드포인트와 키는 코드·문서에 적지 않는다.

```bash
export INTERNAL_LLM_BASE_URL="..."   # 사내 API 주소 (OpenAI 호환)
export INTERNAL_LLM_API_KEY="..."    # 사내 발급 키
export INTERNAL_LLM_MODEL="..."      # 기본 모델
# 선택: 역할별 모델 라우팅
export INTERNAL_LLM_MODEL_DIRECTOR="..."   # 감독: 상위 모델
export INTERNAL_LLM_MODEL_DEVELOPER="..."  # 개발자: 코딩 모델
export INTERNAL_LLM_MODEL_REVIEWER="..."   # 검수자: 상위 모델
python demo.py
```

교체 지점은 `demo.py`의 `make_model()` 하나다. LangChain 표준 인터페이스
(`ChatOpenAI` + `base_url` 교체, 또는 `init_chat_model`)로 붙으므로
역할 프롬프트·상태·그래프는 그대로 쓴다.

## 구조

- 상태(State): `task, plan, acceptance_criteria, messages[], artifacts, round, verdict, approval`
- 노드: `director`(계획) → `developer`(코드) → `reviewer`(검수) → 조건부 엣지
  (통과→`approval_gate`, 실패&왕복<3→`developer`, 초과→`escalate`)
- 역할별 구조화 출력: Pydantic 스키마(`Plan`, `CodeSubmission`, `Review`)로 검증
- 체크포인트(`MemorySaver`): 대화 상태 저장, 승인 대기에서 중단·재개 가능
  (실서비스에서는 `interrupt()`로 사람 승인을 기다리는 지점)

웹 데모: 같은 흐름을 브라우저에서 단계별로 재생하는 `index.html`이 옆에 있다.
공부 문서: `study/45_AI단톡방-사내LLMAPI-개발루프/index.md`
