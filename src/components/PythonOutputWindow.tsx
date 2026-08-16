import React, { useState } from 'react';
import { 
  RunnerExecutionResult, 
  SimPyExecutionResult, 
  AnalyticalExecutionResult, 
  CostOptimizationExecutionResult 
} from '../lib/pythonRunnerEngine';
import { 
  Terminal, 
  BarChart3, 
  Activity, 
  Copy, 
  Check, 
  RotateCcw, 
  Maximize2, 
  TrendingUp, 
  Clock, 
  Users, 
  CheckCircle2, 
  AlertTriangle,
  FileCode2,
  TableProperties
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend, 
  Cell,
  ReferenceLine 
} from 'recharts';

interface PythonOutputWindowProps {
  result: RunnerExecutionResult | null;
  isRunning: boolean;
  onReRun: () => void;
  onClear: () => void;
}

export const PythonOutputWindow: React.FC<PythonOutputWindowProps> = ({
  result,
  isRunning,
  onReRun,
  onClear,
}) => {
  const [activeView, setActiveView] = useState<'terminal' | 'charts' | 'events' | 'compare'>('terminal');
  const [copiedLogs, setCopiedLogs] = useState<boolean>(false);

  if (!result && !isRunning) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 font-mono text-xs">
        <Terminal className="w-10 h-10 mx-auto text-slate-600 mb-3 animate-pulse" />
        <p className="text-slate-300 font-medium text-sm">等待运行 Python / SimPy 脚本</p>
        <p className="text-slate-500 mt-1 text-xs">
          点击右上方的 <span className="text-emerald-400 font-semibold">「▶ 运行代码」</span> 按钮，即可在浏览器内部免配置即时执行离散事件仿真或数学解析求解！
        </p>
      </div>
    );
  }

  const handleCopyLogs = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.rawStdout);
      setCopiedLogs(true);
      setTimeout(() => setCopiedLogs(false), 2000);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-xl text-slate-200">
      
      {/* Terminal Titlebar */}
      <div className="flex flex-wrap items-center justify-between px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 gap-2">
        <div className="flex items-center space-x-2">
          {/* macOS window dots */}
          <div className="flex space-x-1.5 mr-2">
            <div className="w-3 h-3 rounded-full bg-red-500/80" />
            <div className="w-3 h-3 rounded-full bg-amber-500/80" />
            <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
          </div>

          <div className="flex items-center space-x-2 text-xs font-mono">
            <span className="text-slate-400">输出控制台:</span>
            {isRunning ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                正在执行离散事件循环...
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                执行成功 ({result?.executionTimeMs} ms)
              </span>
            )}
          </div>
        </div>

        {/* View Switcher Tabs */}
        {result && (
          <div className="flex items-center space-x-1 bg-slate-950/80 p-0.5 rounded-lg border border-slate-800 text-xs font-sans">
            <button
              onClick={() => setActiveView('terminal')}
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition-all ${
                activeView === 'terminal'
                  ? 'bg-indigo-600 text-white font-medium shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>终端输出</span>
            </button>

            <button
              onClick={() => setActiveView('charts')}
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition-all ${
                activeView === 'charts'
                  ? 'bg-indigo-600 text-white font-medium shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>可视化图表</span>
            </button>

            {result.codeType === 'simpy' && (
              <>
                <button
                  onClick={() => setActiveView('events')}
                  className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition-all ${
                    activeView === 'events'
                      ? 'bg-indigo-600 text-white font-medium shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <TableProperties className="w-3.5 h-3.5" />
                  <span>顾客事件流</span>
                </button>

                <button
                  onClick={() => setActiveView('compare')}
                  className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition-all ${
                    activeView === 'compare'
                      ? 'bg-indigo-600 text-white font-medium shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>理论 vs 仿真对比</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* Toolbar Controls */}
        <div className="flex items-center space-x-2 text-xs">
          <button
            onClick={handleCopyLogs}
            disabled={!result}
            title="复制终端 stdout 输出"
            className="flex items-center space-x-1 px-2 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 rounded text-xs transition-colors"
          >
            {copiedLogs ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{copiedLogs ? '已复制' : '复制输出'}</span>
          </button>

          <button
            onClick={onReRun}
            disabled={isRunning}
            title="重新运行代码"
            className="flex items-center space-x-1 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded text-xs font-medium transition-colors"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            <span>重新运行</span>
          </button>

          <button
            onClick={onClear}
            title="清空控制台"
            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 rounded text-xs transition-colors"
          >
            清屏
          </button>
        </div>
      </div>

      {/* Output Content Area */}
      <div className="p-4 min-h-[340px]">
        {isRunning ? (
          <div className="py-16 text-center space-y-3 font-mono">
            <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-slate-300 text-sm">Python 进程离散步长推进中...</p>
            <p className="text-xs text-slate-500">正在生成泊松到达序列并模拟服务台排队队列</p>
          </div>
        ) : result ? (
          <>
            {/* View 1: Terminal Stdout */}
            {activeView === 'terminal' && (
              <div className="font-mono text-xs space-y-1 overflow-x-auto max-h-[480px] p-2 leading-relaxed selection:bg-indigo-500 selection:text-white">
                {result.logs.map((log, index) => {
                  let colorClass = 'text-slate-300';
                  if (log.type === 'header') colorClass = 'text-indigo-400 font-bold';
                  if (log.type === 'success') colorClass = 'text-emerald-400 font-semibold';
                  if (log.type === 'warn') colorClass = 'text-amber-400';
                  if (log.type === 'error') colorClass = 'text-rose-400 font-bold';
                  if (log.type === 'metric') colorClass = 'text-cyan-300 font-medium';

                  return (
                    <div key={index} className={`flex items-start space-x-2 ${colorClass}`}>
                      <span className="text-slate-600 select-none text-[10px] w-6 text-right shrink-0">
                        {index + 1}
                      </span>
                      <span className="whitespace-pre-wrap">{log.text}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* View 2: Visualization Charts */}
            {activeView === 'charts' && (
              <div className="space-y-6">
                {result.codeType === 'simpy' && (
                  <SimPyChartsView result={result as SimPyExecutionResult} />
                )}
                {result.codeType === 'analytical' && (
                  <AnalyticalChartsView result={result as AnalyticalExecutionResult} />
                )}
                {result.codeType === 'opt' && (
                  <OptimizationChartsView result={result as CostOptimizationExecutionResult} />
                )}
              </div>
            )}

            {/* View 3: Customer Event Stream (for SimPy) */}
            {activeView === 'events' && result.codeType === 'simpy' && (
              <SimPyEventsView result={result as SimPyExecutionResult} />
            )}

            {/* View 4: Analytical vs SimPy Comparison */}
            {activeView === 'compare' && result.codeType === 'simpy' && (
              <SimPyComparisonView result={result as SimPyExecutionResult} />
            )}
          </>
        ) : null}
      </div>
    </div>
  );
};

/**
 * SimPy Visualization Sub-view
 */
const SimPyChartsView: React.FC<{ result: SimPyExecutionResult }> = ({ result }) => {
  const { summary, timeSeriesData, waitTimeHistogram } = result;

  return (
    <div className="space-y-6 font-sans">
      
      {/* Top Stat Summary Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
          <div className="text-[11px] text-slate-400">仿真平均排队等待 Wq</div>
          <div className="text-xl font-bold font-mono text-cyan-400 mt-1">
            {summary.simulatedWq.toFixed(3)} <span className="text-xs font-sans text-slate-500">s</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            理论参考: {summary.theoreticalWq?.toFixed(3) ?? '--'} s
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
          <div className="text-[11px] text-slate-400">平均排队队长 Lq</div>
          <div className="text-xl font-bold font-mono text-indigo-400 mt-1">
            {summary.simulatedLq.toFixed(3)} <span className="text-xs font-sans text-slate-500">人</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            理论参考: {summary.theoreticalLq?.toFixed(3) ?? '--'} 人
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
          <div className="text-[11px] text-slate-400">服务台实测利用率 ρ</div>
          <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
            {(summary.simulatedRho * 100).toFixed(1)}%
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            理论强度: {((summary.theoreticalRho ?? 0) * 100).toFixed(1)}%
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
          <div className="text-[11px] text-slate-400">完成服务顾客数</div>
          <div className="text-xl font-bold font-mono text-amber-400 mt-1">
            {summary.totalServed} <span className="text-xs font-sans text-slate-500">/ {summary.totalArrived}</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            丢弃/溢出: {summary.totalBalked} 人 ({(summary.balkRate * 100).toFixed(1)}%)
          </div>
        </div>
      </div>

      {/* Chart 1: Queue Length & System Length Time Series */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-xs font-semibold text-slate-200">
              📈 瞬态排队队长与系统总人数演化曲线 (Time-Series Trajectory)
            </h4>
            <p className="text-[11px] text-slate-400">
              展现 SimPy 仿真推进过程中，实时排队队长 Lq(t) 与在服顾客总数 L(t) 的动态波动
            </p>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
            采样步长: 1.0s
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timeSeriesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="qLenGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0}/>
                </linearGradient>
                <linearGradient id="sysLenGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
              <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} unit="s" />
              <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                labelFormatter={(v) => `时间 t = ${v}s`}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <ReferenceLine y={summary.simulatedLq} stroke="#f59e0b" strokeDasharray="3 3" label={{ value: `平均Lq: ${summary.simulatedLq.toFixed(2)}`, fill: '#f59e0b', fontSize: 10 }} />
              <Area type="monotone" dataKey="queueLength" stroke="#6366f1" fillOpacity={1} fill="url(#qLenGrad)" name="排队队长 Lq(t)" strokeWidth={1.5} />
              <Area type="monotone" dataKey="systemLength" stroke="#38bdf8" fillOpacity={1} fill="url(#sysLenGrad)" name="系统总人数 L(t)" strokeWidth={1.5} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Wait Time Distribution Histogram */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-xs font-semibold text-slate-200">
              📊 顾客排队等待时间分布直方图 (Wait Time Histogram)
            </h4>
            <p className="text-[11px] text-slate-400">
              实测等待时间频率分布 (P95 等待上限 = {summary.p95WaitTime.toFixed(3)}s)
            </p>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
            样本量: {summary.totalServed}
          </span>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={waitTimeHistogram} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
              <XAxis dataKey="binLabel" stroke="#64748b" tick={{ fontSize: 10 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                formatter={(val: any, name: any, item: any) => [`${val} 人 (${(item.payload.frequency * 100).toFixed(1)}%)`, '顾客数']}
                labelFormatter={(v) => `等待区间: ${v} s`}
              />
              <Bar dataKey="count" name="顾客数量" fill="#818cf8" radius={[4, 4, 0, 0]}>
                {waitTimeHistogram.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#6366f1'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

/**
 * Analytical Visualization Sub-view
 */
const AnalyticalChartsView: React.FC<{ result: AnalyticalExecutionResult }> = ({ result }) => {
  const { metrics, stateProbabilities, waitTimeCdf } = result;

  return (
    <div className="space-y-6 font-sans">
      
      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
          <div className="text-[11px] text-slate-400">理论平均队长 L</div>
          <div className="text-xl font-bold font-mono text-indigo-400 mt-1">
            {metrics.L.toFixed(4)} <span className="text-xs font-sans text-slate-500">人</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
          <div className="text-[11px] text-slate-400">理论排队队长 Lq</div>
          <div className="text-xl font-bold font-mono text-cyan-400 mt-1">
            {metrics.Lq.toFixed(4)} <span className="text-xs font-sans text-slate-500">人</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
          <div className="text-[11px] text-slate-400">理论平均停留时间 W</div>
          <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
            {metrics.W.toFixed(4)} <span className="text-xs font-sans text-slate-500">单位</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
          <div className="text-[11px] text-slate-400">空闲概率 P0</div>
          <div className="text-xl font-bold font-mono text-amber-400 mt-1">
            {(metrics.p0 * 100).toFixed(2)}%
          </div>
        </div>
      </div>

      {/* State Probabilities Chart */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <h4 className="text-xs font-semibold text-slate-200 mb-1">
          📊 稳态系统状态概率分布 P(n) (State Probability Mass)
        </h4>
        <p className="text-[11px] text-slate-400 mb-3">
          系统内恰好存在 n 位顾客的马尔可夫平稳概率
        </p>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stateProbabilities} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
              <XAxis dataKey="label" stroke="#64748b" tick={{ fontSize: 10 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                formatter={(val: any) => [`${(Number(val) * 100).toFixed(2)}%`, '稳态概率']}
              />
              <Bar dataKey="probability" name="稳态概率" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Wait Time CDF Chart */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <h4 className="text-xs font-semibold text-slate-200 mb-1">
          📉 排队等待时间累积分布函数 P(Wq ≤ t)
        </h4>
        <p className="text-[11px] text-slate-400 mb-3">
          顾客在队列中等待不超过 t 时间单位的服务质量 (SLA) 达标概率
        </p>

        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={waitTimeCdf} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
              <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} unit="s" />
              <YAxis stroke="#64748b" tick={{ fontSize: 10 }} domain={[0, 1]} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                formatter={(val: any) => [`${(Number(val) * 100).toFixed(2)}%`, '达标累积概率']}
              />
              <Line type="monotone" dataKey="probLessThanOrEqual" stroke="#10b981" strokeWidth={2} dot={false} name="P(Wq ≤ t)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

/**
 * Optimization Visualization Sub-view
 */
const OptimizationChartsView: React.FC<{ result: CostOptimizationExecutionResult }> = ({ result }) => {
  const { optimalC, minTotalCost, costCurve } = result;

  return (
    <div className="space-y-6 font-sans">
      {/* Banner */}
      <div className="bg-emerald-950/40 border border-emerald-800/60 rounded-xl p-4 flex items-center justify-between">
        <div>
          <div className="text-xs text-emerald-400 font-semibold">🏆 全局经济最优配置已求得</div>
          <div className="text-sm text-slate-200 mt-0.5">
            推荐部署服务台数 <span className="font-mono text-emerald-300 font-bold text-base">c* = {optimalC}</span> 台，
            最低期望运营成本 <span className="font-mono text-emerald-300 font-bold text-base">{minTotalCost.toFixed(2)}</span> 元/小时。
          </div>
        </div>
        <CheckCircle2 className="w-8 h-8 text-emerald-400 shrink-0" />
      </div>

      {/* Cost Tradeoff Chart */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <h4 className="text-xs font-semibold text-slate-200 mb-1">
          📈 服务台数量 c vs 运营成本折线分析
        </h4>
        <p className="text-[11px] text-slate-400 mb-3">
          服务台硬件固定成本 (上升) 与 顾客等待损失成本 (下降) 的 U 型博弈权衡
        </p>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={costCurve} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
              <XAxis dataKey="c" stroke="#64748b" tick={{ fontSize: 10 }} label={{ value: '服务台数 (c)', position: 'insideBottom', offset: -5, fill: '#64748b', fontSize: 10 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                formatter={(val: any) => [`${val} 元/时`, '']}
                labelFormatter={(c) => `服务台数 c = ${c}`}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Line type="monotone" dataKey="serverCost" stroke="#38bdf8" name="服务台成本 C1·c" strokeWidth={1.5} />
              <Line type="monotone" dataKey="waitingCost" stroke="#f59e0b" name="等待成本 C2·Lq" strokeWidth={1.5} />
              <Line type="monotone" dataKey="totalCost" stroke="#10b981" name="总成本 Z(c)" strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

/**
 * SimPy Customer Events Stream View
 */
const SimPyEventsView: React.FC<{ result: SimPyExecutionResult }> = ({ result }) => {
  return (
    <div className="space-y-3 font-sans">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>最新顾客离散事件轨迹样本 (Recent Event Trace Logs):</span>
        <span className="font-mono text-[11px] text-slate-500">FCFS 先到先服务调度</span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-800">
        <table className="w-full text-left text-xs font-mono">
          <thead className="bg-slate-900 text-slate-400 border-b border-slate-800 text-[11px]">
            <tr>
              <th className="px-3 py-2">顾客 ID</th>
              <th className="px-3 py-2">到达时刻 (Ta)</th>
              <th className="px-3 py-2">排队等待 (Wq)</th>
              <th className="px-3 py-2">服务耗时 (Ts)</th>
              <th className="px-3 py-2">离开时刻 (Td)</th>
              <th className="px-3 py-2">分配服务台</th>
              <th className="px-3 py-2">状态</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 bg-slate-950 text-slate-300">
            {result.recentEvents.map((evt) => (
              <tr key={evt.id} className="hover:bg-slate-900/50">
                <td className="px-3 py-1.5 font-bold text-indigo-400">#{evt.id}</td>
                <td className="px-3 py-1.5">{evt.arrivalTime.toFixed(2)}s</td>
                <td className="px-3 py-1.5">
                  <span className={evt.waitTime > 0 ? 'text-amber-400 font-semibold' : 'text-emerald-400'}>
                    {evt.waitTime.toFixed(2)}s
                  </span>
                </td>
                <td className="px-3 py-1.5">{evt.serviceTime.toFixed(2)}s</td>
                <td className="px-3 py-1.5">{evt.departureTime.toFixed(2)}s</td>
                <td className="px-3 py-1.5">
                  {evt.serverIndex >= 0 ? (
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 text-[10px]">
                      S{evt.serverIndex + 1}
                    </span>
                  ) : (
                    <span className="text-slate-600">--</span>
                  )}
                </td>
                <td className="px-3 py-1.5">
                  {evt.status === 'served' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px]">
                      <CheckCircle2 className="w-3 h-3" />
                      已服务
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-rose-400 text-[11px]">
                      <AlertTriangle className="w-3 h-3" />
                      溢出丢弃
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/**
 * SimPy vs Analytical Comparison View
 */
const SimPyComparisonView: React.FC<{ result: SimPyExecutionResult }> = ({ result }) => {
  const { summary } = result;

  const compareItems = [
    {
      metric: '平均排队等待时间 Wq',
      simVal: summary.simulatedWq,
      thVal: summary.theoreticalWq ?? 0,
      unit: 's',
    },
    {
      metric: '平均系统停留时间 W',
      simVal: summary.simulatedW,
      thVal: summary.theoreticalW ?? 0,
      unit: 's',
    },
    {
      metric: '平均排队队长 Lq',
      simVal: summary.simulatedLq,
      thVal: summary.theoreticalLq ?? 0,
      unit: '人',
    },
    {
      metric: '平均系统队长 L',
      simVal: summary.simulatedL,
      thVal: summary.theoreticalL ?? 0,
      unit: '人',
    },
    {
      metric: '服务台利用率 ρ',
      simVal: summary.simulatedRho * 100,
      thVal: (summary.theoreticalRho ?? 0) * 100,
      unit: '%',
    },
  ];

  return (
    <div className="space-y-4 font-sans">
      <div className="text-xs text-slate-400">
        ⚖️ 蒙特卡洛离散事件仿真实测值 与 稳态马尔可夫解析解闭式值 对比验证：
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-800">
        <table className="w-full text-left text-xs font-mono">
          <thead className="bg-slate-900 text-slate-400 border-b border-slate-800 text-[11px]">
            <tr>
              <th className="px-3 py-2">性能指标</th>
              <th className="px-3 py-2">SimPy 仿真实测</th>
              <th className="px-3 py-2">数学理论解析解</th>
              <th className="px-3 py-2">相对误差 (Δ%)</th>
              <th className="px-3 py-2">大数定律收敛度</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 bg-slate-950 text-slate-300">
            {compareItems.map((item, idx) => {
              const relError = item.thVal > 0 
                ? Math.abs(item.simVal - item.thVal) / item.thVal * 100 
                : 0;
              const isExcellent = relError < 5;
              const isGood = relError < 15;

              return (
                <tr key={idx} className="hover:bg-slate-900/50">
                  <td className="px-3 py-2 font-sans font-medium text-slate-200">{item.metric}</td>
                  <td className="px-3 py-2 text-cyan-400 font-bold">
                    {item.simVal.toFixed(3)} {item.unit}
                  </td>
                  <td className="px-3 py-2 text-indigo-400 font-bold">
                    {item.thVal.toFixed(3)} {item.unit}
                  </td>
                  <td className="px-3 py-2">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      isExcellent 
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' 
                        : isGood 
                        ? 'bg-amber-950 text-amber-400 border border-amber-800' 
                        : 'bg-rose-950 text-rose-400 border border-rose-800'
                    }`}>
                      {relError.toFixed(2)}%
                    </span>
                  </td>
                  <td className="px-3 py-2 text-[11px]">
                    {isExcellent ? (
                      <span className="text-emerald-400 flex items-center gap-1 font-sans">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        高精度吻合
                      </span>
                    ) : isGood ? (
                      <span className="text-amber-400 font-sans">正常波动</span>
                    ) : (
                      <span className="text-slate-400 font-sans">样本量待扩大</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
