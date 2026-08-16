import React, { useState, useMemo } from 'react';
import { ActiveTab, QueueSystemParams, RealWorldCase, QueueModelType } from './types';
import { solveQueueModel } from './lib/mathSolvers';
import { Navbar } from './components/Navbar';
import { KendallModelTab } from './components/KendallModelTab';
import { BirthDeathTab } from './components/BirthDeathTab';
import { MetricsDerivationTab } from './components/MetricsDerivationTab';
import { SimulationSandboxTab } from './components/SimulationSandboxTab';
import { CostOptimizationTab } from './components/CostOptimizationTab';
import { CasesLibraryTab } from './components/CasesLibraryTab';
import { PythonEngineTab } from './components/PythonEngineTab';
import { AIDiagnosticTab } from './components/AIDiagnosticTab';
import { ExportReportModal } from './components/ExportReportModal';
import { LatexReferenceModal } from './components/LatexReferenceModal';
import { Sigma } from 'lucide-react';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('kendall');
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [isLatexRefOpen, setIsLatexRefOpen] = useState<boolean>(false);

  // Global Queue System Parameters
  const [params, setParams] = useState<QueueSystemParams>({
    modelType: 'M/M/1',
    lambda: 4.0,
    mu: 5.0,
    c: 1,
    K: null,
    M: null,
    discipline: 'FCFS',
  });

  // Calculate analytical metrics in real time
  const metrics = useMemo(() => {
    return solveQueueModel(params);
  }, [params]);

  // Handler to load case from Case Library
  const handleLoadCase = (caseItem: RealWorldCase) => {
    setParams({
      ...caseItem.defaultParams,
      modelType: caseItem.kendallModel,
    });
    // Switch to Simulation tab for live demonstration
    setActiveTab('simulation');
  };

  const handleSelectModelFromRef = (newModel: QueueModelType) => {
    setParams((prev) => ({
      ...prev,
      modelType: newModel,
      c: newModel === 'M/M/c' || newModel === 'M/M/c/K' || newModel === 'M/M/c/c' ? Math.max(2, prev.c) : 1,
      K: newModel === 'M/M/1/K' || newModel === 'M/M/c/K' ? (prev.K || 10) : newModel === 'M/M/c/c' ? (prev.c || 3) : null,
      M: newModel === 'M/M/c/inf/M' ? (prev.M || 20) : null,
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col selection:bg-indigo-100 selection:text-indigo-900 relative">
      
      {/* Top Header & Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        params={params}
        metrics={metrics}
        onOpenReportModal={() => setIsReportModalOpen(true)}
        onOpenLatexRef={() => setIsLatexRefOpen(true)}
      />

      {/* Main Workspace Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20">
        
        {/* Module 1: 肯德尔模型 (Kendall Model) */}
        {activeTab === 'kendall' && (
          <KendallModelTab
            params={params}
            setParams={setParams}
            metrics={metrics}
            onNavigateToMetrics={() => setActiveTab('metrics')}
            onNavigateToSim={() => setActiveTab('simulation')}
            onOpenLatexRef={() => setIsLatexRefOpen(true)}
          />
        )}

        {/* Module 2: 生灭过程 (Birth-Death Process) */}
        {activeTab === 'birth-death' && (
          <BirthDeathTab 
            onOpenLatexRef={() => setIsLatexRefOpen(true)}
          />
        )}

        {/* Module 3: 状态与指标 (Metrics & Derivation) */}
        {activeTab === 'metrics' && (
          <MetricsDerivationTab
            params={params}
            metrics={metrics}
            onOpenLatexRef={() => setIsLatexRefOpen(true)}
          />
        )}

        {/* Module 4: 动态仿真 (Dynamic Monte Carlo Simulation) */}
        {activeTab === 'simulation' && (
          <SimulationSandboxTab
            params={params}
            metrics={metrics}
          />
        )}

        {/* Module 5: 系统优化 (Economic Cost & Capacity Optimization) */}
        {activeTab === 'optimization' && (
          <CostOptimizationTab
            params={params}
            setParams={setParams}
          />
        )}

        {/* Module 6: 六大案例 (Real-World Case Studies) */}
        {activeTab === 'cases' && (
          <CasesLibraryTab
            onLoadCase={handleLoadCase}
            currentParams={params}
          />
        )}

        {/* Module 7: 代码引擎 (Python & SimPy Code Generator) */}
        {activeTab === 'code' && (
          <PythonEngineTab
            params={params}
          />
        )}

        {/* Module 8: AI 诊断引擎 (Gemini AI Queuing Consultant) */}
        {activeTab === 'ai' && (
          <AIDiagnosticTab
            params={params}
            metrics={metrics}
          />
        )}
      </main>

      {/* Global Floating LaTeX Reference Button (LaTeX 公式速查浮窗) */}
      <div className="fixed right-5 bottom-8 z-30 flex flex-col items-end gap-2">
        <button
          id="floating-latex-ref-btn"
          onClick={() => setIsLatexRefOpen(true)}
          className="group flex items-center gap-2.5 px-4 py-2.5 bg-slate-900 text-white rounded-full shadow-lg hover:shadow-xl hover:bg-indigo-600 transition-all duration-200 cursor-pointer ring-2 ring-white"
          title="点击随时调出 LaTeX 状态平衡方程与推导公式速查手册"
        >
          <div className="w-5 h-5 rounded-full bg-indigo-500 group-hover:bg-white group-hover:text-indigo-600 flex items-center justify-center text-xs font-bold transition-colors">
            Σ
          </div>
          <span className="text-xs font-semibold tracking-wide">LaTeX 公式速查</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 group-hover:bg-indigo-700 text-indigo-200 font-mono">
            {params.modelType}
          </span>
        </button>
      </div>

      {/* Module 9: 报告导出弹窗 (Export Dossier Modal) */}
      <ExportReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        params={params}
        metrics={metrics}
      />

      {/* LaTeX 公式与平衡方程速查抽屉 (LaTeX Quick Reference Drawer) */}
      <LatexReferenceModal
        isOpen={isLatexRefOpen}
        onClose={() => setIsLatexRefOpen(false)}
        currentParams={params}
        metrics={metrics}
        onSelectModel={handleSelectModelFromRef}
      />

      {/* Professional Polish Footer */}
      <footer className="px-6 py-3 bg-white border-t border-slate-200 text-[11px] text-slate-500 font-sans">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <span>计算模型: <b className="text-slate-700 font-mono">{params.modelType}</b></span>
            <span>采样数: <span className="font-mono text-slate-700">10,000</span></span>
            <span>置信度: <span className="font-mono text-slate-700">95%</span></span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
              计算引擎正常
            </span>
            <span className="text-slate-300">|</span>
            <span>运筹学与随机系统教研平台 &copy; 2024-2026</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
