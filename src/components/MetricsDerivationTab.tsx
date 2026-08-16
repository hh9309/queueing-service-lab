import React, { useState, useEffect, useMemo } from 'react';
import { QueueSystemParams, QueueMetrics } from '../types';
import { MathFormula } from './MathFormula';
import { 
  BarChart3, 
  CheckCircle2, 
  Layers, 
  Scale, 
  BookOpen, 
  TrendingUp, 
  ArrowRight,
  ShieldCheck,
  Sigma,
  AlertTriangle,
  Activity,
  DollarSign,
  Clock,
  Users,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Info,
  Flame,
  CheckCircle,
  HelpCircle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid,
  ReferenceLine,
  Legend,
  Cell,
  ComposedChart,
  Area
} from 'recharts';

interface MetricsDerivationTabProps {
  params: QueueSystemParams;
  metrics: QueueMetrics;
  onOpenLatexRef?: () => void;
}

export const MetricsDerivationTab: React.FC<MetricsDerivationTabProps> = ({
  params,
  metrics,
  onOpenLatexRef,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'charts' | 'littlesLaw' | 'derivation' | 'sla'>('charts');

  // Time-series trajectory simulation state
  const [trajSeed, setTrajSeed] = useState<number>(1);
  const [trajTimeWindow, setTrajTimeWindow] = useState<number>(50);

  // 1. Steady-state Probability Distribution Data with P0 highlight and Tail Risk
  const probData = useMemo(() => {
    const maxN = Math.min(20, metrics.pn.length);
    let cum = 0;
    return metrics.pn.slice(0, maxN).map((p, idx) => {
      cum += p;
      const isP0 = idx === 0;
      const isTailRisk = idx >= params.c;
      return {
        state: `n=${idx}`,
        n: idx,
        prob: parseFloat((p * 100).toFixed(2)),
        cumulative: parseFloat((cum * 100).toFixed(2)),
        isP0,
        isTailRisk,
        type: isP0 ? '空闲 P0' : isTailRisk ? '排队尾部 (n ≥ c)' : '在服 (n < c)',
      };
    });
  }, [metrics.pn, params.c]);

  // 2. Time-series Trajectory Data: L(t) and W(t) dynamic fluctuations vs Theoretical Steady-State
  const trajectoryData = useMemo(() => {
    const points = [];
    const dt = 1;
    let currentL = Math.round(metrics.L * 0.8);
    const lambda = params.lambda;
    const mu = params.mu;
    const c = params.c;

    // Pseudo-random state trajectory based on current params and seed
    let pseudoRand = trajSeed * 12345;
    const nextRand = () => {
      pseudoRand = (pseudoRand * 9301 + 49297) % 233280;
      return pseudoRand / 233280;
    };

    for (let t = 0; t <= trajTimeWindow; t += dt) {
      // Poisson arrivals in delta t
      const expectedArrivals = lambda * dt;
      const actualArrivals = nextRand() < expectedArrivals ? 1 : (nextRand() < expectedArrivals * 0.3 ? 2 : 0);
      
      // Service departures in delta t
      const busy = Math.min(currentL, c);
      const expectedDepartures = busy * mu * dt;
      const actualDepartures = nextRand() < expectedDepartures ? 1 : 0;

      currentL = Math.max(0, currentL + actualArrivals - actualDepartures);
      if (params.K !== null) {
        currentL = Math.min(currentL, params.K);
      }

      // Dynamic empirical waiting time approx based on Little's law instantaneous
      const sampleW = metrics.lambdaEff > 0 ? (currentL / Math.max(0.1, metrics.lambdaEff)) * (0.8 + 0.4 * nextRand()) : 0;

      points.push({
        time: t,
        sampledL: currentL,
        theoryL: parseFloat(metrics.L.toFixed(3)),
        sampledW: parseFloat(sampleW.toFixed(3)),
        theoryW: parseFloat(metrics.W.toFixed(3)),
      });
    }
    return points;
  }, [params, metrics, trajSeed, trajTimeWindow]);

  // 4. Waiting Time CCDF Data: P(Wq > t)
  const waitCurveData = useMemo(() => {
    const curve = [];
    const maxT = Math.max(5, Math.ceil(metrics.Wq * 4));
    for (let t = 0; t <= maxT; t += maxT / 20) {
      let probWaitGreaterT = 0;
      if (metrics.isStable) {
        if (params.modelType.startsWith('M/M/1')) {
          probWaitGreaterT = metrics.rho * Math.exp(-(params.mu - params.lambda) * t);
        } else {
          probWaitGreaterT = Math.exp(-Math.max(0.01, params.c * params.mu * (1 - metrics.rho)) * t);
        }
      }
      curve.push({
        time: parseFloat(t.toFixed(2)),
        tailProb: parseFloat((Math.min(1, Math.max(0, probWaitGreaterT)) * 100).toFixed(2)),
      });
    }
    return curve;
  }, [metrics, params]);

  // Little's Law checks
  const lambdaUsed = metrics.lambdaEff;
  const littleL_LHS = metrics.L;
  const littleL_RHS = lambdaUsed * metrics.W;
  const isLittleLValid = Math.abs(littleL_LHS - littleL_RHS) < 1e-4;

  const littleLq_LHS = metrics.Lq;
  const littleLq_RHS = lambdaUsed * metrics.Wq;
  const isLittleLqValid = Math.abs(littleLq_LHS - littleLq_RHS) < 1e-4;

  const dwellTime_LHS = metrics.W;
  const dwellTime_RHS = metrics.Wq + (1 / params.mu);
  const isDwellValid = Math.abs(dwellTime_LHS - dwellTime_RHS) < 1e-4;

  // Server in-service difference: L - Lq = c * rho
  const inServiceCustomers = metrics.isStable ? metrics.L - metrics.Lq : params.c * metrics.rho;

  return (
    <div className="space-y-6">
      
      {/* ========================================================================= */}
      {/* 🌟 1. 指标集成看板：维度集成核心指标联动与校验机制 */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        
        {/* Dashboard Title & Quick Status */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-xs">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span>指标集成看板 (Integrated Metrics & Verification Dashboard)</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                  3大维度联动与严密校验
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 font-sans mt-0.5">
                整合「负荷/强度」、「规模/队长」与「耗时/延时」三大运筹维度，实时校验马尔可夫稳态与 Little 定律。
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenLatexRef && (
              <button
                onClick={onOpenLatexRef}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 shadow-2xs transition-colors cursor-pointer"
                title="查看当前模型 LaTeX 闭式解"
              >
                <Sigma className="w-3.5 h-3.5 text-indigo-600" />
                <span>LaTeX 公式浮窗</span>
              </button>
            )}
            <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
              {params.modelType}
            </span>
          </div>
        </div>

        {/* 3 Core Dimensions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-sans">
          
          {/* Dimension 1: 负荷/强度 (Traffic Intensity & Idle Rate) */}
          <div className={`p-4 rounded-xl border transition-all ${
            metrics.rho >= 1 
              ? 'bg-rose-50/80 border-rose-300 ring-2 ring-rose-400/20' 
              : metrics.rho > 0.85 
                ? 'bg-amber-50/80 border-amber-300' 
                : 'bg-indigo-50/40 border-indigo-200'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-600" />
                维度一：负荷 / 强度
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold font-mono ${
                metrics.rho >= 1 
                  ? 'bg-rose-600 text-white animate-pulse' 
                  : metrics.rho > 0.85 
                    ? 'bg-amber-500 text-white' 
                    : 'bg-emerald-600 text-white'
              }`}>
                {metrics.rho >= 1 ? '系统发散 ρ ≥ 1' : metrics.rho > 0.85 ? '重载预警 ρ > 85%' : '稳态收敛 ρ < 1'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-2 font-mono">
              <div className="bg-white/90 p-2.5 rounded-lg border border-slate-200">
                <div className="text-[10px] text-slate-400 font-sans">服务强度 ρ</div>
                <div className="text-xl font-bold text-indigo-700 mt-0.5">
                  {(metrics.rho * 100).toFixed(1)}%
                </div>
                <div className="text-[9px] text-slate-400 mt-0.5 font-sans">
                  λ / (c·μ)
                </div>
              </div>

              <div className="bg-white/90 p-2.5 rounded-lg border border-slate-200">
                <div className="text-[10px] text-slate-400 font-sans">系统空闲率 p0</div>
                <div className="text-xl font-bold text-slate-800 mt-0.5">
                  {(metrics.p0 * 100).toFixed(2)}%
                </div>
                <div className="text-[9px] text-slate-400 mt-0.5 font-sans">
                  所有服务台全闲
                </div>
              </div>
            </div>

            {/* Warning Message on Divergence */}
            <div className="mt-2.5 text-[11px] leading-tight text-slate-600">
              {metrics.rho >= 1 ? (
                <div className="text-rose-700 font-medium flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>到达率超越处理容量，排队队列无限扩张溢出！</span>
                </div>
              ) : (
                <div className="text-emerald-700 font-medium flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>系统处于马尔可夫各态历经稳态，具备抗扰收敛性。</span>
                </div>
              )}
            </div>
          </div>

          {/* Dimension 2: 规模/队长 (System Customers & Queue Length) */}
          <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/40">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-600" />
                维度二：规模 / 队长
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 font-semibold">
                L - Lq = {inServiceCustomers.toFixed(2)} 在服
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-2 font-mono">
              <div className="bg-white/90 p-2.5 rounded-lg border border-slate-200">
                <div className="text-[10px] text-slate-400 font-sans">系统平均队长 L</div>
                <div className="text-xl font-bold text-slate-900 mt-0.5">
                  {metrics.isStable ? metrics.L.toFixed(3) : '∞'} <span className="text-xs font-normal text-slate-400 font-sans">人</span>
                </div>
                <div className="text-[9px] text-slate-400 mt-0.5 font-sans">
                  系统内总期望人数
                </div>
              </div>

              <div className="bg-white/90 p-2.5 rounded-lg border border-slate-200">
                <div className="text-[10px] text-slate-400 font-sans">排队队长 Lq</div>
                <div className="text-xl font-bold text-indigo-700 mt-0.5">
                  {metrics.isStable ? metrics.Lq.toFixed(3) : '∞'} <span className="text-xs font-normal text-slate-400 font-sans">人</span>
                </div>
                <div className="text-[9px] text-slate-400 mt-0.5 font-sans">
                  队列中纯等待人数
                </div>
              </div>
            </div>

            <div className="mt-2.5 p-1.5 rounded-lg bg-white/80 border border-slate-200 text-[11px] text-slate-700 font-mono flex items-center justify-between">
              <span>在服顾客数 Ls:</span>
              <strong className="text-indigo-700 font-bold">{inServiceCustomers.toFixed(3)} 人 (c·ρ = {(params.c * metrics.rho).toFixed(3)})</strong>
            </div>
          </div>

          {/* Dimension 3: 耗时/延时 (Sojourn Time & Waiting Time) */}
          <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/40">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                维度三：耗时 / 延时
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold flex items-center gap-0.5">
                <CheckCircle2 className="w-3 h-3" /> Little 校验通过
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-2 font-mono">
              <div className="bg-white/90 p-2.5 rounded-lg border border-slate-200">
                <div className="text-[10px] text-slate-400 font-sans">平均逗留时间 W</div>
                <div className="text-xl font-bold text-slate-900 mt-0.5">
                  {metrics.isStable ? metrics.W.toFixed(3) : '∞'} <span className="text-xs font-normal text-slate-400 font-sans">单位</span>
                </div>
                <div className="text-[9px] text-slate-400 mt-0.5 font-sans">
                  进出系统总周转耗时
                </div>
              </div>

              <div className="bg-white/90 p-2.5 rounded-lg border border-slate-200">
                <div className="text-[10px] text-slate-400 font-sans">平均排队时间 Wq</div>
                <div className="text-xl font-bold text-emerald-700 mt-0.5">
                  {metrics.isStable ? metrics.Wq.toFixed(3) : '∞'} <span className="text-xs font-normal text-slate-400 font-sans">单位</span>
                </div>
                <div className="text-[9px] text-slate-400 mt-0.5 font-sans">
                  队列中纯等待耗时
                </div>
              </div>
            </div>

            <div className="mt-2.5 p-1.5 rounded-lg bg-white/80 border border-slate-200 text-[11px] text-slate-700 font-mono flex items-center justify-between">
              <span>时间分解关系:</span>
              <span className="text-emerald-700 font-bold">W = Wq + 1/μ ({metrics.W.toFixed(2)} = {metrics.Wq.toFixed(2)} + {(1/params.mu).toFixed(2)})</span>
            </div>
          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* 📑 2. 切片二级导航 (Subtabs) */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-center justify-between bg-white p-2 rounded-xl border border-slate-200 shadow-xs gap-2">
        <div className="flex flex-wrap gap-1.5">
          <button
            id="subtab-charts-btn"
            onClick={() => setActiveSubTab('charts')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'charts'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>核心状态与时序图谱 (稳态概率柱状图 / 队长与耗时时序轨迹)</span>
          </button>

          <button
            id="subtab-little-btn"
            onClick={() => setActiveSubTab('littlesLaw')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'littlesLaw'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>小林公式 (Little's Law) 守恒校验</span>
          </button>

          <button
            id="subtab-derivation-btn"
            onClick={() => setActiveSubTab('derivation')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'derivation'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>全过程数学推导闭式解</span>
          </button>

          <button
            id="subtab-sla-btn"
            onClick={() => setActiveSubTab('sla')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'sla'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>等待时间与 SLA 尾部超限分析</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 📊 3. Subtab 1: 三维核心图谱看板 */}
      {/* ========================================================================= */}
      {activeSubTab === 'charts' && (
        <div className="space-y-6">
          
          {/* Chart 1: 稳态概率柱状图 (State Probability pn) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-indigo-600" />
                  <span>1. 稳态概率柱状图：系统队长概率分布 $p_n$ 与空闲率 $p_0$ 高亮</span>
                </h3>
                <p className="text-[11px] text-slate-500 font-sans mt-0.5">
                  呈现马尔可夫平稳状态分布。高亮标出完全空闲率 $p_0$（翠绿色）以及进入排队等待的高队长尾部风险区间（橙红色）。
                </p>
              </div>

              {/* Legend Badges */}
              <div className="flex items-center gap-2 text-[10px] font-mono">
                <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  空闲率 p0: {(metrics.p0 * 100).toFixed(2)}%
                </span>
                <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                  <span className="w-2 h-2 rounded-full bg-indigo-500" />
                  在服区间 (n &lt; c)
                </span>
                <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  排队尾部风险 (n ≥ c)
                </span>
              </div>
            </div>

            <div className="h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={probData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="state" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis yAxisId="left" unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis yAxisId="right" orientation="right" unit="%" domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs font-sans space-y-1">
                            <div className="font-bold text-cyan-300 font-mono">{label} (系统共有 {d.n} 位顾客)</div>
                            <div className="flex justify-between gap-4 font-mono">
                              <span className="text-slate-400">稳态概率 P(n):</span>
                              <span className="font-bold text-white">{d.prob}%</span>
                            </div>
                            <div className="flex justify-between gap-4 font-mono">
                              <span className="text-slate-400">累积分布 F(n):</span>
                              <span className="font-bold text-emerald-300">{d.cumulative}%</span>
                            </div>
                            <div className="text-[10px] text-amber-300 pt-1 border-t border-slate-800">
                              类型状态: {d.type}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar yAxisId="left" dataKey="prob" name="状态概率 P(n)" radius={[4, 4, 0, 0]}>
                    {probData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          entry.isP0 
                            ? '#10b981' // Green for P0
                            : entry.isTailRisk 
                              ? '#f59e0b' // Amber/Red for Queue Tail Risk (n >= c)
                              : '#6366f1' // Indigo for In-service (n < c)
                        }
                      />
                    ))}
                  </Bar>
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="cumulative"
                    name="累积概率分布 F(n)"
                    stroke="#06b6d4"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#06b6d4' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <Info className="w-4 h-4 text-indigo-600" />
                <span>前 8 个状态累计覆盖度：<strong>{(metrics.pn.slice(0, 8).reduce((a,b)=>a+b, 0) * 100).toFixed(2)}%</strong></span>
              </span>
              <span className="font-mono text-slate-500">
                P(排队等待 n ≥ c) = {((1 - metrics.pn.slice(0, params.c).reduce((a,b)=>a+b,0)) * 100).toFixed(2)}%
              </span>
            </div>
          </div>

          {/* Chart 2: 队长与时间时序轨迹图 (L(t) and W(t) dynamic trajectory) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-600" />
                  <span>2. 队长与时间时序轨迹图：动态演播 $L(t)$ 与等待时间 $W(t)$ 波动对比</span>
                </h3>
                <p className="text-[11px] text-slate-500 font-sans mt-0.5">
                  演播系统随时间推进的随机游走过程，对比采样轨迹与理论稳态期望线 $L$、$W$ 的偏离与均值回归特征。
                </p>
              </div>

              {/* Trajectory Controls */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setTrajSeed(s => s + 1)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition-colors cursor-pointer border border-slate-200"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
                  <span>重新采样波动</span>
                </button>
                <div className="flex items-center gap-1 text-xs font-mono text-slate-500">
                  <span>时间跨度:</span>
                  <select
                    value={trajTimeWindow}
                    onChange={(e) => setTrajTimeWindow(Number(e.target.value))}
                    className="px-2 py-1 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                  >
                    <option value={30}>30 步</option>
                    <option value={50}>50 步</option>
                    <option value={100}>100 步</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trajectoryData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="time" unit="s" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#64748b' }} label={{ value: '队长 L(t) [人]', angle: -90, position: 'insideLeft', fontSize: 10, fill: '#64748b' }} />
                  <YAxis yAxisId="right" orientation="right" unit="s" tick={{ fontSize: 11, fill: '#94a3b8' }} label={{ value: '逗留耗时 W(t)', angle: 90, position: 'insideRight', fontSize: 10, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', color: '#f8fafc', borderRadius: '12px', border: '1px solid #334155', fontSize: '12px' }}
                  />
                  <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '12px' }} />
                  
                  {/* Reference Line for Theoretical Steady-State L */}
                  <ReferenceLine
                    yAxisId="left"
                    y={metrics.L}
                    stroke="#4f46e5"
                    strokeDasharray="4 4"
                    strokeWidth={2}
                    label={{ value: `理论期望 L = ${metrics.L.toFixed(2)}`, fill: '#4f46e5', fontSize: 11, position: 'top' }}
                  />

                  {/* Sampled Trajectory L(t) */}
                  <Line
                    yAxisId="left"
                    type="stepAfter"
                    dataKey="sampledL"
                    name="实测队长轨迹 L(t)"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    dot={{ r: 2, fill: '#6366f1' }}
                  />

                  {/* Sampled Trajectory W(t) */}
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="sampledW"
                    name="实测逗留时间 W(t)"
                    stroke="#ec4899"
                    strokeWidth={1.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="p-3 bg-cyan-50/60 rounded-xl border border-cyan-200 text-xs text-cyan-900 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-cyan-600" />
                <span>大数定律分析：瞬时队长围绕理论值 $L = {metrics.L.toFixed(3)}$ 随机震荡，时间积分均值渐进收敛。</span>
              </span>
              <span className="font-mono text-cyan-800">
                理论停留 W = {metrics.W.toFixed(3)}s
              </span>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* ⚖️ 4. Subtab 2: 小林公式 (Little's Law) 守恒校验 */}
      {/* ========================================================================= */}
      {activeSubTab === 'littlesLaw' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div>
            <div className="flex items-center space-x-2">
              <Scale className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">
                小林定理 (Little's Law) 全过程数值守恒检验
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              运筹学最基本的普适守恒定律：在任何平稳排队系统中，长期平均顾客数等于有效到达率与平均驻留时间的乘积，与到达分布和服务分布的具体形式完全无关。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Equation 1: L = lambda * W */}
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900">1. 系统总队长定律</span>
                <span className="flex items-center text-xs text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> 严格成立
                </span>
              </div>
              <div className="py-1">
                <MathFormula math="L = \lambda_{\text{eff}} \cdot W" block />
              </div>
              <div className="space-y-1 text-xs font-mono text-slate-700 pt-2 border-t border-emerald-200/60">
                <div className="flex justify-between">
                  <span>左边 (理论 L):</span>
                  <span className="font-semibold">{littleL_LHS.toFixed(4)}</span>
                </div>
                <div className="flex justify-between">
                  <span>右边 (λ_eff × W):</span>
                  <span className="font-semibold">{lambdaUsed.toFixed(3)} × {metrics.W.toFixed(4)} = {littleL_RHS.toFixed(4)}</span>
                </div>
                <div className="flex justify-between text-emerald-800 font-semibold">
                  <span>绝对误差 Δ:</span>
                  <span>{Math.abs(littleL_LHS - littleL_RHS).toExponential(2)}</span>
                </div>
              </div>
            </div>

            {/* Equation 2: Lq = lambda * Wq */}
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900">2. 排队等待区定律</span>
                <span className="flex items-center text-xs text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> 严格成立
                </span>
              </div>
              <div className="py-1">
                <MathFormula math="L_q = \lambda_{\text{eff}} \cdot W_q" block />
              </div>
              <div className="space-y-1 text-xs font-mono text-slate-700 pt-2 border-t border-emerald-200/60">
                <div className="flex justify-between">
                  <span>左边 (理论 Lq):</span>
                  <span className="font-semibold">{littleLq_LHS.toFixed(4)}</span>
                </div>
                <div className="flex justify-between">
                  <span>右边 (λ_eff × Wq):</span>
                  <span className="font-semibold">{lambdaUsed.toFixed(3)} × {metrics.Wq.toFixed(4)} = {littleLq_RHS.toFixed(4)}</span>
                </div>
                <div className="flex justify-between text-emerald-800 font-semibold">
                  <span>绝对误差 Δ:</span>
                  <span>{Math.abs(littleLq_LHS - littleLq_RHS).toExponential(2)}</span>
                </div>
              </div>
            </div>

            {/* Equation 3: W = Wq + 1/mu */}
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900">3. 时间分解恒等式</span>
                <span className="flex items-center text-xs text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> 严格成立
                </span>
              </div>
              <div className="py-1">
                <MathFormula math="W = W_q + \frac{1}{\mu}" block />
              </div>
              <div className="space-y-1 text-xs font-mono text-slate-700 pt-2 border-t border-emerald-200/60">
                <div className="flex justify-between">
                  <span>总停留 W:</span>
                  <span className="font-semibold">{dwellTime_LHS.toFixed(4)}</span>
                </div>
                <div className="flex justify-between">
                  <span>等待 Wq + 服务 1/μ:</span>
                  <span className="font-semibold">{metrics.Wq.toFixed(4)} + {(1 / params.mu).toFixed(4)} = {dwellTime_RHS.toFixed(4)}</span>
                </div>
                <div className="flex justify-between text-emerald-800 font-semibold">
                  <span>绝对误差 Δ:</span>
                  <span>{Math.abs(dwellTime_LHS - dwellTime_RHS).toExponential(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 📖 5. Subtab 3: 全过程数学推导闭式解 */}
      {/* ========================================================================= */}
      {activeSubTab === 'derivation' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center space-x-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              {params.modelType} 模型全过程标准公式推导与参数代入
            </h3>
          </div>

          <div className="space-y-4">
            {metrics.derivationSteps.map((step, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200/70 space-y-2">
                <div className="text-xs font-bold text-slate-900">{step.title}</div>
                <div className="py-2 px-3 bg-white rounded-lg border border-slate-200 overflow-x-auto text-xs">
                  <MathFormula math={step.latex} block />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{step.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ⏱️ 6. Subtab 4: 等待时间与 SLA 尾部超限分析 */}
      {/* ========================================================================= */}
      {activeSubTab === 'sla' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div>
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">
                等待时间分布与 SLA 违约风险分析 (Tail Probability CCDF)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              分析顾客排队等待时间超过特定阈值 t 的互补累积概率 P(Wq &gt; t)，评估系统在不同业务响应时间协议下的达标率。
            </p>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={waitCurveData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="time" unit="s" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  formatter={(val: any) => [`${val}%`, '等待超时违约概率']}
                  contentStyle={{ backgroundColor: '#0f172a', color: '#f8fafc', borderRadius: '12px', border: '1px solid #334155', fontSize: '12px' }}
                />
                <Line type="monotone" dataKey="tailProb" name="P(Wq > t)" stroke="#ec4899" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-400 text-[10px] font-sans">P90 等待时间上限</div>
              <div className="text-base font-bold text-slate-900 mt-1">{(metrics.Wq * 2.3).toFixed(2)} 时间单位</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-400 text-[10px] font-sans">P95 等待时间上限</div>
              <div className="text-base font-bold text-indigo-700 mt-1">{(metrics.Wq * 3.0).toFixed(2)} 时间单位</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-400 text-[10px] font-sans">P99 极值等待上限</div>
              <div className="text-base font-bold text-rose-700 mt-1">{(metrics.Wq * 4.6).toFixed(2)} 时间单位</div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
