import React, { useState, useMemo } from 'react';
import { QueueSystemParams, CostOptimizationParams, CostResultItem } from '../types';
import { solveQueueModel } from '../lib/mathSolvers';
import { MathFormula } from './MathFormula';
import { 
  TrendingDown, 
  DollarSign, 
  CheckCircle2, 
  Sparkles, 
  Sliders, 
  Award,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Zap,
  Info,
  Scale
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid, 
  Legend, 
  ReferenceLine,
  ComposedChart,
  Area
} from 'recharts';

interface CostOptimizationTabProps {
  params: QueueSystemParams;
  setParams: React.Dispatch<React.SetStateAction<QueueSystemParams>>;
}

export const CostOptimizationTab: React.FC<CostOptimizationTabProps> = ({
  params,
  setParams,
}) => {
  // 成本参数配置
  const [costParams, setCostParams] = useState<CostOptimizationParams>({
    c1: 120, // 单台服务台单位时间成本 (元/小时)
    c2: 80,  // 顾客单人单位时间等待损失成本 (元/小时/人)
    c3: 150, // 顾客流失/溢出单人惩罚成本 (元/人)
    minC: Math.max(1, Math.floor(params.lambda / params.mu)),
    maxC: Math.max(8, Math.floor(params.lambda / params.mu) + 6),
  });

  // SLA 硬约束阈值 (可选质控门槛)
  const [slaEnabled, setSlaEnabled] = useState<boolean>(false);
  const [slaMaxWq, setSlaMaxWq] = useState<number>(0.5); // 最大允许等待时间 (例如 0.5 小时/分钟)

  // 全扫描求解 c 的范围敏感度
  const { results, optimalItem, slaOptimalItem, currentItem } = useMemo(() => {
    const list: (CostResultItem & { 
      waitProb: number; 
      marginalCost: number | null; 
      meetsSla: boolean;
    })[] = [];
    let best: CostResultItem | null = null;
    let minTotal = Infinity;
    let slaBest: CostResultItem | null = null;
    let minSlaTotal = Infinity;

    const minCVal = Math.max(1, costParams.minC);
    const maxCVal = Math.max(minCVal + 1, costParams.maxC);

    let prevTotal: number | null = null;

    for (let cVal = minCVal; cVal <= maxCVal; cVal++) {
      const testParams: QueueSystemParams = { ...params, c: cVal };
      const m = solveQueueModel(testParams);

      const rho = (params.lambda / params.mu) / cVal;
      const isFeasible = rho < 1 || params.K !== null;

      if (!isFeasible) {
        list.push({
          c: cVal,
          serverCost: costParams.c1 * cVal,
          waitingCost: Infinity,
          lossCost: 0,
          totalCost: Infinity,
          Lq: Infinity,
          Wq: Infinity,
          rho,
          isFeasible: false,
          waitProb: 1.0,
          marginalCost: null,
          meetsSla: false,
        });
        continue;
      }

      const serverCost = costParams.c1 * cVal;
      const waitingCost = costParams.c2 * m.Lq;
      const lossCost = costParams.c3 * (params.lambda * m.pb);
      const totalCost = serverCost + waitingCost + lossCost;

      // 概率计算：进入排队等待概率 (n >= c)
      const pInService = m.pn.slice(0, cVal).reduce((a, b) => a + b, 0);
      const waitProb = Math.max(0, 1 - pInService);

      const meetsSla = !slaEnabled || m.Wq <= slaMaxWq;

      const marginalCost = prevTotal !== null && isFinite(prevTotal) ? totalCost - prevTotal : null;
      prevTotal = totalCost;

      const item = {
        c: cVal,
        serverCost,
        waitingCost,
        lossCost,
        totalCost,
        Lq: m.Lq,
        Wq: m.Wq,
        rho,
        isFeasible: true,
        waitProb,
        marginalCost,
        meetsSla,
      };

      list.push(item);

      if (totalCost < minTotal) {
        minTotal = totalCost;
        best = item;
      }

      if (meetsSla && totalCost < minSlaTotal) {
        minSlaTotal = totalCost;
        slaBest = item;
      }
    }

    const curr = list.find(it => it.c === params.c) || null;

    return { 
      results: list, 
      optimalItem: best, 
      slaOptimalItem: slaBest,
      currentItem: curr 
    };
  }, [params, costParams, slaEnabled, slaMaxWq]);

  const handleApplyOptimalC = (bestC: number) => {
    setParams(prev => ({ ...prev, c: bestC }));
  };

  // 图表数据格式化
  const chartData = useMemo(() => {
    return results
      .filter(r => r.isFeasible && isFinite(r.totalCost))
      .map(r => ({
        cLabel: `c = ${r.c}`,
        cVal: r.c,
        服务台固定成本: parseFloat(r.serverCost.toFixed(1)),
        顾客等待损失: parseFloat(r.waitingCost.toFixed(1)),
        顾客流失损失: parseFloat((r.lossCost || 0).toFixed(1)),
        系统总成本: parseFloat(r.totalCost.toFixed(1)),
        Lq: parseFloat(r.Lq.toFixed(2)),
        Wq: parseFloat(r.Wq.toFixed(2)),
        isOptimal: optimalItem?.c === r.c,
        isCurrent: params.c === r.c,
      }));
  }, [results, optimalItem, params.c]);

  // 计算当前系统相比最优解的损耗差值
  const costSavings = useMemo(() => {
    if (!currentItem || !optimalItem || !isFinite(currentItem.totalCost)) {
      return null;
    }
    const diff = currentItem.totalCost - optimalItem.totalCost;
    return diff > 0.01 ? parseFloat(diff.toFixed(1)) : 0;
  }, [currentItem, optimalItem]);

  return (
    <div className="space-y-6">
      {/* ========================================================================= */}
      {/* 🌟 1. 顶部总览 & 最优配置快速应用看板 (Header & KPI Summary) */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 shadow-xs">
                <TrendingDown className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                排队系统经济成本与容量优化决策模型 (Cost & Capacity Optimization)
              </h2>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              在「服务台运营人力固定开销 <MathFormula math="C_1 \cdot c" />」与「顾客排队等待/流失沉没损失 <MathFormula math="C_2 \cdot L_q + C_3 \cdot \lambda P_b" />」之间寻找全局帕累托最优平衡点，求解总运营成本极小化的最优服务台容量 <MathFormula math="c^*" />。
            </p>
          </div>

          {/* KPI Highlighting Badge */}
          {optimalItem && (
            <div className="flex flex-wrap items-center gap-3 bg-gradient-to-r from-emerald-50 to-teal-50 px-5 py-3 rounded-2xl border border-emerald-200 shadow-xs">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider">全局经济最优推荐</span>
                  <Award className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div className="text-lg font-extrabold font-mono text-emerald-950 mt-0.5">
                  最优服务台数 c* = {optimalItem.c} 台
                </div>
                <div className="text-[11px] text-emerald-700 font-mono">
                  极小总成本: <strong>{optimalItem.totalCost.toFixed(1)}</strong> 元/小时
                </div>
              </div>

              <div className="h-10 w-px bg-emerald-200 hidden sm:block" />

              <div className="flex flex-col gap-1">
                {costSavings !== null && costSavings > 0 ? (
                  <div className="text-[11px] text-amber-700 font-medium">
                    较当前配置优化可节省: <strong className="font-mono text-amber-900">{costSavings} 元/h</strong>
                  </div>
                ) : (
                  <div className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>当前系统已处于最优配置</span>
                  </div>
                )}

                <button
                  id="opt-apply-optimal-btn"
                  onClick={() => handleApplyOptimalC(optimalItem.c)}
                  disabled={params.c === optimalItem.c}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                    params.c === optimalItem.c
                      ? 'bg-emerald-200 text-emerald-800 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white hover:shadow'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{params.c === optimalItem.c ? '已应用当前配置' : '一键应用最优配置'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 📐 2. 优化数学机理与目标函数解析 (Mathematical Objective Mechanics) */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
          <Scale className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">核心目标函数与边际权衡机理</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
          {/* Box 1: 目标函数 */}
          <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200 space-y-1.5">
            <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-indigo-600" />
              1. 综合总成本目标函数
            </span>
            <div className="py-1">
              <MathFormula math="\min_{c} Z(c) = C_1 \cdot c + C_2 \cdot L_q(c) + C_3 \cdot \lambda P_b(c)" block />
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              <MathFormula math="C_1 \cdot c" /> 为服务设施开设的直接运营与人力成本；<MathFormula math="C_2 \cdot L_q" /> 为队列中积压顾客的机会与商誉损失。
            </p>
          </div>

          {/* Box 2: 边际权衡判据 */}
          <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200 space-y-1.5">
            <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-600" />
              2. 边际效益临界判定条件
            </span>
            <div className="py-1">
              <MathFormula math="\Delta Z(c) = C_1 - C_2 [L_q(c) - L_q(c+1)]" block />
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              只要增设 1 台服务台削减的等待损失大于该服务台单位租金 <MathFormula math="C_1" />，即 <MathFormula math="\Delta Z(c) < 0" />，系统就应继续扩容。
            </p>
          </div>

          {/* Box 3: U 型曲线极小值成因 */}
          <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200 space-y-1.5">
            <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              3. U 型凸曲线极小值成因
            </span>
            <p className="text-[11px] text-slate-600 leading-relaxed pt-1">
              服务台成本随 <MathFormula math="c" /> <strong>线性上升</strong>，而排队队长 <MathFormula math="L_q" /> 随 <MathFormula math="c" /> <strong>呈凸性急剧衰减</strong>。两条单调方向相反的曲线相加，必然在谷底存在唯一的离散全局极小值点 <MathFormula math="c^*" />。
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 📊 3. 交互调参控制台与成本权衡 U 型曲线图 (Dual Panel) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 5 Cols: Cost Sliders & Range Controls */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">成本参数与约束配置</h3>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">实时重新计算</span>
          </div>

          {/* C1 Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-slate-700 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                <span>服务台单台单位成本</span> <MathFormula math="C_1" />
              </label>
              <div className="flex items-center space-x-1 font-mono">
                <input
                  type="number"
                  min="10"
                  max="1000"
                  step="10"
                  value={costParams.c1}
                  onChange={(e) => setCostParams(prev => ({ ...prev, c1: Math.max(1, parseFloat(e.target.value) || 1) }))}
                  className="w-20 px-2 py-1 text-right text-xs font-bold text-indigo-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-indigo-500"
                />
                <span className="text-slate-500 text-[11px]">元/时</span>
              </div>
            </div>
            <input
              type="range"
              min="20"
              max="500"
              step="10"
              value={costParams.c1}
              onChange={(e) => setCostParams(prev => ({ ...prev, c1: parseFloat(e.target.value) }))}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>20 元</span>
              <span>250 元</span>
              <span>500 元</span>
            </div>
          </div>

          {/* C2 Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-slate-700 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>顾客等待沉没惩罚成本</span> <MathFormula math="C_2" />
              </label>
              <div className="flex items-center space-x-1 font-mono">
                <input
                  type="number"
                  min="10"
                  max="1000"
                  step="10"
                  value={costParams.c2}
                  onChange={(e) => setCostParams(prev => ({ ...prev, c2: Math.max(1, parseFloat(e.target.value) || 1) }))}
                  className="w-20 px-2 py-1 text-right text-xs font-bold text-amber-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-amber-500"
                />
                <span className="text-slate-500 text-[11px]">元/时/人</span>
              </div>
            </div>
            <input
              type="range"
              min="10"
              max="400"
              step="10"
              value={costParams.c2}
              onChange={(e) => setCostParams(prev => ({ ...prev, c2: parseFloat(e.target.value) }))}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>10 元</span>
              <span>200 元</span>
              <span>400 元</span>
            </div>
          </div>

          {/* C3 Slider (if finite capacity K or loss system) */}
          {params.K !== null && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs">
                <label className="font-semibold text-slate-700 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span>顾客流失惩罚成本</span> <MathFormula math="C_3" />
                </label>
                <div className="flex items-center space-x-1 font-mono">
                  <input
                    type="number"
                    min="10"
                    max="1000"
                    step="10"
                    value={costParams.c3}
                    onChange={(e) => setCostParams(prev => ({ ...prev, c3: Math.max(1, parseFloat(e.target.value) || 1) }))}
                    className="w-20 px-2 py-1 text-right text-xs font-bold text-rose-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-rose-500"
                  />
                  <span className="text-slate-500 text-[11px]">元/人</span>
                </div>
              </div>
              <input
                type="range"
                min="20"
                max="500"
                step="10"
                value={costParams.c3}
                onChange={(e) => setCostParams(prev => ({ ...prev, c3: parseFloat(e.target.value) }))}
                className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-rose-500"
              />
            </div>
          )}

          {/* SLA Chance-Constraint Toggle & Threshold */}
          <div className="p-3.5 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                <span>服务水准 SLA 质控硬约束</span>
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={slaEnabled}
                  onChange={(e) => setSlaEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-8 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>

            {slaEnabled && (
              <div className="pt-1 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-600 font-sans text-[11px]">最大容忍等待耗时 <MathFormula math="W_q \le" /></span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0.05"
                    max="10"
                    step="0.05"
                    value={slaMaxWq}
                    onChange={(e) => setSlaMaxWq(Math.max(0.01, parseFloat(e.target.value) || 0.1))}
                    className="w-16 px-1.5 py-0.5 text-right bg-white border border-indigo-200 rounded text-indigo-700 font-bold"
                  />
                  <span className="text-slate-500 font-sans">单位</span>
                </div>
              </div>
            )}
          </div>

          {/* Range Configuration */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
            <div>
              <span className="text-slate-500 font-sans text-[11px]">扫描下限 c_min:</span>
              <input
                type="number"
                min="1"
                max={costParams.maxC - 1}
                value={costParams.minC}
                onChange={(e) => setCostParams(prev => ({ ...prev, minC: Math.max(1, parseInt(e.target.value) || 1) }))}
                className="w-full mt-1 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-800"
              />
            </div>
            <div>
              <span className="text-slate-500 font-sans text-[11px]">扫描上限 c_max:</span>
              <input
                type="number"
                min={costParams.minC + 1}
                max="25"
                value={costParams.maxC}
                onChange={(e) => setCostParams(prev => ({ ...prev, maxC: Math.min(25, parseInt(e.target.value) || 10) }))}
                className="w-full mt-1 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Right 7 Cols: Cost Breakdown & U-Shaped Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <span>成本分解与 U 型总成本曲线 (Total Cost U-Curve)</span>
              </h3>
              <p className="text-[11px] text-slate-500 font-sans mt-0.5">
                高亮显示最优极小值谷底 <MathFormula math="c^*" /> 与各成分成本的交汇演化趋势。
              </p>
            </div>

            {optimalItem && (
              <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 self-start sm:self-auto">
                极小总成本: {optimalItem.totalCost.toFixed(1)} 元/h (c={optimalItem.c})
              </span>
            )}
          </div>

          {/* Chart Canvas */}
          <div className="h-72 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 15, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="cLabel" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis unit="元" tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const d = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-3.5 rounded-xl shadow-xl text-xs font-sans space-y-1.5 border border-slate-800">
                          <div className="font-bold text-amber-300 font-mono flex items-center justify-between gap-4">
                            <span>{label}</span>
                            {d.isOptimal && <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500 text-white">★ 全局最优解</span>}
                          </div>
                          <div className="space-y-1 font-mono pt-1 text-[11px]">
                            <div className="flex justify-between gap-4 text-indigo-300">
                              <span>服务台固定成本 C1·c:</span>
                              <span className="font-bold">{d.服务台固定成本} 元/h</span>
                            </div>
                            <div className="flex justify-between gap-4 text-amber-300">
                              <span>顾客等待损失 C2·Lq:</span>
                              <span className="font-bold">{d.顾客等待损失} 元/h</span>
                            </div>
                            {d.顾客流失损失 > 0 && (
                              <div className="flex justify-between gap-4 text-rose-300">
                                <span>顾客流失损失 C3·λPb:</span>
                                <span className="font-bold">{d.顾客流失损失} 元/h</span>
                              </div>
                            )}
                            <div className="flex justify-between gap-4 text-emerald-300 font-bold pt-1.5 border-t border-slate-800 text-xs">
                              <span>综合总成本 Z(c):</span>
                              <span>{d.系统总成本} 元/h</span>
                            </div>
                          </div>
                          <div className="pt-1 text-[10px] text-slate-400 font-mono border-t border-slate-800">
                            排队队长 Lq: {d.Lq} 人 | 等待耗时 Wq: {d.Wq} 单位
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px' }} />

                {/* Reference line on Optimal C */}
                {optimalItem && (
                  <ReferenceLine
                    x={`c = ${optimalItem.c}`}
                    stroke="#10b981"
                    strokeDasharray="4 4"
                    strokeWidth={2}
                    label={{ value: `c* = ${optimalItem.c}`, fill: '#10b981', fontSize: 11, position: 'top' }}
                  />
                )}

                {/* 1. Server Cost Line (Increasing linear) */}
                <Line
                  type="linear"
                  dataKey="服务台固定成本"
                  stroke="#6366f1"
                  strokeWidth={2}
                  strokeDasharray="3 3"
                  dot={false}
                />

                {/* 2. Waiting Loss Line (Decreasing convex) */}
                <Line
                  type="monotone"
                  dataKey="顾客等待损失"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  strokeDasharray="3 3"
                  dot={false}
                />

                {/* 3. Loss Cost Line (if any) */}
                {params.K !== null && (
                  <Line
                    type="monotone"
                    dataKey="顾客流失损失"
                    stroke="#f43f5e"
                    strokeWidth={1.5}
                    strokeDasharray="2 2"
                    dot={false}
                  />
                )}

                {/* 4. Total U-Curve */}
                <Line
                  type="monotone"
                  dataKey="系统总成本"
                  stroke="#10b981"
                  strokeWidth={3}
                  dot={(props: any) => {
                    const { cx, cy, payload } = props;
                    if (payload.isOptimal) {
                      return (
                        <svg x={cx - 10} y={cy - 10} width={20} height={20} fill="#10b981" viewBox="0 0 24 24" key={`opt-dot-${cx}`}>
                          <circle cx="12" cy="12" r="9" fill="#10b981" stroke="#ffffff" strokeWidth="2.5" />
                        </svg>
                      );
                    }
                    if (payload.isCurrent) {
                      return (
                        <svg x={cx - 8} y={cy - 8} width={16} height={16} fill="#4f46e5" viewBox="0 0 24 24" key={`curr-dot-${cx}`}>
                          <rect x="4" y="4" width="16" height="16" rx="3" fill="#4f46e5" stroke="#ffffff" strokeWidth="2" />
                        </svg>
                      );
                    }
                    return <circle cx={cx} cy={cy} r={3} fill="#10b981" key={`dot-${cx}`} />;
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-sans">
              <Info className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                当前系统服务台 <strong className="font-mono text-indigo-700">c = {params.c}</strong>，总成本 <strong>{currentItem?.totalCost.toFixed(1) ?? '发散'} 元/h</strong>
              </span>
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              最优服务台配置: c* = {optimalItem?.c ?? '-'} 台 (Min Z = {optimalItem?.totalCost.toFixed(1)} 元/h)
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 📋 4. 全景容量敏感度评估与决策对照表 (Capacity Sensitivity Matrix) */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              全扫描参数枚举经济评估与敏感度对照表 (Capacity Sensitivity Table)
            </h3>
            <p className="text-[11px] text-slate-500 font-sans mt-0.5">
              横向比对不同服务台数量下的负荷强度、排队指标、各项成本及边际决策收益。
            </p>
          </div>

          <div className="flex items-center gap-2 text-[10px] font-mono">
            <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
              <span className="w-2 h-2 rounded-sm bg-indigo-600" />
              当前系统 (c={params.c})
            </span>
            <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              最优推荐 (c*={optimalItem?.c})
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400">
                <th className="pb-2.5 font-semibold">服务台数 c</th>
                <th className="pb-2.5 font-semibold">负荷率 ρ</th>
                <th className="pb-2.5 font-semibold">排队队长 Lq</th>
                <th className="pb-2.5 font-semibold">平均等待 Wq</th>
                <th className="pb-2.5 font-semibold">排队概率 P(wait)</th>
                <th className="pb-2.5 font-semibold">服务台开销 (C1·c)</th>
                <th className="pb-2.5 font-semibold">等待折损 (C2·Lq)</th>
                <th className="pb-2.5 font-semibold">总边际成本 Z(c)</th>
                <th className="pb-2.5 font-semibold">边际变动 ΔZ</th>
                <th className="pb-2.5 font-semibold font-sans">决策建议</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((r) => {
                const isOptimal = optimalItem && optimalItem.c === r.c;
                const isCurrent = params.c === r.c;

                return (
                  <tr
                    key={r.c}
                    className={`transition-colors ${
                      isOptimal
                        ? 'bg-emerald-50/70 font-semibold text-emerald-950'
                        : isCurrent
                        ? 'bg-indigo-50/50 text-indigo-900 font-medium'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <td className="py-3 flex items-center space-x-2">
                      <span className="font-bold">c = {r.c}</span>
                      {isCurrent && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-600 text-white font-sans">当前</span>
                      )}
                      {isOptimal && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-600 text-white font-sans">最优★</span>
                      )}
                    </td>
                    <td className="py-3">
                      <span className={r.rho >= 1 ? 'text-rose-600 font-bold' : ''}>
                        {(r.rho * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3">{isFinite(r.Lq) ? r.Lq.toFixed(3) : '∞'}</td>
                    <td className="py-3">{isFinite(r.Wq) ? `${r.Wq.toFixed(3)}s` : '∞'}</td>
                    <td className="py-3">{(r.waitProb * 100).toFixed(1)}%</td>
                    <td className="py-3">{r.serverCost.toFixed(1)} 元</td>
                    <td className="py-3">{isFinite(r.waitingCost) ? `${r.waitingCost.toFixed(1)} 元` : '∞'}</td>
                    <td className="py-3 font-bold">
                      {isFinite(r.totalCost) ? `${r.totalCost.toFixed(1)} 元/h` : '发散不可行'}
                    </td>
                    <td className="py-3">
                      {r.marginalCost !== null ? (
                        <span className={r.marginalCost < 0 ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold'}>
                          {r.marginalCost > 0 ? `+${r.marginalCost.toFixed(1)}` : r.marginalCost.toFixed(1)}
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="py-3 font-sans">
                      {isOptimal ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-100/80 px-2 py-0.5 rounded-full text-[11px]">
                          ★ 推荐最佳经济容量
                        </span>
                      ) : !r.isFeasible ? (
                        <span className="text-rose-600 text-[11px] font-medium flex items-center gap-0.5">
                          <AlertTriangle className="w-3 h-3" /> 服务能力不足
                        </span>
                      ) : r.c < (optimalItem?.c ?? 0) ? (
                        <span className="text-amber-600 text-[11px] font-medium">
                          排队损失偏高 (建议扩容)
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">
                          服务台过剩 (成本冗余)
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
