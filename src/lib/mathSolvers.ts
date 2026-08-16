import { QueueSystemParams, QueueMetrics, BirthDeathState } from '../types';

/**
 * Factorial helper with caching
 */
const factorialCache: number[] = [1, 1];
export function factorial(n: number): number {
  if (n < 0) return 1;
  if (factorialCache[n] !== undefined) return factorialCache[n];
  let res = factorialCache[factorialCache.length - 1];
  for (let i = factorialCache.length; i <= n; i++) {
    res *= i;
    factorialCache[i] = res;
  }
  return res;
}

/**
 * Universal Queueing Model Analytical Solver
 */
export function solveQueueModel(params: QueueSystemParams): QueueMetrics {
  const { modelType, lambda, mu, c, K, M } = params;

  if (lambda <= 0 || mu <= 0 || c < 1) {
    return createEmptyMetrics();
  }

  switch (modelType) {
    case 'M/M/1':
      return solveMM1(lambda, mu);
    case 'M/M/c':
      return solveMMC(lambda, mu, c);
    case 'M/M/1/K':
      return solveMM1K(lambda, mu, K ?? 10);
    case 'M/M/c/K':
      return solveMMCK(lambda, mu, c, K ?? (c + 10));
    case 'M/M/c/c':
      return solveMMCC(lambda, mu, c);
    case 'M/M/c/inf/M':
      return solveMMCM(lambda, mu, c, M ?? 20);
    case 'M/G/1':
      return solveMG1(lambda, mu, params.serviceVariance ?? (1 / (mu * mu)));
    case 'M/D/1':
      return solveMG1(lambda, mu, 0); // Variance = 0
    default:
      if (c === 1) return solveMM1(lambda, mu);
      return solveMMC(lambda, mu, c);
  }
}

/**
 * M/M/1 Solver
 */
function solveMM1(lambda: number, mu: number): QueueMetrics {
  const rho = lambda / mu;
  const isStable = rho < 1;

  if (!isStable) {
    return {
      rho,
      p0: 0,
      pn: Array(15).fill(0),
      L: Infinity,
      Lq: Infinity,
      Ls: 1,
      W: Infinity,
      Wq: Infinity,
      lambdaEff: lambda,
      pb: 0,
      isStable: false,
      derivationSteps: [
        {
          title: "稳态条件判断",
          latex: "\\rho = \\frac{\\lambda}{\\mu} = \\frac{" + lambda + "}{" + mu + "} = " + rho.toFixed(3) + " \\ge 1",
          explanation: "服务强度大于等于1，到达速率超出单服务台处理极限，队长随时间推移将线性/随机发散至无穷大。"
        }
      ]
    };
  }

  const p0 = 1 - rho;
  const pn: number[] = [];
  for (let n = 0; n <= 20; n++) {
    pn.push(p0 * Math.pow(rho, n));
  }

  const L = rho / (1 - rho);
  const Lq = (rho * rho) / (1 - rho);
  const W = 1 / (mu - lambda);
  const Wq = rho / (mu - lambda);

  return {
    rho,
    p0,
    pn,
    L,
    Lq,
    Ls: rho,
    W,
    Wq,
    lambdaEff: lambda,
    pb: 0,
    isStable: true,
    derivationSteps: [
      {
        title: "1. 服务强度计算 (Traffic Intensity)",
        latex: "\\rho = \\frac{\\lambda}{\\mu} = \\frac{" + lambda + "}{" + mu + "} = " + rho.toFixed(4),
        explanation: "系统处于平稳状态 (ρ < 1)，平均每个单位时间服务台处于繁忙状态的时间占比。"
      },
      {
        title: "2. 系统空闲概率与状态概率分布 (State Probabilities)",
        latex: "P_0 = 1 - \\rho = " + p0.toFixed(4) + ", \\quad P_n = (1-\\rho)\\rho^n",
        explanation: "由全概率公式归一化求解，系统处于空闲无顾客状态的概率。"
      },
      {
        title: "3. 平均队长与排队队长 (L & Lq)",
        latex: "L = \\sum_{n=0}^{\\infty} n P_n = \\frac{\\rho}{1-\\rho} = " + L.toFixed(4) + ", \\quad L_q = \\frac{\\rho^2}{1-\\rho} = " + Lq.toFixed(4),
        explanation: "L 为系统内总平均顾客数（排队+在服），Lq 为仅在排队等待的平均顾客数。"
      },
      {
        title: "4. 小林公式与时间指标 (Little's Law W & Wq)",
        latex: "W = \\frac{L}{\\lambda} = \\frac{1}{\\mu - \\lambda} = " + W.toFixed(4) + ", \\quad W_q = \\frac{L_q}{\\lambda} = \\frac{\\rho}{\\mu - \\lambda} = " + Wq.toFixed(4),
        explanation: "顾客在系统内的平均逗留时间 W 和平均排队等待时间 Wq，严格满足 Little's Law。"
      }
    ]
  };
}

/**
 * M/M/c Solver
 */
function solveMMC(lambda: number, mu: number, c: number): QueueMetrics {
  const r = lambda / mu; // Offered load
  const rho = r / c; // Server utilization
  const isStable = rho < 1;

  if (!isStable) {
    return {
      rho,
      p0: 0,
      pn: Array(15).fill(0),
      L: Infinity,
      Lq: Infinity,
      Ls: c,
      W: Infinity,
      Wq: Infinity,
      lambdaEff: lambda,
      pb: 0,
      isStable: false,
      derivationSteps: [
        {
          title: "稳态判定",
          latex: "\\rho = \\frac{\\lambda}{c\\mu} = \\frac{" + lambda + "}{" + c + "\\times" + mu + "} = " + rho.toFixed(3) + " \\ge 1",
          explanation: "总到达率超过了 c 个服务台的总服务上限，系统不稳定。"
        }
      ]
    };
  }

  // Calculate P0
  let sum = 0;
  for (let n = 0; n < c; n++) {
    sum += Math.pow(r, n) / factorial(n);
  }
  const lastTerm = Math.pow(r, c) / (factorial(c) * (1 - rho));
  const p0 = 1 / (sum + lastTerm);

  // Calculate Pn
  const pn: number[] = [];
  for (let n = 0; n <= Math.max(c + 15, 20); n++) {
    if (n <= c) {
      pn.push((Math.pow(r, n) / factorial(n)) * p0);
    } else {
      pn.push((Math.pow(r, n) / (factorial(c) * Math.pow(c, n - c))) * p0);
    }
  }

  // Erlang-C formula for waiting probability
  const P_wait = lastTerm * p0;
  const Lq = (P_wait * rho) / (1 - rho);
  const L = Lq + r;
  const Wq = Lq / lambda;
  const W = Wq + 1 / mu;

  return {
    rho,
    p0,
    pn,
    L,
    Lq,
    Ls: r,
    W,
    Wq,
    lambdaEff: lambda,
    pb: 0,
    isStable: true,
    derivationSteps: [
      {
        title: "1. 服务强度与负荷强度 (Offered Load & Server Utilization)",
        latex: "r = \\frac{\\lambda}{\\mu} = " + r.toFixed(3) + ", \\quad \\rho = \\frac{\\lambda}{c\\mu} = " + rho.toFixed(4),
        explanation: "每个服务台平均利用率为 " + (rho * 100).toFixed(2) + "%。"
      },
      {
        title: "2. 系统空闲概率公式 (P0 Normalization)",
        latex: "P_0 = \\left[ \\sum_{n=0}^{c-1} \\frac{(\\lambda/\\mu)^n}{n!} + \\frac{(\\lambda/\\mu)^c}{c!(1-\\rho)} \\right]^{-1} = " + p0.toFixed(5),
        explanation: "通过所有状态概率总和为 1 归一化推导。"
      },
      {
        title: "3. 爱尔朗 C 公式 (Erlang-C Waiting Probability)",
        latex: "C(c, r) = P(\\text{需排队}) = \\frac{\\frac{r^c}{c!(1-\\rho)}}{\\sum_{n=0}^{c-1}\\frac{r^n}{n!} + \\frac{r^c}{c!(1-\\rho)}} = " + (P_wait * 100).toFixed(2) + "\\%",
        explanation: "顾客到达时发现全部 " + c + " 个服务台均忙碌而必须排队的概率。"
      },
      {
        title: "4. 平均队长与时间指标 (Lq, L, Wq, W)",
        latex: "L_q = \\frac{C(c, r) \\cdot \\rho}{1-\\rho} = " + Lq.toFixed(4) + ", \\quad L = L_q + \\frac{\\lambda}{\\mu} = " + L.toFixed(4) + ", \\quad W_q = \\frac{L_q}{\\lambda} = " + Wq.toFixed(4),
        explanation: "平均逗留时间 W = Wq + 1/μ = " + W.toFixed(4) + "。"
      }
    ]
  };
}

/**
 * M/M/1/K Solver (Finite Capacity)
 */
function solveMM1K(lambda: number, mu: number, K: number): QueueMetrics {
  const rho = lambda / mu;
  let p0: number;

  if (Math.abs(rho - 1) < 1e-6) {
    p0 = 1 / (K + 1);
  } else {
    p0 = (1 - rho) / (1 - Math.pow(rho, K + 1));
  }

  const pn: number[] = [];
  for (let n = 0; n <= K; n++) {
    pn.push(p0 * Math.pow(rho, n));
  }

  const pb = pn[K] || 0; // Blocking probability
  const lambdaEff = lambda * (1 - pb);

  let L = 0;
  if (Math.abs(rho - 1) < 1e-6) {
    L = K / 2;
  } else {
    L = (rho * (1 - (K + 1) * Math.pow(rho, K) + K * Math.pow(rho, K + 1))) /
      ((1 - rho) * (1 - Math.pow(rho, K + 1)));
  }

  const W = L / lambdaEff;
  const Wq = W - 1 / mu;
  const Lq = lambdaEff * Wq;

  return {
    rho,
    p0,
    pn,
    L,
    Lq: Math.max(0, Lq),
    Ls: lambdaEff / mu,
    W,
    Wq: Math.max(0, Wq),
    lambdaEff,
    pb,
    isStable: true, // Finite capacity is always stable
    derivationSteps: [
      {
        title: "1. 容量约束与稳态分布 (Finite Capacity K = " + K + ")",
        latex: "P_0 = \\frac{1-\\rho}{1-\\rho^{K+1}} = " + p0.toFixed(5) + ", \\quad P_n = P_0 \\rho^n \\; (n \\le K)",
        explanation: "系统最多容纳 K 人，超过容量的到达顾客被直接拒绝（Balking/Drop）。"
      },
      {
        title: "2. 阻塞损失率与有效到达率 (Blocking Probability & Lambda_eff)",
        latex: "P_b = P_K = " + (pb * 100).toFixed(3) + "\\%, \\quad \\lambda_{\\text{eff}} = \\lambda (1 - P_b) = " + lambdaEff.toFixed(4),
        explanation: "实际进入系统的有效顾客流强度为 λ_eff。"
      },
      {
        title: "3. 系统平均队长与排队队长 (L & Lq)",
        latex: "L = \\sum_{n=0}^K n P_n = " + L.toFixed(4) + ", \\quad L_q = L - (1-P_0) = " + Math.max(0, Lq).toFixed(4),
        explanation: "在服顾客平均数 Ls = 1 - P0 = " + (1 - p0).toFixed(4) + "。"
      },
      {
        title: "4. 小林公式修正版 (Little's Law for Loss Systems)",
        latex: "W = \\frac{L}{\\lambda_{\\text{eff}}} = " + W.toFixed(4) + ", \\quad W_q = \\frac{L_q}{\\lambda_{\\text{eff}}} = " + Math.max(0, Wq).toFixed(4),
        explanation: "注意：有限容量下小林公式必须采用有效到达率 λ_eff，而非原始到达率 λ！"
      }
    ]
  };
}

/**
 * M/M/c/K Solver
 */
function solveMMCK(lambda: number, mu: number, c: number, K: number): QueueMetrics {
  const r = lambda / mu;
  const rho = r / c;

  // Calculate P0
  let sum1 = 0;
  for (let n = 0; n < c; n++) {
    sum1 += Math.pow(r, n) / factorial(n);
  }

  let sum2 = 0;
  for (let n = c; n <= K; n++) {
    sum2 += Math.pow(r / c, n - c);
  }
  const term2 = (Math.pow(r, c) / factorial(c)) * sum2;
  const p0 = 1 / (sum1 + term2);

  const pn: number[] = [];
  for (let n = 0; n <= K; n++) {
    if (n <= c) {
      pn.push((Math.pow(r, n) / factorial(n)) * p0);
    } else {
      pn.push((Math.pow(r, n) / (factorial(c) * Math.pow(c, n - c))) * p0);
    }
  }

  const pb = pn[K] || 0;
  const lambdaEff = lambda * (1 - pb);

  // Compute Lq
  let Lq = 0;
  for (let n = c; n <= K; n++) {
    Lq += (n - c) * pn[n];
  }

  const Wq = Lq / lambdaEff;
  const W = Wq + 1 / mu;
  const L = lambdaEff * W;

  return {
    rho,
    p0,
    pn,
    L,
    Lq,
    Ls: lambdaEff / mu,
    W,
    Wq,
    lambdaEff,
    pb,
    isStable: true,
    derivationSteps: [
      {
        title: "1. 多服务台有限容量稳态方程 (M/M/c/K)",
        latex: "P_0 = \\left[ \\sum_{n=0}^{c-1} \\frac{r^n}{n!} + \\frac{r^c}{c!} \\sum_{n=c}^K \\left(\\frac{r}{c}\\right)^{n-c} \\right]^{-1} = " + p0.toFixed(5),
        explanation: "当 n ≤ c 时服务率为 nμ；当 c < n ≤ K 时服务率为 cμ。"
      },
      {
        title: "2. 阻塞溢出率与有效吞吐量 (Loss Probability & Throughput)",
        latex: "P_{\\text{loss}} = P_K = " + (pb * 100).toFixed(3) + "\\%, \\quad \\lambda_{\\text{eff}} = \\lambda (1 - P_K) = " + lambdaEff.toFixed(4),
        explanation: "满载溢出损失概率 P_K。"
      },
      {
        title: "3. 排队队长与总队长 (Lq & L)",
        latex: "L_q = \\sum_{n=c}^K (n-c) P_n = " + Lq.toFixed(4) + ", \\quad L = L_q + \\frac{\\lambda_{\\text{eff}}}{\\mu} = " + L.toFixed(4),
        explanation: "排队区容纳上限为 K - c = " + (K - c) + " 人。"
      },
      {
        title: "4. 逗留与等待时间 (W & Wq)",
        latex: "W_q = \\frac{L_q}{\\lambda_{\\text{eff}}} = " + Wq.toFixed(4) + ", \\quad W = W_q + \\frac{1}{\\mu} = " + W.toFixed(4),
        explanation: "验证 Little's Law: L = λ_eff · W = " + (lambdaEff * W).toFixed(4) + "。"
      }
    ]
  };
}

/**
 * M/M/c/c Solver (Erlang-B Loss System / Telephone Exchange)
 */
function solveMMCC(lambda: number, mu: number, c: number): QueueMetrics {
  const r = lambda / mu; // Offered traffic in Erlangs

  // Calculate Erlang-B recursively for numerical stability
  let B = 1.0;
  for (let k = 1; k <= c; k++) {
    B = (r * B) / (k + r * B);
  }

  // Calculate P0 and Pn
  let sum = 0;
  for (let n = 0; n <= c; n++) {
    sum += Math.pow(r, n) / factorial(n);
  }
  const p0 = 1 / sum;

  const pn: number[] = [];
  for (let n = 0; n <= c; n++) {
    pn.push((Math.pow(r, n) / factorial(n)) * p0);
  }

  const pb = B;
  const lambdaEff = lambda * (1 - pb);
  const L = lambdaEff / mu;
  const Lq = 0;
  const Wq = 0;
  const W = 1 / mu;

  return {
    rho: r / c,
    p0,
    pn,
    L,
    Lq,
    Ls: L,
    W,
    Wq,
    lambdaEff,
    pb,
    isStable: true,
    derivationSteps: [
      {
        title: "1. 爱尔朗损失系统特性 (Erlang-B / M/M/c/c)",
        latex: "r = \\frac{\\lambda}{\\mu} = " + r.toFixed(3) + " \\text{ (Erlangs)}, \\quad K = c = " + c,
        explanation: "系统无排队等待区，无空闲服务台时到达者直接丢弃离开，Lq = 0, Wq = 0。"
      },
      {
        title: "2. 爱尔朗 B 公式呼损率 (Erlang-B Loss Formula)",
        latex: "B(c, r) = P_c = \\frac{\\frac{r^c}{c!}}{\\sum_{k=0}^c \\frac{r^k}{k!}} = " + (pb * 100).toFixed(3) + "\\%",
        explanation: "由电话交换网路话务理论提出，计算呼损率或服务拒绝率。"
      },
      {
        title: "3. 承载话务量与平均在服台数 (Carried Traffic & L)",
        latex: "L = \\frac{\\lambda_{\\text{eff}}}{\\mu} = r (1 - B(c, r)) = " + L.toFixed(4) + " \\text{ 台}",
        explanation: "系统平均占用服务台数量等于承载话务量。"
      }
    ]
  };
}

/**
 * M/M/c/inf/M Solver (Finite Source Machine Repairman Model)
 */
function solveMMCM(lambda: number, mu: number, c: number, M: number): QueueMetrics {
  // Machine breakdown rate lambda per machine, repair rate mu per server
  // State transition rates: lambda_n = (M - n) * lambda (0 <= n < M)
  // mu_n = n * mu (n < c), c * mu (n >= c)

  const productTerms: number[] = [1];
  for (let n = 1; n <= M; n++) {
    let term = productTerms[n - 1] * (M - (n - 1)) * lambda;
    if (n <= c) {
      term /= n * mu;
    } else {
      term /= c * mu;
    }
    productTerms.push(term);
  }

  const sum = productTerms.reduce((a, b) => a + b, 0);
  const p0 = 1 / sum;
  const pn = productTerms.map(t => t * p0);

  let L = 0;
  let Lq = 0;
  for (let n = 0; n <= M; n++) {
    L += n * pn[n];
    if (n > c) {
      Lq += (n - c) * pn[n];
    }
  }

  // Effective arrival rate lambdaEff = lambda * (M - L)
  const lambdaEff = lambda * (M - L);
  const W = L / lambdaEff;
  const Wq = Lq / lambdaEff;

  return {
    rho: (lambdaEff / (c * mu)),
    p0,
    pn,
    L,
    Lq,
    Ls: L - Lq,
    W,
    Wq,
    lambdaEff,
    pb: 0,
    isStable: true,
    derivationSteps: [
      {
        title: "1. 有限源状态转移率 (Finite Source M = " + M + ")",
        latex: "\\lambda_n = (M - n)\\lambda, \\quad \\mu_n = \\begin{cases} n\\mu & n \\le c \\\\ c\\mu & n > c \\end{cases}",
        explanation: "当 n 台机器处于故障/维修状态时，仅有 (M - n) 台正常机器可能发生故障。"
      },
      {
        title: "2. 状态概率推导与归一化 (P0 & Pn)",
        latex: "P_0 = \\left[ \\sum_{n=0}^M \\prod_{i=0}^{n-1} \\frac{\\lambda_i}{\\mu_{i+1}} \\right]^{-1} = " + p0.toFixed(5),
        explanation: "机器全部正常运转无维修需求的概率为 " + (p0 * 100).toFixed(2) + "%。"
      },
      {
        title: "3. 故障停机台数与排队等待台数 (L & Lq)",
        latex: "L = \\sum_{n=0}^M n P_n = " + L.toFixed(3) + " \\text{ 台}, \\quad L_q = \\sum_{n=c}^M (n-c)P_n = " + Lq.toFixed(3) + " \\text{ 台}",
        explanation: "工厂平均有 " + L.toFixed(2) + " 台机器处于停机状态，其中 " + Lq.toFixed(2) + " 台在排队等待空闲维修人员。"
      },
      {
        title: "4. 维修周期与平均等待时间 (W & Wq)",
        latex: "\\lambda_{\\text{eff}} = \\lambda (M - L) = " + lambdaEff.toFixed(4) + ", \\quad W = \\frac{L}{\\lambda_{\\text{eff}}} = " + W.toFixed(4) + ", \\quad W_q = \\frac{L_q}{\\lambda_{\\text{eff}}} = " + Wq.toFixed(4),
        explanation: "每台机器发生故障后从报修到修好恢复生产的平均时长为 " + W.toFixed(3) + " 时间单位。"
      }
    ]
  };
}

/**
 * M/G/1 Solver using Pollaczek-Khinchine (P-K) Formula
 */
function solveMG1(lambda: number, mu: number, variance: number): QueueMetrics {
  const rho = lambda / mu;
  const isStable = rho < 1;

  if (!isStable) {
    return {
      rho,
      p0: 0,
      pn: Array(15).fill(0),
      L: Infinity,
      Lq: Infinity,
      Ls: 1,
      W: Infinity,
      Wq: Infinity,
      lambdaEff: lambda,
      pb: 0,
      isStable: false,
      derivationSteps: [
        {
          title: "稳定性判定",
          latex: "\\rho = \\frac{\\lambda}{\\mu} = " + rho.toFixed(3) + " \\ge 1",
          explanation: "服务强度超出1，系统队列发散。"
        }
      ]
    };
  }

  const p0 = 1 - rho;
  // Squared coefficient of variation Cs^2 = sigma^2 / (1/mu)^2 = sigma^2 * mu^2
  const Cs2 = variance * (mu * mu);

  // Pollaczek-Khinchine (P-K) mean formula for Lq:
  // Lq = (lambda^2 * sigma^2 + rho^2) / (2 * (1 - rho)) = (rho^2 * (1 + Cs^2)) / (2 * (1 - rho))
  const Lq = (lambda * lambda * variance + rho * rho) / (2 * (1 - rho));
  const L = Lq + rho;
  const Wq = Lq / lambda;
  const W = Wq + 1 / mu;

  // Approximate Pn using geometric tail approximation
  const pn: number[] = [p0];
  for (let n = 1; n <= 20; n++) {
    pn.push(p0 * Math.pow(rho, n));
  }

  const isD = variance === 0;

  return {
    rho,
    p0,
    pn,
    L,
    Lq,
    Ls: rho,
    W,
    Wq,
    lambdaEff: lambda,
    pb: 0,
    isStable: true,
    derivationSteps: [
      {
        title: isD ? "1. 确定型服务系统 (M/D/1 Variance = 0)" : "1. 一般服务分布参数 (M/G/1 P-K Formula)",
        latex: "\\mu = " + mu + ", \\quad \\sigma^2 = " + variance.toFixed(5) + ", \\quad C_s^2 = \\sigma^2 \\mu^2 = " + Cs2.toFixed(3),
        explanation: isD
          ? "服务时间为恒定常数 (方差为0)，排队长度仅由到达的随机泊松波动引起。"
          : "服务时间服从任意分布 G，均值为 1/μ，方差为 σ²，变异系数平方 Cs² = " + Cs2.toFixed(3) + "。"
      },
      {
        title: "2. 波拉切克-欣钦 (Pollaczek-Khinchine) 公式推导",
        latex: "L_q = \\frac{\\lambda^2 \\sigma^2 + \\rho^2}{2(1-\\rho)} = \\frac{\\rho^2(1 + C_s^2)}{2(1-\\rho)} = " + Lq.toFixed(4),
        explanation: isD
          ? "相比 M/M/1 (Cs²=1)，M/D/1 (Cs²=0) 的排队队长恰好缩小了整整 50%！"
          : "服务时间方差越大，排队队长 Lq 呈线性放大；消除服务方差可大幅削减等待时间。"
      },
      {
        title: "3. 总队长与等待时间 (L, Wq, W)",
        latex: "L = L_q + \\rho = " + L.toFixed(4) + ", \\quad W_q = \\frac{L_q}{\\lambda} = " + Wq.toFixed(4) + ", \\quad W = W_q + \\frac{1}{\\mu} = " + W.toFixed(4),
        explanation: "严格满足小林公式 Little's Law: L = λW。"
      }
    ]
  };
}

/**
 * General Birth-Death Chain Numerical Solver
 */
export function solveBirthDeathProcess(lambdas: number[], mus: number[]): {
  states: BirthDeathState[];
  p0: number;
  balanceEquations: {
    state: number;
    equation: string;
    lhsValue: number;
    rhsValue: number;
  }[];
} {
  const N = lambdas.length; // States 0 to N
  const productTerms: number[] = [1];

  for (let n = 1; n <= N; n++) {
    const prev = productTerms[n - 1];
    const lam = lambdas[n - 1] || 0;
    const mu = mus[n] || 1;
    const term = prev * (lam / (mu > 0 ? mu : 1));
    productTerms.push(term);
  }

  const sum = productTerms.reduce((a, b) => a + b, 0);
  const p0 = sum > 0 ? 1 / sum : 0;
  const p = productTerms.map(t => t * p0);

  const states: BirthDeathState[] = [];
  for (let n = 0; n <= N; n++) {
    states.push({
      state: n,
      lambda: lambdas[n] ?? 0,
      mu: mus[n] ?? 0,
      p: p[n] ?? 0,
    });
  }

  const balanceEquations = [];
  for (let n = 0; n <= N; n++) {
    const pn = p[n] ?? 0;
    const lamN = lambdas[n] ?? 0;
    const muN = mus[n] ?? 0;
    const flowOut = pn * (lamN + muN);

    const prevTerm = n > 0 ? (p[n - 1] ?? 0) * (lambdas[n - 1] ?? 0) : 0;
    const nextTerm = n < N ? (p[n + 1] ?? 0) * (mus[n + 1] ?? 0) : 0;
    const flowIn = prevTerm + nextTerm;

    let eqStr = "";
    if (n === 0) {
      eqStr = `P_0 \\cdot \\lambda_0 = P_1 \\cdot \\mu_1`;
    } else if (n === N) {
      eqStr = `P_{${N}} \\cdot \\mu_{${N}} = P_{${N - 1}} \\cdot \\lambda_{${N - 1}}`;
    } else {
      eqStr = `P_{${n}}(\\lambda_{${n}} + \\mu_{${n}}) = P_{${n - 1}}\\lambda_{${n - 1}} + P_{${n + 1}}\\mu_{${n + 1}}`;
    }

    balanceEquations.push({
      state: n,
      equation: eqStr,
      lhsValue: flowOut,
      rhsValue: flowIn,
    });
  }

  return { states, p0, balanceEquations };
}

function createEmptyMetrics(): QueueMetrics {
  return {
    rho: 0,
    p0: 1,
    pn: [1],
    L: 0,
    Lq: 0,
    Ls: 0,
    W: 0,
    Wq: 0,
    lambdaEff: 0,
    pb: 0,
    isStable: true,
    derivationSteps: []
  };
}
