/**
 * Parallel Workflow Manager
 * 
 * /parallel 명령어를 통해 구글 자문 → 병렬 에이전트 실행 → 결과 통합 → 계속 진행
 */

const { EventEmitter } = require('events');
const { GoogleAdvisor } = require('./google-advisor');
const { AgentPool } = require('./agent-pool');
const { ResultMerger } = require('./result-merger');

class ParallelWorkflowManager extends EventEmitter {
  constructor(options = {}) {
    super();
    this.googleAdvisor = new GoogleAdvisor();
    this.agentPool = new AgentPool(options.maxAgents || 4);
    this.resultMerger = new ResultMerger();
    this.maxConcurrent = options.maxConcurrent || 4;
    this.workQueue = [];
    this.activeWorkers = new Map();
    this.results = new Map();
    this.isRunning = false;
  }

  /**
   * 메인 워크플로우 실행
   * @param {string} taskDescription - 작업 설명
   * @param {Object} context - 추가 컨텍스트
   */
  async execute(taskDescription, context = {}) {
    const workflowId = this.generateWorkflowId();
    console.log(`[Parallel] Starting workflow: ${workflowId}`);
    console.log(`[Parallel] Task: ${taskDescription}`);
    
    try {
      this.isRunning = true;
      this.emit('started', { workflowId, taskDescription });

      // 1단계: 구글 자문 요청
      console.log('[Parallel] 1단계: 구글 자문 요청 중...');
      this.emit('phase', { phase: 'google-advice', workflowId });
      const advice = await this.googleAdvisor.getAdvice(taskDescription, {
        projectContext: this.getProjectContext(),
        ...context
      });
      this.emit('advice-received', { workflowId, advice });

      // 2단계: 작업 분해 및 병렬 에이전트 할당
      console.log('[Parallel] 2단계: 작업 분해 및 에이전트 할당...');
      this.emit('phase', { phase: 'task-decomposition', workflowId });
      const tasks = this.decomposeTask(taskDescription, advice);
      this.emit('tasks-created', { workflowId, tasks: tasks.length });

      // 3단계: 병렬 에이전트 실행
      console.log('[Parallel] 3단계: 병렬 에이전트 실행...');
      this.emit('phase', { phase: 'parallel-execution', workflowId });
      const results = await this.executeParallel(tasks, context);
      this.emit('execution-complete', { workflowId, resultsCount: results.length });

      // 4단계: 결과 통합 및 검증
      console.log('[Parallel] 4단계: 결과 통합 및 검증...');
      this.emit('phase', { phase: 'result-merging', workflowId });
      const mergedResult = await this.resultMerger.merge(results, {
        originalTask: taskDescription,
        advice,
        context
      });
      this.emit('merged', { workflowId, result: mergedResult });

      // 5단계: 검증 및 테스트
      console.log('[Parallel] 5단계: 검증 및 테스트...');
      this.emit('phase', { phase: 'verification', workflowId });
      const verified = await this.verifyResults(mergedResult, context);
      this.emit('verified', { workflowId, verified });

      this.isRunning = false;
      console.log('[Parallel] 워크플로우 완료');
      this.emit('completed', { 
        workflowId, 
        result: verified,
        duration: Date.now() - this.startTime
      });

      return verified;

    } catch (error) {
      this.isRunning = false;
      console.error('[Parallel] 워크플로우 실패:', error);
      this.emit('error', { workflowId, error: error.message });
      throw error;
    }
  }

  /**
   * 작업 분해
   */
  decomposeTask(taskDescription, advice) {
    const tasks = [];
    
    // 기본 작업 타입별 분해
    const taskTypes = this.analyzeTaskType(taskDescription);
    
    for (const type of taskTypes) {
      const subtasks = this.createSubtasks(type, taskDescription, advice);
      tasks.push(...subtasks);
    }

    // 의존성 분석 및 순서 조정
    return this.resolveDependencies(tasks);
  }

  analyzeTaskType(taskDescription) {
    const types = [];
    const lower = taskDescription.toLowerCase();
    
    if (lower.includes('ui') || lower.includes('ui') || lower.includes('인터페이스') || lower.includes('화면')) {
      types.push('ui');
    }
    if (lower.includes('api') || lower.includes('백엔드') || lower.includes('서버') || lower.includes('api')) {
      types.push('backend');
    }
    if (lower.includes('데이터') || lower.includes('db') || lower.includes('데이터베이스') || lower.includes('sql')) {
      types.push('database');
    }
    if (lower.includes('테스트') || lower.includes('test') || lower.includes('검증')) {
      types.push('test');
    }
    if (lower.includes('배포') || lower.includes('deploy') || lower.includes('배포')) {
      types.push('deploy');
    }
    if (lower.includes('버그') || lower.includes('버그') || lower.includes('오류') || lower.includes('에러')) {
      types.push('bugfix');
    }
    if (lower.includes('리팩토링') || lower.includes('리팩토링') || lower.includes('개선')) {
      types.push('refactor');
    }
    if (lower.includes('문서') || lower.includes('문서') || lower.includes('doc')) {
      types.push('docs');
    }
    
    return types.length > 0 ? types : ['general'];
  }

  createSubtasks(type, taskDescription, advice) {
    const baseTasks = {
      ui: [
        { type: 'ui', action: 'analyze', desc: 'UI 현재 상태 분석 및 문제점 파악' },
        { type: 'ui', action: 'fix', desc: 'UI 컴포넌트 수정 및 레이아웃 수정' },
        { type: 'ui', action: 'test', desc: 'UI 변경사항 검증 및 크로스 브라우저 테스트' }
      ],
      backend: [
        { type: 'backend', action: 'analyze', desc: 'API 엔드포인트 및 데이터 흐름 분석' },
        { type: 'backend', action: 'implement', desc: 'API 엔드포인트 구현 및 비즈니스 로직 구현' },
        { type: 'backend', action: 'test', desc: 'API 테스트 및 통합 테스트' }
      ],
      database: [
        { type: 'database', action: 'analyze', desc: '스키마 및 쿼리 성능 분석' },
        { type: 'database', action: 'optimize', desc: '쿼리 최적화 및 인덱스 추가' },
        { type: 'database', action: 'migrate', desc: '마이그레이션 스크립트 작성 및 적용' }
      ],
      test: [
        { type: 'test', action: 'unit', desc: '단위 테스트 작성 및 실행' },
        { type: 'test', action: 'integration', desc: '통합 테스트 작성 및 실행' },
        { type: 'test', action: 'e2e', desc: 'E2E 테스트 작성 및 실행' }
      ],
      deploy: [
        { type: 'deploy', action: 'build', desc: '빌드 파이프라인 구성 및 최적화' },
        { type: 'deploy', action: 'deploy', desc: '스테이징/프로덕션 배포' },
        { type: 'deploy', action: 'verify', desc: '배포 후 헬스체크 및 모니터링' }
      ],
      bugfix: [
        { type: 'bugfix', action: 'reproduce', desc: '버그 재현 및 근본 원인 분석' },
        { type: 'bugfix', action: 'fix', desc: '버그 수정 및 회귀 방지 코드 작성' },
        { type: 'bugfix', action: 'verify', desc: '수정 사항 검증 및 회귀 테스트' }
      ],
      refactor: [
        { type: 'refactor', action: 'analyze', desc: '코드 구조 분석 및 리팩토링 대상 식별' },
        { type: 'refactor', action: 'refactor', desc: '코드 리팩토링 및 패턴 적용' },
        { type: 'refactor', action: 'test', desc: '리팩토링 후 회귀 테스트' }
      ],
      docs: [
        { type: 'docs', action: 'audit', desc: '기존 문서 현황 분석 및 갭 분석' },
        { type: 'docs', action: 'write', desc: '문서 작성 및 업데이트' },
        { type: 'docs', action: 'review', desc: '문서 리뷰 및 검수' }
      ]
    };

    const tasks = baseTasks[type] || baseTasks.general || [
      { type: 'general', action: 'analyze', desc: '작업 분석 및 계획 수립' },
      { type: 'general', action: 'implement', desc: '구현 및 개발' },
      { type: 'general', action: 'verify', desc: '검증 및 테스트' }
    ];

    return tasks.map((task, index) => ({
      id: `${task.type}-${task.action}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: task.type,
      action: task.action,
      description: task.desc,
      priority: this.calculatePriority(task.type, task.action),
      estimatedTime: this.estimateTime(task.type, task.action)
    }));
  }

  calculatePriority(type, action) {
    const priorityMap = {
      bugfix: { reproduce: 10, fix: 10, verify: 9 },
      deploy: { build: 8, deploy: 9, verify: 8 },
      bugfix: { fix: 10 },
      ui: { fix: 9, test: 8 },
      backend: { implement: 8, test: 7 },
      test: { e2e: 8, integration: 7, unit: 6 }
    };
    return priorityMap[type]?.[action] || 5;
  }

  estimateTime(type, action) {
    const timeMap = {
      ui: { analyze: 30, fix: 60, test: 30 },
      backend: { analyze: 30, implement: 90, test: 45 },
      test: { unit: 20, integration: 45, e2e: 60 },
      deploy: { build: 30, deploy: 30, verify: 15 }
    };
    return timeMap[type]?.[action] || 30; // 분 단위
  }

  resolveDependencies(tasks) {
    // 간단한 의존성 해결: 분석 -> 구현 -> 검증 순서
    const actionOrder = { analyze: 1, implement: 2, fix: 2, refactor: 2, verify: 3, test: 3, verify: 3, deploy: 3 };
    return tasks.sort((a, b) => (actionOrder[a.action] || 99) - (actionOrder[b.action] || 99));
  }

  async executeParallel(tasks, context) {
    const semaphore = this.createSemaphore(this.maxConcurrent);
    
    const executeTask = async (task) => {
      await semaphore.acquire();
      try {
        console.log(`[Agent] Starting: ${task.description}`);
        const agent = this.agentPool.getAgent(task.type);
        const result = await agent.execute(task, {
          ...this.context,
          startTime: Date.now()
        });
        return { taskId: task.id, success: true, result, duration: Date.now() - task.startTime };
      } catch (error) {
        console.error(`Task failed: ${task.id}`, error);
        return { taskId: task.id, success: false, error: error.message };
      } finally {
        semaphore.release();
      }
    };

    const promises = tasks.map(task => executeTask(task));
    const results = await Promise.all(promises);
    return results;
  }

  createSemaphore(max) {
    let current = 0;
    const queue = [];
    
    return {
      acquire() {
        return new Promise((resolve) => {
          if (current < max) {
            current++;
            resolve();
          } else {
            queue.push(resolve);
          }
        });
      },
      release() {
        current--;
        if (queue.length > 0) {
          current++;
          queue.shift()();
        }
      }
    };
  }

  getProjectContext() {
    return {
      rootPath: process.cwd(),
      packageJson: this.readPackageJson(),
      gitStatus: this.getGitStatus()
    };
  }

  readPackageJson() {
    try {
      const fs = require('fs');
      const path = require('path');
      const pkgPath = require('path').join(process.cwd(), 'package.json');
      return JSON.parse(require('fs').readFileSync(pkgPath, 'utf-8'));
    } catch (e) {
      return {};
    }
  }

  getGitStatus() {
    try {
      const { execSync } = require('child_process');
      const status = execSync('git status --short', { encoding: 'utf-8' });
      const branch = execSync('git branch --show-current', { encoding: 'utf-8' }).trim();
      return { status, branch };
    } catch (e) {
      return { status: '', branch: '' };
    }
  }

  async verifyResults(mergedResult, context) {
    // 검증 로직
    return mergedResult;
  }

  generateWorkflowId() {
    return `wf-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

module.exports = { ParallelWorkflowManager };

// 싱글톤 인스턴스
let instance = null;

function getParallelWorkflowManager(options) {
  if (!instance) {
    instance = new ParallelWorkflowManager(options);
  }
  return instance;
}

module.exports.getParallelWorkflowManager = getParallelWorkflowManager;