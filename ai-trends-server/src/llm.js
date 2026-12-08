const config = require('./config');

function getApiKey() {
  return process.env.open_router_key || process.env.OPENROUTER_API_KEY || '';
}

function createLlm({ fetchImpl = fetch, apiKey = getApiKey(), model = config.llmModel } = {}) {
  const configured = Boolean(apiKey && model);

  async function complete(messages, { maxTokens = 300 } = {}) {
    const res = await fetchImpl('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:5001',
        'X-Title': 'ai-trends-server'
      },
      body: JSON.stringify({ model, messages, max_tokens: maxTokens }),
      signal: AbortSignal.timeout(60000)
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw Object.assign(new Error(`LLM 응답 오류: ${res.status} ${text.slice(0, 200)}`), { status: 502 });
    }
    const data = await res.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) throw Object.assign(new Error('LLM 응답이 비어 있습니다.'), { status: 502 });
    return String(content).trim();
  }

  async function summarize({ title, summary, url }) {
    return complete([{
      role: 'user',
      content: `다음 AI 기술 소식을 한국어로 3문장 이내로 요약해줘.\n제목: ${title}\n요약: ${summary || '(없음)'}\n링크: ${url}`
    }]);
  }

  async function suggestTags({ title, summary }) {
    const raw = await complete([{
      role: 'user',
      content: `다음 글에 어울리는 태그를 최대 5개, 쉼표로만 구분해 출력해. 설명 없이 태그만.\n제목: ${title}\n내용: ${summary || '(없음)'}`
    }], { maxTokens: 60 });
    return raw.split(',').map(tag => tag.trim()).filter(Boolean).slice(0, 5);
  }

  return { isConfigured: () => configured, summarize, suggestTags };
}

module.exports = { createLlm, getApiKey };
