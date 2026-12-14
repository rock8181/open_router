# threejs-cinematic — Three.js 시네마틱 장면 3편

[영상 9 분석](../../doc/todo/youtube/youtube_study_09_threejs_cinematic.md)을 기반으로, 외부 이미지·영상 에셋 없이 three.js 코드만으로 만든 시네마틱 장면 3편입니다.

| 항목 | 내용 |
|------|------|
| 학습일 | 2026-12-08 |
| 원본 영상 | [그림 한 장이 3D 영화로, Three.js 시네마틱 스킬](https://youtube.com/shorts/eqEEx57zouU) |
| 기술 | three.js r187 (CDN import map) + JavaScript 절차 생성 |
| 실행 | `node web_server/src/server.js` 후 아래 3편 열기 |
| 방법 | 코드 실행/실습 (직접 구현) |
| 상태 | 완료 |

## 3편 구성

| # | 장면 | 파일 | 내용 |
|---|------|------|------|
| 1 | 가을 숲 · LAST AUTUMN | [01-autumn-forest.html](./01-autumn-forest.html) | 낙엽 파티클, 빛줄기, 황혼 조명, 숲 사이 카메라 돌리 4컷 |
| 2 | 폭풍의 등대 · THE LAST LIGHT | [02-storm-lighthouse.html](./02-storm-lighthouse.html) | 파도 정점 애니메이션, 비 파티클, 번개 플래시, 회전 서치라이트 4컷 |
| 3 | 우주 정거장 · ORBITAL DRIFT | [03-space-station.html](./03-space-station.html) | 별밭 4,000개, 행성·고리, 회전 정거장·잔해, 카메라 플라이바이 4컷 |

## 실행 URLs

- <http://localhost:3000/practice/threejs-cinematic/01-autumn-forest.html>
- <http://localhost:3000/practice/threejs-cinematic/02-storm-lighthouse.html>
- <http://localhost:3000/practice/threejs-cinematic/03-space-station.html>

## 구현 기법

- three.js 프리미티브 지오메트리(Cylinder·Cone·Plane·Sphere·Torus·Ring·Box·Dodecahedron)만으로 장면 구성
- `FogExp2` 안개 + `ACESFilmicToneMapping` + `SRGBColorSpace`로 시네마틱 톤
- 버퍼 속성 직접 조작: 낙엽 낙하, 파도 정점 변위(`computeVertexNormals`), 비 낙하
- 4컷 하드 컷 편집: 컷마다 카메라 from→to 돌리 + 이징, 컷 라벨 HUD
- Additive 블렌딩 빛줄기/빔 콘, `SpotLight` 회전, 번개 시 플래시
- 레터박스 바 + 비네트 오버레이로 트레일러 느낌

## 참고

- three.js는 jsDelivr CDN(`three@0.187.0`)에서 import map으로 불러옵니다 (인터넷 필요).
- 이 환경에는 브라우저 검증 도구가 없어 모듈 JS 문법 검사(`node --check`)와 서빙 확인으로 검증했습니다. 실제 렌더링 확인은 브라우저에서 직접 하세요.
