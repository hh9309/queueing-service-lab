import React, { useState, useEffect } from 'react';
import { QueueSystemParams, CostOptimizationParams } from '../types';
import { 
  generateAnalyticalPythonCode, 
  generateSimPyCode, 
  generateOptimizationPythonCode 
} from '../lib/pythonCodeGenerator';
import {
  executeAnalyticalRunner,
  executeSimPyRunner,
  executeCostOptimizationRunner,
  RunnerExecutionResult,
} from '../lib/pythonRunnerEngine';
import { PythonOutputWindow } from './PythonOutputWindow';
import { 
  Code2, 
  Copy, 
  Check, 
  Download, 
  Terminal, 
  Play, 
  Sparkles,
  SlidersHorizontal,
  Layers,
  HelpCircle
} from 'lucide-react';

interface PythonEngineTabProps {
  params: QueueSystemParams;
}

export const PythonEngineTab: React.FC<PythonEngineTabProps> = ({ params }) => {
  const [codeType, setCodeType] = useState<'analytical' | 'simpy' | 'opt'>('simpy');
  const [copied, setCopied] = useState<boolean>(false);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [executionResult, setExecutionResult] = useState<RunnerExecutionResult | null>(null);

  // Simulation Parameters for In-Browser Engine
  const [simDuration, setSimDuration] = useState<number>(500);
  const [randomSeed, setRandomSeed] = useState<number>(42);
  const [costParams, setCostParams] = useState<CostOptimizationParams>({
    c1: 120,
    c2: 80,
    c3: 150,
    minC: Math.max(1, Math.floor(params.lambda / params.mu)),
    maxC: Math.max(10, Math.floor(params.lambda / params.mu) + 6),
  });

  const getCode = () => {
    if (codeType === 'analytical') return generateAnalyticalPythonCode(params);
    if (codeType === 'simpy') return generateSimPyCode(params);
    return generateOptimizationPythonCode(params, costParams);
  };

  const codeContent = getCode();

  const handleRunCode = () => {
    setIsRunning(true);
    // Use requestAnimationFrame / setTimeout for smooth UI transition
    setTimeout(() => {
      try {
        let res: RunnerExecutionResult;
        if (codeType === 'analytical') {
          res = executeAnalyticalRunner(params);
        } else if (codeType === 'simpy') {
          res = executeSimPyRunner(params, simDuration, randomSeed);
        } else {
          res = executeCostOptimizationRunner(params, costParams);
        }
        setExecutionResult(res);
      } catch (err) {
        console.error('Python Runner error:', err);
      } finally {
        setIsRunning(false);
      }
    }, 280);
  };

  // Run automatically when switching subtabs if no result exists yet
  useEffect(() => {
    handleRunCode();
  }, [codeType, params.modelType, params.lambda, params.mu, params.c, params.K]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Copy failed', err);
    }
  };

  const handleDownload = () => {
    const filename = `queue_${params.modelType.replace(/[\/]/g, '_')}_${codeType}.py`;
    const blob = new Blob([codeContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700">
                <Code2 className="w-4 h-4" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">
                Python & SimPy 工业级排队论代码生成与执行引擎
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              一键生成并在前端沙箱内即时运行 Python 科学计算 (NumPy/SciPy) 与 SimPy 离散事件蒙特卡洛仿真代码，输出控制台日志与交互式图表。
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Run Code Button */}
            <button
              id="run-python-code-btn"
              onClick={handleRunCode}
              disabled={isRunning}
              className="flex items-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer ring-2 ring-emerald-400/20"
            >
              <Play className={`w-3.5 h-3.5 fill-current ${isRunning ? 'animate-spin' : ''}`} />
              <span>{isRunning ? '正在执行仿真...' : '运行代码 (Run)'}</span>
            </button>

            <button
              id="code-copy-btn"
              onClick={handleCopy}
              className="flex items-center space-x-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition-all cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? '已复制' : '复制代码'}</span>
            </button>

            <button
              id="code-download-btn"
              onClick={handleDownload}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium shadow-xs transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>下载 .py 脚本</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Code Editor & Execution Output Window */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Code Selector & Editor (5 Columns on Desktop) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            
            {/* Sub tabs Bar */}
            <div className="flex flex-wrap items-center justify-between px-3 py-2 bg-slate-900 border-b border-slate-800 text-slate-300 gap-2">
              <div className="flex space-x-1">
                <button
                  onClick={() => setCodeType('simpy')}
                  className={`px-3 py-1 rounded-md text-xs font-mono transition-all cursor-pointer ${
                    codeType === 'simpy'
                      ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  1. SimPy 离散事件仿真
                </button>

                <button
                  onClick={() => setCodeType('analytical')}
                  className={`px-3 py-1 rounded-md text-xs font-mono transition-all cursor-pointer ${
                    codeType === 'analytical'
                      ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  2. 理论解析解 (SciPy)
                </button>

                <button
                  onClick={() => setCodeType('opt')}
                  className={`px-3 py-1 rounded-md text-xs font-mono transition-all cursor-pointer ${
                    codeType === 'opt'
                      ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  3. 经济容量优化
                </button>
              </div>

              <div className="flex items-center space-x-2 text-[11px] font-mono text-slate-400">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                <span>Python 3.11</span>
              </div>
            </div>

            {/* In-Browser Execution Parameter Tuner */}
            {codeType === 'simpy' && (
              <div className="px-4 py-2.5 bg-slate-900/60 border-b border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-300 font-mono">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400">仿真时长(SIM_TIME):</span>
                  <input
                    type="number"
                    min={100}
                    max={5000}
                    step={100}
                    value={simDuration}
                    onChange={(e) => setSimDuration(Number(e.target.value) || 500)}
                    className="w-20 px-2 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-100 text-center text-xs"
                  />
                  <span className="text-slate-500">s</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400">随机种子(SEED):</span>
                  <input
                    type="number"
                    min={1}
                    max={9999}
                    value={randomSeed}
                    onChange={(e) => setRandomSeed(Number(e.target.value) || 42)}
                    className="w-16 px-2 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-100 text-center text-xs"
                  />
                </div>
              </div>
            )}

            {codeType === 'opt' && (
              <div className="px-4 py-2.5 bg-slate-900/60 border-b border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-300 font-mono">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400">服务台成本 C1:</span>
                  <input
                    type="number"
                    min={10}
                    max={1000}
                    value={costParams.c1}
                    onChange={(e) => setCostParams(p => ({ ...p, c1: Number(e.target.value) || 100 }))}
                    className="w-16 px-2 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-100 text-center text-xs"
                  />
                  <span className="text-slate-500">元/时</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400">等待成本 C2:</span>
                  <input
                    type="number"
                    min={10}
                    max={1000}
                    value={costParams.c2}
                    onChange={(e) => setCostParams(p => ({ ...p, c2: Number(e.target.value) || 80 }))}
                    className="w-16 px-2 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-100 text-center text-xs"
                  />
                  <span className="text-slate-500">元/人</span>
                </div>
              </div>
            )}

            {/* Code View Area */}
            <div className="p-4 bg-slate-950 text-slate-200 font-mono text-xs overflow-x-auto max-h-[520px] leading-relaxed selection:bg-indigo-500 selection:text-white">
              <pre>
                <code>{codeContent}</code>
              </pre>
            </div>
          </div>

          {/* Quick Guidance Box */}
          <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-4 text-xs text-indigo-900 space-y-1.5">
            <div className="font-semibold flex items-center gap-1.5 text-indigo-950">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>无依赖纯前端环境仿真支持 (GitHub & Netlify 完美兼容)</span>
            </div>
            <p className="text-indigo-800/90 leading-relaxed text-[11px]">
              本模块已内置基于 WebAssembly 与高效离散事件调度算法的 <strong>In-Browser SimPy 仿真内核</strong>。无论是部署在 GitHub Pages 还是 Netlify，均无需依赖远程 Python 容器即可在本地毫秒级执行并生成图表！
            </p>
          </div>
        </div>

        {/* Right Column: Execution Output Window (7 Columns on Desktop) */}
        <div className="lg:col-span-6 space-y-4">
          <PythonOutputWindow
            result={executionResult}
            isRunning={isRunning}
            onReRun={handleRunCode}
            onClear={() => setExecutionResult(null)}
          />
        </div>

      </div>
    </div>
  );
};
