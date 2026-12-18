# -*- coding: utf-8 -*-
"""개발 단톡방 데모 — LangGraph 감독자(supervisor) 패턴.

감독(계획·완료기준) → 개발자(코드) → 검수자(테스트·리뷰) → 감독 판정
→ 통과하면 사람 승인 게이트, 실패하면 최대 3회까지 개발자 재작업,
초과하면 사람에게 에스컬레이션한다.

기본 실행은 가짜 모델(FakeListChatModel)로 오프라인에서 돈다.
사내 LLM API로 바꾸려면 환경변수만 넣으면 된다 (값은 코드에 적지 않는다):

    INTERNAL_LLM_BASE_URL   사내 API 주소 (OpenAI 호환 엔드포인트)
    INTERNAL_LLM_API_KEY    사내 발급 키
    INTERNAL_LLM_MODEL      기본 모델 이름
    INTERNAL_LLM_MODEL_DIRECTOR / _DEVELOPER / _REVIEWER  (선택) 역할별 모델

실행:  python demo.py
"""
from __future__ import annotations

import json
import os
import re
from typing import Literal, TypedDict

from pydantic import BaseModel, Field

MAX_ROUNDS = 3


# ---------------------------------------------------------------- 역할 스키마
class Plan(BaseModel):
    """감독의 계획 산출물."""
    summary: str
    subtasks: list[str]
    acceptance_criteria: list[str]


class CodeSubmission(BaseModel):
    """개발자의 제출 산출물."""
    summary: str
    diff: str


class Review(BaseModel):
    """검수자의 판정 산출물."""
    summary: str
    test_result: str
    verdict: Literal["pass", "revise"]


# ---------------------------------------------------------------- 상태(State)
class DevRoomState(TypedDict):
    task: str
    plan: dict | None
    acceptance_criteria: list[str]
    messages: list[dict]          # 단톡방 메시지 기록 {role, type, summary, ...}
    artifacts: list[str]          # diff / 테스트 결과
    round: int
    verdict: str                  # pass / revise / escalate / ""
    approval: str                 # pending / approved / rejected / ""


# ---------------------------------------------------------------- 모델 연결
def make_model(role: str):
    """역할별 모델을 만든다.

    ★ 사내 API 교체 지점 ★
    환경변수가 있으면 LangChain 표준 인터페이스(ChatOpenAI + base_url 교체)로
    사내 LLM API에 붙고, 없으면 오프라인 가짜 모델을 쓴다.
    사내 API가 init_chat_model 표준을 지원하면 아래 한 줄로 바꿔도 된다:
        from langchain.chat_models import init_chat_model
        return init_chat_model(model_name, model_provider="openai",
                               base_url=..., api_key=..., temperature=...)
    """
    base_url = os.environ.get("INTERNAL_LLM_BASE_URL")
    api_key = os.environ.get("INTERNAL_LLM_API_KEY")
    model_name = os.environ.get(
        f"INTERNAL_LLM_MODEL_{role.upper()}",
        os.environ.get("INTERNAL_LLM_MODEL"),
    )
    # 감독·검수자는 일관성(낮은 온도), 개발자는 약간의 유연성
    temperature = 0.1 if role in ("director", "reviewer") else 0.3

    if base_url and api_key and model_name:
        from langchain_openai import ChatOpenAI

        return ChatOpenAI(
            model=model_name,
            base_url=base_url,
            api_key=api_key,
            temperature=temperature,
        )

    from langchain_core.language_models.fake_chat_models import FakeListChatModel

    # 가짜 모델은 호출할 때마다 다음 응답으로 넘어가므로 역할별로 하나만 유지한다.
    if role not in _FAKE_CACHE:
        _FAKE_CACHE[role] = FakeListChatModel(responses=FAKE_RESPONSES[role])
    return _FAKE_CACHE[role]


_FAKE_CACHE: dict = {}


# 가짜 모델 응답: VOC 답변 프롬프트 개선 과제, 1차 검수 실패 → 수정 → 통과
FAKE_RESPONSES = {
    "director": [
        json.dumps({
            "summary": "VOC 답변 프롬프트에 근거 인용 규칙을 추가하는 작업으로 분해",
            "subtasks": [
                "답변 프롬프트에 '근거 문서 번호를 인용하라' 규칙 추가",
                "근거가 없을 때 '확인 필요'로 답하는 폴백 규칙 추가",
                "Golden Data 20건으로 수정 전후 비교",
            ],
            "acceptance_criteria": [
                "모든 답변에 근거 인용이 있거나 '확인 필요'로 표시됨",
                "Golden Data 정확도 하락 없음",
                "기존 테스트 전부 통과",
            ],
        }, ensure_ascii=False),
    ],
    "developer": [
        json.dumps({
            "summary": "프롬프트에 근거 인용 규칙 추가 (1차)",
            "diff": "+ 답변할 때는 근거 문서 번호를 [1] 형식으로 인용하라.",
        }, ensure_ascii=False),
        json.dumps({
            "summary": "근거 없을 때 폴백 규칙까지 추가 (2차 수정)",
            "diff": "+ 근거를 찾지 못하면 추측하지 말고 '확인 필요'라고 답하라.",
        }, ensure_ascii=False),
    ],
    "reviewer": [
        json.dumps({
            "summary": "근거 없는 질문에서 여전히 추측 답변 발생",
            "test_result": "Golden Data 20건 중 17건 통과, 근거 없음 케이스 3건 실패",
            "verdict": "revise",
        }, ensure_ascii=False),
        json.dumps({
            "summary": "완료 기준 3개 모두 충족",
            "test_result": "Golden Data 20건 전부 통과, 기존 테스트 통과",
            "verdict": "pass",
        }, ensure_ascii=False),
    ],
}


def ask_json(model, system: str, user: str, schema: type[BaseModel]) -> BaseModel:
    """모델 응답을 역할 스키마로 검증해 돌려준다.

    실모델에서는 model.with_structured_output(schema) 로 강제할 수 있고,
    여기서는 가짜 모델과도 같은 경로를 쓰려고 JSON 파싱 + Pydantic 검증을 쓴다.
    """
    from langchain_core.messages import HumanMessage, SystemMessage

    reply = model.invoke([
        SystemMessage(content=system + "\n반드시 JSON 객체 하나로만 답하라."),
        HumanMessage(content=user),
    ])
    text = reply.content if isinstance(reply.content, str) else str(reply.content)
    match = re.search(r"\{.*\}", text, re.S)
    if not match:
        raise ValueError(f"JSON 응답이 아님: {text[:120]}")
    return schema.model_validate(json.loads(match.group(0)))


def log(state: DevRoomState, role: str, type_: str, summary: str, **extra) -> dict:
    msg = {"role": role, "type": type_, "summary": summary, **extra}
    print(f"[{role:9s}] {summary}")
    return {"messages": state["messages"] + [msg]}


# ---------------------------------------------------------------- 노드
def director_plan(state: DevRoomState) -> dict:
    model = make_model("director")
    plan = ask_json(
        model,
        "너는 개발 감독이다. 요구사항을 하위 작업으로 나누고 완료 기준을 제시하라. 코드는 쓰지 않는다.",
        f"과제: {state['task']}",
        Plan,
    )
    update = log(state, "director", "plan", plan.summary)
    update.update(plan=plan.model_dump(),
                  acceptance_criteria=plan.acceptance_criteria)
    return update


def developer_code(state: DevRoomState) -> dict:
    model = make_model("developer")
    feedback = ""
    if state["round"] > 0:
        last = [m for m in state["messages"] if m["role"] == "reviewer"][-1]
        feedback = f"\n검수 피드백: {last['summary']}"
    sub = ask_json(
        model,
        "너는 개발자다. 감독의 계획과 완료 기준 안에서만 코드를 작성·수정하고 diff로 제출하라.",
        f"과제: {state['task']}\n계획: {state['plan']}{feedback}",
        CodeSubmission,
    )
    update = log(state, "developer", "code",
                 f"({state['round'] + 1}차) {sub.summary}")
    update.update(artifacts=state["artifacts"] + [f"diff: {sub.diff}"])
    return update


def reviewer_check(state: DevRoomState) -> dict:
    model = make_model("reviewer")
    review = ask_json(
        model,
        "너는 검수자다. 완료 기준을 체크리스트로 바꿔 테스트를 실행하고 근거와 함께 판정하라.",
        f"완료 기준: {state['acceptance_criteria']}\n산출물: {state['artifacts']}",
        Review,
    )
    update = log(state, "reviewer", "verdict",
                 f"{review.test_result} → {review.verdict}")
    update.update(artifacts=state["artifacts"] + [f"test: {review.test_result}"],
                  verdict=review.verdict,
                  round=state["round"] + 1)
    return update


def route_after_review(state: DevRoomState) -> str:
    """조건부 엣지: 통과→승인 게이트, 실패&왕복<3→재작업, 초과→에스컬레이션."""
    if state["verdict"] == "pass":
        return "approval_gate"
    if state["round"] < MAX_ROUNDS:
        return "developer"
    return "escalate"


def approval_gate(state: DevRoomState) -> dict:
    # 실제로는 여기서 멈춰 사람 승인을 기다린다.
    # LangGraph에서는 interrupt() + 체크포인트로 재개하는 지점이다.
    update = log(state, "human", "approval",
                 "검수 통과. diff와 테스트 결과를 확인하고 승인하면 커밋한다. (데모: 자동 승인)")
    update.update(approval="approved")
    return update


def escalate(state: DevRoomState) -> dict:
    update = log(state, "director", "verdict",
                 f"왕복 {MAX_ROUNDS}회를 넘겨 사람에게 넘긴다.")
    update.update(verdict="escalate", approval="pending")
    return update


# ---------------------------------------------------------------- 그래프
def build_graph():
    from langgraph.checkpoint.memory import MemorySaver
    from langgraph.graph import END, START, StateGraph

    graph = StateGraph(DevRoomState)
    graph.add_node("director", director_plan)
    graph.add_node("developer", developer_code)
    graph.add_node("reviewer", reviewer_check)
    graph.add_node("approval_gate", approval_gate)
    graph.add_node("escalate", escalate)

    graph.add_edge(START, "director")
    graph.add_edge("director", "developer")
    graph.add_edge("developer", "reviewer")
    graph.add_conditional_edges("reviewer", route_after_review,
                                ["developer", "approval_gate", "escalate"])
    graph.add_edge("approval_gate", END)
    graph.add_edge("escalate", END)

    # 체크포인트: 단톡방 대화 상태를 저장해 중단·재개(승인 대기)가 가능하다.
    return graph.compile(checkpointer=MemorySaver())


def main() -> None:
    using_internal = bool(os.environ.get("INTERNAL_LLM_BASE_URL"))
    print("=== 개발 단톡방 데모 ===")
    print("모델:", "사내 LLM API (환경변수)" if using_internal
          else "FakeListChatModel (오프라인 가짜 모델)")
    print("과제: VOC 답변 프롬프트에 근거 인용 규칙 추가\n")

    app = build_graph()
    final = app.invoke(
        {
            "task": "VOC 답변 프롬프트에 근거 인용 규칙을 추가해 답변 신뢰도를 높여라",
            "plan": None,
            "acceptance_criteria": [],
            "messages": [],
            "artifacts": [],
            "round": 0,
            "verdict": "",
            "approval": "",
        },
        config={"configurable": {"thread_id": "dev-room-demo"}},
    )

    print("\n--- 최종 상태 ---")
    print(f"왕복 횟수 : {final['round']} / 최대 {MAX_ROUNDS}")
    print(f"판정      : {final['verdict']}")
    print(f"승인      : {final['approval']}")
    print(f"메시지    : {len(final['messages'])}개 (단톡방 기록으로 저장됨)")
    print("산출물:")
    for artifact in final["artifacts"]:
        print(f"  - {artifact}")


if __name__ == "__main__":
    main()
