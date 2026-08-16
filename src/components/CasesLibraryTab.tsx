import React, { useState } from 'react';
import { QueueSystemParams, RealWorldCase } from '../types';
import { REAL_WORLD_CASES } from '../lib/casesData';
import { MathFormula } from './MathFormula';
import confetti from 'canvas-confetti';
import { 
  Briefcase, 
  ArrowRight, 
  CheckCircle2, 
  Sparkles, 
  Target, 
  Lightbulb, 
  Activity,
  Layers
} from 'lucide-react';

interface CasesLibraryTabProps {
  onLoadCase: (caseItem: RealWorldCase) => void;
  currentParams: QueueSystemParams;
}

export const CasesLibraryTab: React.FC<CasesLibraryTabProps> = ({
  onLoadCase,
  currentParams,
}) => {
  const [selectedCaseId, setSelectedCaseId] = useState<string>(REAL_WORLD_CASES[0].id);
  const [activeCategory, setActiveCategory] = useState<string>('全部');

  const selectedCase = REAL_WORLD_CASES.find(c => c.id === selectedCaseId) || REAL_WORLD_CASES[0];

  const categories = ['全部', ...Array.from(new Set(REAL_WORLD_CASES.map(c => c.category)))];

  const filteredCases = activeCategory === '全部'
    ? REAL_WORLD_CASES
    : REAL_WORLD_CASES.filter(c => c.category === activeCategory);

  const handleApplyCase = (cItem: RealWorldCase) => {
    onLoadCase(cItem);
    try {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.8 },
      });
    } catch (e) {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700">
                <Briefcase className="w-4 h-4" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">
                六大经典运筹与排队论应用案例库 (Real-World Case Studies)
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              涵盖现代金融医疗、云计算高并发、民航交通管制、呼叫中心、工业机修与高速收费站等经典工业工程与运营管理场景。
            </p>
          </div>

          {/* Category Filter Slices */}
          <div className="flex flex-wrap gap-1 text-xs">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1 rounded-lg transition-all font-medium ${
                  activeCategory === cat
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Grid: Left Case Cards List, Right Detailed Case Dossier */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 4 Cols: Case Selection List */}
        <div className="lg:col-span-4 space-y-3">
          {filteredCases.map((caseItem) => {
            const isSelected = selectedCaseId === caseItem.id;
            return (
              <div
                key={caseItem.id}
                onClick={() => setSelectedCaseId(caseItem.id)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-white border-indigo-600 shadow-md ring-2 ring-indigo-100'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold border border-indigo-100">
                    {caseItem.kendallModel}
                  </span>
                  <span className="text-[11px] text-slate-400 font-sans">{caseItem.category}</span>
                </div>

                <h4 className="text-sm font-semibold text-slate-900 mt-2 line-clamp-1">
                  {caseItem.title}
                </h4>

                <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                  {caseItem.description}
                </p>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-mono text-[11px] text-slate-400">
                    λ={caseItem.defaultParams.lambda} | μ={caseItem.defaultParams.mu} | c={caseItem.defaultParams.c}
                  </span>
                  <span className={`text-[11px] font-medium flex items-center ${isSelected ? 'text-indigo-600 font-semibold' : 'text-slate-500'}`}>
                    查看详情 <ArrowRight className="w-3 h-3 ml-0.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right 8 Cols: Detailed Case Dossier & Interactive Playbook */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-6">
          
          {/* Header & Load Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-mono font-semibold border border-indigo-200">
                  {selectedCase.kendallModel}
                </span>
                <span className="text-xs text-slate-400 font-medium font-sans">
                  {selectedCase.category}
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mt-1.5">
                {selectedCase.title}
              </h3>
            </div>

            <button
              id="case-load-params-btn"
              onClick={() => handleApplyCase(selectedCase)}
              className="flex items-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-all shrink-0"
            >
              <Sparkles className="w-4 h-4 text-indigo-200" />
              <span>一键载入参数并演播</span>
            </button>
          </div>

          {/* Section 1: Business Context & Story */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
              <Activity className="w-3.5 h-3.5 text-indigo-600" />
              <span>1. 真实业务背景与运营痛点</span>
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200/80">
              {selectedCase.story}
            </p>
          </div>

          {/* Section 2: Problem Statement & Math Model */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              <span>2. 运筹排队模型与量化挑战</span>
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200/80">
              {selectedCase.problemStatement}
            </p>
          </div>

          {/* Section 3: Target KPI Benchmark Card */}
          <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Target className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-emerald-800">目标关键性能指标 (Target SLA / KPI)</span>
                <div className="text-base font-bold font-mono text-emerald-950 mt-0.5">
                  {selectedCase.targetKpi.metricName}: {selectedCase.targetKpi.targetValue}
                </div>
                <p className="text-xs text-emerald-700 mt-0.5">
                  {selectedCase.targetKpi.benchmarkNote}
                </p>
              </div>
            </div>
          </div>

          {/* Section 4: Operational Recommendations Playbook */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
              <span>3. 排队论落地改进策略与调优指引</span>
            </h4>
            <div className="space-y-2">
              {selectedCase.recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="flex items-start space-x-2.5 p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Tags */}
          <div className="pt-2 flex flex-wrap gap-1.5 border-t border-slate-100">
            {selectedCase.tags.map((tag) => (
              <span
                key={tag}
                className="text-[11px] font-sans px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
