# 최신 트렌드 요약 (2026-11-10 ~ 2026-12-10)

last30days v4.10.0 디스커버리(전역 트렌딩) 실행 결과의 한국어 요약입니다. 영문 원문 브리프: [trending-discover-raw.md](./trending-discover-raw.md)

## 수집 환경
- 피드: Hacker News 스윕 (X 미설정, Reddit은 이 네트워크에서 차단/스키마 드리프트, Digg 미설정)
- 보강 소스: YouTube(yt-dlp), GitHub (자막·댓글 일부 실패)
- 후보 15개 판정 → 컨피던스 플로어 통과 6개

## 통과 토픽 6개 (모멘텀순)
1. **Jensen Huang Nvidia resignation** - 1,110만 인터랙션. "사임" 헤드라인과 재선임 보도가 엇갈리는 중.
2. **Nvidia Jensen Huang CEO reinstatement** - 237만. HN 최상위 댓글이 델라웨어 Caremark 판례와 법무부 수사를 언급.
3. **NSA internet encryption standards** - 74.7만. "NSA가 새 자물쇠를 고르게 두지 말자" 논쟁, DES S-box 역사 언급.
4. **GitHub Sponsors donation fees** - $1k 기부에 $1k 수수료 논란. 독일 금융감독 이슈로 번지는 댓글.
5. **Nano Banana 3** - 2,779. Gemini 내 이미지 생성 변경, "Adobe를 깨뜨렸다" 반응.
6. **Cloudflare 1.1.1.1 Belgium withdrawal** - 1,930. 벨기에에서 1.1.1.1 강제 철수, 유럽 네티즌도 "자해" 비판.

## 한계
- Reddit·X 데이터 없음 → HN/YouTube/GitHub 중심 편향.
- YouTube는 자막·429 레이트리밋으로 일부만 수집.

## 재현
- 원시 데이터: `doc/report/last30days/` (discover-nominations.json, discover-pending.json, trending-discover-raw.md)
- 토픽별 후속 리서치: `/last30days "<토픽명>"` (스킬: ~/.agents/skills/last30days)
