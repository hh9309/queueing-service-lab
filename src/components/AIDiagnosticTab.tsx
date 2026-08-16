import React, { useState, useEffect, useRef } from 'react';
import { QueueSystemParams, QueueMetrics } from '../types';
import { 
  LLMConfig, 
  loadLLMConfig, 
  isLLMConfigured, 
  executeLLMCall 
} from '../lib/llmService';
import { LLMSettingsModal } from './LLMSettingsModal';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  Sparkles, 
  Send, 
  Bot, 
  User, 
  RefreshCw, 
  HelpCircle, 
  Zap, 
  ShieldAlert, 
  TrendingUp, 
  Layers,
  Settings,
  KeyRound,
  Cpu,
  Copy,
  Check,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Sliders,
  ExternalLink
} from 'lucide-react';

interface AIDiagnosticTabProps {
  params: QueueSystemParams;
  metrics: QueueMetrics;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  modelUsed?: string;
}

const QUICK_PROMPTS = [
  '当前排队系统是否存在严重阻塞瓶颈？请给出深度体检评估。',
  '若要将平均排队时间 Wq 降低 50%，最经济的优化方案是什么？',
  '请分析服务台利用率 ρ 和队长 L 的敏感度，并给出运营扩容预警线。',
  '针对该系统的服务规则 (FCFS)，是否有更优的调度机制 (如优先级/短作业优先)？',
  '如何结合 Little 定理评估当前系统的吞吐量与在服/等待比率？',
];

export const AIDiagnosticTab: React.FC<AIDiagnosticTabProps> = ({
  params,
  metrics,
}) => {
  const [llmConfig, setLlmConfig] = useState<LLMConfig>(loadLLMConfig());
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const modelName = loadLLMConfig().selectedModel === 'gemini-3-flash' ? 'Gemini 3 Flash' : 'DeepSeek-V4-Pro';
    return [
      {
        id: 'welcome',
        sender: 'ai',
        text: `### 🎓 您好！我是排队论与随机运筹学 AI 智能诊断引擎

已实时读取当前系统参数：
- **模型类型**：\`${params.modelType}\`
- **到达率 $\\lambda$**：\`${params.lambda}\` | **服务率 $\\mu$**：\`${params.mu}\` | **服务台数 $c$**：\`${params.c}\`
- **服务强度 $\\rho$**：\`${(metrics.rho * 100).toFixed(2)}%\` | **系统稳态**：\`${metrics.isStable ? '稳定收敛 (ρ < 1)' : '发散/过载 (ρ ≥ 1)'}\`
- **平均排队队长 $L_q$**：\`${metrics.Lq.toFixed(3)}\` 人 | **平均等待时间 $W_q$**：\`${metrics.Wq.toFixed(3)}\` 单位时间

您可以在下方对话框中向我提问，或点击快捷建议。**请确认右上角 ⚙️ 小齿轮已配置您的 API-Key！**`,
        timestamp: new Date().toLocaleTimeString(),
        modelUsed: modelName,
      },
    ];
  });

  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Sync config when updated
  const handleConfigSaved = (newConfig: LLMConfig) => {
    setLlmConfig(newConfig);
    setErrorMessage(null);
  };

  const hasApiKey = isLLMConfigured(llmConfig);
  const activeModelDisplayName = llmConfig.selectedModel === 'gemini-3-flash' ? 'Gemini 3 Flash' : 'DeepSeek-V4-Pro';

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleCopyMessage = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(msgId);
      setTimeout(() => setCopiedMsgId(null), 2000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'ai',
        text: `已重置对话历史。当前已就绪，正在使用 **${activeModelDisplayName}** 诊断排队系统（${params.modelType}）。请随时提问！`,
        timestamp: new Date().toLocaleTimeString(),
        modelUsed: activeModelDisplayName,
      },
    ]);
  };

  const sendMessage = async (questionText: string) => {
    if (!questionText.trim() || isLoading) return;

    // Check if API key is entered
    if (!isLLMConfigured(llmConfig)) {
      setErrorMessage(`未检测到 ${activeModelDisplayName} 的 API-Key。所有大模型调用必须先输入 API-Key，请点击右上角 ⚙️ 设置图标进行配置。`);
      setIsSettingsOpen(true);
      return;
    }

    setErrorMessage(null);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: questionText,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsLoading(true);

    try {
      // Direct browser-side execution for GitHub static deployment
      const replyText = await executeLLMCall(questionText, params, metrics, llmConfig);

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: replyText,
        timestamp: new Date().toLocaleTimeString(),
        modelUsed: activeModelDisplayName,
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      console.error('LLM direct call error:', err);
      const errText = err.message || '大模型调用失败，请检查网络或 API-Key 设置。';
      setErrorMessage(errText);

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'ai',
          text: `⚠️ **调用失败提示**：\n\n${errText}\n\n*提示：请点击右上角小齿轮 ⚙️ 图标检查您的 API-Key 是否正确有效，或测试模型网络连接。*`,
          timestamp: new Date().toLocaleTimeString(),
          modelUsed: activeModelDisplayName,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFullDiagnostic = () => {
    const fullPrompt = `请对当前 ${params.modelType} 排队系统进行全景运筹学系统体检：
1. 【稳定性与瓶颈分析】：分析到达率 λ=${params.lambda} 与服务能力 c·μ=${params.c * params.mu} 的平衡度，诊断利用率 ρ=${(metrics.rho * 100).toFixed(2)}% 是否存在激增风险。
2. 【排队等待与队长评估】：解读 Lq=${metrics.Lq.toFixed(3)} 与 Wq=${metrics.Wq.toFixed(3)} 对顾客满意度的影响。
3. 【经济扩容决策与排班优化】：给出推荐的服务台增减方案或服务速率提升策略。
4. 【SLA 服务水平防线】：给出保持系统平稳运行的边界建议。`;

    sendMessage(fullPrompt);
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Title & Subtitle */}
          <div>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700">
                <Sparkles className="w-4 h-4" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">
                排队论 AI 智能诊断与运营顾问
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              基于运筹学理论与大模型推理，实时分析系统堵塞根因，评估服务台扩容弹性与成本最优策略。
            </p>
          </div>

          {/* Right Action Tools & Model Settings Gear */}
          <div className="flex items-center flex-wrap gap-2.5">
            
            {/* Active Model & Key Status Badge */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-all hover:bg-slate-50 cursor-pointer bg-slate-50 border-slate-200"
              title="点击切换大模型或修改 API-Key"
            >
              <Cpu className="w-3.5 h-3.5 text-indigo-600" />
              <span className="text-slate-700 font-semibold">{activeModelDisplayName}</span>
              <span className={`w-2 h-2 rounded-full ${hasApiKey ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`} />
              <span className={`text-[10px] ${hasApiKey ? 'text-emerald-700 font-sans' : 'text-amber-700 font-sans'}`}>
                {hasApiKey ? 'Key已就绪' : '待配置Key'}
              </span>
            </button>

            {/* Panoramic Diagnosis Button */}
            <button
              id="ai-full-diagnosis-btn"
              onClick={handleFullDiagnostic}
              disabled={isLoading}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">全景体检报告</span>
              <span className="sm:hidden">体检</span>
            </button>

            {/* Rightmost Small Gear Settings Icon (小齿轮设置大模型图标) */}
            <button
              id="llm-gear-settings-btn"
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 rounded-lg border border-slate-200 shadow-2xs transition-all cursor-pointer group"
              title="设置大模型与手工输入 API-Key (Gemini 3 Flash / DeepSeek-V4-Pro)"
              aria-label="设置大模型"
            >
              <Settings className="w-4 h-4 text-slate-700 group-hover:rotate-45 transition-transform duration-300" />
            </button>

          </div>
        </div>
      </div>

      {/* Real-Time AI Diagnosis Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Callout 1: Bottleneck Risk */}
        <div className="p-4 bg-orange-50/70 border-l-4 border-orange-400 rounded-xl space-y-1">
          <div className="text-xs font-bold text-orange-800 flex items-center gap-1.5">
            <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
            队列长度与利用率风险评估
          </div>
          <div className="text-xs text-orange-700 leading-relaxed">
            {metrics.rho > 0.85
              ? `当前服务强度 ρ = ${(metrics.rho * 100).toFixed(1)}% 处于重载警戒区。排队队长 Lq = ${metrics.Lq.toFixed(2)} 人。建议将服务台数 c 从 ${params.c} 增加至 ${params.c + 1}，可使排队队长呈指数级骤降。`
              : `当前服务强度 ρ = ${(metrics.rho * 100).toFixed(1)}% 处于平稳安全区间，无队列积压发散风险。`}
          </div>
        </div>

        {/* Callout 2: Optimization Advice */}
        <div className="p-4 bg-blue-50/70 border-l-4 border-blue-400 rounded-xl space-y-1">
          <div className="text-xs font-bold text-blue-800 flex items-center gap-1.5">
            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
            运营成本与服务水平 (SLA) 建议
          </div>
          <div className="text-xs text-blue-700 leading-relaxed">
            平均排队等待耗时 Wq = {metrics.Wq.toFixed(2)} 时间单位。结合服务台闲置率 P0 = {(metrics.p0 * 100).toFixed(1)}%，建议保持 c* 动态平衡以最小化系统总综合成本。
          </div>
        </div>
      </div>

      {/* API Key Missing Notification Banner (if not yet configured) */}
      {!hasApiKey && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-900 shadow-2xs">
          <div className="flex items-start sm:items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-bold">提示：尚未配置大模型 API-Key。</span>
              <span className="text-amber-800 ml-1">
                项目已支持纯浏览器客户端直调与 GitHub 部署，所有大模型调用必须输入 API-Key 后方可使用。
              </span>
            </div>
          </div>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>输入 API-Key</span>
          </button>
        </div>
      )}

      {/* Main Interactive Chat Dialog Box (大模型回答问题对话框) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col h-[600px] overflow-hidden">
        
        {/* Chat Titlebar & Status Bar */}
        <div className="px-4 py-2.5 bg-slate-900 text-slate-300 border-b border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2">
            <div className="flex space-x-1.5 mr-2">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
              <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
            </div>
            <span className="text-slate-400 font-mono text-[11px]">智能运筹问答对话框</span>
            <span className="text-slate-600">|</span>
            <span className="font-mono text-cyan-400 text-[11px]">{activeModelDisplayName}</span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleClearHistory}
              title="清空当前问答历史"
              className="text-slate-400 hover:text-slate-200 p-1 rounded hover:bg-slate-800 text-[11px] flex items-center gap-1 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">清空历史</span>
            </button>

            <button
              onClick={() => setIsSettingsOpen(true)}
              title="大模型设置与 API-Key"
              className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 text-[11px] flex items-center gap-1 transition-colors"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">设置模型</span>
            </button>
          </div>
        </div>

        {/* Chat Messages Feed */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50/60">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-start space-x-2.5 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}
              >
                {/* Avatar */}
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0 ${
                    isUser 
                      ? 'bg-slate-900 text-white' 
                      : 'bg-indigo-600 text-white shadow-xs'
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div
                  className={`max-w-[85%] sm:max-w-[80%] p-4 rounded-2xl text-xs leading-relaxed shadow-2xs group relative ${
                    isUser
                      ? 'bg-slate-900 text-white rounded-tr-xs'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-tl-xs'
                  }`}
                >
                  {/* Model Tag for AI */}
                  {!isUser && msg.modelUsed && (
                    <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-slate-100 text-[10px] text-slate-400 font-mono">
                      <span className="flex items-center gap-1 text-indigo-600 font-medium">
                        <Sparkles className="w-3 h-3" />
                        {msg.modelUsed}
                      </span>
                      <span>{msg.timestamp}</span>
                    </div>
                  )}

                  {/* Message Content with Markdown support */}
                  {isUser ? (
                    <div className="whitespace-pre-wrap font-sans text-xs">{msg.text}</div>
                  ) : (
                    <div className="prose prose-xs max-w-none text-slate-800 font-sans leading-relaxed space-y-2">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {msg.text}
                      </ReactMarkdown>
                    </div>
                  )}

                  {/* Message Footer Actions */}
                  <div className="flex items-center justify-between mt-2 pt-1 text-[10px] font-mono text-slate-400">
                    <button
                      onClick={() => handleCopyMessage(msg.id, msg.text)}
                      className="hover:text-indigo-600 flex items-center gap-1 opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
                      title="复制回答内容"
                    >
                      {copiedMsgId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-600 font-sans">已复制</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span className="font-sans">复制</span>
                        </>
                      )}
                    </button>

                    {isUser && (
                      <span className="text-slate-400">{msg.timestamp}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-center space-x-2.5 text-xs text-slate-600 bg-white p-3.5 rounded-xl border border-slate-200 w-fit shadow-2xs animate-pulse">
              <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
              <span>
                正在使用 <strong>{activeModelDisplayName}</strong> 推理排队马尔可夫链稳态与求解最优策略...
              </span>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Quick Prompts Bar */}
        <div className="p-2 bg-slate-100/90 border-t border-slate-200 overflow-x-auto scrollbar-none flex space-x-2">
          {QUICK_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => sendMessage(prompt)}
              disabled={isLoading}
              className="text-[11px] font-medium bg-white hover:bg-slate-50 text-slate-700 px-3 py-1 rounded-lg border border-slate-200 whitespace-nowrap transition-all shadow-2xs disabled:opacity-50 cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-3 bg-white border-t border-slate-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(inputValue);
            }}
            className="flex items-center space-x-2"
          >
            <input
              type="text"
              id="ai-question-input"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={
                hasApiKey 
                  ? `向 ${activeModelDisplayName} 提问（如：如何优化等待时间、服务台扩容边际效益等）...` 
                  : '请先配置大模型 API-Key 即可开始智能问答...'
              }
              className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-sans"
            />
            
            <button
              type="submit"
              id="ai-send-btn"
              disabled={isLoading || !inputValue.trim()}
              className="flex items-center justify-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl transition-all shadow-xs cursor-pointer font-medium text-xs gap-1.5 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">发送提问</span>
            </button>
          </form>
        </div>

      </div>

      {/* LLM Settings Modal */}
      <LLMSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onConfigSaved={handleConfigSaved}
      />
    </div>
  );
};
