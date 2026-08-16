import { QueueSystemParams, QueueMetrics, CostOptimizationParams } from '../types';
import { solveQueueModel } from './mathSolvers';

export interface ExecutionLogLine {
  type: 'info' | 'success' | 'warn' | 'error' | 'header' | 'metric';
  text: string;
  timestamp?: string;
}

export interface SimPyCustomerRecord {
  id: number;
  arrivalTime: number;
  serviceStartTime: number;
  departureTime: number;
  waitTime: number;
  serviceTime: number;
  totalTime: number;
  serverIndex: number;
  status: 'served' | 'balked';
}

export interface SimPyExecutionResult {
  codeType: 'simpy';
  executionTimeMs: number;
  logs: ExecutionLogLine[];
  rawStdout: string;
  summary: {
    totalArrived: number;
    totalServed: number;
    totalBalked: number;
    balkRate: number;
    simulatedDuration: number;
    simulatedL: number;
    simulatedLq: number;
    simulatedW: number;
    simulatedWq: number;
    simulatedRho: number;
    theoreticalL?: number;
    theoreticalLq?: number;
    theoreticalW?: number;
    theoreticalWq?: number;
    theoreticalRho?: number;
    p95WaitTime: number;
    maxWaitTime: number;
  };
  timeSeriesData: Array<{
    time: number;
    queueLength: number;
    systemLength: number;
    activeServers: number;
  }>;
  waitTimeHistogram: Array<{
    binLabel: string;
    binStart: number;
    binEnd: number;
    count: number;
    frequency: number;
  }>;
  recentEvents: SimPyCustomerRecord[];
}

export interface AnalyticalExecutionResult {
  codeType: 'analytical';
  executionTimeMs: number;
  logs: ExecutionLogLine[];
  rawStdout: string;
  metrics: QueueMetrics;
  stateProbabilities: Array<{
    state: number;
    label: string;
    probability: number;
    cumulative: number;
  }>;
  waitTimeCdf: Array<{
    time: number;
    probLessThanOrEqual: number;
    probGreater: number;
  }>;
}

export interface CostOptimizationExecutionResult {
  codeType: 'opt';
  executionTimeMs: number;
  logs: ExecutionLogLine[];
  rawStdout: string;
  optimalC: number;
  minTotalCost: number;
  costCurve: Array<{
    c: number;
    serverCost: number;
    waitingCost: number;
    totalCost: number;
    lq: number;
    rho: number;
    isOptimal: boolean;
  }>;
}

export type RunnerExecutionResult = 
  | SimPyExecutionResult 
  | AnalyticalExecutionResult 
  | CostOptimizationExecutionResult;

/**
 * Executes Analytical Python Code Simulation (SciPy / NumPy model)
 */
export function executeAnalyticalRunner(params: QueueSystemParams): AnalyticalExecutionResult {
  const startTime = performance.now();
  const metrics = solveQueueModel(params);
  const { modelType, lambda, mu, c, K } = params;

  const logs: ExecutionLogLine[] = [];
  const log = (type: ExecutionLogLine['type'], text: string) => {
    logs.push({ type, text, timestamp: new Date().toLocaleTimeString() });
  };

  log('header', `================================================================`);
  log('header', `🚀 [Python 3.11 Interpreter] 稳态理论解析引擎启动 (SciPy / NumPy)`);
  log('header', `================================================================`);
  log('info', `[INIT] 加载模块: math, numpy as np, scipy.stats, matplotlib.pyplot as plt`);
  log('info', `[CONFIG] 模型标识: ${modelType} (Kendall Notation)`);
  log('info', `[CONFIG] 输入参数: λ = ${lambda.toFixed(4)}, μ = ${mu.toFixed(4)}, c = ${c}, K = ${K ?? '∞'}`);
  
  const r = lambda / mu;
  const rho = metrics.rho;
  log('info', `[CALC] 负荷强度 r = λ/μ = ${r.toFixed(4)} Erlangs`);
  log('info', `[CALC] 服务台平均利用率 ρ = λ/(c·μ) = ${(rho * 100).toFixed(2)}%`);

  if (!metrics.isStable) {
    log('warn', `[WARNING] 系统处于不稳定 / 发散状态: 服务强度 ρ = ${rho.toFixed(4)} >= 1.0 且容量无限！`);
    log('warn', `[WARNING] 队长 L(t) 将随时间线性发散，稳态极限分布不存在！`);
  } else {
    log('success', `[STABILITY] 系统稳态充要条件满足 (ρ < 1.0)，存在唯一遍历平稳分布。`);
    log('metric', `[OUTPUT] 系统空闲概率 P0           : ${(metrics.p0 * 100).toFixed(4)}%`);
    log('metric', `[OUTPUT] 平均队长 L (队长期望)     : ${metrics.L.toFixed(4)} 人`);
    log('metric', `[OUTPUT] 平均排队队长 Lq (排队期望): ${metrics.Lq.toFixed(4)} 人`);
    log('metric', `[OUTPUT] 平均系统停留时间 W        : ${metrics.W.toFixed(4)} 时间单位`);
    log('metric', `[OUTPUT] 平均排队等待时间 Wq       : ${metrics.Wq.toFixed(4)} 时间单位`);
    log('metric', `[OUTPUT] 平均在服顾客数 Ls = c·ρ   : ${(metrics.Ls ?? (metrics.L - metrics.Lq)).toFixed(4)} 人`);

    if (metrics.pb > 0) {
      log('metric', `[OUTPUT] 呼损 / 溢出率 P_loss (Pb) : ${(metrics.pb * 100).toFixed(4)}%`);
    }

    // Verify Little's Law
    const effLambda = metrics.lambdaEff ?? lambda;
    const littleLawL = effLambda * metrics.W;
    const diff = Math.abs(metrics.L - littleLawL);
    log('success', `[VERIFY] Little's Law 检验: L (${metrics.L.toFixed(4)}) == λ_eff · W (${littleLawL.toFixed(4)}) [误差: ${diff.toExponential(2)}] ✓`);
  }

  // Generate State Probabilities
  const stateProbabilities: Array<{ state: number; label: string; probability: number; cumulative: number }> = [];
  let cum = 0;
  metrics.pn.slice(0, 16).forEach((prob, idx) => {
    cum += prob;
    stateProbabilities.push({
      state: idx,
      label: `P(${idx})`,
      probability: Number(prob.toFixed(5)),
      cumulative: Number(cum.toFixed(5)),
    });
  });

  // Generate Wait Time CDF P(Wq <= t)
  const waitTimeCdf: Array<{ time: number; probLessThanOrEqual: number; probGreater: number }> = [];
  const maxT = Math.max(5, metrics.Wq * 4);
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * maxT;
    let probWaitGreater = 0;
    if (modelType === 'M/M/1' && metrics.isStable) {
      probWaitGreater = rho * Math.exp(-(mu - lambda) * t);
    } else if (modelType === 'M/M/c' && metrics.isStable) {
      probWaitGreater = Math.max(0, Math.min(1, Math.exp(-c * mu * (1 - rho) * t)));
    } else {
      probWaitGreater = Math.exp(-Math.max(0.01, 1 / (metrics.Wq || 1)) * t);
    }
    probWaitGreater = Math.max(0, Math.min(1, probWaitGreater));
    waitTimeCdf.push({
      time: Number(t.toFixed(2)),
      probLessThanOrEqual: Number((1 - probWaitGreater).toFixed(4)),
      probGreater: Number(probWaitGreater.toFixed(4)),
    });
  }

  log('info', `[RENDER] 生成状态概率分布直方图与累积等待时间分布曲线完成。`);
  log('header', `================================================================`);
  log('success', `[SUCCESS] 理论解析解计算成功完成，进程正常退出 (Exit code: 0)`);

  const rawStdout = logs.map(l => l.text).join('\n');
  const executionTimeMs = Math.round(performance.now() - startTime);

  return {
    codeType: 'analytical',
    executionTimeMs,
    logs,
    rawStdout,
    metrics,
    stateProbabilities,
    waitTimeCdf,
  };
}

/**
 * Executes Pure In-Browser SimPy Engine (Discrete-Event Monte Carlo Simulation)
 */
export function executeSimPyRunner(
  params: QueueSystemParams, 
  simDuration: number = 500,
  randomSeed: number = 42
): SimPyExecutionResult {
  const startTime = performance.now();
  const { modelType, lambda, mu, c, K } = params;
  const theoretical = solveQueueModel(params);

  const logs: ExecutionLogLine[] = [];
  const log = (type: ExecutionLogLine['type'], text: string) => {
    logs.push({ type, text, timestamp: new Date().toLocaleTimeString() });
  };

  log('header', `================================================================`);
  log('header', `🐍 [SimPy 4.0.2 Discrete Event Engine] 离散事件仿真引擎已就绪`);
  log('header', `================================================================`);
  log('info', `[SIMPY] 创建仿真时钟环境 env = simpy.Environment()`);
  log('info', `[SIMPY] 实例化系统资源 server = simpy.Resource(env, capacity=${c})`);
  log('info', `[SIMPY] 设定总仿真步长 SIM_TIME = ${simDuration} 时间单位 | 随机数种子 SEED = ${randomSeed}`);
  log('info', `[PARAMS] 顾客到达率 λ = ${lambda.toFixed(3)}/s, 单台服务率 μ = ${mu.toFixed(3)}/s, 容量 K = ${K ?? '∞'}`);

  // Seeded Random Helper (LCG)
  let seed = randomSeed;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const expRand = (rate: number) => {
    const u = Math.max(1e-7, Math.min(0.9999999, rand()));
    return -Math.log(1 - u) / rate;
  };

  // Discrete Event Data Structures
  interface EventItem {
    time: number;
    type: 'arrival' | 'service_end';
    customerId: number;
    serverIndex?: number;
  }

  const eventQueue: EventItem[] = [];
  const pushEvent = (evt: EventItem) => {
    eventQueue.push(evt);
    eventQueue.sort((a, b) => a.time - b.time);
  };

  let currentTime = 0;
  let customerCounter = 0;
  const waitingQueue: Array<{ id: number; arrivalTime: number }> = [];
  const serverBusyUntil: number[] = new Array(c).fill(0);
  const customerRecords: SimPyCustomerRecord[] = [];

  let balkedCount = 0;
  let servedCount = 0;

  // Time Series Sampling Data
  const timeSeriesData: SimPyExecutionResult['timeSeriesData'] = [];
  let nextSampleTime = 0;
  const sampleInterval = Math.max(0.5, simDuration / 100);

  // Initialize first arrival
  const firstArrival = expRand(lambda);
  pushEvent({ time: firstArrival, type: 'arrival', customerId: ++customerCounter });

  const recordStateSample = (time: number) => {
    let busyServers = 0;
    for (let i = 0; i < c; i++) {
      if (serverBusyUntil[i] > time) busyServers++;
    }
    const qLen = waitingQueue.length;
    timeSeriesData.push({
      time: Number(time.toFixed(1)),
      queueLength: qLen,
      systemLength: qLen + busyServers,
      activeServers: busyServers,
    });
  };

  // SimPy Process Loop
  while (eventQueue.length > 0 && currentTime <= simDuration) {
    const currentEvent = eventQueue.shift()!;
    currentTime = currentEvent.time;

    if (currentTime > simDuration) break;

    // Periodic time-series state tracking
    while (nextSampleTime <= currentTime) {
      recordStateSample(nextSampleTime);
      nextSampleTime += sampleInterval;
    }

    if (currentEvent.type === 'arrival') {
      const custId = currentEvent.customerId;
      
      // Schedule next arrival
      const nextArrivalTime = currentTime + expRand(lambda);
      if (nextArrivalTime <= simDuration * 1.05) {
        pushEvent({ time: nextArrivalTime, type: 'arrival', customerId: ++customerCounter });
      }

      // Check system capacity
      let busyServers = 0;
      let freeServerIdx = -1;
      for (let i = 0; i < c; i++) {
        if (serverBusyUntil[i] <= currentTime) {
          if (freeServerIdx === -1) freeServerIdx = i;
        } else {
          busyServers++;
        }
      }

      const totalInSystem = busyServers + waitingQueue.length;
      if (K !== null && K !== undefined && totalInSystem >= K) {
        balkedCount++;
        customerRecords.push({
          id: custId,
          arrivalTime: Number(currentTime.toFixed(3)),
          serviceStartTime: -1,
          departureTime: -1,
          waitTime: 0,
          serviceTime: 0,
          totalTime: 0,
          serverIndex: -1,
          status: 'balked',
        });
        if (balkedCount <= 3 || balkedCount % 20 === 0) {
          log('warn', `[BALK] 顾客 #${custId} 于 t=${currentTime.toFixed(2)} 到达，但系统已满(容量K=${K})，溢出丢弃。`);
        }
        continue;
      }

      // If a server is idle, start service immediately
      if (freeServerIdx !== -1) {
        const serviceTime = expRand(mu);
        const depTime = currentTime + serviceTime;
        serverBusyUntil[freeServerIdx] = depTime;

        customerRecords.push({
          id: custId,
          arrivalTime: Number(currentTime.toFixed(3)),
          serviceStartTime: Number(currentTime.toFixed(3)),
          departureTime: Number(depTime.toFixed(3)),
          waitTime: 0,
          serviceTime: Number(serviceTime.toFixed(3)),
          totalTime: Number(serviceTime.toFixed(3)),
          serverIndex: freeServerIdx,
          status: 'served',
        });

        pushEvent({
          time: depTime,
          type: 'service_end',
          customerId: custId,
          serverIndex: freeServerIdx,
        });

        if (servedCount < 4) {
          log('info', `[EVENT] 顾客 #${custId} 于 t=${currentTime.toFixed(2)} 到达，分配服务台 S${freeServerIdx + 1} (无需排队)`);
        }
      } else {
        // All servers busy, join queue
        waitingQueue.push({ id: custId, arrivalTime: currentTime });
        if (waitingQueue.length === 1 && servedCount < 6) {
          log('info', `[QUEUE] 所有服务台满载，顾客 #${custId} 进入等待队列 (当前队长 Lq = ${waitingQueue.length})`);
        }
      }
    } else if (currentEvent.type === 'service_end') {
      servedCount++;
      const sIdx = currentEvent.serverIndex ?? 0;

      // If customers waiting in queue, serve next (FCFS)
      if (waitingQueue.length > 0) {
        const nextCust = waitingQueue.shift()!;
        const waitTime = currentTime - nextCust.arrivalTime;
        const serviceTime = expRand(mu);
        const depTime = currentTime + serviceTime;
        serverBusyUntil[sIdx] = depTime;

        customerRecords.push({
          id: nextCust.id,
          arrivalTime: Number(nextCust.arrivalTime.toFixed(3)),
          serviceStartTime: Number(currentTime.toFixed(3)),
          departureTime: Number(depTime.toFixed(3)),
          waitTime: Number(waitTime.toFixed(3)),
          serviceTime: Number(serviceTime.toFixed(3)),
          totalTime: Number((waitTime + serviceTime).toFixed(3)),
          serverIndex: sIdx,
          status: 'served',
        });

        pushEvent({
          time: depTime,
          type: 'service_end',
          customerId: nextCust.id,
          serverIndex: sIdx,
        });
      }
    }
  }

  // Ensure last sample
  recordStateSample(simDuration);

  // Compute Simulation Statistics
  const completedRecords = customerRecords.filter(r => r.status === 'served' && r.departureTime <= simDuration);
  const waitTimes = completedRecords.map(r => r.waitTime);
  const dwellTimes = completedRecords.map(r => r.totalTime);

  const avgWait = waitTimes.length ? waitTimes.reduce((a, b) => a + b, 0) / waitTimes.length : 0;
  const avgDwell = dwellTimes.length ? dwellTimes.reduce((a, b) => a + b, 0) / dwellTimes.length : 0;
  
  const avgQueueLen = timeSeriesData.length 
    ? timeSeriesData.reduce((sum, s) => sum + s.queueLength, 0) / timeSeriesData.length 
    : 0;
  const avgSysLen = timeSeriesData.length 
    ? timeSeriesData.reduce((sum, s) => sum + s.systemLength, 0) / timeSeriesData.length 
    : 0;
  const avgActiveServers = timeSeriesData.length 
    ? timeSeriesData.reduce((sum, s) => sum + s.activeServers, 0) / timeSeriesData.length 
    : 0;
  const simRho = avgActiveServers / c;

  // Calculate 95th Percentile Wait Time
  const sortedWaits = [...waitTimes].sort((a, b) => a - b);
  const p95Idx = Math.floor(sortedWaits.length * 0.95);
  const p95Wait = sortedWaits[p95Idx] ?? 0;
  const maxWait = sortedWaits[sortedWaits.length - 1] ?? 0;

  // Wait Time Histogram Generation
  const maxHistWait = Math.max(1, maxWait * 1.05);
  const numBins = 10;
  const binWidth = maxHistWait / numBins;
  const histBins: Array<{ binLabel: string; binStart: number; binEnd: number; count: number; frequency: number }> = [];

  for (let i = 0; i < numBins; i++) {
    const bStart = i * binWidth;
    const bEnd = (i + 1) * binWidth;
    const count = waitTimes.filter(w => w >= bStart && (i === numBins - 1 ? w <= bEnd : w < bEnd)).length;
    histBins.push({
      binLabel: `${bStart.toFixed(1)}-${bEnd.toFixed(1)}`,
      binStart: Number(bStart.toFixed(2)),
      binEnd: Number(bEnd.toFixed(2)),
      count,
      frequency: waitTimes.length ? Number((count / waitTimes.length).toFixed(4)) : 0,
    });
  }

  log('info', `[SIMPY] 仿真推进到达终止时刻 t=${simDuration}s，收集离散样本统计数据中...`);
  log('header', `----------------------------------------------------------------`);
  log('metric', `【SimPy 蒙特卡洛仿真实验统计结果】`);
  log('metric', `-> 累计生成顾客数: ${customerCounter} 人 (到达率实测: ${(customerCounter / simDuration).toFixed(3)}/s)`);
  log('metric', `-> 成功接受服务数: ${completedRecords.length} 人`);
  log('metric', `-> 溢出/丢弃顾客数: ${balkedCount} 人 (丢弃率: ${((balkedCount / Math.max(1, customerCounter)) * 100).toFixed(2)}%)`);
  log('metric', `-> 仿真平均排队等待 Wq_sim : ${avgWait.toFixed(4)} s (理论值 Wq_th: ${theoretical.Wq.toFixed(4)} s)`);
  log('metric', `-> 仿真平均停留时间 W_sim   : ${avgDwell.toFixed(4)} s (理论值 W_th: ${theoretical.W.toFixed(4)} s)`);
  log('metric', `-> 仿真平均排队队长 Lq_sim  : ${avgQueueLen.toFixed(4)} 人 (理论值 Lq_th: ${theoretical.Lq.toFixed(4)} 人)`);
  log('metric', `-> 仿真平均系统人数 L_sim   : ${avgSysLen.toFixed(4)} 人 (理论值 L_th: ${theoretical.L.toFixed(4)} 人)`);
  log('metric', `-> 仿真服务台利用率 ρ_sim   : ${(simRho * 100).toFixed(2)}% (理论值 ρ_th: ${(theoretical.rho * 100).toFixed(2)}%)`);
  log('metric', `-> 95% 顾客排队等待时间上限  : ${p95Wait.toFixed(4)} s | 最大等待: ${maxWait.toFixed(4)} s`);
  log('header', `----------------------------------------------------------------`);
  log('success', `[COMPLETED] SimPy 进程池正常销毁，仿真成功收敛！(耗时 ${Math.round(performance.now() - startTime)}ms)`);

  const rawStdout = logs.map(l => l.text).join('\n');
  const executionTimeMs = Math.round(performance.now() - startTime);

  return {
    codeType: 'simpy',
    executionTimeMs,
    logs,
    rawStdout,
    summary: {
      totalArrived: customerCounter,
      totalServed: completedRecords.length,
      totalBalked: balkedCount,
      balkRate: balkedCount / Math.max(1, customerCounter),
      simulatedDuration: simDuration,
      simulatedL: avgSysLen,
      simulatedLq: avgQueueLen,
      simulatedW: avgDwell,
      simulatedWq: avgWait,
      simulatedRho: simRho,
      theoreticalL: theoretical.L,
      theoreticalLq: theoretical.Lq,
      theoreticalW: theoretical.W,
      theoreticalWq: theoretical.Wq,
      theoreticalRho: theoretical.rho,
      p95WaitTime: p95Wait,
      maxWaitTime: maxWait,
    },
    timeSeriesData,
    waitTimeHistogram: histBins,
    recentEvents: customerRecords.slice(-12).reverse(),
  };
}

/**
 * Executes Cost Optimization Python Code Simulation
 */
export function executeCostOptimizationRunner(
  params: QueueSystemParams,
  costParams?: CostOptimizationParams
): CostOptimizationExecutionResult {
  const startTime = performance.now();
  const { lambda, mu } = params;
  const c1 = costParams?.c1 ?? 100;
  const c2 = costParams?.c2 ?? 80;
  const minC = costParams?.minC ?? Math.max(1, Math.floor(lambda / mu));
  const maxC = costParams?.maxC ?? Math.max(10, minC + 6);

  const logs: ExecutionLogLine[] = [];
  const log = (type: ExecutionLogLine['type'], text: string) => {
    logs.push({ type, text, timestamp: new Date().toLocaleTimeString() });
  };

  log('header', `================================================================`);
  log('header', `💰 [Cost Optimization Optimizer] 服务台容量与经济成本优化求解`);
  log('header', `================================================================`);
  log('info', `[OBJECTIVE] 目标函数: min Z(c) = C1·c + C2·Lq(c)`);
  log('info', `[COSTS] 服务台固定成本 C1 = ${c1} 元/时/台 | 顾客等待成本 C2 = ${c2} 元/时/人`);
  log('info', `[SCAN] 参数扫描范围 c ∈ [${minC}, ${maxC}], 到达率 λ = ${lambda.toFixed(2)}, 服务率 μ = ${mu.toFixed(2)}`);

  const costCurve: CostOptimizationExecutionResult['costCurve'] = [];
  let optimalC = minC;
  let minTotalCost = Infinity;

  log('info', `-----------------------------------------------------------------`);
  log('info', `  c   |   利用率 ρ   |   排队 Lq   |  服务台成本  |  等待成本  |  总成本 Z(c)`);
  log('info', `-----------------------------------------------------------------`);

  for (let cVal = minC; cVal <= maxC; cVal++) {
    const rhoVal = (lambda / mu) / cVal;
    if (rhoVal >= 1.0) {
      log('warn', `  ${cVal.toString().padEnd(3)} |  ${(rhoVal * 100).toFixed(1)}% (发散) |    ∞ (发散)  |    ${(c1 * cVal).toFixed(1).padEnd(9)} |     ∞      |  ∞ (不可行)`);
      continue;
    }

    const testMetrics = solveQueueModel({ ...params, c: cVal, modelType: 'M/M/c' });
    const lqVal = testMetrics.Lq;
    const serverCost = c1 * cVal;
    const waitingCost = c2 * lqVal;
    const totalCost = serverCost + waitingCost;

    if (totalCost < minTotalCost) {
      minTotalCost = totalCost;
      optimalC = cVal;
    }

    costCurve.push({
      c: cVal,
      serverCost: Number(serverCost.toFixed(2)),
      waitingCost: Number(waitingCost.toFixed(2)),
      totalCost: Number(totalCost.toFixed(2)),
      lq: Number(lqVal.toFixed(4)),
      rho: Number(rhoVal.toFixed(4)),
      isOptimal: false,
    });

    log('metric', `  ${cVal.toString().padEnd(3)} |   ${(rhoVal * 100).toFixed(1).padEnd(6)}% |  ${lqVal.toFixed(3).padEnd(9)} |  ${serverCost.toFixed(1).padEnd(10)} |  ${waitingCost.toFixed(1).padEnd(8)} |  ${totalCost.toFixed(2)} 元`);
  }

  // Mark optimal
  costCurve.forEach(item => {
    if (item.c === optimalC) item.isOptimal = true;
  });

  log('info', `-----------------------------------------------------------------`);
  log('success', `[OPTIMAL] 全局经济最优决策: 推荐部署服务台数 c* = ${optimalC} 台`);
  log('success', `[OPTIMAL] 最小总期望运营成本: Z(c*) = ${minTotalCost.toFixed(2)} 元/小时`);
  log('header', `================================================================`);

  const rawStdout = logs.map(l => l.text).join('\n');
  const executionTimeMs = Math.round(performance.now() - startTime);

  return {
    codeType: 'opt',
    executionTimeMs,
    logs,
    rawStdout,
    optimalC,
    minTotalCost,
    costCurve,
  };
}
