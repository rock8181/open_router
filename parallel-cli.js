/**
 * Parallel CLI - /parallel 명령어 진입점
 * 
 * 사용법:
 *   npx parallel "작업 설명"
 *   parallel "UI 깨짐 문제 수정하고 전체 플로우 테스트해줘"
 *   
 * 환경 변수:
 *   GOOGLE_API_KEY - Google Custom Search API 키
 *   GOOGLE_CX - Google Custom Search Engine ID
 */

const { ParallelWorkflowManager, getParallelWorkflowManager } = require('./parallel-workflow');
const { GoogleAdvisor } = require('./google-advisor');
const { AgentPool } = require('./agent-pool');
const { ResultMerger } = require('./result-merger');
const fs = require('fs');
const path = require('path');

class ParallelCLI {
  constructor() {
    this.workflowManager = null;
    this.verbose = false;
    this.dryRun = false;
    this.maxAgents = 4;
    this.showHelp = false;
    this.showVersion = false;
    this.task = null;
  }

  async run(args) {
    this.parseArgs(args);
    
    if (this.showHelp) {
      this.printHelp();
      return;
    }

    if (this.showVersion) {
      console.log('Parallel CLI v1.0.0');
      return;
    }

    if (!this.task) {
      console.error('Error: 작업 설명이 필요합니다.');
      console.log('Usage: parallel "작업 설명"');
      process.exit(1);
    }

    console.log('\n🚀 Parallel Workflow 시작');
    console.log('='.repeat(50));
    console.log(`작업: ${this.task}`);
    console.log('');

    const startTime = Date.now();

    try {
      const manager = require('./parallel-workflow').getParallelWorkflowManager({
        maxAgents: this.maxAgents,
        maxConcurrent: this.maxConcurrent
      });

      this.setupEventListeners(manager);

      console.log('\n🚀 Parallel Workflow 시작');
      console.log('='.repeat(50));

      const result = await manager.execute(this.task, {
        verbose: this.verbose,
        dryRun: this.dryRun,
        projectPath: process.cwd()
      });

      const duration = Date.now() - startTime;
      this.printResults(result, duration);

      if (result.success === false && !result.partialSuccess) {
        process.exit(1);
      }

    } catch (error) {
      console.error('\n❌ 워크플로우 실패:', error.message);
      if (this.verbose) console.error(error.stack);
      process.exit(1);
    }
  }

  parseArgs(args) {
    this.task = null;
    this.verbose = false;
    this.dryRun = false;
    this.maxAgents = 4;
    this.showHelp = false;
    this.showVersion = false;

    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      
      if (arg === '-h' || arg === '--help') {
        this.showHelp = true;
      } else if (arg === '-v' || arg === '--verbose') {
        this.verbose = true;
      } else if (arg === '--dry-run') {
        this.dryRun = true;
      } else if (arg === '--max-agents' && i + 1 < args.length) {
        this.maxAgents = parseInt(args[++i], 10);
      } else if (arg === '--version' || arg === '-V') {
        this.showVersion = true;
      } else if (!arg.startsWith('-') && !this.task) {
        this.task = arg;
      } else if (!arg.startsWith('-') && this.task) {
        this.task += ' ' + arg;
      }
    }
  }

  setupEventListeners(manager) {
    manager.on('started', ({ workflowId, taskDescription }) => {
      console.log(`\n📋 워크플로우 시작: ${workflowId}`);
      console.log(`   작업: ${this.task}\n`);
    });

    manager.on('phase', ({ phase, workflowId }) => {
      const phaseNames = {
        'google-advice': '🔍 구글 자문 조회',
        'task-decomposition': '📋 작업 분해',
        'parallel-execution': '⚡ 병렬 실행',
        'result-merging': '🔄 결과 통합',
        'verification': '✅ 검증'
      };
      console.log(`\n📍 ${phaseNames[phase] || phase}...`);
    });

    manager.on('advice-received', ({ workflowId, advice }) => {
      if (this.verbose) {
        console.log('\n📋 구글 자문 요약:');
        console.log(`   ${advice.summary}`);
        if (advice.warnings?.length) {
          console.log('   ⚠️ 경고:', advice.warnings.join(', '));
        }
      }
    });

    manager.on('tasks-created', ({ workflowId, tasks }) => {
      console.log(`\n📋 ${tasks.length}개 작업 생성됨`);
      if (this.verbose) {
        tasks.forEach((t, i) => console.log(`  ${i+1}. [${t.type}] ${t.description}`));
      }
    });

    manager.on('execution-complete', ({ workflowId, resultsCount }) => {
      console.log(`\n✅ ${resultsCount}개 작업 실행 완료`);
    });

    manager.on('merged', ({ workflowId, result }) => {
      console.log('\n🔄 결과 통합 완료');
    });

    manager.on('verified', ({ workflowId, verified }) => {
      console.log('\n✅ 검증 완료');
    });

    manager.on('error', ({ workflowId, error }) => {
      console.error(`\n❌ 오류 발생: ${error}`);
    });

    manager.on('completed', ({ workflowId, result, duration }) => {
      console.log('\n' + '='.repeat(50));
      console.log('🎉 워크플로우 완료!');
      console.log(`⏱️  소요 시간: ${(duration / 1000).toFixed(1)}초`);
      console.log('='.repeat(50));
    });
  }

  printResults(result, duration) {
    console.log('\n' + '='.repeat(60));
    console.log('📊 실행 결과 요약');
    console.log('='.repeat(60));

    console.log(`\n✅ 성공: ${result.metadata?.successful || 0}개`);
    console.log(`❌ 실패: ${result.metadata?.failed || 0}개`);
    console.log(`⏱️  소요 시간: ${(duration / 1000).toFixed(1)}초`);

    if (result.metadata?.warnings?.length) {
      console.log('\n⚠️ 경고:');
      result.metadata.warnings.forEach(w => console.log(`  ⚠️ ${w}`));
    }

    if (result.errors && result.errors.length > 0) {
      console.log('\n❌ 오류:');
      result.errors.forEach(e => console.log(`  ❌ ${e.taskId}: ${e.error}`));
    }

    if (result.data) {
      console.log('\n📄 결과 데이터:');
      if (result.data.files) console.log(`  📁 파일: ${result.data.files.size || 0}개`);
      if (result.data.changes) console.log(`  📝 변경: ${result.data.changes?.length || 0}개`);
      if (result.data.analyses) console.log(`  📊 분석: ${result.data.analyses?.length || 0}개`);
      if (result.data.fixes) console.log(`  🔧 수정: ${result.data.fixes?.length || 0}개`);
    }

    if (result.advice) {
      console.log('\n💡 구글 자문 요약:');
      if (result.advice.summary) console.log(`  ${result.advice.summary}`);
      if (result.advice.recommendations?.length) {
        console.log('  권장사항:');
        result.advice.recommendations.slice(0, 3).forEach(r => console.log(`  • ${r}`));
      }
    }

    console.log('\n' + '='.repeat(50));
    console.log(result.success ? '✅ 완료' : (result.partialSuccess ? '⚠️ 부분 성공' : '❌ 실패'));
    console.log('='.repeat(50));
  }

  printHelp() {
    console.log(`
🚀 Parallel CLI - 병렬 워크플로우 실행 도구

사용법:
  parallel "작업 설명" [옵션]

예시:
  parallel "UI 깨짐 문제 수정하고 전체 플로우 테스트해줘"
  parallel "API 엔드포인트 구현하고 테스트 작성해줘" --verbose
  parallel "버그 수정하고 회귀 테스트 돌려줘" --max-agents 2

옵션:
  -h, --help          도움말 표시
  -v, --verbose       상세 출력
  --dry-run           실제 실행 없이 시뮬레이션만
  --max-agents N      최대 동시 에이전트 수 (기본: 4)
  -V, --version       버전 표시

환경 변수:
  GOOGLE_API_KEY    Google Custom Search API 키
  GOOGLE_CX         Custom Search Engine ID

예시:
  # UI 버그 수정 및 테스트
  parallel "UI 깨짐 문제 수정하고 전체 플로우 테스트해줘" --verbose

  # API 구현 및 테스트
  parallel "API 엔드포인트 구현하고 테스트 작성해줘" --max-agents 3

  # 버그 수정 및 검증
  parallel "버그 수정하고 회귀 테스트 돌려줘" --verbose
`);
  }

  printResults(result, duration) {
    console.log('\n' + '='.repeat(60));
    console.log('📊 실행 결과 요약');
    console.log('='.repeat(60));

    console.log(`\n✅ 성공: ${result.metadata?.successful || 0}개`);
    console.log(`❌ 실패: ${result.metadata?.failed || 0}개`);
    console.log(`⏱️  소요 시간: ${(duration / 1000).toFixed(1)}초`);

    if (result.metadata?.warnings?.length) {
      console.log('\n⚠️ 경고:');
      result.metadata.warnings.forEach(w => console.log(`  ⚠️ ${w}`));
    }

    if (result.errors && result.errors.length > 0) {
      console.log('\n❌ 오류:');
      result.errors.forEach(e => console.log(`  ❌ ${e.taskId}: ${e.error}`));
    }

    if (result.data) {
      console.log('\n📄 결과 데이터:');
      if (result.data.files) console.log(`  📁 파일: ${result.data.files.size || 0}개`);
      if (result.data.changes) console.log(`  📝 변경: ${result.data.changes?.length || 0}개`);
      if (result.data.analyses) console.log(`  📊 분석: ${result.data.analyses?.length || 0}개`);
      if (result.data.fixes) console.log(`  🔧 수정: ${result.data.fixes?.length || 0}개`);
    }

    if (result.advice) {
      console.log('\n💡 구글 자문 요약:');
      if (result.advice.summary) console.log(`  ${result.advice.summary}`);
      if (result.advice.recommendations?.length) {
        console.log('  권장사항:');
        result.advice.recommendations.slice(0, 3).forEach(r => console.log(`  • ${r}`));
      }
    }

    console.log('\n' + '='.repeat(50));
    console.log(result.success ? '✅ 완료' : (result.partialSuccess ? '⚠️ 부분 성공' : '❌ 실패'));
    console.log('='.repeat(50));
  }

  printHelp() {
    console.log(`
🚀 Parallel CLI - 병렬 워크플로우 실행 도구

사용법:
  parallel "작업 설명" [옵션]

예시:
  parallel "UI 깨짐 문제 수정하고 전체 플로우 테스트해줘"
  parallel "API 엔드포인트 구현하고 테스트 작성해줘" --verbose
  parallel "버그 수정하고 회귀 테스트 돌려줘" --max-agents 2

옵션:
  -h, --help          도움말 표시
  -v, --verbose       상세 출력
  --dry-run           실제 실행 없이 시뮬레이션만
  --max-agents N      최대 동시 에이전트 수 (기본: 4)
  -V, --version       버전 표시

환경 변수:
  GOOGLE_API_KEY    Google Custom Search API 키
  GOOGLE_CX         Custom Search Engine ID

예시:
  # UI 버그 수정 및 테스트
  parallel "UI 깨짐 문제 수정하고 전체 플로우 테스트해줘" --verbose

  # API 구현 및 테스트
  parallel "API 엔드포인트 구현하고 테스트 작성해줘" --max-agents 3

  # 버그 수정 및 검증
  parallel "버그 수정하고 회귀 테스트 돌려줘" --verbose
`);
  }
}

async function main() {
  const cli = new ParallelCLI();
  await cli.run(process.argv.slice(2));
}

if (require.main === module) {
  main().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
}

module.exports = { ParallelCLI };