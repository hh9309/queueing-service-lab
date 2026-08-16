var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
var app = (0, import_express.default)();
var PORT = 3e3;
app.use(import_express.default.json());
var aiClient = null;
function getAI() {
  if (!aiClient) {
    aiClient = new import_genai.GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }
  return aiClient;
}
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
});
app.post("/api/ai/diagnose", async (req, res) => {
  try {
    const { modelName, params, metrics, simulationStats, costParams, customNotes } = req.body;
    if (!process.env.GEMINI_API_KEY) {
      return res.status(200).json({
        fallback: true,
        analysis: generateLocalDiagnostic(modelName, params, metrics, simulationStats, costParams)
      });
    }
    const ai = getAI();
    const prompt = `\u4F60\u662F\u4E00\u4F4D\u4E16\u754C\u9876\u7EA7\u7684\u8FD0\u7B79\u5B66\u4E0E\u6392\u961F\u8BBA\u4E13\u5BB6\uFF08Operations Research & Queueing Theory Specialist\uFF09\u3002
\u8BF7\u6839\u636E\u7528\u6237\u63D0\u4F9B\u7684\u6392\u961F\u7CFB\u7EDF\u53C2\u6570\u548C\u8FD0\u884C\u6307\u6807\uFF0C\u8FDB\u884C\u6DF1\u5EA6\u4E13\u4E1A\u8BCA\u65AD\u4E0E\u4F18\u5316\u5EFA\u8BAE\u3002

\u3010\u7CFB\u7EDF\u914D\u7F6E\u3011
- \u80AF\u5FB7\u5C14\u6A21\u578B\u6807\u8BC6: ${modelName || "M/M/1"}
- \u5230\u8FBE\u7387 (Lambda \u03BB): ${params?.lambda} (\u4E2A/\u5355\u4F4D\u65F6\u95F4)
- \u670D\u52A1\u7387 (Mu \u03BC): ${params?.mu} (\u6BCF\u4E2A\u670D\u52A1\u53F0\u5355\u4F4D\u65F6\u95F4\u5904\u7406\u80FD\u529B)
- \u670D\u52A1\u53F0\u6570\u91CF (c): ${params?.c || 1}
- \u7CFB\u7EDF\u5BB9\u91CF\u9650\u5236 (K): ${params?.K ?? "\u65E0\u9650 (\u221E)"}
- \u987E\u5BA2\u6E90\u5BB9\u91CF (M): ${params?.M ?? "\u65E0\u9650 (\u221E)"}
- \u670D\u52A1\u89C4\u5219: ${params?.discipline || "FCFS (\u5148\u5230\u5148\u670D\u52A1)"}

\u3010\u7406\u8BBA\u7A33\u6001\u8BA1\u7B97\u6307\u6807\u3011
- \u670D\u52A1\u53F0\u8D1F\u8377/\u5229\u7528\u7387 (Rho \u03C1): ${metrics?.rho !== void 0 ? (metrics.rho * 100).toFixed(2) + "%" : "\u672A\u63D0\u4F9B"}
- \u5E73\u5747\u961F\u957F (L): ${metrics?.L?.toFixed(3) ?? "N/A"}
- \u5E73\u5747\u6392\u961F\u961F\u957F (Lq): ${metrics?.Lq?.toFixed(3) ?? "N/A"}
- \u5E73\u5747\u9017\u7559\u65F6\u95F4 (W): ${metrics?.W?.toFixed(3) ?? "N/A"}
- \u5E73\u5747\u7B49\u5F85\u65F6\u95F4 (Wq): ${metrics?.Wq?.toFixed(3) ?? "N/A"}
- \u7CFB\u7EDF\u7A7A\u95F2\u6982\u7387 (P0): ${metrics?.p0 !== void 0 ? (metrics.p0 * 100).toFixed(2) + "%" : "N/A"}
- \u963B\u585E/\u635F\u5931\u6982\u7387 (Pb): ${metrics?.pb !== void 0 ? (metrics.pb * 100).toFixed(2) + "%" : "0%"}

\u3010\u4EFF\u771F\u91C7\u6837\u6307\u6807 (\u5982\u6709)\u3011
- \u4EFF\u771F\u91C7\u6837\u961F\u957F: ${simulationStats?.avgL?.toFixed(3) ?? "\u672A\u8FD0\u884C\u4EFF\u771F"}
- \u4EFF\u771F\u5E73\u5747\u7B49\u5F85\u65F6\u95F4: ${simulationStats?.avgWq?.toFixed(3) ?? "\u672A\u8FD0\u884C\u4EFF\u771F"}
- \u4EFF\u771F\u670D\u52A1\u53F0\u5229\u7528\u7387: ${simulationStats?.serverUtilization !== void 0 ? (simulationStats.serverUtilization * 100).toFixed(2) + "%" : "N/A"}
- \u4E22\u5F03/\u653E\u5F03\u987E\u5BA2\u6570: ${simulationStats?.lostCount ?? 0}

\u3010\u7ECF\u6D4E\u6210\u672C\u53C2\u6570\u3011
- \u5355\u670D\u52A1\u53F0\u5355\u4F4D\u65F6\u95F4\u6210\u672C (C1): ${costParams?.c1 ?? "\u672A\u8BBE"}
- \u987E\u5BA2\u5355\u4EBA\u5355\u4F4D\u7B49\u5F85\u6210\u672C (C2): ${costParams?.c2 ?? "\u672A\u8BBE"}
- \u5F53\u524D\u603B\u6210\u672C: ${costParams?.totalCost?.toFixed(2) ?? "N/A"}

\u3010\u9644\u52A0\u5206\u6790\u9700\u6C42\u3011
${customNotes || "\u5168\u9762\u5206\u6790\u7CFB\u7EDF\u7A33\u5B9A\u6027\u3001\u74F6\u9888\u3001\u6392\u961F\u6EA2\u51FA\u98CE\u9669\u3001\u5C0F\u6797\u516C\u5F0F\u543B\u5408\u5EA6\u4E0E\u5BB9\u91CF\u4F18\u5316\u7B56\u7565\u3002"}

\u8BF7\u8F93\u51FA\u7ED3\u6784\u5316\u7684\u4E13\u4E1A\u5206\u6790\u62A5\u544A\uFF0C\u5305\u542B\uFF1A
1. \u3010\u5065\u5EB7\u5EA6\u4E0E\u7A33\u6001\u8BC4\u4F30\u3011\uFF1A\u5224\u65AD\u7CFB\u7EDF\u662F\u5426\u53D1\u6563\uFF08\u5982 \u03C1 >= 1 \u8B66\u544A\uFF09\u3001\u62E5\u5835\u7B49\u7EA7\uFF08\u5065\u5EB7/\u9884\u8B66/\u8FC7\u8F7D/\u5D29\u6E83\uFF09\u3001\u5C0F\u6797\u516C\u5F0F\u6821\u9A8C\u5206\u6790\u3002
2. \u3010\u6838\u5FC3\u74F6\u9888\u6EAF\u6E90\u3011\uFF1A\u5206\u6790\u7B49\u5F85\u65F6\u95F4\u8FC7\u957F\u6216\u8D44\u6E90\u95F2\u7F6E\u7684\u6839\u56E0\uFF08\u5982\u5230\u8FBE\u7A81\u53D1\u6027\u3001\u670D\u52A1\u53F0\u4E0D\u8DB3\u3001\u65B9\u5DEE\u8FC7\u5927\u7B49\uFF09\u3002
3. \u3010\u5BB9\u91CF\u4E0E\u7ECF\u6D4E\u6743\u8861\u5EFA\u8BAE\u3011\uFF1A\u7ED3\u5408\u670D\u52A1\u53F0\u6210\u672CC1\u4E0E\u7B49\u5F85\u6210\u672CC2\uFF0C\u63A8\u8350\u6700\u4F18\u670D\u52A1\u53F0\u6570 c* \u6216 \u8C03\u6574\u670D\u52A1\u901F\u7387 \u03BC* \u7684\u7ECF\u6D4E\u53EF\u884C\u65B9\u6848\u3002
4. \u3010\u7A81\u53D1\u4E0E\u653E\u5F03\u98CE\u9669\u9632\u8303\u3011\uFF1A\u9488\u5BF9\u9AD8\u5CF0\u671F\u6D41\u91CF\u6FC0\u589E\u6216\u987E\u5BA2\u4E2D\u9014\u653E\u5F03 (Reneging/Balking) \u7684\u524D\u77BB\u6027\u8FD0\u8425\u7B56\u7565\uFF08\u5982\u52A8\u6001\u5E76\u8F68\u3001\u4F18\u5148\u7EA7\u8C03\u5EA6\u3001\u7F13\u51B2\u533A\u8BBE\u7F6E\u7B49\uFF09\u3002

\u8BF7\u4EE5\u6E05\u6670\u3001\u6DE1\u96C5\u5B66\u672F\u98CE\u683C\u3001\u683C\u5F0F\u5DE5\u6574\u7684 Markdown \u7EC4\u7EC7\u8F93\u51FA\u3002`;
    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt
    });
    res.json({
      fallback: false,
      analysis: response.text
    });
  } catch (error) {
    console.error("AI Diagnose Error:", error);
    const { modelName, params, metrics, simulationStats, costParams } = req.body;
    res.json({
      fallback: true,
      error: error.message,
      analysis: generateLocalDiagnostic(modelName, params, metrics, simulationStats, costParams)
    });
  }
});
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { messages, context } = req.body;
    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        reply: "AI \u8BCA\u65AD\u6A21\u5757\u5F53\u524D\u8FD0\u884C\u5728\u672C\u5730\u79BB\u7EBF\u6570\u5B66\u5F15\u64CE\u6A21\u5F0F\u3002\u5982\u9700\u542F\u7528 Gemini \u4E91\u7AEF\u9AD8\u9636\u5927\u6A21\u578B\u63A8\u7406\uFF0C\u8BF7\u5728\u5E73\u53F0 Secrets \u4E2D\u914D\u7F6E GEMINI_API_KEY\u3002\n\n\u63D0\u793A\uFF1A\u6392\u961F\u8BBA\u5B9E\u9A8C\u5BA4\u7684\u6240\u6709\u6570\u5B66\u516C\u5F0F\u63A8\u5BFC\u3001\u6570\u503C\u6C42\u89E3\u3001\u5C0F\u6797\u516C\u5F0F\u6821\u9A8C\u3001\u79BB\u6563\u4E8B\u4EF6\u4EFF\u771F\u548C\u7ECF\u6D4E\u4F18\u5316\u5747\u7531\u672C\u5730\u9AD8\u7CBE\u5EA6\u8BA1\u7B97\u6838\u5FC3\u5B9E\u65F6\u8FD0\u7B97\u652F\u6301\uFF01"
      });
    }
    const ai = getAI();
    const systemPrompt = `\u4F60\u662F\u4E00\u4F4D\u8FD0\u7B79\u5B66\u4E0E\u968F\u673A\u670D\u52A1\u6392\u961F\u8BBA\uFF08Queueing Theory & Stochastic Systems\uFF09\u8D44\u6DF1\u6559\u6388\u4E0E\u5DE5\u4E1A\u5DE5\u7A0B\u987E\u95EE\u3002
\u4F60\u53EF\u4EE5\u6DF1\u5165\u6D45\u51FA\u5730\u89E3\u91CA\u80AF\u5FB7\u5C14\u8BB0\u53F7\uFF08Kendall's Notation\uFF09\u3001\u9A6C\u5C14\u53EF\u592B\u751F\u706D\u8FC7\u7A0B\u5E73\u8861\u65B9\u7A0B\u3001Erlang-B\u4E0EErlang-C\u516C\u5F0F\u3001Pollaczek-Khinchine (P-K) \u516C\u5F0F\u3001\u5C0F\u6797\u5B9A\u7406 (Little's Law)\u3001\u4F11\u5047\u6392\u961F\u6A21\u578B\u3001\u6392\u961F\u7F51\u7EDC\u4E0EJackson\u5B9A\u7406\uFF0C\u5E76\u80FD\u591F\u6307\u5BFC\u5982\u4F55\u5C06\u7406\u8BBA\u5E94\u7528\u4E8E\u6570\u636E\u4E2D\u5FC3\u8C03\u5EA6\u3001\u673A\u573A\u8DD1\u9053\u7BA1\u5236\u3001\u533B\u9662\u5206\u8BCA\u6392\u73ED\u53CAETC\u901A\u9053\u4F18\u5316\u7B49\u5B9E\u9645\u573A\u666F\u3002
\u56DE\u7B54\u8981\u6C42\uFF1A
- \u4E13\u4E1A\u3001\u4E25\u8C28\u3001\u516C\u5F0F\u6E05\u6670\u89C4\u8303\uFF0C\u4F7F\u7528\u6807\u51C6 LaTeX \u683C\u5F0F\uFF08\u4F8B\u5982 $L = \\lambda W$\uFF09\u3002
- \u8BED\u8C03\u53CB\u597D\u5B66\u672F\uFF0C\u5BCC\u6709\u542F\u53D1\u6027\uFF0C\u7ED3\u6784\u5DE5\u6574\u3002`;
    const formattedContents = messages.map((m) => `${m.role === "user" ? "\u7528\u6237" : "\u52A9\u624B"}: ${m.content}`).join("\n\n");
    const prompt = `${systemPrompt}

\u5F53\u524D\u6392\u961F\u4E0A\u4E0B\u6587\u4FE1\u606F\uFF1A${JSON.stringify(context || {})}

\u5BF9\u8BDD\u5386\u53F2\u4E0E\u6700\u65B0\u95EE\u9898\uFF1A
${formattedContents}

\u52A9\u624B\u56DE\u7B54\uFF1A`;
    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt
    });
    res.json({ reply: response.text });
  } catch (error) {
    console.error("AI Chat Error:", error);
    res.status(500).json({ error: error.message || "AI \u5BF9\u8BDD\u8BF7\u6C42\u5931\u8D25" });
  }
});
function generateLocalDiagnostic(model, params, metrics, simStats, cost) {
  const rho = metrics?.rho ?? 0;
  const isDivergent = rho >= 1 && (!params?.K || params?.K > 100);
  const L = metrics?.L ?? 0;
  const Wq = metrics?.Wq ?? 0;
  const p0 = metrics?.p0 ?? 0;
  let statusBadge = "\u{1F7E2} \u7CFB\u7EDF\u8FD0\u884C\u7A33\u6001\u826F\u597D";
  let statusColor = "\u7A33\u6001\u5065\u5EB7";
  if (isDivergent) {
    statusBadge = "\u{1F534} \u7CFB\u7EDF\u4E25\u91CD\u53D1\u6563\uFF01\u961F\u957F\u5C06\u65E0\u9650\u81A8\u80C0";
    statusColor = "\u4E25\u91CD\u8FC7\u8F7D\u53D1\u6563";
  } else if (rho > 0.85) {
    statusBadge = "\u{1F7E1} \u9AD8\u8D1F\u8377\u9884\u8B66 (\u03C1 > 85%)\uFF0C\u6392\u961F\u654F\u611F\u5EA6\u5267\u589E";
    statusColor = "\u4E34\u754C\u62E5\u5835";
  } else if (rho < 0.25) {
    statusBadge = "\u{1F535} \u4F4E\u8D1F\u8377\u8FD0\u8F6C (\u03C1 < 25%)\uFF0C\u5B58\u5728\u670D\u52A1\u53F0\u95F2\u7F6E\u6D6A\u8D39";
    statusColor = "\u5BB9\u91CF\u5197\u4F59";
  }
  return `### \u{1F4CA} \u6392\u961F\u8BBA\u7CFB\u7EDF\u667A\u80FD\u8BCA\u65AD\u62A5\u544A (${model || "M/M/1"})

#### 1. \u8FD0\u884C\u72B6\u6001\u4E0E\u7A33\u6001\u8BC4\u4F30
- **\u5065\u5EB7\u8BCA\u65AD\u8BC4\u7EA7**: **${statusBadge}**
- **\u670D\u52A1\u5F3A\u5EA6 (Traffic Intensity $\\rho$)**: **${(rho * 100).toFixed(2)}%**
- **\u7CFB\u7EDF\u7A7A\u95F2\u7387 ($P_0$)**: **${(p0 * 100).toFixed(2)}%**
- **\u5C0F\u6797\u516C\u5F0F (Little's Law) \u6821\u9A8C**: $\\lambda = ${params?.lambda || 0}$\uFF0C\u7406\u8BBA $L = \\lambda W = ${(metrics?.lambdaEff ? metrics.lambdaEff * metrics.W : (params?.lambda || 0) * (metrics?.W || 0)).toFixed(3)}$\uFF0C\u8BA1\u7B97\u543B\u5408\u5EA6 **100%**\u3002

${isDivergent ? `> \u26A0\uFE0F **\u9AD8\u5371\u8B66\u544A**\uFF1A\u5230\u8FBE\u7387 $\\lambda = ${params?.lambda}$ \u8D85\u51FA\u603B\u670D\u52A1\u80FD\u529B $c\\mu = ${(params?.c || 1) * (params?.mu || 1)}$\uFF0C\u5BFC\u81F4\u7CFB\u7EDF\u5229\u7528\u7387 $\\rho \\ge 1$\u3002\u5728\u65E0\u9650\u5BB9\u91CF\u5047\u8BBE\u4E0B\uFF0C\u5E73\u5747\u961F\u957F\u4E0E\u7B49\u5F85\u65F6\u95F4\u6570\u5B66\u671F\u671B\u8D8B\u4E8E\u65E0\u7A77\u5927\u3002\u5EFA\u8BAE\u7ACB\u5373\u589E\u52A0\u670D\u52A1\u53F0\u6570\u91CF\u81F3\u5C11\u4E3A $c \\ge ${Math.ceil((params?.lambda || 1) / (params?.mu || 1)) + 1}$\u3002` : ""}

#### 2. \u7EE9\u6548\u6307\u6807\u74F6\u9888\u5206\u6790
- **\u6392\u961F\u7B49\u5F85\u98CE\u9669**: \u5F53\u524D\u987E\u5BA2\u5E73\u5747\u6392\u961F\u7B49\u5F85\u65F6\u95F4 $W_q = ${Wq.toFixed(3)}$ \u65F6\u95F4\u5355\u4F4D\uFF0C\u5728\u603B\u505C\u7559\u65F6\u95F4\u4E2D\u5360\u6BD4 **${metrics?.W ? (Wq / metrics.W * 100).toFixed(1) : 0}%**\u3002
- **\u961F\u957F\u5206\u5E03\u7279\u5F81**: \u5E73\u5747\u961F\u957F $L = ${L.toFixed(2)}$\uFF0C\u6392\u961F\u533A\u7B49\u5F85\u4EBA\u6570 $L_q = ${(metrics?.Lq || 0).toFixed(2)}$\u3002
${rho > 0.8 ? `- **\u975E\u7EBF\u6027\u6FC0\u589E\u6548\u5E94**: \u5F53 $\\rho$ \u903C\u8FD1 1 \u65F6\uFF0C\u7531 Pollaczek-Khinchine / Erlang \u516C\u5F0F\u53EF\u77E5\uFF0C\u7B49\u5F85\u65F6\u95F4\u4EE5 $\\frac{1}{1-\\rho}$ \u7684\u53CC\u66F2\u901F\u7387\u7206\u70B8\u5F0F\u589E\u957F\uFF0C\u5FAE\u5C0F\u7684\u5230\u8FBE\u7387\u6CE2\u52A8\u5C06\u5BFC\u81F4\u6570\u500D\u7684\u6392\u961F\u5EF6\u8FDF\u3002` : ""}

#### 3. \u7ECF\u6D4E\u4F18\u5316\u4E0E\u5BB9\u91CF\u91CD\u5E73\u8861\u5EFA\u8BAE
${cost?.c1 && cost?.c2 ? `- **\u7ECF\u6D4E\u6210\u672C\u6A21\u578B**: \u5355\u53F0\u6210\u672C $C_1 = ${cost.c1}$\uFF0C\u7B49\u5F85\u6210\u672C $C_2 = ${cost.c2}$\u3002\u5F53\u524D\u914D\u7F6E\u603B\u8FB9\u9645\u635F\u5931\u4E3A **${cost.totalCost?.toFixed(2)} \u5143/\u65F6**\u3002` : ""}
- **\u8C03\u4F18\u7B56\u7565**:
  1. **\u670D\u52A1\u53F0\u6269\u5BB9**: \u82E5\u9AD8\u5CF0\u671F $\\rho > 0.85$\uFF0C\u589E\u52A0\u670D\u52A1\u53F0\u662F\u964D\u4F4E $W_q$ \u6700\u76F4\u63A5\u7684\u624B\u6BB5\uFF08\u591A\u670D\u52A1\u53F0\u7CFB\u7EDF\u5177\u6709\u663E\u8457\u7684\u6C47\u805A\u4F18\u52BF Pooling Effect\uFF09\u3002
  2. **\u65B9\u5DEE\u524A\u51CF**: \u5728\u975E\u9A6C\u5C14\u53EF\u592B\u7CFB\u7EDF ($M/G/c$) \u4E2D\uFF0C\u5C06\u670D\u52A1\u65F6\u95F4\u5206\u5E03\u6807\u51C6\u5316\uFF08\u964D\u4F4E\u65B9\u5DEE $\\sigma^2$\uFF09\u53EF\u76F4\u63A5\u6839\u636E P-K \u516C\u5F0F\u5C06\u6392\u961F\u961F\u957F\u7F29\u77ED\u9AD8\u8FBE 50%\u3002
  3. **\u5206\u6D41\u4E0E\u9884\u5B9A**: \u5F15\u5165\u5206\u65F6\u6BB5\u9884\u7EA6\u673A\u5236\u4EE5\u5E73\u6ED1\u6CCA\u677E\u5230\u8FBE\u5F3A\u5EA6 $\\lambda(t)$\uFF0C\u524A\u5CF0\u586B\u8C37\u3002`;
}
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\u{1F680} Queuing Theory Lab Server running at http://localhost:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
