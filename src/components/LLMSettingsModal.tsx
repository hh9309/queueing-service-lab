import React, { useState, useEffect } from 'react';
import { 
  LLMConfig, 
  LLMModelId, 
  loadLLMConfig, 
  saveLLMConfig, 
  testLLMConnection 
} from '../lib/llmService';
import { 
  Settings, 
  KeyRound, 
  Eye, 
  EyeOff, 
  Check, 
  Sparkles, 
  Cpu, 
  X, 
  ExternalLink, 
  ShieldCheck, 
  AlertCircle, 
  CheckCircle2, 
  RefreshCw,
  Sliders,
  Globe2
} from 'lucide-react';

interface LLMSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigSaved: (config: LLMConfig) => void;
}

export const LLMSettingsModal: React.FC<LLMSettingsModalProps> = ({
  isOpen,
  onClose,
  onConfigSaved,
}) => {
  const [config, setConfig] = useState<LLMConfig>(loadLLMConfig());
  const [showGeminiKey, setShowGeminiKey] = useState<boolean>(false);
  const [showDeepseekKey, setShowDeepseekKey] = useState<boolean>(false);
  const [testing, setTesting] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setConfig(loadLLMConfig());
      setTestResult(null);
      setSavedSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleModelChange = (model: LLMModelId) => {
    setConfig((prev) => ({ ...prev, selectedModel: model }));
    setTestResult(null);
  };

  const handleTestConnection = async () => {
    const activeKey = config.selectedModel === 'gemini-3-flash' ? config.geminiApiKey : config.deepseekApiKey;
    if (!activeKey.trim()) {
      setTestResult({
        success: false,
        message: `请先输入 ${config.selectedModel === 'gemini-3-flash' ? 'Gemini' : 'DeepSeek'} 的 API-Key 后再进行测试。`,
      });
      return;
    }

    setTesting(true);
    setTestResult(null);

    const res = await testLLMConnection(
      config.selectedModel,
      activeKey,
      config.selectedModel === 'gemini-3-flash' ? config.geminiEndpoint : config.deepseekEndpoint
    );

    setTesting(false);
    setTestResult(res);
  };

  const handleSaveAndConfirm = () => {
    saveLLMConfig(config);
    onConfigSaved(config);
    setSavedSuccess(true);
    setTimeout(() => {
      onClose();
    }, 600);
  };

  const currentKey = config.selectedModel === 'gemini-3-flash' ? config.geminiApiKey : config.deepseekApiKey;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4.5 bg-slate-900 text-white">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-xs">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold tracking-tight">大模型配置中心 (LLM Settings)</h3>
              <p className="text-[11px] text-slate-400 font-sans">
                手工配置 API-Key，支持浏览器直调与 GitHub 纯静态部署
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 text-slate-800 font-sans">
          
          {/* Step 1: Model Selection */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-slate-900 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 text-[10px] flex items-center justify-center font-mono font-bold">1</span>
                <span>选择诊断大模型 (Select AI Model)</span>
              </span>
              <span className="text-[11px] text-indigo-600 font-normal">
                当前生效: {config.selectedModel === 'gemini-3-flash' ? 'Gemini 3 Flash' : 'DeepSeek-V4-Pro'}
              </span>
            </label>

            <div className="grid grid-cols-2 gap-3">
              {/* Option 1: Gemini 3 Flash */}
              <button
                type="button"
                id="select-model-gemini"
                onClick={() => handleModelChange('gemini-3-flash')}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                  config.selectedModel === 'gemini-3-flash'
                    ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/20 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center space-x-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span className="text-xs font-bold text-slate-900">Gemini 3 Flash</span>
                  </div>
                  {config.selectedModel === 'gemini-3-flash' && (
                    <span className="w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Google 新一代超高速推理模型，数理逻辑敏捷，高并发低延迟。
                </p>
                <div className="mt-2 flex items-center gap-1 text-[10px] text-indigo-700 font-mono">
                  <span>● 支持官方 Key</span>
                </div>
              </button>

              {/* Option 2: DeepSeek V4 Pro */}
              <button
                type="button"
                id="select-model-deepseek"
                onClick={() => handleModelChange('deepseek-v4-pro')}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                  config.selectedModel === 'deepseek-v4-pro'
                    ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/20 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center space-x-1.5">
                    <Cpu className="w-4 h-4 text-cyan-600" />
                    <span className="text-xs font-bold text-slate-900">DeepSeek-V4-Pro</span>
                  </div>
                  {config.selectedModel === 'deepseek-v4-pro' && (
                    <span className="w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  深度求索推理与运筹学代码专家模型，中文理解与数学推导卓越。
                </p>
                <div className="mt-2 flex items-center gap-1 text-[10px] text-cyan-700 font-mono">
                  <span>● OpenAI 兼容接口</span>
                </div>
              </button>
            </div>
          </div>

          {/* Step 2: Manual API Key Input */}
          <div className="space-y-4 pt-1 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 text-[10px] flex items-center justify-center font-mono font-bold">2</span>
                <span>手工输入 API-Key (API Key Credentials)</span>
              </label>
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                仅保存在浏览器本地 (LocalStorage)
              </span>
            </div>

            {/* Gemini Key Input */}
            <div className={`p-3.5 rounded-xl border transition-all ${config.selectedModel === 'gemini-3-flash' ? 'bg-indigo-50/30 border-indigo-200' : 'bg-slate-50/60 border-slate-200 opacity-75'}`}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-800">
                  <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Google Gemini API-Key</span>
                  {config.selectedModel === 'gemini-3-flash' && (
                    <span className="px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-700 text-[10px] font-mono">当前选中</span>
                  )}
                </div>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 underline"
                >
                  <span>获取 Gemini Key</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
              
              <div className="relative">
                <input
                  type={showGeminiKey ? 'text' : 'password'}
                  id="gemini-api-key-input"
                  placeholder="AIzaSy..."
                  value={config.geminiApiKey}
                  onChange={(e) => setConfig((prev) => ({ ...prev, geminiApiKey: e.target.value }))}
                  className="w-full px-3 py-2 pr-10 bg-white border border-slate-300 rounded-lg text-xs font-mono focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowGeminiKey(!showGeminiKey)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showGeminiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* DeepSeek Key Input */}
            <div className={`p-3.5 rounded-xl border transition-all ${config.selectedModel === 'deepseek-v4-pro' ? 'bg-indigo-50/30 border-indigo-200' : 'bg-slate-50/60 border-slate-200 opacity-75'}`}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-800">
                  <KeyRound className="w-3.5 h-3.5 text-cyan-600" />
                  <span>DeepSeek API-Key</span>
                  {config.selectedModel === 'deepseek-v4-pro' && (
                    <span className="px-1.5 py-0.2 rounded bg-cyan-100 text-cyan-800 text-[10px] font-mono">当前选中</span>
                  )}
                </div>
                <a
                  href="https://platform.deepseek.com/api_keys"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-cyan-700 hover:text-cyan-900 flex items-center gap-0.5 underline"
                >
                  <span>获取 DeepSeek Key</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
              
              <div className="relative">
                <input
                  type={showDeepseekKey ? 'text' : 'password'}
                  id="deepseek-api-key-input"
                  placeholder="sk-..."
                  value={config.deepseekApiKey}
                  onChange={(e) => setConfig((prev) => ({ ...prev, deepseekApiKey: e.target.value }))}
                  className="w-full px-3 py-2 pr-10 bg-white border border-slate-300 rounded-lg text-xs font-mono focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => setShowDeepseekKey(!showDeepseekKey)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showDeepseekKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          {/* Test Status Banner */}
          {testResult && (
            <div className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
              testResult.success 
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}>
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="leading-relaxed">{testResult.message}</div>
            </div>
          )}

          {/* Notice on GitHub Static Deployment */}
          <div className="bg-amber-50/80 border border-amber-200/80 rounded-xl p-3 text-[11px] text-amber-900 flex items-start gap-2">
            <Globe2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>GitHub 纯静态部署提示：</strong> 所有 API 调用均由当前浏览器通过 HTTPS 直接向大模型端点发送，无需搭建或依赖任何后端服务器。必须在此处输入并确认 API-Key 后方可使用 AI 问答诊断功能。
            </div>
          </div>

        </div>

        {/* Modal Footer Controls */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          
          <button
            type="button"
            id="test-connection-btn"
            onClick={handleTestConnection}
            disabled={testing || !currentKey.trim()}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-medium transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin text-indigo-600' : ''}`} />
            <span>{testing ? '正在测试连接...' : '测试当前模型连接'}</span>
          </button>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-slate-600 hover:text-slate-900 text-xs font-medium rounded-xl hover:bg-slate-200 transition-colors"
            >
              取消
            </button>

            {/* Step 3: Confirm and Save */}
            <button
              type="button"
              id="confirm-save-llm-btn"
              onClick={handleSaveAndConfirm}
              className="flex items-center space-x-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer ring-2 ring-indigo-400/20"
            >
              {savedSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5 text-white" />
                  <span>已确认并保存！</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>3. 确认大模型与保存设置</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
