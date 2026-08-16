import React from 'react';
import { ActiveTab, QueueSystemParams, QueueMetrics } from '../types';
import { 
  GitBranch, 
  BarChart3, 
  Play, 
  TrendingDown, 
  Briefcase, 
  Code2, 
  Sparkles, 
  FileDown, 
  Layers,
  Sigma
} from 'lucide-react';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  params: QueueSystemParams;
  metrics: QueueMetrics;
  onOpenReportModal: () => void;
  onOpenLatexRef: () => void;
}

interface TabItem {
  id: ActiveTab;
  label: string;
  category: 'core' | 'advanced';
  icon: React.ComponentType<{ className?: string }>;
}

const TABS: TabItem[] = [
  { id: 'kendall', label: '1. 肯德尔模型配置', category: 'core', icon: Layers },
  { id: 'birth-death', label: '2. 生灭过程沙盒', category: 'core', icon: GitBranch },
  { id: 'metrics', label: '3. 状态与全指标推导', category: 'core', icon: BarChart3 },
  { id: 'simulation', label: '4. 离散事件蒙特卡洛', category: 'core', icon: Play },
  { id: 'optimization', label: '5. 系统优化模型', category: 'core', icon: TrendingDown },
  { id: 'cases', label: '6. 经典案例库', category: 'core', icon: Briefcase },
  { id: 'code', label: '7. SimPy 代码引擎', category: 'advanced', icon: Code2 },
  { id: 'ai', label: '8. AI 诊断建议', category: 'advanced', icon: Sparkles },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  params,
  metrics,
  onOpenReportModal,
  onOpenLatexRef,
}) => {
  const isStable = metrics.isStable;
  const rhoPercent = Math.min(100, Math.max(0, metrics.rho * 100));

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      {/* Top Header Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo and Lab Title */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center text-white font-bold text-base shadow-xs select-none">
              Σ
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight text-slate-800">
                  随机服务与排队论实验室
                </h1>
                <span className="text-xs font-normal text-slate-500 hidden sm:inline-block">v2.4.0</span>
              </div>
              <p className="text-[11px] text-slate-400 font-sans hidden md:block">
                Queuing Theory & Stochastic Systems Laboratory
              </p>
            </div>
          </div>

          {/* Right Action Tools & Badges */}
          <div className="flex items-center gap-3">
            {/* Status Pills */}
            <div className="hidden lg:flex items-center gap-2 text-xs font-medium tracking-tight">
              <button
                onClick={onOpenLatexRef}
                title="点击查阅当前模型 LaTeX 平衡方程与推导公式"
                className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 text-slate-600 rounded border border-slate-200 font-mono transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span>Kendall: {params.modelType}</span>
                <span className="text-[10px] text-indigo-600 font-sans underline">公式速查</span>
              </button>
              <span className={`px-2.5 py-1 rounded border flex items-center gap-1.5 ${
                isStable 
                  ? 'bg-green-50 text-green-700 border-green-200' 
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${isStable ? 'bg-green-500' : 'bg-rose-500'}`}></span>
                <span>状态: {isStable ? '稳态' : '非稳态/发散'}</span>
              </span>
            </div>

            {/* LaTeX Quick Ref Button */}
            <button
              id="navbar-latex-ref-btn"
              onClick={onOpenLatexRef}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/80 transition-colors shadow-xs"
              title="快速查阅当前模型 LaTeX 平衡方程与推导"
            >
              <Sigma className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden sm:inline">LaTeX 公式速查</span>
              <span className="sm:hidden">公式</span>
            </button>

            {/* AI Assistant Quick Pill */}
            <button
              id="navbar-ai-diag-btn"
              onClick={() => setActiveTab('ai')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === 'ai'
                  ? 'bg-indigo-600 text-white shadow-xs ring-1 ring-indigo-500'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI 诊断</span>
              <span className="w-1.5 h-1.5 bg-orange-400 rounded-full"></span>
            </button>

            {/* Export Report Button */}
            <button
              id="navbar-export-report-btn"
              onClick={onOpenReportModal}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 shadow-xs transition-colors"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>导出报告</span>
            </button>
          </div>
        </div>
      </div>

      {/* Segmented Slices Navigation with Categories & Utilization */}
      <div className="border-t border-slate-100 bg-slate-50/80 px-4 sm:px-6 lg:px-8 py-1.5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-2">
          {/* Slices Bar */}
          <nav className="flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5" aria-label="Tabs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1 hidden xl:inline-block">
              模块
            </span>
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-100 shadow-xs font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Quick System Utilization Track */}
          <div className="hidden lg:flex items-center gap-3 text-[11px] text-slate-500 bg-white px-3 py-1 rounded-md border border-slate-200/80 shrink-0">
            <span className="font-mono font-medium text-slate-700">
              系统利用率 ρ = <span className={metrics.rho > 0.85 ? 'text-amber-600 font-bold' : metrics.rho > 1 ? 'text-rose-600 font-bold' : 'text-indigo-600 font-bold'}>{metrics.rho.toFixed(3)}</span>
            </span>
            <div className="w-20 bg-slate-200 h-1.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  metrics.rho > 1 ? 'bg-rose-500' : metrics.rho > 0.85 ? 'bg-amber-500' : 'bg-indigo-500'
                }`}
                style={{ width: `${rhoPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
