import React, { useState, useEffect } from 'react';
import { QueueSystemParams, QueueMetrics, QueueModelType } from '../types';
import { MathFormula } from './MathFormula';
import { 
  X, 
  Copy, 
  Check, 
  Sigma, 
  BookOpen, 
  ChevronRight, 
  Layers, 
  FileCode2,
  Sparkles,
  Info
} from 'lucide-react';

interface LatexReferenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentParams: QueueSystemParams;
  metrics: QueueMetrics;
  onSelectModel?: (modelType: QueueModelType) => void;
}

interface ModelFormulaDoc {
  id: QueueModelType | 'Birth-Death' | 'LittlesLaw';
  title: string;
  category: string;
  description: string;
  balanceEquationLatex: string;
  balanceEquationDesc: string;
  p0Latex: string;
  pnLatex: string;
  lqLatex: string;
  wLatex: string;
  rawLatexSnippet: string;
  keyConditionLatex: string;
}

export const LatexReferenceModal: React.FC<LatexReferenceModalProps> = ({
  isOpen,
  onClose,
  currentParams,
  metrics,
  onSelectModel,
}) => {
  const [selectedModel, setSelectedModel] = useState<string>(currentParams.modelType);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Sync selected model with currentParams when modal opens or params change
  useEffect(() => {
    if (isOpen) {
      setSelectedModel(currentParams.modelType);
    }
  }, [isOpen, currentParams.modelType]);

  const handleCopyLatex = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey(null);
    }, 2000);
  };

  const { lambda, mu, c, K, M } = currentParams;
  const rho = metrics.rho;

  const FORMULA_DATABASE: Record<string, ModelFormulaDoc> = {
    'M/M/1': {
      id: 'M/M/1',
      title: 'M/M/1 单服务台标准排队模型',
      category: '经典单服务台',
      description: '泊松到达、负指数服务、单服务台、无限容量、先到先服务 (FCFS)。排队论最经典的基准模型。',
      keyConditionLatex: '\\rho = \\frac{\\lambda}{\\mu} < 1 \\quad (\\text{稳态收敛条件})',
      balanceEquationLatex: '\\lambda P_n = \\mu P_{n+1} \\quad (n = 0, 1, 2, \\dots)',
      balanceEquationDesc: '任一状态 n 与 n+1 之间的局部割集流量平衡：进入状态 n 的流入率 = 离开状态 n 的流出率。',
      p0Latex: 'P_0 = 1 - \\rho = 1 - \\frac{\\lambda}{\\mu}',
      pnLatex: 'P_n = (1 - \\rho)\\rho^n = \\left(1 - \\frac{\\lambda}{\\mu}\\right)\\left(\\frac{\\lambda}{\\mu}\\right)^n',
      lqLatex: 'L_q = \\frac{\\rho^2}{1 - \\rho} = \\frac{\\lambda^2}{\\mu(\\mu - \\lambda)}',
      wLatex: 'W = \\frac{1}{\\mu - \\lambda}, \\quad W_q = \\frac{\\lambda}{\\mu(\\mu - \\lambda)}',
      rawLatexSnippet: `% M/M/1 平衡方程与稳态指标
\\begin{aligned}
\\text{平衡方程:} & \\quad \\lambda P_n = \\mu P_{n+1} \\\\
\\text{空闲概率:} & \\quad P_0 = 1 - \\rho \\\\
\\text{状态概率:} & \\quad P_n = (1-\\rho)\\rho^n \\\\
\\text{排队队长:} & \\quad L_q = \\frac{\\rho^2}{1-\\rho} = \\frac{\\lambda^2}{\\mu(\\mu-\\lambda)} \\\\
\\text{平均队长:} & \\quad L = \\frac{\\rho}{1-\\rho} = \\frac{\\lambda}{\\mu-\\lambda} \\\\
\\text{等待时间:} & \\quad W_q = \\frac{\\lambda}{\\mu(\\mu-\\lambda)}, \\quad W = \\frac{1}{\\mu-\\lambda}
\\end{aligned}`,
    },
    'M/M/c': {
      id: 'M/M/c',
      title: 'M/M/c 多服务台并联排队模型',
      category: '多服务台',
      description: '多服务台共享一条等待队列，服务率随在办人数分段：当 n < c 时为 n·μ，当 n ≥ c 时为 c·μ。',
      keyConditionLatex: '\\rho = \\frac{\\lambda}{c\\mu} < 1 \\quad (\\text{多服务台稳态条件})',
      balanceEquationLatex: '\\begin{cases} \\lambda P_{n-1} = n\\mu P_n, & 1 \\le n \\le c \\\\ \\lambda P_{n-1} = c\\mu P_n, & n > c \\end{cases}',
      balanceEquationDesc: '分段割集平衡：系统内顾客数少于服务台数时按实际工作台数服务；满载时按最大并发速率 cμ 服务。',
      p0Latex: 'P_0 = \\left[ \\sum_{n=0}^{c-1} \\frac{(c\\rho)^n}{n!} + \\frac{(c\\rho)^c}{c!(1-\\rho)} \\right]^{-1}',
      pnLatex: 'P_n = \\begin{cases} \\frac{(c\\rho)^n}{n!} P_0, & 0 \\le n \\le c \\\\ \\frac{c^c \\rho^n}{c!} P_0, & n > c \\end{cases}',
      lqLatex: 'L_q = \\frac{(c\\rho)^c \\rho}{c!(1-\\rho)^2} P_0 = \\frac{C(c, c\\rho)\\rho}{1-\\rho} \\quad (\\text{Erlang-C公式})',
      wLatex: 'W_q = \\frac{L_q}{\\lambda}, \\quad W = W_q + \\frac{1}{\\mu}, \\quad L = L_q + c\\rho',
      rawLatexSnippet: `% M/M/c 多服务台平衡方程与 Erlang-C 公式
\\begin{aligned}
\\text{平衡方程:} & \\quad \\lambda P_{n-1} = \\min(n, c)\\mu P_n \\\\
\\text{归一化 P0:} & \\quad P_0 = \\left[ \\sum_{k=0}^{c-1} \\frac{(c\\rho)^k}{k!} + \\frac{(c\\rho)^c}{c!(1-\\rho)} \\right]^{-1} \\\\
\\text{Erlang-C 排队概率:} & \\quad C(c, a) = P(W_q > 0) = \\frac{\\frac{a^c}{c!(1-\\rho)}}{\\sum_{k=0}^{c-1} \\frac{a^k}{k!} + \\frac{a^c}{c!(1-\\rho)}} \\\\
\\text{排队队长:} & \\quad L_q = \\frac{C(c, a)\\rho}{1-\\rho} \\\\
\\text{小林公式:} & \\quad L = L_q + \\frac{\\lambda}{\\mu}, \\quad W = \\frac{L}{\\lambda}
\\end{aligned}`,
    },
    'M/M/1/K': {
      id: 'M/M/1/K',
      title: 'M/M/1/K 有限容量等待制模型',
      category: '有限容量',
      description: '系统最多容纳 K 人（1 个在服务，K-1 个在排队）。满载时到达的顾客直接溢出丢失。系统恒稳态。',
      keyConditionLatex: '\\text{对任意 } \\lambda, \\mu > 0 \\text{ 均存在稳态解 (因状态空间有限 } \\{0, 1, \\dots, K\\})',
      balanceEquationLatex: '\\lambda P_n = \\mu P_{n+1} \\quad (0 \\le n < K), \\quad P_n = 0 \\quad (n > K)',
      balanceEquationDesc: '割集截断平衡：当系统满员 n=K 时，到达顾客被拒绝，实际有效到达率 λ_eff = λ(1 - P_K)。',
      p0Latex: 'P_0 = \\begin{cases} \\frac{1-\\rho}{1-\\rho^{K+1}}, & \\rho \\ne 1 \\\\ \\frac{1}{K+1}, & \\rho = 1 \\end{cases}',
      pnLatex: 'P_n = P_0 \\rho^n = \\frac{(1-\\rho)\\rho^n}{1-\\rho^{K+1}} \\quad (0 \\le n \\le K)',
      lqLatex: 'L = \\frac{\\rho[1 - (K+1)\\rho^K + K\\rho^{K+1}]}{(1-\\rho)(1-\\rho^{K+1})}, \\quad L_q = L - (1-P_0)',
      wLatex: '\\lambda_{\\text{eff}} = \\lambda(1 - P_K), \\quad W = \\frac{L}{\\lambda_{\\text{eff}}}, \\quad W_q = \\frac{L_q}{\\lambda_{\\text{eff}}}',
      rawLatexSnippet: `% M/M/1/K 有限容量平衡方程
\\begin{aligned}
\\text{截断平衡:} & \\quad \\lambda P_n = \\mu P_{n+1} \\quad (n < K) \\\\
\\text{稳态分布:} & \\quad P_n = \\frac{(1-\\rho)\\rho^n}{1-\\rho^{K+1}} \\quad (0 \\le n \\le K) \\\\
\\text{丢包率 (呼损率):} & \\quad P_{\\text{loss}} = P_K = \\frac{(1-\\rho)\\rho^K}{1-\\rho^{K+1}} \\\\
\\text{有效到达率:} & \\quad \\lambda_{\\text{eff}} = \\lambda (1 - P_K) \\\\
\\text{小林定理守恒:} & \\quad W = \\frac{L}{\\lambda_{\\text{eff}}}, \\quad W_q = \\frac{L_q}{\\lambda_{\\text{eff}}}
\\end{aligned}`,
    },
    'M/M/c/K': {
      id: 'M/M/c/K',
      title: 'M/M/c/K 多服务台有限容量混合制',
      category: '混合制',
      description: '具有 c 个服务台，最多允许 K 个顾客（K ≥ c）。兼具多服务台并发与容量截断保护特征。',
      keyConditionLatex: 'K \\ge c, \\quad \\lambda_{\\text{eff}} = \\lambda(1 - P_K)',
      balanceEquationLatex: '\\begin{cases} \\lambda P_{n-1} = n\\mu P_n, & 1 \\le n \\le c \\\\ \\lambda P_{n-1} = c\\mu P_n, & c < n \\le K \\\\ P_n = 0, & n > K \\end{cases}',
      balanceEquationDesc: '双分段平衡：前段单台递增服务，中段满载并发服务，并在 n=K 处强制截断。',
      p0Latex: 'P_0 = \\left[ \\sum_{n=0}^{c-1} \\frac{(c\\rho)^n}{n!} + \\frac{(c\\rho)^c}{c!} \\sum_{n=c}^K \\rho^{n-c} \\right]^{-1}',
      pnLatex: 'P_n = \\begin{cases} \\frac{(c\\rho)^n}{n!} P_0, & 0 \\le n \\le c \\\\ \\frac{c^c \\rho^n}{c!} P_0, & c < n \\le K \\end{cases}',
      lqLatex: 'L_q = \\frac{P_0 (c\\rho)^c \\rho}{c!(1-\\rho)^2} \\left[ 1 - \\rho^{K-c+1} - (1-\\rho)(K-c+1)\\rho^{K-c} \\right]',
      wLatex: 'W_q = \\frac{L_q}{\\lambda(1-P_K)}, \\quad W = W_q + \\frac{1}{\\mu}, \\quad L = L_q + \\frac{\\lambda_{\\text{eff}}}{\\mu}',
      rawLatexSnippet: `% M/M/c/K 混合制平衡方程
\\begin{aligned}
\\text{分段平衡方程:} & \\quad \\lambda P_{n-1} = \\min(n, c)\\mu P_n \\quad (1 \\le n \\le K) \\\\
\\text{归一化常数:} & \\quad P_0 = \\left[ \\sum_{n=0}^{c-1} \\frac{(c\\rho)^n}{n!} + \\frac{(c\\rho)^c}{c!} \\frac{1-\\rho^{K-c+1}}{1-\\rho} \\right]^{-1} \\\\
\\text{排队队长:} & \\quad L_q = \\sum_{n=c}^K (n-c)P_n \\\\
\\text{有效到达与逗留:} & \\quad \\lambda_{\\text{eff}} = \\lambda(1-P_K), \\quad W = \\frac{L}{\\lambda_{\\text{eff}}}
\\end{aligned}`,
    },
    'M/M/c/c': {
      id: 'M/M/c/c',
      title: 'M/M/c/c 爱尔朗呼损模型 (Erlang Loss System)',
      category: '即时制/呼损',
      description: '容量等于服务台数（无等待排队区，K=c）。服务台全忙时到达的呼叫立即损失（Erlang-B 公式）。',
      keyConditionLatex: 'a = \\frac{\\lambda}{\\mu} \\quad (\\text{爱尔朗流入话务量 Erlang Traffic Load})',
      balanceEquationLatex: '\\lambda P_{n-1} = n\\mu P_n \\quad (1 \\le n \\le c), \\quad P_n = 0 \\quad (n > c)',
      balanceEquationDesc: '纯即时服务平衡：系统不存在排队队长 (L_q = 0, W_q = 0)，所有延误转化为呼损率 B(c, a)。',
      p0Latex: 'P_0 = \\left[ \\sum_{n=0}^c \\frac{a^n}{n!} \\right]^{-1} = \\left[ \\sum_{n=0}^c \\frac{(\\lambda/\\mu)^n}{n!} \\right]^{-1}',
      pnLatex: 'P_n = \\frac{\\frac{a^n}{n!}}{\\sum_{k=0}^c \\frac{a^k}{k!}} \\quad (0 \\le n \\le c)',
      lqLatex: 'L_q = 0, \\quad P_{\\text{loss}} = B(c, a) = P_c = \\frac{\\frac{a^c}{c!}}{\\sum_{k=0}^c \\frac{a^k}{k!}}',
      wLatex: 'W = \\frac{1}{\\mu}, \\quad W_q = 0, \\quad L = a(1 - B(c, a)) = \\frac{\\lambda_{\\text{eff}}}{\\mu}',
      rawLatexSnippet: `% M/M/c/c 爱尔朗呼损与 Erlang-B 公式
\\begin{aligned}
\\text{平衡方程:} & \\quad \\lambda P_{n-1} = n\\mu P_n \\quad (1 \\le n \\le c) \\\\
\\text{状态概率分布:} & \\quad P_n = \\frac{a^n / n!}{\\sum_{k=0}^c a^k / k!} \\quad (a = \\lambda / \\mu) \\\\
\\text{Erlang-B 呼损公式:} & \\quad B(c, a) = P_c = \\frac{a^c / c!}{\\sum_{k=0}^c a^k / k!} \\\\
\\text{迭代递推算法:} & \\quad B(k, a) = \\frac{a B(k-1, a)}{k + a B(k-1, a)}, \\quad B(0, a) = 1 \\\\
\\text{平均服务台占用数:} & \\quad L = a(1 - B(c, a))
\\end{aligned}`,
    },
    'M/M/c/inf/M': {
      id: 'M/M/c/inf/M',
      title: 'M/M/c/∞/M 机器修配模型 (有限顾客源)',
      category: '有限源',
      description: '总共有 M 台机器，每台机器故障率 λ，由 c 个修理工进行维护（服务率 μ）。故障机越多到达率越低。',
      keyConditionLatex: '\\lambda_n = (M - n)\\lambda \\quad (0 \\le n \\le M)',
      balanceEquationLatex: '\\begin{cases} (M - n + 1)\\lambda P_{n-1} = n\\mu P_n, & 1 \\le n \\le c \\\\ (M - n + 1)\\lambda P_{n-1} = c\\mu P_n, & c < n \\le M \\end{cases}',
      balanceEquationDesc: '状态依赖型到达：系统内有 n 台故障机在修/等修时，正常运转机器仅剩 M-n 台，因此当前故障发生速率为 (M-n)λ。',
      p0Latex: 'P_0 = \\left[ \\sum_{n=0}^{c-1} \\binom{M}{n} \\left(\\frac{\\lambda}{\\mu}\\right)^n + \\sum_{n=c}^M \\frac{M!}{(M-n)! c! c^{n-c}} \\left(\\frac{\\lambda}{\\mu}\\right)^n \\right]^{-1}',
      pnLatex: 'P_n = \\begin{cases} \\binom{M}{n} \\left(\\frac{\\lambda}{\\mu}\\right)^n P_0, & 0 \\le n \\le c \\\\ \\frac{M!}{(M-n)! c! c^{n-c}} \\left(\\frac{\\lambda}{\\mu}\\right)^n P_0, & c < n \\le M \\end{cases}',
      lqLatex: 'L = \\sum_{n=0}^M n P_n, \\quad L_q = \\sum_{n=c}^M (n - c)P_n',
      wLatex: '\\lambda_{\\text{eff}} = \\lambda(M - L), \\quad W = \\frac{L}{\\lambda_{\\text{eff}}}, \\quad W_q = W - \\frac{1}{\\mu}',
      rawLatexSnippet: `% M/M/c/\\infty/M 有限顾客源机器修配模型
\\begin{aligned}
\\text{状态到达率:} & \\quad \\lambda_n = (M - n)\\lambda \\\\
\\text{平衡方程:} & \\quad (M - n + 1)\\lambda P_{n-1} = \\min(n, c)\\mu P_n \\\\
\\text{平均故障台数:} & \\quad L = \\sum_{n=0}^M n P_n \\\\
\\text{实际有效故障率:} & \\quad \\lambda_{\\text{eff}} = \\sum_{n=0}^M (M-n)\\lambda P_n = \\lambda(M - L) \\\\
\\text{平均修理等待耗时:} & \\quad W_q = \\frac{L_q}{\\lambda(M-L)}
\\end{aligned}`,
    },
    'M/G/1': {
      id: 'M/G/1',
      title: 'M/G/1 一般服务时间排队模型 (P-K 公式)',
      category: '非马尔可夫',
      description: '泊松到达，但服务时间满足任意一般分布 G（均值 1/μ，方差 σ²）。使用 Pollaczek-Khinchine 公式求解。',
      keyConditionLatex: '\\rho = \\frac{\\lambda}{\\mu} < 1, \\quad C_s^2 = \\frac{\\sigma^2}{(1/\\mu)^2} = \\mu^2 \\sigma^2 \\quad (\\text{服务变异系数平方})',
      balanceEquationLatex: '\\text{非马尔可夫链 (使用嵌入马尔可夫链 Embedded Markov Chain 或补充变量法)}',
      balanceEquationDesc: '在顾客离开瞬间构建离散时间马尔可夫链：q_{k+1} = q_k - U(q_k) + A_{k+1}，其中 A 为服务期间到达人数。',
      p0Latex: 'P_0 = 1 - \\rho = 1 - \\frac{\\lambda}{\\mu}',
      pnLatex: 'P(z) = \\frac{(1-\\rho)(1-z) B^*(\\lambda(1-z))}{B^*(\\lambda(1-z)) - z} \\quad (\\text{P-K 变换方程})',
      lqLatex: 'L_q = \\frac{\\lambda^2 \\sigma^2 + \\rho^2}{2(1-\\rho)} = \\frac{\\rho^2(1 + C_s^2)}{2(1-\\rho)} \\quad (\\text{P-K 均值公式})',
      wLatex: 'W_q = \\frac{L_q}{\\lambda} = \\frac{\\lambda(\\sigma^2 + 1/\\mu^2)}{2(1-\\rho)}, \\quad W = W_q + \\frac{1}{\\mu}, \\quad L = L_q + \\rho',
      rawLatexSnippet: `% M/G/1 Pollaczek-Khinchine (P-K) 公式
\\begin{aligned}
\\text{变异系数:} & \\quad C_s^2 = \\frac{\\sigma^2}{(E[S])^2} = \\mu^2 \\sigma^2 \\\\
\\text{P-K 均值公式 (Lq):} & \\quad L_q = \\frac{\\lambda^2 \\sigma^2 + \\rho^2}{2(1-\\rho)} = \\frac{\\rho^2 (1 + C_s^2)}{2(1-\\rho)} \\\\
\\text{P-K 均值公式 (Wq):} & \\quad W_q = \\frac{L_q}{\\lambda} = \\frac{\\lambda (\\sigma^2 + 1/\\mu^2)}{2(1-\\rho)} \\\\
\\text{全系统队长:} & \\quad L = \\rho + \\frac{\\rho^2 + \\lambda^2 \\sigma^2}{2(1-\\rho)}
\\end{aligned}`,
    },
    'M/D/1': {
      id: 'M/D/1',
      title: 'M/D/1 确定型固定服务时间模型',
      category: '确定型',
      description: '服务时间为严格恒定常数 (Deterministic, D)，方差 σ² = 0。是 M/G/1 在零方差下的最优下界特例。',
      keyConditionLatex: '\\sigma^2 = 0 \\implies C_s = 0, \\quad \\rho = \\frac{\\lambda}{\\mu} < 1',
      balanceEquationLatex: 'L_q^{(M/D/1)} = \\frac{1}{2} L_q^{(M/M/1)} \\quad (\\text{相比负指数分布，排队长度减半！})',
      balanceEquationDesc: '零方差红利：消除了服务台自身的随机波动，等待队长纯粹由到达侧的泊松随机性引起。',
      p0Latex: 'P_0 = 1 - \\rho',
      pnLatex: 'P_0 = 1-\\rho, \\quad P_1 = (1-\\rho)(e^{\\rho}-1), \\quad \\dots',
      lqLatex: 'L_q = \\frac{\\rho^2}{2(1-\\rho)} = \\frac{\\lambda^2}{2\\mu(\\mu - \\lambda)}',
      wLatex: 'W_q = \\frac{\\rho}{2\\mu(1-\\rho)} = \\frac{\\lambda}{2\\mu(\\mu-\\lambda)}, \\quad W = W_q + \\frac{1}{\\mu}',
      rawLatexSnippet: `% M/D/1 确定型排队公式 (方差零化)
\\begin{aligned}
\\text{排队队长:} & \\quad L_q = \\frac{\\rho^2}{2(1-\\rho)} = \\frac{\\lambda^2}{2\\mu(\\mu-\\lambda)} \\\\
\\text{平均排队时间:} & \\quad W_q = \\frac{\\lambda}{2\\mu(\\mu-\\lambda)} = \\frac{1}{2} W_q^{(M/M/1)} \\\\
\\text{平均队长:} & \\quad L = \\rho + \\frac{\\rho^2}{2(1-\\rho)} = \\frac{2\\rho - \\rho^2}{2(1-\\rho)} \\\\
\\text{逗留时间:} & \\quad W = \\frac{1}{\\mu} + \\frac{\\rho}{2\\mu(1-\\rho)}
\\end{aligned}`,
    },
    'Birth-Death': {
      id: 'Birth-Death',
      title: '通用连续时间马尔可夫生灭过程 (General Birth-Death Process)',
      category: '理论基石',
      description: '状态转移仅发生在相邻状态之间（+1 生，-1 灭）。排队论所有马尔可夫模型的数学源头。',
      keyConditionLatex: 'S = \\sum_{n=1}^\\infty \\prod_{i=0}^{n-1} \\frac{\\lambda_i}{\\mu_{i+1}} < \\infty \\quad (\\text{遍历平稳性充要条件})',
      balanceEquationLatex: '\\lambda_n P_n = \\mu_{n+1} P_{n+1} \\quad (n = 0, 1, 2, \\dots) \\quad \\Longleftrightarrow \\quad P_{n+1} = \\frac{\\lambda_n}{\\mu_{n+1}} P_n',
      balanceEquationDesc: '全局稳态割集平衡：穿过状态 n 与 n+1 边界的向上转移期望频次 = 向下转移期望频次。',
      p0Latex: 'P_0 = \\left[ 1 + \\sum_{n=1}^\\infty \\prod_{i=0}^{n-1} \\frac{\\lambda_i}{\\mu_{i+1}} \\right]^{-1}',
      pnLatex: 'P_n = P_0 \\prod_{i=0}^{n-1} \\frac{\\lambda_i}{\\mu_{i+1}} = P_0 \\frac{\\lambda_0 \\lambda_1 \\cdots \\lambda_{n-1}}{\\mu_1 \\mu_2 \\cdots \\mu_n}',
      lqLatex: 'L = \\sum_{n=0}^\\infty n P_n, \\quad L_q = \\sum_{n=c}^\\infty (n-c) P_n',
      wLatex: '\\lambda_{\\text{eff}} = \\sum_{n=0}^\\infty \\lambda_n P_n, \\quad W = \\frac{L}{\\lambda_{\\text{eff}}}, \\quad W_q = \\frac{L_q}{\\lambda_{\\text{eff}}}',
      rawLatexSnippet: `% 通用生灭过程 (Birth-Death Process) 核心公式
\\begin{aligned}
\\text{局部平衡方程:} & \\quad \\lambda_n P_n = \\mu_{n+1} P_{n+1} \\\\
\\text{状态概率通项:} & \\quad P_n = P_0 \\prod_{i=0}^{n-1} \\frac{\\lambda_i}{\\mu_{i+1}} \\\\
\\text{归一化常数 P0:} & \\quad P_0 = \\left[ 1 + \\sum_{n=1}^\\infty \\prod_{i=0}^{n-1} \\frac{\\lambda_i}{\\mu_{i+1}} \\right]^{-1} \\\\
\\text{无穷小生成元 Q 阵:} & \\quad q_{i, i+1} = \\lambda_i, \\quad q_{i, i-1} = \\mu_i, \\quad q_{ii} = -(\\lambda_i + \\mu_i) \\\\
\\text{稳态代数方程组:} & \\quad \\mathbf{P} \\mathbf{Q} = \\mathbf{0}, \\quad \\sum_{n} P_n = 1
\\end{aligned}`,
    },
    'LittlesLaw': {
      id: 'LittlesLaw',
      title: '小林公式与守恒定理 (Little\'s Law & System Invariants)',
      category: '普遍定理',
      description: '由 John Little 于 1961 年严格证明。对几乎任何排队系统、任意到达分布、任意服务规则均严格成立！',
      keyConditionLatex: 'L = \\lambda_{\\text{eff}} W, \\quad L_q = \\lambda_{\\text{eff}} W_q \\quad (\\text{无论分布类型，普遍恒成立})',
      balanceEquationLatex: 'W = W_q + E[S] = W_q + \\frac{1}{\\mu}',
      balanceEquationDesc: '逗留时间守恒分解：顾客在系统中的总时间 = 纯排队等待时间 + 接受服务的时长。',
      p0Latex: 'L = L_q + \\frac{\\lambda_{\\text{eff}}}{\\mu} = L_q + c\\bar{\\rho}',
      pnLatex: '\\text{系统平均被占用的服务台数:} \\quad \\bar{c} = L - L_q = \\frac{\\lambda_{\\text{eff}}}{\\mu}',
      lqLatex: 'L_q = \\lambda_{\\text{eff}} W_q',
      wLatex: 'W = \\frac{L}{\\lambda_{\\text{eff}}}, \\quad W_q = \\frac{L_q}{\\lambda_{\\text{eff}}}',
      rawLatexSnippet: `% 小林公式 (Little's Law) 恒等式
\\begin{aligned}
\\text{系统队长守恒:} & \\quad L = \\lambda_{\\text{eff}} W \\\\
\\text{队列队长守恒:} & \\quad L_q = \\lambda_{\\text{eff}} W_q \\\\
\\text{时间分解守恒:} & \\quad W = W_q + E[S] = W_q + \\frac{1}{\\mu} \\\\
\\text{空间分解守恒:} & \\quad L = L_q + \\frac{\\lambda_{\\text{eff}}}{\\mu} \\\\
\\text{服务台平均负荷:} & \\quad \\bar{c} = L - L_q = c \\rho \\quad (\\text{在无丢包系统中})
\\end{aligned}`,
    },
  };

  const doc = FORMULA_DATABASE[selectedModel] || FORMULA_DATABASE['M/M/1'];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs flex justify-end transition-opacity animate-in fade-in duration-200">
      
      {/* Slide-over Drawer Container */}
      <div className="w-full max-w-3xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-300">
        
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-xs font-bold text-lg">
              <Sigma className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  LaTeX 公式与状态平衡方程参考手册
                </h2>
                <span className="text-[11px] px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono font-medium border border-indigo-100">
                  LaTeX Math QuickRef
                </span>
              </div>
              <p className="text-xs text-slate-500">
                实时查阅各排队论模型局部割集平衡方程、P0/Pn 稳态分布推导及小林公式守恒关系
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors"
            title="关闭 (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Quick Model Selector Tabs */}
        <div className="px-6 py-2.5 bg-white border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <span className="text-xs font-medium text-slate-400 mr-1 shrink-0 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5" />
            模型速选:
          </span>
          {Object.keys(FORMULA_DATABASE).map((mKey) => {
            const isCurrentActive = selectedModel === mKey;
            const isSystemSelected = currentParams.modelType === mKey;
            return (
              <button
                key={mKey}
                onClick={() => setSelectedModel(mKey)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  isCurrentActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                <span>{mKey}</span>
                {isSystemSelected && (
                  <span className={`w-1.5 h-1.5 rounded-full ${isCurrentActive ? 'bg-amber-300' : 'bg-indigo-500'}`} title="当前实验室激活模型" />
                )}
              </button>
            );
          })}
        </div>

        {/* Drawer Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
          
          {/* Active Model Title Banner */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {doc.category}
                </span>
                <h3 className="text-sm font-bold text-slate-800">{doc.title}</h3>
              </div>
              <p className="text-xs text-slate-600 mt-1">{doc.description}</p>
            </div>

            {/* If model can be applied directly to system */}
            {onSelectModel && selectedModel !== 'Birth-Death' && selectedModel !== 'LittlesLaw' && (
              <button
                onClick={() => {
                  onSelectModel(selectedModel as QueueModelType);
                  onClose();
                }}
                className="px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 shadow-xs flex items-center gap-1"
              >
                <span>设为当前实验模型</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Section 1: 稳态条件与平衡方程 (Balance Equation) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                1. 状态转移割集平衡方程 (Cutset Balance Equation)
              </h4>
              <button
                onClick={() => handleCopyLatex(doc.balanceEquationLatex, 'balance')}
                className="text-xs text-slate-500 hover:text-indigo-600 flex items-center gap-1 px-2 py-0.5 rounded hover:bg-slate-100 transition-colors"
                title="复制 LaTeX 源码"
              >
                {copiedKey === 'balance' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="font-mono text-[11px]">{copiedKey === 'balance' ? '已复制' : '复制 LaTeX'}</span>
              </button>
            </div>

            {/* LaTeX Display */}
            <div className="p-4 bg-indigo-50/40 rounded-lg border border-indigo-100/80 overflow-x-auto text-indigo-950">
              <MathFormula math={doc.balanceEquationLatex} block />
            </div>
            
            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
              <span className="font-semibold text-slate-800">物理意义：</span> {doc.balanceEquationDesc}
            </p>

            {/* Steady-state convergence condition */}
            <div className="p-3 bg-emerald-50/60 rounded-lg border border-emerald-200 text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-semibold text-emerald-900">稳态平稳性条件 (Ergodicity Condition):</div>
              <div className="font-mono text-xs text-emerald-800">
                <MathFormula math={doc.keyConditionLatex} />
              </div>
            </div>
          </div>

          {/* Section 2: 稳态概率分布 P0 & Pn (Steady-state Probabilities) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                2. 状态稳态概率分布 (Steady-State Distributions $P_0, P_n$)
              </h4>
              <button
                onClick={() => handleCopyLatex(`${doc.p0Latex}\n${doc.pnLatex}`, 'probs')}
                className="text-xs text-slate-500 hover:text-indigo-600 flex items-center gap-1 px-2 py-0.5 rounded hover:bg-slate-100 transition-colors"
              >
                {copiedKey === 'probs' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="font-mono text-[11px]">{copiedKey === 'probs' ? '已复制' : '复制 LaTeX'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* P0 */}
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                <div className="text-xs font-semibold text-slate-700">系统空闲概率 $P_0$ (全概率归一化)</div>
                <div className="py-2 overflow-x-auto">
                  <MathFormula math={doc.p0Latex} block />
                </div>
              </div>

              {/* Pn */}
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                <div className="text-xs font-semibold text-slate-700">第 n 个状态稳态概率 $P_n$ 通项</div>
                <div className="py-2 overflow-x-auto">
                  <MathFormula math={doc.pnLatex} block />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: 核心指标与小林公式推导 (Performance Metrics & Little's Law) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                3. 五大绩效指标与小林公式守恒 (KPIs & Little's Law)
              </h4>
              <button
                onClick={() => handleCopyLatex(`${doc.lqLatex}\n${doc.wLatex}`, 'metrics')}
                className="text-xs text-slate-500 hover:text-indigo-600 flex items-center gap-1 px-2 py-0.5 rounded hover:bg-slate-100 transition-colors"
              >
                {copiedKey === 'metrics' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="font-mono text-[11px]">{copiedKey === 'metrics' ? '已复制' : '复制 LaTeX'}</span>
              </button>
            </div>

            <div className="space-y-3">
              {/* Lq */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-xs font-semibold text-slate-700 mb-1">平均排队队长 $L_q$ 闭式解:</div>
                <div className="overflow-x-auto py-1">
                  <MathFormula math={doc.lqLatex} block />
                </div>
              </div>

              {/* W & Little's Law */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-xs font-semibold text-slate-700 mb-1">等待时间与小林公式转换 ($W, W_q, L$):</div>
                <div className="overflow-x-auto py-1">
                  <MathFormula math={doc.wLatex} block />
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: 完整 LaTeX 源码块 (Complete Copyable LaTeX Block) */}
          <div className="bg-slate-900 text-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
                  完整 LaTeX 源码排版块 (用于论文/报告/课件)
                </span>
              </div>
              <button
                onClick={() => handleCopyLatex(doc.rawLatexSnippet, 'fullBlock')}
                className="text-xs text-indigo-300 hover:text-white flex items-center gap-1.5 px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded transition-colors font-mono"
              >
                {copiedKey === 'fullBlock' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'fullBlock' ? '已复制到剪贴板' : '一键复制完整 LaTeX 代码'}</span>
              </button>
            </div>

            <pre className="text-xs font-mono text-indigo-200 overflow-x-auto p-3 bg-slate-950/80 rounded-lg border border-slate-800/80 leading-relaxed max-h-48 scrollbar-none">
              {doc.rawLatexSnippet}
            </pre>
          </div>

        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-white flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Info className="w-3.5 h-3.5 text-slate-400" />
            <span>当前实验室参数: <b className="font-mono text-slate-700">λ={lambda}, μ={mu}, c={c}{K ? `, K=${K}` : ''}</b></span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-medium text-xs transition-colors"
          >
            完成速查
          </button>
        </div>

      </div>
    </div>
  );
};
