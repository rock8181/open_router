/**
 * Google Advisor Module
 * 
 * 구글 검색을 통해 베스트 프랙티스, 알려진 이슈, 보안 취약점, 성능 팁 등을 조회
 */

const https = require('https');
const { URL } = require('url');

class GoogleAdvisor {
  constructor(options = {}) {
    this.apiKey = options.apiKey || process.env.GOOGLE_API_KEY;
    this.cx = options.cx || process.env.GOOGLE_CX; // Custom Search Engine ID
    this.cache = new Map();
    this.cacheTTL = options.cacheTTL || 3600000; // 1시간 캐시
    this.rateLimiter = {
      requests: 0,
      resetTime: Date.now() + 60000,
      maxPerMinute: 100
    };
  }

  /**
   * 작업 설명에 대한 구글 자문 조회
   */
  async getAdvice(taskDescription, context = {}) {
    const cacheKey = this.generateCacheKey(taskDescription);
    
    // 캐시 확인
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTTL) {
        console.log('[GoogleAdvisor] 캐시된 자문 반환');
        return cached.data;
      }
    }

    // 검색 쿼리 생성
    const queries = this.generateSearchQueries(taskDescription);
    
    // 병렬 검색 수행
    const allResults = await Promise.all(
      queries.map(query => this.search(query))
    );

    // 결과 통합 및 분석
    const mergedResults = this.mergeResults(allResults);
    
    // 자문 생성
    const advice = this.generateAdvice(taskDescription, mergedResults);
    
    // 캐시 저장
    this.cache.set(cacheKey, {
      data: advice,
      timestamp: Date.now()
    });

    return advice;
  }

  /**
   * 검색 쿼리 생성
   */
  generateSearchQueries(taskDescription) {
    const lower = taskDescription.toLowerCase();
    const queries = [];

    // 기본 쿼리
    queries.push(`${taskDescription} best practices`);
    queries.push(`${taskDescription} common issues`);
    queries.push(`${taskDescription} best practices 2024`);

    // 기술 스택별 특화 쿼리
    const techStack = this.detectTechStack();
    
    if (techStack.includes('react')) {
      queries.push('react best practices 2024');
      queries.push('react performance optimization');
    }
    if (techStack.includes('node')) {
      queries.push('node.js best practices 2024');
      queries.push('node.js performance optimization');
    }
    if (techStack.includes('express')) {
      queries.push('express.js best practices security');
    }
    if (techStack.includes('typescript')) {
      queries.push('typescript best practices 2024');
    }
    if (techStack.includes('vercel')) {
      queries.push('vercel deployment best practices');
    }
    if (techStack.includes('nextjs') || techStack.includes('next.js')) {
      queries.push('next.js 14 app router best practices');
    }

    // 문제 유형별 특화 검색
    
    if (taskDescription.includes('버그') || taskDescription.includes('버그') || taskDescription.includes('bug')) {
      queries.push('common javascript bugs 2024 fix');
      queries.push('javascript debugging techniques');
    }
    
    if (taskDescription.includes('성능') || taskDescription.includes('성능') || taskDescription.includes('performance')) {
      queries.push('javascript performance optimization 2024');
      queries.push('web vitals optimization');
    }

    if (taskDescription.includes('보안') || taskDescription.includes('보안') || taskDescription.includes('security')) {
      queries.push('javascript security best practices 2024');
      queries.push('owasp top 10 2024');
    }

    if (taskDescription.includes('ui') || taskDescription.includes('ui') || taskDescription.includes('인터페이스')) {
      queries.push('ui ux best practices 2024');
      queries.push('web accessibility wcag 2024');
    }

    // 기술 스택별 프레임워크 특화
    if (techStack.includes('vercel')) {
      queries.push('vercel edge functions best practices');
    }

    return [...new Set(queries)].slice(0, 8); // 최대 8개 쿼리
  }

  detectTechStack() {
    try {
      const fs = require('fs');
      const path = require('path');
      const pkgPath = require('path').join(process.cwd(), 'package.json');
      if (!require('fs').existsSync(pkgPath)) return [];
      
      const pkg = JSON.parse(require('fs').readFileSync('package.json', 'utf-8'));
      const deps = { ...pkg.dependencies, ...pkg.devDependencies };
      
      const stack = [];
      const depsList = Object.keys(deps).map(d => d.toLowerCase());
      
      const techMap = {
        react: ['react', 'react-dom', '@types/react'],
        node: ['node', '@types/node'],
        express: ['express'],
        typescript: ['typescript', 'ts-node'],
        vercel: ['vercel', '@vercel/node'],
        nextjs: ['next'],
        react: ['react', 'react-dom'],
        vue: ['vue'],
        svelte: ['svelte'],
        tailwind: ['tailwindcss'],
        prisma: ['prisma'],
        postgres: ['pg', 'pg-hstore'],
        mongodb: ['mongodb', 'mongoose'],
        redis: ['ioredis', 'redis'],
        docker: ['docker'],
        jest: ['jest', '@jest/globals'],
        vitest: ['vitest'],
        playwright: ['playwright'],
        cypress: ['cypress'],
        eslint: ['eslint'],
        prettier: ['prettier'],
        husky: ['husky'],
        lintstaged: ['lint-staged']
      };

      const detected = [];
      for (const [tech, pkgs] of Object.entries(techMap)) {
        if (pkgs.some(pkg => depsList.includes(pkg.toLowerCase()))) {
          detected.push(tech);
        }
      }
      
      return detected;
    } catch (e) {
      return [];
    }
  }

  /**
   * 구글 검색 수행 (Custom Search API 사용)
   */
  async search(query) {
    // Rate limiting
    await this.checkRateLimit();

    // API 키가 없으면 모의 결과 반환 (개발 환경)
    if (!this.apiKey || !this.cx) {
      console.warn('[GoogleAdvisor] API 키 없음 - 모의 결과 반환');
      return this.getMockResults();
    }

    return new Promise((resolve, reject) => {
      const url = new URL('https://www.googleapis.com/customsearch/v1');
      url.searchParams.append('key', this.apiKey);
      url.searchParams.append('cx', this.cx);
      url.searchParams.append('q', query);
      url.searchParams.append('num', '5');
      url.searchParams.append('safe', 'active');

      https.get(url, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            const results = (parsed.items || []).map(item => ({
              title: item.title,
              link: item.link,
              snippet: item.snippet
            }));
            resolve(results);
          } catch (e) {
            resolve(this.getMockResults());
          }
        });
      }).on('error', reject);
    });
  }

  getMockResults() {
    // 개발 환경용 모의 검색 결과
    return [
      {
        title: 'Best Practices for Modern Web Development',
        link: 'https://web.dev/best-practices/',
        snippet: 'Modern web development best practices including performance, accessibility, and security.'
      },
      {
        title: 'Common JavaScript Mistakes to Avoid',
        link: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Common_Mistakes',
        snippet: 'Common JavaScript pitfalls and how to avoid them.'
      }
    ];
  }

  async checkRateLimit() {
    const now = Date.now();
    if (now > this.rateLimiter.resetTime) {
      this.rateLimiter.requests = 0;
      this.rateLimiter.resetTime = now + 60000;
    }
    
    if (this.rateLimiter.requests >= this.rateLimiter.maxPerMinute) {
      const waitTime = this.rateLimiter.resetTime - Date.now();
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    this.rateLimiter.requests++;
  }

  mergeResults(allResults) {
    const seen = new Set();
    const unique = [];
    
    for (const results of allResults) {
      for (const item of results) {
        const key = item.link || item.title;
        if (!seen.has(key)) {
          seen.add(key);
          unique.push(item);
        }
      }
    }
    
    // 관련도 점수 계산 및 정렬
    return unique.slice(0, 20);
  }

  generateAdvice(taskDescription, results) {
    const advice = {
      summary: '',
      bestPractices: [],
      warnings: [],
      recommendations: [],
      resources: [],
      codeExamples: []
    };

    // 요약 생성
    advice.summary = this.generateSummary(taskDescription, results);

    // 베스트 프랙티스 추출
    advice.bestPractices = this.extractBestPractices(results);

    // 경고 사항
    advice.warnings = this.extractWarnings(results);

    // 추천사항
    advice.recommendations = this.generateRecommendations(taskDescription, results);

    // 참고 자료
    advice.resources = results.slice(0, 10).map(r => ({
      title: r.title,
      url: r.link,
      snippet: r.snippet
    }));

    // 코드 예제 (있다면)
    advice.codeExamples = this.extractCodeExamples(results);

    return advice;
  }

  generateSummary(taskDescription, results) {
    const relevant = results.filter(r => 
      r.snippet && r.snippet.toLowerCase().includes('best practice') ||
      r.snippet.toLowerCase().includes('best practice')
    );
    
    if (relevant.length > 0) {
      return `Found ${relevant.length} relevant resources for "${taskDescription}". Key themes: ${this.extractThemes(relevant).join(', ')}.`;
    }
    
    return `Analyzed ${results.length} resources for "${taskDescription}". No direct best practices found, general guidelines apply.`;
  }

  extractThemes(results) {
    const themes = new Set();
    const keywords = ['performance', 'security', 'accessibility', 'testing', 'deployment', 'optimization', 'architecture', 'pattern'];
    
    for (const r of results) {
      const text = (r.title + ' ' + (r.snippet || '')).toLowerCase();
      for (const kw of keywords) {
        if (text.includes(kw)) themes.add(kw);
      }
    }
    return Array.from(themes).slice(0, 5);
  }

  extractBestPractices(results) {
    const practices = [];
    for (const r of results.slice(0, 10)) {
      if (r.snippet) {
        const sentences = r.snippet.split('.').filter(s => s.trim().length > 20);
        for (const s of sentences) {
          if (s.toLowerCase().includes('best') || s.toLowerCase().includes('recommend') || 
              s.toLowerCase().includes('should') || s.toLowerCase().includes('avoid')) {
            practices.push(s.trim());
          }
        }
      }
    }
    return [...new Set(practices)].slice(0, 10);
  }

  extractWarnings(results) {
    const warnings = [];
    for (const r of results.slice(0, 10)) {
      if (r.snippet) {
        const sentences = r.snippet.split('.').filter(s => s.trim().length > 20);
        for (const s of sentences) {
          if (s.toLowerCase().includes('avoid') || s.toLowerCase().includes('don') || 
              s.toLowerCase().includes('warning') || s.toLowerCase().includes('risk') ||
              s.toLowerCase().includes('deprecat') || s.toLowerCase().includes('vulnerab')) {
            warnings.push(s.trim());
          }
        }
      }
    }
    return [...new Set(warnings)].slice(0, 5);
  }

  generateRecommendations(taskDescription, results) {
    const recs = [];
    const lower = taskDescription.toLowerCase();
    
    if (lower.includes('ui') || lower.includes('ui')) {
      recs.push('UI 컴포넌트 라이브러리 사용 검토 (Radix UI, Radix UI, Headless UI)');
      recs.push('접근성(WCAG 2.1 AA) 준수 확인');
    }
    
    if (taskDescription.includes('api') || taskDescription.includes('api')) {
      recs.push('API 버전 관리 전략 수립');
      recs.push('Rate limiting 및 인증/인가 구현');
    }
    
    if (taskDescription.includes('성능') || taskDescription.includes('performance')) {
      recs.push('Core Web Vitals 모니터링 설정');
      recs.push('이미지 최적화 (WebP, AVIF) 및 지연 로딩 적용');
    }
    
    if (taskDescription.includes('보안') || taskDescription.includes('security')) {
      recs.push('CSP 헤더 설정 및 XSS 방지');
      recs.push('의존성 취약점 정기 스캔 (npm audit, Snyk)');
    }

    // 일반적인 권장사항
    recs.push('TypeScript strict 모드 활성화');
    recs.push('ESLint + Prettier 설정 통일');
    recs.push('Git hooks (Husky) 설정으로 코드 품질 자동화');
    recs.push('CI/CD 파이프라인에서 테스트 자동 실행');

    return [...new Set(recs)].slice(0, 8);
  }

  extractCodeExamples(results) {
    // 실제 구현에서는 검색 결과에서 코드 블록 추출 로직 구현
    return [];
  }

  generateCacheKey(taskDescription) {
    const crypto = require('crypto');
    return crypto.createHash('md5').update(taskDescription).digest('hex');
  }
}

module.exports = { GoogleAdvisor };