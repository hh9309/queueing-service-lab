import React from 'react';
import { QueueSystemParams, QueueMetrics } from '../types';
import { MathFormula } from './MathFormula';
import { 
  Sliders, 
  HelpCircle, 
  AlertTriangle, 
  CheckCircle2, 
  Sparkles, 
  Clock, 
  Users, 
  ShieldCheck, 
  ChevronRight,
  Sigma,
  BookOpen
} from 'lucide-react';

interface KendallModelTabProps {
  params: QueueSystemParams;
  setParams: React.Dispatch<React.SetStateAction<QueueSystemParams>>;
  metrics: QueueMetrics;
  onNavigateToMetrics: () => void;
  onNavigateToSim: () => void;
  onOpenLatexRef?: () => void;
}

const PRESET_MODELS = [
  { id: 'M/M/1', label: 'M/M/1 标准单服务台', desc: '泊松到达 / 负指数服务 / 单服务台 / 无限容量' },
  { id: 'M/M/c', label: 'M/M/c 爱尔朗 C 多服务台', desc: '泊松到达 / 负指数服务 / c 个服务台 / 无限容量' },
  { id: 'M/M/1/K', label: 'M/M/1/K 有限容量阻塞', desc: '单服务台 / 最多容纳 K 个顾客 / 超额丢失' },
  { id: 'M/M/c/K', label: 'M/M/c/K 有限缓冲多服务', desc: 'c 个服务台 / 缓冲区容量上限 K / 拒绝丢弃' },
  { id: 'M/M/c/c', label: 'M/M/c/c 爱尔朗 B 呼损系统', desc: '无等待队列 / 满载即流失 / 电话交换机专用' },
  { id: 'M/M/c/inf/M', label: 'M/M/c/∞/M 机器修配模型', desc: '有限源 M 台机器 / c 个维修工 / 闭环排队' },
  { id: 'M/G/1', label: 'M/G/1 P-K 一般分布', desc: '一般服务分布 G (任意方差 σ²) / 单服务台' },
  { id: 'M/D/1', label: 'M/D/1 确定型恒定服务', desc: '服务时长为恒定常数 (方差为0) / 机场跑道' },
];

export const KendallModelTab: React.FC<KendallModelTabProps> = ({
  params,
  setParams,
  metrics,
  onNavigateToMetrics,
  onNavigateToSim,
  onOpenLatexRef,
}) => {
  const handleModelPresetChange = (modelId: string) => {
    let newParams: Partial<QueueSystemParams> = { modelType: modelId };

    if (modelId === 'M/M/1') {
      newParams = { ...newParams, c: 1, K: null, M: null, serviceVariance: undefined };
    } else if (modelId === 'M/M/c') {
      newParams = { ...newParams, c: Math.max(2, params.c), K: null, M: null, serviceVariance: undefined };
    } else if (modelId === 'M/M/1/K') {
      newParams = { ...newParams, c: 1, K: params.K ?? 10, M: null, serviceVariance: undefined };
    } else if (modelId === 'M/M/c/K') {
      newParams = { ...newParams, c: Math.max(2, params.c), K: params.K ?? 15, M: null, serviceVariance: undefined };
    } else if (modelId === 'M/M/c/c') {
      newParams = { ...newParams, c: Math.max(2, params.c), K: params.c, M: null, serviceVariance: undefined };
    } else if (modelId === 'M/M/c/inf/M') {
      newParams = { ...newParams, c: Math.max(1, params.c), K: null, M: params.M ?? 20, serviceVariance: undefined };
    } else if (modelId === 'M/G/1') {
      newParams = { ...newParams, c: 1, K: null, M: null, serviceVariance: 0.08 };
    } else if (modelId === 'M/D/1') {
      newParams = { ...newParams, c: 1, K: null, M: null, serviceVariance: 0 };
    }

    setParams(prev => ({ ...prev, ...newParams }));
  };

  const isDivergent = !metrics.isStable;
  const isLossModel = params.modelType === 'M/M/c/c' || params.K !== null;

  return (
    <div className="space-y-6">
      {/* 4-KPI Metric Header Cards (Professional Polish) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* L */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-xs text-slate-500 font-medium font-sans">平均队长 L</span>
          <div className="text-3xl font-light text-slate-800 tracking-tight my-1">
            {isDivergent ? '∞' : metrics.L.toFixed(2)}{' '}
            <span className="text-sm font-normal text-slate-400 italic">人</span>
          </div>
          <span className={`text-[10px] ${isDivergent ? 'text-rose-600' : 'text-green-600'}`}>
            {isDivergent ? '⚠️ 系统发散状态' : '↑ 稳态收敛中'}
          </span>
        </div>

        {/* Lq */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-xs text-slate-500 font-medium font-sans">排队队长 Lq</span>
          <div className="text-3xl font-light text-slate-800 tracking-tight my-1">
            {isDivergent ? '∞' : metrics.Lq.toFixed(2)}{' '}
            <span className="text-sm font-normal text-slate-400 italic">人</span>
          </div>
          <span className="text-[10px] text-slate-400 underline decoration-dotted cursor-help" title="满足 Little's Law: Lq = lambdaEff * Wq">
            校验小林公式 (Little's Law)
          </span>
        </div>

        {/* W */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-xs text-slate-500 font-medium font-sans">逗留时间 W</span>
          <div className="text-3xl font-light text-slate-800 tracking-tight my-1">
            {isDivergent ? '∞' : metrics.W.toFixed(2)}{' '}
            <span className="text-sm font-normal text-slate-400 italic">单位</span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">E[S] + E[Wq]</span>
        </div>

        {/* rho */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-xs text-slate-500 font-medium font-sans">服务强度 ρ</span>
          <div className={`text-3xl font-light tracking-tight my-1 ${
            isDivergent ? 'text-rose-600' : metrics.rho > 0.85 ? 'text-amber-600' : 'text-indigo-600'
          }`}>
            {metrics.rho.toFixed(3)}
          </div>
          <span className="text-[10px] text-slate-400 font-mono">λ / (c·μ) 阈值</span>
        </div>
      </div>

      {/* Kendall Notation Explainer Banner */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-800">
              肯德尔 (Kendall) 结构化符号表示法
            </h2>
            <span className="text-xs px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono font-medium border border-indigo-100">
              A / B / X / Y / Z / W
            </span>
          </div>

          {/* Quick Preset Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 whitespace-nowrap">经典模型预设:</span>
            <select
              id="kendall-preset-select"
              value={params.modelType}
              onChange={(e) => handleModelPresetChange(e.target.value)}
              className="text-xs font-medium bg-white border border-slate-200 rounded-md px-2.5 py-1 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            >
              {PRESET_MODELS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 6-Element Kendall Slice Badges */}
        <div className="p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          
          {/* A: Arrival */}
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <div className="text-[11px] font-mono text-slate-400">A (到达分布)</div>
            <div className="text-sm font-semibold text-slate-800 font-mono mt-0.5">
              {params.modelType.startsWith('M/') ? 'M (泊松/指数)' : params.modelType.startsWith('D/') ? 'D (确定型)' : 'G (一般分布)'}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              到达间隔服从负指数分布
            </div>
          </div>

          {/* B: Service */}
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <div className="text-[11px] font-mono text-slate-400">B (服务分布)</div>
            <div className="text-sm font-semibold text-slate-800 font-mono mt-0.5">
              {params.modelType.includes('/M/') || params.modelType.endsWith('/M') || params.modelType.includes('/M/1') || params.modelType.includes('/M/c') ? 'M (负指数)' : params.modelType.includes('/D/') ? 'D (恒定常数)' : 'G (一般分布)'}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              服务台服务时长分布
            </div>
          </div>

          {/* X: Server count */}
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <div className="text-[11px] font-mono text-slate-400">X (服务台数 c)</div>
            <div className="text-sm font-semibold text-indigo-700 font-mono mt-0.5">
              c = {params.c}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              并行提供服务的工作台数
            </div>
          </div>

          {/* Y: System Capacity */}
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <div className="text-[11px] font-mono text-slate-400">Y (系统容量 K)</div>
            <div className="text-sm font-semibold text-slate-800 font-mono mt-0.5">
              {params.K !== null ? `K = ${params.K}` : '∞ (无限容量)'}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              系统允许容纳的最大顾客数
            </div>
          </div>

          {/* Z: Customer Population */}
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <div className="text-[11px] font-mono text-slate-400">Z (顾客源规模 M)</div>
            <div className="text-sm font-semibold text-slate-800 font-mono mt-0.5">
              {params.M !== null ? `M = ${params.M}` : '∞ (无限客源)'}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              潜在到达顾客总数
            </div>
          </div>

          {/* W: Service Discipline */}
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <div className="text-[11px] font-mono text-slate-400">W (服务规则)</div>
            <div className="text-sm font-semibold text-slate-800 font-mono mt-0.5">
              {params.discipline}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              先到先服务 (First-Come)
            </div>
          </div>
        </div>
      </div>

      {/* Main Parameters Configuration & Real-Time Performance Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 7 Cols: Interactive Parameters Sliders */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-semibold text-slate-900">核心随机到达与服务参数调节</h3>
            </div>
            <button
              onClick={() => setParams({
                modelType: 'M/M/1',
                lambda: 4,
                mu: 5,
                c: 1,
                K: null,
                M: null,
                discipline: 'FCFS',
              })}
              className="text-xs text-slate-500 hover:text-slate-800 underline"
            >
              恢复初始默认
            </button>
          </div>

          {/* Lambda Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <label className="font-medium text-slate-700 flex items-center space-x-1">
                <span>到达率 <MathFormula math="\lambda" /> (Lambda)</span>
                <span className="text-slate-400 text-[11px]">(单位时间到达顾客数)</span>
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  min="0.1"
                  max="100"
                  step="0.1"
                  value={params.lambda}
                  onChange={(e) => setParams(prev => ({ ...prev, lambda: Math.max(0.01, parseFloat(e.target.value) || 0.1) }))}
                  className="w-18 px-2 py-0.5 text-right font-mono text-xs border border-slate-200 rounded focus:outline-indigo-500"
                />
                <span className="text-slate-500 font-mono text-xs">人/单位时间</span>
              </div>
            </div>
            <input
              type="range"
              min="0.5"
              max="25"
              step="0.1"
              value={Math.min(25, params.lambda)}
              onChange={(e) => setParams(prev => ({ ...prev, lambda: parseFloat(e.target.value) }))}
              className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>0.5</span>
              <span>平均到达间隔: {(1 / params.lambda).toFixed(2)} 时间单位</span>
              <span>25.0</span>
            </div>
          </div>

          {/* Mu Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <label className="font-medium text-slate-700 flex items-center space-x-1">
                <span>服务率 <MathFormula math="\mu" /> (Mu)</span>
                <span className="text-slate-400 text-[11px]">(单服务台单位时间服务能力)</span>
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  min="0.1"
                  max="100"
                  step="0.1"
                  value={params.mu}
                  onChange={(e) => setParams(prev => ({ ...prev, mu: Math.max(0.01, parseFloat(e.target.value) || 0.1) }))}
                  className="w-18 px-2 py-0.5 text-right font-mono text-xs border border-slate-200 rounded focus:outline-indigo-500"
                />
                <span className="text-slate-500 font-mono text-xs">人/单位时间</span>
              </div>
            </div>
            <input
              type="range"
              min="0.5"
              max="30"
              step="0.1"
              value={Math.min(30, params.mu)}
              onChange={(e) => setParams(prev => ({ ...prev, mu: parseFloat(e.target.value) }))}
              className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>0.5</span>
              <span>平均单人服务时长: {(1 / params.mu).toFixed(2)} 时间单位</span>
              <span>30.0</span>
            </div>
          </div>

          {/* Server Count Slider (c) */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <label className="font-medium text-slate-700 flex items-center space-x-1">
                <span>服务台数量 <MathFormula math="c" /></span>
                <span className="text-slate-400 text-[11px]">(并行服务通道数)</span>
              </label>
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                  {params.c} 台
                </span>
              </div>
            </div>
            <input
              type="range"
              min="1"
              max="16"
              step="1"
              value={params.c}
              onChange={(e) => setParams(prev => ({ ...prev, c: parseInt(e.target.value) || 1 }))}
              className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>1 台 (单服务台)</span>
              <span>总服务能力: {(params.c * params.mu).toFixed(1)} 人/时</span>
              <span>16 台</span>
            </div>
          </div>

          {/* Finite Capacity Option (K) */}
          <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-200/70 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={params.K !== null}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setParams(prev => ({ ...prev, K: 15 }));
                    } else {
                      setParams(prev => ({ ...prev, K: null }));
                    }
                  }}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>启用系统容量上限约束 <MathFormula math="K" /> (有限队列容量)</span>
              </label>
              {params.K !== null && (
                <div className="flex items-center space-x-1 text-xs">
                  <span className="text-slate-500 font-mono">K =</span>
                  <input
                    type="number"
                    min={params.c}
                    max="100"
                    value={params.K}
                    onChange={(e) => setParams(prev => ({ ...prev, K: Math.max(params.c, parseInt(e.target.value) || params.c) }))}
                    className="w-14 px-1.5 py-0.5 font-mono text-xs border border-slate-200 rounded text-right"
                  />
                </div>
              )}
            </div>
            {params.K !== null && (
              <p className="text-[11px] text-slate-500 pl-6">
                当系统内顾客数达到 {params.K} 人时（在服 {params.c} 人 + 等待 {params.K - params.c} 人），新到达顾客将直接被系统拒载流失 (Balking/Loss)。
              </p>
            )}
          </div>

          {/* Variance Option for M/G/1 */}
          {params.modelType === 'M/G/1' && (
            <div className="p-3 bg-indigo-50/50 rounded-lg border border-indigo-100 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <label className="font-medium text-indigo-900">
                  服务时间方差 <MathFormula math="\sigma^2" /> (Service Time Variance)
                </label>
                <span className="font-mono text-xs text-indigo-700">
                  σ² = {params.serviceVariance?.toFixed(4) ?? 0}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="0.5"
                step="0.005"
                value={params.serviceVariance ?? 0.04}
                onChange={(e) => setParams(prev => ({ ...prev, serviceVariance: parseFloat(e.target.value) }))}
                className="w-full h-1.5 bg-indigo-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <div className="text-[11px] text-indigo-700">
                变异系数平方 <MathFormula math="C_s^2 = \sigma^2 \mu^2" /> = {((params.serviceVariance ?? 0) * params.mu * params.mu).toFixed(3)} (当 Cs²=1 为指数分布，Cs²=0 为确定型)
              </div>
            </div>
          )}
        </div>

        {/* Right 5 Cols: Real-time Metric Snapshot & Health Card */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Stability & Traffic Intensity Card */}
          <div className={`rounded-xl border p-5 shadow-xs transition-all ${
            isDivergent
              ? 'bg-rose-50/80 border-rose-200 text-rose-900'
              : metrics.rho > 0.85
              ? 'bg-amber-50/80 border-amber-200 text-amber-900'
              : 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
          }`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  {isDivergent ? (
                    <AlertTriangle className="w-5 h-5 text-rose-600" />
                  ) : metrics.rho > 0.85 ? (
                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  )}
                  <h4 className="font-semibold text-sm">
                    {isDivergent
                      ? '系统发散警告 (Divergent)'
                      : metrics.rho > 0.85
                      ? '高负荷预警 (Heavy Traffic)'
                      : '稳态良好 (Stable & Healthy)'}
                  </h4>
                </div>
                <p className="text-xs mt-1.5 opacity-80 leading-relaxed">
                  {isDivergent
                    ? '到达强度超过总服务能力上限，在无限容量下队长将持续发散无限扩大。'
                    : metrics.rho > 0.85
                    ? '服务强度已进入敏感高载区，微小的到达波动将导致排队时间指数倍剧增。'
                    : '服务强度处于健康安全区间，服务台负荷饱满且等待队列平稳可控。'}
                </p>
              </div>
            </div>

            {/* Rho Metric Bar */}
            <div className="mt-4 pt-3 border-t border-black/5 space-y-1.5">
              <div className="flex justify-between text-xs font-mono font-medium">
                <span>服务强度 (Traffic Intensity <MathFormula math="\rho" />)</span>
                <span>{(metrics.rho * 100).toFixed(2)}%</span>
              </div>
              <div className="w-full h-2 bg-black/10 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isDivergent ? 'bg-rose-600' : metrics.rho > 0.85 ? 'bg-amber-500' : 'bg-emerald-600'
                  }`}
                  style={{ width: `${Math.min(100, metrics.rho * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Quick Metrics Grid */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
              稳态关键绩效快照 (KPI Snapshot)
            </h4>

            <div className="grid grid-cols-2 gap-3">
              {/* L */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <div className="text-[11px] text-slate-500 font-sans">平均队长 <MathFormula math="L" /></div>
                <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                  {isDivergent ? '∞' : metrics.L.toFixed(3)}
                  <span className="text-xs font-normal text-slate-500 ml-1">人</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">系统内总人数(在服+等待)</div>
              </div>

              {/* Lq */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <div className="text-[11px] text-slate-500 font-sans">排队队长 <MathFormula math="L_q" /></div>
                <div className="text-lg font-bold font-mono text-indigo-700 mt-0.5">
                  {isDivergent ? '∞' : metrics.Lq.toFixed(3)}
                  <span className="text-xs font-normal text-slate-500 ml-1">人</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">仅排队等待人数</div>
              </div>

              {/* W */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <div className="text-[11px] text-slate-500 font-sans">平均逗留时间 <MathFormula math="W" /></div>
                <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                  {isDivergent ? '∞' : metrics.W.toFixed(3)}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">总停留(等待+服务)</div>
              </div>

              {/* Wq */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <div className="text-[11px] text-slate-500 font-sans">平均排队时间 <MathFormula math="W_q" /></div>
                <div className="text-lg font-bold font-mono text-indigo-700 mt-0.5">
                  {isDivergent ? '∞' : metrics.Wq.toFixed(3)}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">纯排队等待耗时</div>
              </div>
            </div>

            {/* LaTeX Balance Equations Teaser Card */}
            {onOpenLatexRef && (
              <div className="p-3.5 bg-indigo-50/60 rounded-xl border border-indigo-100 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                    <Sigma className="w-4 h-4 text-indigo-600" />
                    <span>{params.modelType} 平衡方程速查</span>
                  </div>
                  <button
                    onClick={onOpenLatexRef}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <span>展开完整推导</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
                <div className="text-xs text-indigo-950 font-mono py-1 px-2 bg-white rounded border border-indigo-100 overflow-x-auto text-center">
                  {params.modelType === 'M/M/1' && <MathFormula math="\lambda P_n = \mu P_{n+1} \implies P_n = (1-\rho)\rho^n" />}
                  {params.modelType === 'M/M/c' && <MathFormula math="\lambda P_{n-1} = \min(n, c)\mu P_n" />}
                  {params.modelType === 'M/M/1/K' && <MathFormula math="\lambda P_n = \mu P_{n+1} \ (n < K), \ P_n = 0 \ (n > K)" />}
                  {params.modelType === 'M/M/c/K' && <MathFormula math="\lambda P_{n-1} = \min(n, c)\mu P_n \ (n \le K)" />}
                  {params.modelType === 'M/M/c/c' && <MathFormula math="B(c, a) = \frac{a^c/c!}{\sum_{k=0}^c a^k/k!}" />}
                  {params.modelType === 'M/M/c/inf/M' && <MathFormula math="(M-n+1)\lambda P_{n-1} = \min(n, c)\mu P_n" />}
                  {params.modelType === 'M/G/1' && <MathFormula math="L_q = \frac{\lambda^2 \sigma^2 + \rho^2}{2(1-\rho)}" />}
                  {params.modelType === 'M/D/1' && <MathFormula math="L_q = \frac{\rho^2}{2(1-\rho)} = \frac{1}{2} L_q^{(M/M/1)}" />}
                </div>
                <div className="text-[10px] text-indigo-600/90 leading-tight">
                  点击右侧或上方浮窗可查看该模型的全局割集平衡、全概率归一化 P0 与小林公式全景！
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="pt-2 flex space-x-2">
              <button
                id="kendall-goto-metrics-btn"
                onClick={onNavigateToMetrics}
                className="flex-1 flex items-center justify-center space-x-1.5 py-2 px-3 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-all border border-indigo-200"
              >
                <span>查看详细公式推导</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                id="kendall-goto-sim-btn"
                onClick={onNavigateToSim}
                className="flex-1 flex items-center justify-center space-x-1.5 py-2 px-3 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-all shadow-xs"
              >
                <span>开启动态仿真</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
