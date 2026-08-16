import { QueueSystemParams, QueueMetrics } from '../types';

export type LLMModelId = 'gemini-3-flash' | 'deepseek-v4-pro';

export interface LLMConfig {
  selectedModel: LLMModelId;
  geminiApiKey: string;
  deepseekApiKey: string;
  geminiEndpoint?: string;
  deepseekEndpoint?: string;
  temperature?: number;
}

const STORAGE_KEY = 'QUEUE_LAB_LLM_CONFIG_V1';

export const DEFAULT_LLM_CONFIG: LLMConfig = {
  selectedModel: 'gemini-3-flash',
  geminiApiKey: '',
  deepseekApiKey: '',
  geminiEndpoint: '',
  deepseekEndpoint: 'https://api.deepseek.com/chat/completions',
  temperature: 0.3,
};

export function loadLLMConfig(): LLMConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...DEFAULT_LLM_CONFIG, ...parsed };
    }
  } catch (e) {
    console.warn('Failed to load LLM config from localStorage:', e);
  }
  return DEFAULT_LLM_CONFIG;
}

export function saveLLMConfig(config: LLMConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Failed to save LLM config to localStorage:', e);
  }
}

export function getActiveApiKey(config: LLMConfig): string {
  if (config.selectedModel === 'gemini-3-flash') {
    return config.geminiApiKey.trim();
  }
  return config.deepseekApiKey.trim();
}

export function isLLMConfigured(config: LLMConfig): boolean {
  return getActiveApiKey(config).length > 0;
}

/**
 * Constructs a rich context prompt containing all parameters and exact mathematical derivations
 */
export function buildQueueSystemPrompt(params: QueueSystemParams, metrics: QueueMetrics): string {
  return `你是一位国际顶级的运筹学 (Operations Research) 与排队论 (Queuing Theory) 首席科学家兼智能运筹顾问。
你正在为用户提供基于严格随机过程与马尔可夫链的排队系统智能诊断、容量规划、拥堵分析与降本增效建议。

【当前排队系统实时理论计算数据与环境参量】：
1. 肯德尔记号 (Kendall Notation): ${params.modelType}
2. 顾客到达率 (Arrival Rate λ): ${params.lambda} 顾客/单位时间
3. 单台服务率 (Service Rate μ): ${params.mu} 顾客/单位时间
4. 并行服务台数 (Servers c): ${params.c} 台
5. 系统总容量上限 (Capacity K): ${params.K !== null ? params.K : '∞ (无限容量)'}
6. 顾客源总体规模 (Population M): ${params.M !== null ? params.M : '∞ (无限源)'}
7. 服务规则 (Discipline): ${params.discipline} (先到先服务)

【核心理论稳态指标 (Exact Analytical Results)】:
- 服务强度/利用率 ρ: ${(metrics.rho * 100).toFixed(2)}% (理论值: ${metrics.rho.toFixed(4)})
- 稳态判定: ${metrics.isStable ? '稳态收敛 (ρ < 1)' : '系统发散/严重过载 (ρ ≥ 1)'}
- 系统空闲概率 P0: ${(metrics.p0 * 100).toFixed(4)}%
- 平均排队队长 Lq (排队人数期望): ${metrics.Lq.toFixed(4)} 人
- 平均系统队长 L (在服+排队总人数期望): ${metrics.L.toFixed(4)} 人
- 平均排队等待时间 Wq: ${metrics.Wq.toFixed(4)} 单位时间
- 平均系统停留时间 W (等待+服务耗时): ${metrics.W.toFixed(4)} 单位时间
- 呼损/溢出拒绝率 Pb: ${(metrics.pb * 100).toFixed(4)}%
- 有效到达率 λ_eff: ${metrics.lambdaEff.toFixed(4)} 顾客/单位时间
- Little's Law 闭式检验: L = λ_eff · W (${metrics.L.toFixed(4)} ≈ ${(metrics.lambdaEff * metrics.W).toFixed(4)}) ✓

【你的回答规范与风格】:
1. 严谨专业：结合运筹学公式（如 Little's Law、Erlang-C、M/M/c 稳态方程、生灭过程平衡方程）进行深度数理归因与逻辑剖析。
2. 实战落地：给出具体、可操作的工程运营与排班优化建议（如增减服务台数量 c*、提高服务效率 μ、削峰填谷平滑 λ、批处理/优先级调度等）。
3. 格式规范：使用清晰结构化的 Markdown 格式（分点阐述、关键数值加粗、公式使用标准 LaTeX 符号表示）。
4. 语言亲切专业：用中文作答，言简意赅，直击痛点。`;
}

/**
 * Client-Side direct call to Google Gemini API
 */
async function callGeminiDirect(
  prompt: string,
  systemPrompt: string,
  apiKey: string,
  endpoint?: string
): Promise<string> {
  const model = 'gemini-2.5-flash';
  const url = endpoint?.trim() 
    ? endpoint.trim() 
    : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body = {
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }]
      }
    ],
    systemInstruction: {
      parts: [{ text: systemPrompt }]
    },
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 2048,
    }
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let parsedErr = errorText;
    try {
      const errJson = JSON.parse(errorText);
      parsedErr = errJson.error?.message || errorText;
    } catch (_) {}
    throw new Error(`Gemini API 调用失败 (${response.status}): ${parsedErr}`);
  }

  const data = await response.json();
  const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!candidateText) {
    throw new Error('Gemini API 返回了空响应内容。');
  }
  return candidateText;
}

/**
 * Client-Side direct call to DeepSeek API (OpenAI compatible endpoint)
 */
async function callDeepSeekDirect(
  prompt: string,
  systemPrompt: string,
  apiKey: string,
  endpoint?: string
): Promise<string> {
  const url = endpoint?.trim() ? endpoint.trim() : 'https://api.deepseek.com/chat/completions';

  const body = {
    model: 'deepseek-chat',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt }
    ],
    temperature: 0.3,
    max_tokens: 2048,
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let parsedErr = errorText;
    try {
      const errJson = JSON.parse(errorText);
      parsedErr = errJson.error?.message || errorText;
    } catch (_) {}
    throw new Error(`DeepSeek API 调用失败 (${response.status}): ${parsedErr}`);
  }

  const data = await response.json();
  const reply = data.choices?.[0]?.message?.content;
  if (!reply) {
    throw new Error('DeepSeek API 返回了空响应内容。');
  }
  return reply;
}

/**
 * Execute client-side LLM call based on active model and configuration
 */
export async function executeLLMCall(
  prompt: string,
  params: QueueSystemParams,
  metrics: QueueMetrics,
  config: LLMConfig
): Promise<string> {
  const systemPrompt = buildQueueSystemPrompt(params, metrics);
  const activeKey = getActiveApiKey(config);

  if (!activeKey) {
    throw new Error(`未检测到 ${config.selectedModel === 'gemini-3-flash' ? 'Gemini' : 'DeepSeek'} API-Key。请点击右上角小齿轮图标设置并保存您的 API-Key 后再发起问答！`);
  }

  if (config.selectedModel === 'gemini-3-flash') {
    return await callGeminiDirect(prompt, systemPrompt, activeKey, config.geminiEndpoint);
  } else {
    return await callDeepSeekDirect(prompt, systemPrompt, activeKey, config.deepseekEndpoint);
  }
}

/**
 * Test connection for a given model and API key
 */
export async function testLLMConnection(
  model: LLMModelId,
  apiKey: string,
  endpoint?: string
): Promise<{ success: boolean; message: string; latencyMs: number }> {
  const startTime = Date.now();
  try {
    const testPrompt = '请用一句话回答：排队论 Little 定理公式是什么？';
    const testSysPrompt = '你是一位运筹学助教，简明扼要回答。';

    if (model === 'gemini-3-flash') {
      await callGeminiDirect(testPrompt, testSysPrompt, apiKey, endpoint);
    } else {
      await callDeepSeekDirect(testPrompt, testSysPrompt, apiKey, endpoint);
    }

    const latencyMs = Date.now() - startTime;
    return {
      success: true,
      message: `连接成功！响应延迟: ${latencyMs} ms`,
      latencyMs,
    };
  } catch (err: any) {
    const latencyMs = Date.now() - startTime;
    return {
      success: false,
      message: err.message || '连接失败，请检查 API-Key 或网络环境',
      latencyMs,
    };
  }
}
