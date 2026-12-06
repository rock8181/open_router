require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });

const axios = require('axios');

const OPENROUTER_KEY = process.env.open_router_key;
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'google/gemini-2.0-flash-001';
const TIMEOUT_MS = 30000;

/**
 * OpenRouter Chat Completions API 호출
 * @param {Array<{role: string, content: string}>} messages
 * @param {{ model?: string, temperature?: number, max_tokens?: number }} [options]
 * @returns {Promise<string>}
 */
async function callLLM(messages, options = {}) {
  if (!OPENROUTER_KEY) {
    throw new Error('open_router_key 환경변수가 설정되지 않았습니다.');
  }
  const model = options.model || DEFAULT_MODEL;
  const temperature = options.temperature !== undefined ? options.temperature : 0.7;
  const max_tokens = options.max_tokens || 1024;

  try {
    const res = await axios.post(
      OPENROUTER_URL,
      { model, messages, temperature, max_tokens },
      {
        headers: {
          Authorization: `Bearer ${OPENROUTER_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://openrouter-ten-sooty.vercel.app/',
          'X-Title': 'OpenRouter Doc Viewer'
        },
        timeout: TIMEOUT_MS
      }
    );

    const content =
      res.data &&
      res.data.choices &&
      res.data.choices[0] &&
      res.data.choices[0].message &&
      res.data.choices[0].message.content;

    if (typeof content !== 'string') {
      throw new Error('LLM 응답 형식이 올바르지 않습니다.');
    }
    return content.trim();
  } catch (e) {
    if (e.response) {
      throw new Error(`LLM API 오류 (${e.response.status}): ${JSON.stringify(e.response.data)}`);
    }
    throw e;
  }
}

/**
 * 문서 3줄 요약
 * @param {string} title
 * @param {string} content
 * @returns {Promise<string>}
 */
async function summarizeDoc(title, content) {
  const messages = [
    {
      role: 'system',
      content: '당신은 AI/LLM 뉴스 요약 전문가입니다. 주어진 문서를 정확하고 간결하게 3줄로 요약합니다.'
    },
    {
      role: 'user',
      content: `다음 문서를 3줄로 요약해줘.\n\n제목: ${title}\n\n내용:\n${content}`
    }
  ];
  return callLLM(messages, { temperature: 0.3, max_tokens: 512 });
}

/**
 * 오늘 수집된 AI/LLM 뉴스 브리핑 작성 (마크다운)
 * @param {Array<{title: string, summary?: string, source?: string}>} docs
 * @returns {Promise<string>}
 */
async function generateBriefing(docs) {
  const list = Array.isArray(docs) ? docs : [];
  const context = list
    .map((d, i) => `${i + 1}. 제목: ${d.title}\n   요약: ${d.summary || '(요약 없음)'}\n   출처: ${d.source || '알 수 없음'}`)
    .join('\n\n');

  const messages = [
    {
      role: 'system',
      content: '당신은 AI/LLM 뉴스 브리핑 편집자입니다. 수집된 뉴스를 바탕으로 마크다운 형식의 브리핑을 작성합니다.'
    },
    {
      role: 'user',
      content: `오늘 수집된 AI/LLM 뉴스 브리핑을 작성해줘. 아래 뉴스 목록을 참고하여 핵심 내용을 마크다운(제목, 요약, 출처)으로 정리해줘.\n\n${context}`
    }
  ];
  return callLLM(messages, { temperature: 0.5, max_tokens: 1500 });
}

/**
 * 뉴스 컨텍스트 + 질문 기반 질의응답
 * @param {string} question
 * @param {Array<{title: string, summary?: string, source?: string}>} docs
 * @returns {Promise<string>}
 */
async function chatAboutNews(question, docs) {
  const list = Array.isArray(docs) ? docs : [];
  const context = list
    .map((d, i) => `${i + 1}. 제목: ${d.title}\n   요약: ${d.summary || '(요약 없음)'}\n   출처: ${d.source || '알 수 없음'}`)
    .join('\n\n');

  const messages = [
    {
      role: 'system',
      content: '당신은 AI/LLM 뉴스 도우미입니다. 주어진 뉴스 컨텍스트만을 근거로 사용자의 질문에 한국어로 답변합니다. 컨텍스트에 없는 내용은 모른다고 답합니다.'
    },
    {
      role: 'user',
      content: `뉴스 컨텍스트:\n${context}\n\n질문: ${question}`
    }
  ];
  return callLLM(messages, { temperature: 0.5, max_tokens: 1024 });
}

/**
 * 문서 태그 3개 추출 (JSON 배열)
 * @param {string} title
 * @param {string} content
 * @returns {Promise<string[]>}
 */
async function autoTag(title, content) {
  const messages = [
    {
      role: 'system',
      content: '당신은 문서 분류 전문가입니다. 주어진 문서의 핵심을 나타내는 태그 3개를 JSON 배열로만 출력합니다. 다른 설명은 출력하지 않습니다.'
    },
    {
      role: 'user',
      content: `다음 문서의 태그를 3개 추출해줘 (JSON 배열). 제목: ${title}\n\n내용:\n${content}`
    }
  ];
  const raw = await callLLM(messages, { temperature: 0.2, max_tokens: 128 });

  const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) {
      return parsed.map(t => String(t).trim()).filter(Boolean).slice(0, 3);
    }
  } catch (e) {
    // JSON 파싱 실패 시 쉼표/줄바꿈 기반으로 재시도
  }
  return cleaned
    .replace(/^\[|\]$/g, '')
    .split(/[,\n]/)
    .map(t => t.replace(/^["'\s]+|["'\s]+$/g, '').trim())
    .filter(Boolean)
    .slice(0, 3);
}

module.exports = { callLLM, summarizeDoc, generateBriefing, chatAboutNews, autoTag };