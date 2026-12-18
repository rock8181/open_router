# 오늘의 이슈 트렌드 HyperFrames HTML 전환 (2026-12-18)

- Jeon 지시: mp4 동영상 대신 HyperFrames 방식 HTML 컴포지션을 브라우저에서 재생, 설명 도구·도표로 이해 쉽게.
- `public/trend/2026-12-18.html`(+web_server 복사본): 16:9 무대, 106초 타임라인, 재생/일시정지/처음으로/진행바/챕터, data-composition-id·data-start/data-duration·window.__timelines 등록.
- 장면: ①도구 카드 더미+토큰 게이지 ②BM25 vs 임베딩 비교+필터링 애니메이션 ③토큰 5,395→1,895 막대그래프+65% 카운터 ④VOC 워크스루 단계 하이라이트 ⑤숨김≠권한 통제+결론.
- 허브 섹션은 iframe 임베드로 교체, trend-topics.js에 html 경로 추가(기존 mp4 파일 유지).

## 음성 추가 (2026-12-18)
- 장면별 한국어 내레이션 mp3 5개 합성, 음성 on/off 토글과 장면 동기화 추가. 오디오 파일은 웹 업로드로 반영.
