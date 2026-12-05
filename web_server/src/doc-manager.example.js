// 사용 예시: doc-manager.js 모듈 사용법

const docManager = require('./doc-manager');

// 1. 마크다운 파일 저장
const saved = docManager.saveDoc({
  title: 'NVIDIA LLM 모델 분석',
  sourceUrl: 'https://developer.nvidia.com/blog/llm',
  collectedAt: new Date().toISOString(),
  summary: 'NVIDIA LLM 모델의 핵심 특성과 성능을 요약한 내용입니다.',
  originalLink: 'https://developer.nvidia.com/blog/llm',
  content: '원문 전체 내용...\n'
});
console.log('저장됨:', saved.filename, saved.path);

// 2. 문서 목록 조회 (최신순)
const docs = docManager.listDocs();
console.log('문서 목록:', docs);

// 3. 특정 문서 읽기
const content = docManager.readDoc(docs[0].filename);
console.log('내용:', content);

// 4. 문서 삭제
// docManager.deleteDoc(docs[0].filename);
