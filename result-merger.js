/**
 * Result Merger
 * 
 * 병렬 에이전트 실행 결과들을 통합, 검증, 병합하는 모듈
 */

const { EventEmitter } = require('events');

class ResultMerger extends EventEmitter {
  constructor(options = {}) {
    super();
    this.conflictResolution = options.conflictResolution || 'priority'; // 'priority', 'latest', 'merge', 'manual'
    this.deduplication = options.deduplication !== false;
    this.validationRules = options.validationRules || [];
  }

  /**
   * 여러 에이전트 결과를 통합
   */
  async merge(results, context = {}) {
    const startTime = Date.now();
    console.log(`[ResultMerger] ${results.length}개 결과 통합 시작`);

    // 1. 성공/실패 분리
    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    console.log(`[ResultMerger] 성공: ${successful.length}, 실패: ${failed.length}`);

    // 2. 성공한 결과들 통합
    const merged = await this.mergeSuccessful(successful);

    // 3. 실패한 결과 처리
    const failedResults = this.processFailed(failed);

    // 3. 중복 제거 및 병합
    const mergedResult = await this.mergeResults(successful.map(r => r.result));

    // 4. 검증 규칙 적용
    const validated = await this.validate(merged, failedResults);

    // 6. 메타데이터 추가
    const finalResult = {
      success: failed.length === 0,
      partialSuccess: failed.length > 0 && successful.length > 0,
      data: validated.data,
      metadata: {
        totalTasks: successful.length + failed.length,
        successful: successful.length,
        failed: failed.length,
        duration: Date.now() - this.startTime || 0,
        timestamp: new Date().toISOString(),
        warnings: this.collectWarnings(successful, failedResults)
      },
      errors: failed.map(f => ({ taskId: f.taskId, error: f.error })),
      advice: validated.advice || {}
    };

    console.log(`[ResultMerger] 통합 완료 (${Date.now() - startTime}ms)`);
    this.emit('merged', { result: finalResult });

    return finalResult;
  }

  /**
   * 성공한 결과들 병합
   */
  async mergeSuccessful(results) {
    const merged = {
      files: new Map(),
      changes: [],
      analyses: [],
      fixes: [],
      tests: [],
      deployments: [],
      documentation: [],
      analyses: [],
      metadata: {}
    };

    for (const result of results) {
      const data = result.result;
      if (!data) continue;

      // 타입별 병합
      if (data.files) this.mergeFiles(merged.files, data.files);
      if (data.changes) merged.changes.push(...data.changes);
      if (data.analysis) merged.analyses.push(data.analysis);
      if (data.changes) merged.changes.push(...data.changes);
      if (data.fixes) merged.fixes.push(...data.fixes);
      if (data.tests) merged.tests.push(data.tests);
      if (data.deployments) merged.deployments.push(data.deployments);
      if (data.documentation) merged.documentation.push(...data.documentation);
      if (data.analysis) merged.analyses.push(data.analysis);
      if (data.result) merged.analyses.push({ type: 'result', data: data.result });

      // 메타데이터 병합
      this.mergeMetadata(merged.metadata, data);
    }

    return merged;
  }

  mergeFiles(filesMap, newFiles) {
    for (const [path, content] of Object.entries(newFiles)) {
      if (!filesMap.has(path)) {
        filesMap.set(path, content);
      } else {
        // 충돌 해결: 최신 타임스탬프 우선
        const existing = filesMap.get(path);
        if (this.isNewer(newFiles[path], existing)) {
          filesMap.set(path, newFiles[path]);
        }
      }
    }
  }

  mergeMetadata(target, source) {
    if (!source) return;
    for (const [key, value] of Object.entries(source)) {
      if (key === 'files' || key === 'changes' || key === 'analysis' || 
          key === 'fixes' || key === 'tests' || key === 'deployments' || 
          key === 'documentation') continue;
      
      if (typeof value === 'object' && value !== null) {
        target[key] = { ...(target[key] || {}), ...value };
      } else {
        target[key] = value;
      }
    }
  }

  /**
   * 실패한 결과 처리
   */
  processFailed(failedResults) {
    return failedResults.map(f => ({
      taskId: f.taskId,
      error: f.error,
      retryable: this.isRetryable(f.error),
      severity: this.classifyError(f.error)
    }));
  }

  isRetryable(error) {
    const retryablePatterns = [
      'timeout', 'network', 'connection', 'temporary',
      'rate limit', 'rate limit', '503', '502', '504'
    ];
    const errorStr = String(error).toLowerCase();
    return retryablePatterns.some(p => errorStr.includes(p.toLowerCase()));
  }

  classifyError(error) {
    const errorStr = String(error).toLowerCase();
    if (errorStr.includes('permission') || errorStr.includes('unauthorized') || errorStr.includes('403')) return 'permission';
    if (errorStr.includes('not found') || errorStr.includes('404')) return 'not_found';
    if (errorStr.includes('timeout') || errorStr.includes('timeout')) return 'timeout';
    if (errorStr.includes('validation') || errorStr.includes('validation')) return 'validation';
    if (errorStr.includes('permission') || errorStr.includes('403')) return 'permission';
    return 'unknown';
  }

  async validate(merged, failedResults) {
    const validated = { ...merged, data: { ...merged } };
    const warnings = [];

    // 데이터 무결성 검증
    if (!merged.files || merged.files.size === 0) {
      validated.warnings = [...(validated.warnings || []), 'No files generated'];
    }

    // 변경사항 검증
    if (merged.changes && merged.changes.length === 0) {
      validated.warnings = [...(validated.warnings || []), 'No changes recorded'];
    }

    // 실패한 작업이 있고 성공한 것도 없는 경우
    // (이미 merged에서 처리됨)

    return validated;
  }

  collectWarnings(successful, failed) {
    const warnings = [];
    
    if (failed.length > 0) {
      warnings.push(`${failed.length}개 작업 실패`);
    }

    // 성공했지만 결과가 비어있는 경우
    for (const r of successful) {
      if (!r.result || Object.keys(r.result).length === 0) {
        warnings.push(`작업 ${r.taskId} 결과 비어있음`);
      }
    }

    return warnings;
  }

  collectWarnings(successful, failed) {
    const warnings = [];
    
    if (failed.length > 0) {
      warnings.push(`${failed.length}개 작업 실패`);
    }

    for (const r of successful) {
      if (!r.result || Object.keys(r.result).length === 0) {
        warnings.push(`작업 ${r.taskId} 결과 비어있음`);
      }
    }

    return warnings;
  }
}

module.exports = { ResultMerger };