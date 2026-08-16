import React, { useState, useMemo } from 'react';
import { solveBirthDeathProcess } from '../lib/mathSolvers';
import { MathFormula } from './MathFormula';
import { GitBranch, RefreshCw, CheckCircle2, ArrowRight, ArrowLeft, Sigma } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface BirthDeathTabProps {
  onOpenLatexRef?: () => void;
}

export const BirthDeathTab: React.FC<BirthDeathTabProps> = ({ onOpenLatexRef }) => {
  // Configurable state-dependent rates for states 0 to 5
  const [lambdas, setLambdas] = useState<number[]>([4.0, 3.5, 3.0, 2.5, 2.0]);
  const [mus, setMus] = useState<number[]>([0, 5.0, 5.0, 5.0, 5.0, 5.0]);
  const [selectedState, setSelectedState] = useState<number>(0);

  const { states, p0, balanceEquations } = useMemo(() => {
    return solveBirthDeathProcess(lambdas, mus);
  }, [lambdas, mus]);

  const handleLambdaChange = (index: number, val: number) => {
    const next = [...lambdas];
    next[index] = Math.max(0.1, val);
    setLambdas(next);
  };

  const handleMuChange = (index: number, val: number) => {
    const next = [...mus];
    next[index] = Math.max(0.1, val);
    setMus(next);
  };

  const resetRates = (preset: 'mm1' | 'mm2' | 'finite') => {
    if (preset === 'mm1') {
      setLambdas([4.0, 4.0, 4.0, 4.0, 4.0]);
      setMus([0, 5.0, 5.0, 5.0, 5.0, 5.0]);
    } else if (preset === 'mm2') {
      setLambdas([4.0, 4.0, 4.0, 4.0, 4.0]);
      setMus([0, 3.0, 6.0, 6.0, 6.0, 6.0]);
    } else if (preset === 'finite') {
      setLambdas([5.0, 4.0, 3.0, 2.0, 1.0]);
      setMus([0, 2.0, 4.0, 6.0, 6.0, 6.0]);
    }
  };

  const chartData = states.map(s => ({
    name: `状态 ${s.state}`,
    prob: parseFloat((s.p * 100).toFixed(2)),
    pVal: s.p,
  }));

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700">
                <GitBranch className="w-4 h-4" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">
                马尔可夫生灭过程 (Birth-Death Process) 状态沙盒
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              生灭过程是连续时间马尔可夫链 (CTMC) 的核心范式，系统状态只能向相邻的 (n+1) 转移（出生/到达）或 (n-1) 转移（死亡/服务完成）。
            </p>
          </div>

          {/* Preset Buttons & Quick Ref */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400">经典分布:</span>
            <button
              onClick={() => resetRates('mm1')}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-medium transition-all"
            >
              恒定率 (M/M/1)
            </button>
            <button
              onClick={() => resetRates('mm2')}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-medium transition-all"
            >
              阶梯服务率 (M/M/2)
            </button>
            <button
              onClick={() => resetRates('finite')}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-medium transition-all"
            >
              有限客源衰减
            </button>
            {onOpenLatexRef && (
              <button
                onClick={onOpenLatexRef}
                className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-md font-medium transition-all flex items-center gap-1 shadow-xs"
              >
                <Sigma className="w-3.5 h-3.5" />
                <span>生灭平衡公式</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* State Transition Rate Graph Visualizer (交互式状态转移图) */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            状态转移图与速率调节 (State Transition Rate Diagram)
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            系统空闲概率 P0 = {(p0 * 100).toFixed(2)}%
          </span>
        </div>

        {/* Dynamic Interactive Markov Chain Graph */}
        <div className="overflow-x-auto pb-4 pt-2">
          <div className="flex items-center justify-between min-w-[720px] px-6 py-8 bg-slate-50/80 rounded-xl border border-slate-200/80">
            {states.map((st, idx) => {
              const isSelected = selectedState === st.state;
              const hasNext = idx < states.length - 1;

              return (
                <React.Fragment key={st.state}>
                  {/* State Node */}
                  <div
                    onClick={() => setSelectedState(st.state)}
                    className={`relative cursor-pointer flex flex-col items-center justify-center w-16 h-16 rounded-2xl transition-all duration-200 ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-md ring-4 ring-indigo-200 scale-105'
                        : 'bg-white text-slate-800 border-2 border-slate-300 hover:border-indigo-400 hover:shadow-xs'
                    }`}
                  >
                    <span className="text-xs font-mono font-semibold">状态 {st.state}</span>
                    <span className={`text-[10px] font-mono mt-0.5 ${isSelected ? 'text-indigo-100' : 'text-slate-500'}`}>
                      P{st.state}={(st.p * 100).toFixed(1)}%
                    </span>
                  </div>

                  {/* Transition Arrows between state and state+1 */}
                  {hasNext && (
                    <div className="flex-1 flex flex-col items-center justify-center px-2 space-y-1.5 min-w-[90px]">
                      
                      {/* Top Arrow: Birth Lambda */}
                      <div className="w-full flex items-center justify-center relative">
                        <div className="h-0.5 bg-emerald-500 flex-1 relative">
                          <span className="absolute -right-1 -top-1 border-solid border-emerald-500 border-t-transparent border-b-transparent border-l-8 border-t-4 border-b-4 border-r-0" />
                        </div>
                        <div className="absolute -top-4 text-[10px] font-mono font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 whitespace-nowrap">
                          λ_{st.state} = {lambdas[st.state]}
                        </div>
                      </div>

                      {/* Bottom Arrow: Death Mu */}
                      <div className="w-full flex items-center justify-center relative pt-2">
                        <div className="h-0.5 bg-indigo-500 flex-1 relative">
                          <span className="absolute -left-1 -top-1 border-solid border-indigo-500 border-t-transparent border-b-transparent border-r-8 border-t-4 border-b-4 border-l-0" />
                        </div>
                        <div className="absolute -bottom-4 text-[10px] font-mono font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200 whitespace-nowrap">
                          μ_{st.state + 1} = {mus[st.state + 1]}
                        </div>
                      </div>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Transition Rate Sliders Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          
          {/* Birth Rates (Lambdas) */}
          <div className="p-4 bg-emerald-50/40 rounded-xl border border-emerald-100 space-y-3">
            <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-900">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>出生速率 (到达率 <MathFormula math="\lambda_n" />) 调节</span>
            </div>
            <div className="space-y-2.5">
              {lambdas.map((lam, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs font-mono space-x-3">
                  <span className="text-slate-600 min-w-16">λ_{idx} ({idx}→{idx+1}):</span>
                  <input
                    type="range"
                    min="0.5"
                    max="10"
                    step="0.5"
                    value={lam}
                    onChange={(e) => handleLambdaChange(idx, parseFloat(e.target.value))}
                    className="flex-1 h-1.5 bg-emerald-100 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                  />
                  <span className="w-10 text-right font-semibold text-emerald-800">{lam.toFixed(1)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Death Rates (Mus) */}
          <div className="p-4 bg-indigo-50/40 rounded-xl border border-indigo-100 space-y-3">
            <div className="flex items-center space-x-2 text-xs font-semibold text-indigo-900">
              <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
              <span>死亡速率 (服务率 <MathFormula math="\mu_n" />) 调节</span>
            </div>
            <div className="space-y-2.5">
              {mus.slice(1).map((muVal, idx) => {
                const stateIdx = idx + 1;
                return (
                  <div key={stateIdx} className="flex items-center justify-between text-xs font-mono space-x-3">
                    <span className="text-slate-600 min-w-16">μ_{stateIdx} ({stateIdx}→{stateIdx-1}):</span>
                    <input
                      type="range"
                      min="0.5"
                      max="10"
                      step="0.5"
                      value={muVal}
                      onChange={(e) => handleMuChange(stateIdx, parseFloat(e.target.value))}
                      className="flex-1 h-1.5 bg-indigo-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                    <span className="w-10 text-right font-semibold text-indigo-800">{muVal.toFixed(1)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Balance Equations & Probability Distribution Derivation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 6 Cols: Derivation Steps & Balance Equations */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">
            状态转移平衡方程推导 (Balance Equations)
          </h3>
          <p className="text-xs text-slate-500">
            由马尔可夫链平稳分布定理：进入任一状态（或割集）的概率流率必严格等于流出的概率流率。
          </p>

          <div className="space-y-3 text-xs">
            {/* Cut Flow Balance Equation */}
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80 space-y-1">
              <div className="font-semibold text-slate-800">1. 局部割集平衡关系式 (Cut Flow Equation)</div>
              <div className="py-1">
                <MathFormula math="\lambda_n P_n = \mu_{n+1} P_{n+1} \implies P_{n+1} = \frac{\lambda_n}{\mu_{n+1}} P_n" block />
              </div>
              <div className="text-slate-500 text-[11px]">
                相邻状态之间的双向概率流率完全守恒对冲。
              </div>
            </div>

            {/* General Solution Equation */}
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80 space-y-1">
              <div className="font-semibold text-slate-800">2. 状态概率通项公式 (General Solution)</div>
              <div className="py-1">
                <MathFormula math="P_n = P_0 \prod_{i=0}^{n-1} \frac{\lambda_i}{\mu_{i+1}}" block />
              </div>
              <div className="text-slate-500 text-[11px]">
                所有状态概率均可表示为初始空闲概率 P0 的倍数。
              </div>
            </div>

            {/* Normalization Equation */}
            <div className="p-3 bg-indigo-50/60 rounded-lg border border-indigo-200 space-y-1 text-indigo-950">
              <div className="font-semibold text-indigo-900">3. 全概率归一化求解 P0 (Normalization)</div>
              <div className="py-1">
                <MathFormula math={`P_0 = \\left[ 1 + \\sum_{n=1}^N \\prod_{i=0}^{n-1} \\frac{\\lambda_i}{\\mu_{i+1}} \\right]^{-1} = \\mathbf{${p0.toFixed(5)}}`} block />
              </div>
            </div>
          </div>
        </div>

        {/* Right 6 Cols: Probability Distribution Bar Chart */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-semibold text-slate-900">
              稳态概率分布柱状图 (Steady-State Probability Distribution)
            </h3>
            <span className="text-xs text-slate-400 font-mono">Σ Pn = 100%</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis unit="%" tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(val: any) => [`${val}%`, '稳态概率']}
                  contentStyle={{ backgroundColor: '#1e293b', color: '#fff', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="prob" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={selectedState === index ? '#4f46e5' : '#818cf8'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* State Details Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400">
                  <th className="pb-1.5 font-medium">状态 n</th>
                  <th className="pb-1.5 font-medium">稳态概率 Pn</th>
                  <th className="pb-1.5 font-medium">出生率 λn</th>
                  <th className="pb-1.5 font-medium">死亡率 μn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {states.map((st) => (
                  <tr
                    key={st.state}
                    className={`hover:bg-slate-50 ${selectedState === st.state ? 'bg-indigo-50/50 font-semibold text-indigo-900' : 'text-slate-700'}`}
                  >
                    <td className="py-1.5">状态 {st.state}</td>
                    <td className="py-1.5">{(st.p * 100).toFixed(3)}%</td>
                    <td className="py-1.5 text-emerald-600">{st.lambda > 0 ? st.lambda : '-'}</td>
                    <td className="py-1.5 text-indigo-600">{st.mu > 0 ? st.mu : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
