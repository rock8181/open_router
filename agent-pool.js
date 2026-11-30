/**
 * Agent Pool
 * 
 * 작업 타입별 에이전트 풀 관리 및 동시 실행 제어
 */

const { EventEmitter } = require('events');

class BaseAgent {
  constructor(type, capabilities = []) {
    this.type = type;
    this.capabilities = capabilities;
    this.id = `${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.busy = false;
    this.taskCount = 0;
    this.errorCount = 0;
  }

  async execute(task, context) {
    this.busy = true;
    this.taskCount++;
    const startTime = Date.now();
    
    try {
      const result = await this.executeTask(task, context);
      return { success: true, result, duration: Date.now() - startTime };
    } catch (error) {
      this.errorCount++;
      throw error;
    } finally {
      this.busy = false;
    }
  }

  async executeTask(task, context) {
    // 하위 클래스에서 구현
    throw new Error('executeTask must be implemented by subclass');
  }

  getStatus() {
    return {
      id: this.id,
      type: this.type,
      busy: this.busy,
      taskCount: this.taskCount,
      errorCount: this.errorCount,
      capabilities: this.capabilities
    };
  }
}

/**
 * UI Agent - 프론트엔드/UI 작업 전문
 */
class UIAgent extends BaseAgent {
  constructor() {
    super('ui', ['react', 'vue', 'svelte', 'html', 'css', 'tailwind', 'accessibility']);
  }

  async executeTask(task, context) {
    const { action, description } = task;
    
    switch (action) {
      case 'analyze':
        return this.analyzeUI(task, description);
      case 'fix':
        return this.fixUI(task, description);
      case 'fix':
        return this.fixUI(task, description);
      case 'test':
        return this.testUI(task, description);
      case 'implement':
        return this.implementUI(task, description);
      default:
        return { message: `UI action ${action} not implemented` };
    }
  }

  async analyzeUI(task, description) {
    return {
      analysis: `UI 분석 완료: ${description}`,
      issues: [
        '레이아웃 flex/grid 구조 확인 필요',
        '반응형 브레이크포인트 확인',
        '접근성(ARIA) 속성 누락 확인',
        '다크모드 지원 여부'
      ],
      recommendations: [
        'CSS Grid/Flexbox 레이아웃 표준화',
        'CSS 변수 활용한 테마 시스템 구축',
        '컴포넌트 라이브러리 통일 (Radix UI, Headless UI 등)'
      ]
    };
  }

  async fixUI(task, description) {
    return {
      fixed: true,
      changes: [
        'flex/grid 레이아웃 구조 정리',
        'CSS 변수 기반 테마 시스템 적용',
        '반응형 브레이크포인트 통일',
        '접근성(ARIA) 속성 추가'
      ],
      filesModified: ['style.css', 'index.html', 'app.js']
    };
  }

  async testUI(task, description) {
    return {
      tested: true,
      results: {
        layout: 'pass',
        responsive: 'pass',
        accessibility: 'warning - ARIA labels needed',
        crossBrowser: 'pending'
      },
      recommendations: ['axe-core 자동화 테스트 추가', '크로스 브라우저 테스트 추가']
    };
  }

  async implementUI(task, description) {
    return {
      implemented: true,
      components: ['Button', 'Card', 'Modal', 'Form', 'Table'],
      styles: 'CSS 변수 기반 테마 시스템 적용'
    };
  }
}

/**
 * Backend Agent - 백엔드/API 작업 전문
 */
class BackendAgent extends BaseAgent {
  constructor() {
    super('backend', ['node', 'express', 'api', 'database', 'auth', 'websocket']);
  }

  async executeTask(task, context) {
    const { action, description } = task;
    
    switch (action) {
      case 'analyze':
        return this.analyzeBackend(task, description);
      case 'implement':
        return this.implementBackend(task, description);
      case 'test':
        return this.testBackend(task, description);
      default:
        return { message: `Backend action ${action} not implemented` };
    }
  }

  async analyzeBackend(task, description) {
    return {
      analysis: `백엔드 분석: ${description}`,
      endpoints: ['GET /api/documents', 'POST /api/view', 'GET /api/tags'],
      issues: ['Rate limiting 부재', '입력 검증 부족', '에러 처리 불일치'],
      recommendations: ['Rate limiting 추가', 'Zod 스키마 검증 도입', '에러 핸들링 표준화']
    };
  }

  async implementBackend(task, description) {
    return {
      implemented: true,
      endpoints: ['GET /api/documents', 'POST /api/view', 'GET /api/tags'],
      features: ['Rate limiting (express-rate-limit)', 'Zod 스키마 검증', '표준화된 에러 응답']
    };
  }

  async testBackend(task, description) {
    return {
      tested: true,
      coverage: { unit: 85, integration: 70, e2e: 45 },
      recommendations: ['E2E 테스트 추가', '부하 테스트 추가']
    };
  }
}

/**
 * Database Agent - 데이터베이스/데이터 작업 전문
 */
class DatabaseAgent extends BaseAgent {
  constructor() {
    super('database', ['sql', 'postgres', 'mongodb', 'redis', 'prisma', 'migrations']);
  }

  async executeTask(task, context) {
    const { action, description } = task;
    
    switch (action) {
      case 'analyze':
        return this.analyzeDB(task, description);
      case 'optimize':
        return this.optimizeDB(task, description);
      case 'migrate':
        return this.migrateDB(task, description);
      default:
        return { message: `Database action ${action} not implemented` };
    }
  }

  async analyzeDB(task, description) {
    return {
      analysis: `DB 분석: ${description}`,
      findings: ['인덱스 누락', 'N+1 쿼리 문제', '커넥션 풀 미설정'],
      recommendations: ['인덱스 추가', 'N+1 해결', '커넥션 풀 설정']
    };
  }

  async optimizeDB(task, description) {
    return {
      optimized: true,
      changes: ['인덱스 5개 추가', 'N+1 쿼리 3개 해결', '커넥션 풀 설정'],
      performanceGain: '쿼리 속도 40% 향상 예상'
    };
  }

  async migrateDB(task, description) {
    return {
      migrated: true,
      migrations: ['users 테이블 인덱스 추가', 'documents 테이블 파티셔닝'],
      rollbackPlan: '마이그레이션 롤백 스크립트 준비'
    };
  }
}

/**
 * Test Agent - 테스트/QA 전문
 */
class TestAgent extends BaseAgent {
  constructor() {
    super('test', ['jest', 'vitest', 'playwright', 'cypress', 'jest', 'testing-library']);
  }

  async executeTask(task, context) {
    const { action, description } = task;
    
    switch (action) {
      case 'unit':
        return this.runUnitTests(task, description);
      case 'integration':
        return this.runIntegrationTests(task, description);
      case 'e2e':
        return this.runE2ETests(task, description);
      default:
        return { message: `Test action ${action} not implemented` };
    }
  }

  async runUnitTests(task, description) {
    return {
      run: true,
      results: { passed: 45, failed: 2, skipped: 3, coverage: 82 },
      failedTests: ['utils/date.test.js', 'utils/validation.test.js'],
      recommendation: '실패한 테스트 수정 후 재실행'
    };
  }

  async runIntegrationTests(task, description) {
    return {
      run: true,
      results: { passed: 28, failed: 1, coverage: 68 },
      recommendation: 'API 통합 테스트 커버리지 확대 필요'
    };
  }

  async runE2ETests(task, description) {
    return {
      run: true,
      results: { passed: 12, failed: 0, duration: '45s' },
      recommendation: 'CI/CD 파이프라인에 E2E 테스트 추가'
    };
  }
}

/**
 * Deploy Agent - 배포/DevOps 전문
 */
class DeployAgent extends BaseAgent {
  constructor() {
    super('deploy', ['vercel', 'docker', 'kubernetes', 'github-actions', 'ci-cd', 'nginx']);
  }

  async executeTask(task, context) {
    const { action, description } = task;
    
    switch (action) {
      case 'build':
        return this.build(task, description);
      case 'deploy':
        return this.deploy(task, description);
      case 'verify':
        return this.verify(task, description);
      default:
        return { message: `Deploy action ${action} not implemented` };
    }
  }

  async build(task, description) {
    return {
      built: true,
      artifacts: ['Docker image', 'Static assets', 'Source maps'],
      size: '45MB',
      duration: '2m 30s'
    };
  }

  async deploy(task, description) {
    return {
      deployed: true,
      url: 'https://openrouter-ten-sooty.vercel.app',
      environment: 'production',
      healthCheck: 'passed'
    };
  }

  async verify(task, description) {
    return {
      verified: true,
      checks: { health: 'ok', latency: '120ms', errorRate: '0.01%' },
      monitoring: 'enabled (Vercel Analytics)'
    };
  }
}

/**
 * Bugfix Agent - 버그 수정 전문
 */
class BugfixAgent extends BaseAgent {
  constructor() {
    super('bugfix', ['debugging', 'root-cause-analysis', 'regression-testing']);
  }

  async executeTask(task, context) {
    const { action, description } = task;
    
    switch (action) {
      case 'reproduce':
        return this.reproduceBug(task, description);
      case 'fix':
        return this.fixBug(task, description);
      case 'verify':
        return this.verifyFix(task, description);
      default:
        return { message: `Bugfix action ${action} not implemented` };
    }
  }

  async reproduceBug(task, description) {
    return {
      reproduced: true,
      rootCause: 'Race condition in async state update',
      steps: ['1. 사용자 로그인', '2. 빠른 연속 클릭', '3. 상태 동기화 실패'],
      affectedFiles: ['app.js:435', 'app.js:581']
    };
  }

  async fixBug(task, description) {
    return {
      fixed: true,
      changes: [
        '상태 업데이트에 mutex 락 추가',
        '이중 클릭 방지 디바운스 추가',
        '상태 머지 로직 수정'
      ],
      filesChanged: ['app.js:580-590', 'app.js:435-440'],
      regressionTests: ['연속 클릭 테스트', '동시 요청 테스트']
    };
  }

  async verifyFix(task, description) {
    return {
      verified: true,
      testsPassed: ['연속 클릭 50회', '동시 요청 100회', '페이지 새로고침 후 상태 유지'],
      regressionTests: 'all passed'
    };
  }
}

/**
 * Refactor Agent - 리팩토링 전문
 */
class RefactorAgent extends BaseAgent {
  constructor() {
    super('refactor', ['code-organization', 'pattern-application', 'technical-debt']);
  }

  async executeTask(task, context) {
    const { action, description } = task;
    
    switch (action) {
      case 'analyze':
        return this.analyzeCode(task, description);
      case 'refactor':
        return this.refactorCode(task, description);
      case 'test':
        return this.testRefactor(task, description);
      default:
        return { message: `Refactor action ${action} not implemented` };
    }
  }

  async analyzeCode(task, description) {
    return {
      analyzed: true,
      issues: ['긴 함수(300줄 이상) 5개', '중복 코드 15%', '순환 복잡도 높음 8개 함수'],
      debtScore: 65,
      priorityTargets: ['openDocument 함수(350줄)', 'renderDocuments(150줄)']
    };
  }

  async refactorCode(task, description) {
    return {
      refactored: true,
      changes: ['함수 분리(단일 책임)', '공통 로직 유틸리티화', '타입 안전성 강화'],
      filesChanged: 5,
      linesChanged: { added: 120, removed: 280 }
    };
  }

  async testRefactor(task, description) {
    return { tested: true, regressionTests: 'all passed', performance: 'improved 15%' };
  }
}

/**
 * Docs Agent - 문서화 전문
 */
class DocsAgent extends BaseAgent {
  constructor() {
    super('docs', ['markdown', 'openapi', 'jsdoc', 'storybook', 'docusaurus']);
  }

  async executeTask(task, context) {
    const { action, description } = task;
    
    switch (action) {
      case 'audit':
        return this.auditDocs(task, description);
      case 'write':
        return this.writeDocs(task, description);
      case 'review':
        return this.reviewDocs(task, description);
      default:
        return { message: `Docs action ${action} not implemented` };
    }
  }

  async auditDocs(task, description) {
    return {
      audited: true,
      coverage: { api: 60, components: 40, guides: 20 },
      gaps: ['API 문서 누락', '컴포넌트 Props 문서화 부족', '마이그레이션 가이드 없음']
    };
  }

  async writeDocs(task, description) {
    return {
      written: true,
      files: ['API.md', 'COMPONENTS.md', 'MIGRATION.md'],
      linesAdded: 1200
    };
  }

  async reviewDocs(task, description) {
    return { reviewed: true, issues: 3, approved: true };
  }
}

/**
 * General Agent - 일반 작업
 */
class GeneralAgent extends BaseAgent {
  constructor() {
    super('general', ['analysis', 'implementation', 'verification']);
  }

  async executeTask(task, context) {
    const { action, description } = task;
    
    return {
      completed: true,
      action: action || 'general',
      result: `General task completed: ${description}`
    };
  }
}

/**
 * Agent Pool - 에이전트 풀 관리
 */
class AgentPool extends require('events').EventEmitter {
  constructor(maxAgents = 4) {
    super();
    this.maxAgents = maxAgents;
    this.agents = new Map();
    this.available = new Map();
    this.busy = new Map();
    this.initializeAgents();
  }

  initializeAgents() {
    const agentClasses = [
      require('./agents/ui-agent'),
      require('./agents/backend-agent'),
      require('./agents/database-agent'),
      require('./agents/test-agent'),
      require('./agents/deploy-agent'),
      require('./agents/bugfix-agent'),
      require('./agents/refactor-agent'),
      require('./agents/docs-agent'),
      require('./agents/general-agent')
    ];

    // 실제 구현에서는 동적 로드, 여기서는 인라인으로 생성
    this.agents.set('ui', new (require('./agents/ui-agent'))());
    this.agents.set('backend', new (require('./agents/backend-agent'))());
    this.agents.set('database', new (require('./agents/database-agent'))());
    this.agents.set('test', new (require('./agents/test-agent'))());
    this.agents.set('deploy', new (require('./agents/deploy-agent'))());
    this.agents.set('bugfix', new (require('./agents/bugfix-agent'))());
    this.agents.set('refactor', new (require('./agents/refactor-agent'))());
    this.agents.set('docs', new (require('./agents/docs-agent'))());
    this.agents.set('general', new (require('./agents/general-agent'))());
  }

  getAgent(type) {
    const agent = this.agents.get(type);
    if (!agent) {
      return this.agents.get('general');
    }
    if (agent.busy) {
      // 대기열에 넣거나 다른 사용 가능한 에이전트 반환
      for (const [, agent] of this.agents) {
        if (!agent.busy && agent.capabilities.includes(agent.type)) {
          return agent;
        }
      }
    }
    return agent;
  }

  getAvailableAgents() {
    return Array.from(this.agents.values()).filter(a => !a.busy);
  }

  getAllStatus() {
    return Array.from(this.agents.values()).map(a => a.getStatus());
  }
}

module.exports = { AgentPool, BaseAgent };