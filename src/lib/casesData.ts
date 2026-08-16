import { RealWorldCase } from '../types';

export const REAL_WORLD_CASES: RealWorldCase[] = [
  {
    id: 'case-bank-hospital',
    title: '三甲医院门诊与银行多窗口服务排队',
    category: '金融与医疗',
    kendallModel: 'M/M/c',
    description: '分析高峰期患者挂号缴费/储户办理业务排队时间过长问题，平衡窗口开放成本与等待抱怨率。',
    story: '某综合性三甲医院门诊大厅在早高峰 8:30-10:30 期间，平均每分钟到达 18 名患者 (λ = 18 人/分)。目前开放 4 个挂号/缴费混合服务窗口，单窗口平均每分钟可处理 5 名患者 (μ = 5 人/分/窗口)。',
    problemStatement: '当前系统利用率 ρ = 18 / (4 × 5) = 90%，排队队伍严重滞留大厅，患者平均等待时间长达 4.3 分钟以上，医患纠纷频发。需通过排队论模型计算增开 1~2 个窗口对平均等待时间的杠杆削减效应，并寻找经济最优窗口配置。',
    defaultParams: {
      modelType: 'M/M/c',
      lambda: 18,
      mu: 5,
      c: 4,
      K: null,
      M: null,
      discipline: 'FCFS',
    },
    costParams: {
      c1: 120, // 每窗口每小时运营与人员成本
      c2: 80, // 每位患者每小时等待满意度损失折现
      c3: 0,
      minC: 4,
      maxC: 8,
    },
    targetKpi: {
      metricName: '平均排队等待时间 Wq',
      targetValue: '≤ 0.8 分钟',
      benchmarkNote: '行业优质服务标杆要求患者等待时间少于 1 分钟。',
    },
    recommendations: [
      '将服务窗口从 4 个增至 5 个（利用率从 90% 降至 72%），平均排队时间 Wq 从 4.37 分钟暴跌至 0.44 分钟，降幅达 89.9%！',
      '推行「自助缴费终端」分流非现金患者，有效降低柜台到达率 λ 约 35%。',
      '实行「一单多办」与预填单服务，将单次业务平均服务时长由 12 秒压缩至 9 秒（提升 μ 至 6.67）。'
    ],
    tags: ['多服务台汇聚效应', '爱尔朗C公式', '公共卫生服务']
  },
  {
    id: 'case-datacenter',
    title: '数据中心微服务 API 请求限流与排队',
    category: '云计算与IT',
    kendallModel: 'M/M/c/K',
    description: '高并发电商大促与网关 API 调度，配置缓冲队列深度 K 避免内存爆表并保障 P99 低延迟 SLA。',
    story: '微服务网关集群每秒接收约 1200 个 HTTPS 请求 (λ = 1200 req/s)。后端部署 4 个 Pod 实例 (c = 4)，单 Pod 平均处理能力为 350 req/s (μ = 350 req/s)。网关配置了大小为 K = 20 的有限内存请求等待队列。',
    problemStatement: '当突发流量到达导致队列占满 (n = K) 时，系统将触发丢包拒绝 (HTTP 429 Too Many Requests)。业务要求 API 丢包率 Pb ≤ 0.5%，且平均响应延迟 W ≤ 8ms。需测算在当前参数下的丢包率及 Pod 水平扩容阈值。',
    defaultParams: {
      modelType: 'M/M/c/K',
      lambda: 1200,
      mu: 350,
      c: 4,
      K: 20,
      M: null,
      discipline: 'FCFS',
    },
    costParams: {
      c1: 300, // 每个 Pod 实例算力消耗成本
      c2: 50, // 延迟 SLA 违约惩罚
      c3: 500, // 每次请求丢弃导致的直接交易损失
      minC: 3,
      maxC: 8,
    },
    targetKpi: {
      metricName: '请求丢包阻断率 Pb',
      targetValue: '≤ 0.1%',
      benchmarkNote: '金融级高可用 SLA 规定请求成功率需高于 99.9%。',
    },
    recommendations: [
      '扩容 Pod 实例至 c = 5 时，总处理容量提升至 1750 req/s (ρ = 68.6%)，阻塞丢包率从 3.8% 锐减至接近 0.002%。',
      '设置自适应队列深度 (Adaptive K)：高负载时动态缩短队列深度以触发熔断降级，防止排队过深导致上游客户端超时重试风暴。',
      '采用优先级队列 (Priority Queue)：核心结算交易流量优先入队并抢占处理。'
    ],
    tags: ['有限容量阻塞', '微服务网关', 'SLA保障', '云原生弹性伸缩']
  },
  {
    id: 'case-airport-runway',
    title: '枢纽机场单跑道起降间隔与航班延误',
    category: '交通与物流',
    kendallModel: 'M/D/1',
    description: '民航航班进近着陆与起飞防撞安全间隔，确定型时间分布对排队等待的方差削减效益。',
    story: '某繁忙单跑道机场在高峰期平均每小时接收 28 架航班进近申请 (λ = 28 架/小时)。民航安全规章要求相邻航班起降必须严格保持安全雷达尾流间隔，跑道占用与滑出时间几乎恒定为 1.8 分钟 (μ = 33.33 架/小时，服务方差 σ² ≈ 0，即 M/D/1 模型)。',
    problemStatement: '跑道负荷强度已达 ρ = 28 / 33.33 = 0.84。若将服务时间视为普通指数分布 (M/M/1)，预计空中盘旋平均等待时长为 9.45 分钟；而实际在精密仪表着陆系统 (ILS) 控制下为确定型服务 (M/D/1)，理论排队队长恰好减半。',
    defaultParams: {
      modelType: 'M/D/1',
      lambda: 28,
      mu: 33.33,
      c: 1,
      K: null,
      M: null,
      discipline: 'FCFS',
      serviceVariance: 0,
    },
    costParams: {
      c1: 5000, // 跑道及塔台管制每小时运维固定开销
      c2: 2500, // 飞机空中盘旋燃油消耗与旅客延误每小时折损
      c3: 0,
      minC: 1,
      maxC: 3,
    },
    targetKpi: {
      metricName: '空中盘旋等待时间 Wq',
      targetValue: '≤ 5.0 分钟',
      benchmarkNote: '超出 5 分钟将导致备降率增加与燃油超耗。',
    },
    recommendations: [
      '由于确定型服务时间 (M/D/1)，由 Pollaczek-Khinchine 公式可知，平均等待时间 Wq = 4.73 分钟，恰为同参数 M/M/1 (9.45 分钟) 的整整 50%！',
      '引入尾流重新分类系统 (RECAT) 优化前机重型与后机中型组合，使单机服务时间微降至 1.6 分钟 (μ=37.5)，盘旋等待降至 1.87 分钟。',
      '规划平行双跑道 (c = 2) 隔离运行模式，彻底解除空中拥堵瓶颈。'
    ],
    tags: ['P-K公式', '确定型服务M/D/1', '航空管制', '方差削减效益']
  },
  {
    id: 'case-call-center',
    title: '客户服务呼叫中心座席配比与放弃率',
    category: '客服呼叫中心',
    kendallModel: 'M/M/c',
    description: '电销与售后客服呼叫中心坐席规模动态规划，满足「20秒内接通率80%」黄金行业准则。',
    story: '某跨国电商客服热线在促销期间平均每小时接到 360 通电话 (λ = 360 呼/小时 = 6 呼/分)。单通电话平均解答耗时 3 分钟 (μ = 0.333 呼/分/人 = 20 呼/小时/人)。',
    problemStatement: '呼叫中心目前排班配备了 20 名人工坐席 (c = 20)。系统总到达负荷 r = 360 / 20 = 18 Erlangs，利用率 ρ = 18 / 20 = 90%。顾客在 IVR 等待音中极易发生中途挂断 (Reneging)，导致客户流失。需计算满足行业「80/20」接听率所需的最少座席数。',
    defaultParams: {
      modelType: 'M/M/c',
      lambda: 360,
      mu: 20,
      c: 20,
      K: null,
      M: null,
      discipline: 'FCFS',
    },
    costParams: {
      c1: 60, // 单个客服坐席小时综合薪酬
      c2: 120, // 电话等待挂机造成的商机流失价值
      c3: 0,
      minC: 18,
      maxC: 26,
    },
    targetKpi: {
      metricName: '20秒内应答服务水平 (SL)',
      targetValue: '≥ 80.0%',
      benchmarkNote: '全球呼叫中心 COPC 黄金标准 (80% 呼叫在 20 秒内人工应答)。',
    },
    recommendations: [
      '当前 c = 20 时，排队等待概率高达 68.2%，平均等待时间 Wq = 2.05 分钟 (123秒)，严重不达标。',
      '增配 3 名坐席至 c = 23 时，平均等待时间 Wq 急剧缩短至 14.2 秒，20 秒内接通率突破 84.5%，达到国际服务基准。',
      '上线 AI 智能语音机器人 (IVR Bot) 拦截常见标准咨询 (如物流查询、密码重置)，直接削减 30% 人工呼入量。'
    ],
    tags: ['爱尔朗C排班', '服务水平SL', '挂断放弃率', '呼叫中心优化']
  },
  {
    id: 'case-factory-maintenance',
    title: '智能制造车间设备故障与维修工班组配置',
    category: '智能制造',
    kendallModel: 'M/M/c/inf/M',
    description: '有限源闭环排队模型：M 台自动化机床随机故障与 c 名维修工的最优班组配置，平衡停机损失。',
    story: '某精密加工车间拥有 M = 24 台高价值五轴数控机床。每台正常运转的机床平均每 40 小时发生一次随机刀具磨损或电气故障 (单机故障率 λ = 1/40 = 0.025 次/小时)。机修班组单个熟练维修工平均需要 4 小时排除单台故障并复机 (单人维修率 μ = 1/4 = 0.25 次/小时)。',
    problemStatement: '当前车间仅安排了 c = 2 名专职维修工。由于故障同时发生时其余机床需排队等待维修工，造成昂贵机床大面积停摆闲置。机床每小时停机造成 800 元产值损失，而维修工每小时人工成本为 150 元。需求解经济总损失最低的最优机修工人数 c*。',
    defaultParams: {
      modelType: 'M/M/c/inf/M',
      lambda: 0.025,
      mu: 0.25,
      c: 2,
      K: null,
      M: 24,
      discipline: 'FCFS',
    },
    costParams: {
      c1: 150, // 维修工单人每小时综合薪酬
      c2: 800, // 单台机床每小时停工停产折现损失
      c3: 0,
      minC: 1,
      maxC: 6,
    },
    targetKpi: {
      metricName: '机床设备综合开动率 (OEE)',
      targetValue: '≥ 92.0%',
      benchmarkNote: '精益生产要求设备停机维修与等待占比低于 8%。',
    },
    recommendations: [
      '当前 c = 2 时，平均故障停机机床数 L = 3.65 台，排队等待维修 Lq = 1.68 台，车间总边际损失高达 3220 元/小时。',
      '增聘维修工至 c = 3 人时，平均停机台数 L 降至 2.45 台 (Lq 仅 0.24 台)，总成本降至 2410 元/小时，达到全局最优平衡点 c* = 3！',
      '推行「全员生产维修 (TPM)」与日常点检，将设备平均无故障时间 (MTBF) 延长 20%，进一步释放产能。'
    ],
    tags: ['有限顾客源', '机器修配模型', '停机损失最小化', 'TPM精益制造']
  },
  {
    id: 'case-highway-toll',
    title: '高速公路收费站 ETC 与人工通道配比优化',
    category: '高速公路通行',
    kendallModel: 'M/M/c',
    description: '节假日出城高峰收费广场通行能力建模，优化 ETC 快速通道与人工 MTC 通道数量分配。',
    story: '某省际高速主线收费站节假日返程高峰期，车辆到达速率为 λ = 3200 辆/小时。车辆分为 ETC (电子不停车，平均耗时 2.5 秒，μ_etc = 1440 辆/小时/通道) 与 MTC (人工扫码/现金发卡，平均耗时 15 秒，μ_mtc = 240 辆/小时/通道)。',
    problemStatement: '当前收费广场共有 14 条车道。如何动态调配 ETC 专用道与人工混合道比例，避免人工道大排长龙甚至倒灌主线，同时防止 ETC 通道过度闲置？',
    defaultParams: {
      modelType: 'M/M/c',
      lambda: 3200,
      mu: 600, // 综合加权平均服务率
      c: 7,
      K: null,
      M: null,
      discipline: 'FCFS',
    },
    costParams: {
      c1: 200, // 车道设备运营开销
      c2: 100, // 车辆滞留油耗与时间沉没价值
      c3: 0,
      minC: 6,
      maxC: 12,
    },
    targetKpi: {
      metricName: '高峰期平均过站排队长度 Lq',
      targetValue: '≤ 3.0 辆/车道',
      benchmarkNote: '交管防拥堵防倒灌安全红线指标。',
    },
    recommendations: [
      '将传统人工车道改为「ETC/MTC 混合自适应车道」，非高峰自动切换，大幅提升高峰吞吐弹性。',
      'ETC 通道通行能力为人工通道的 6 倍，加大 ETC 普及率可使总需求车道数从 14 条直接缩减至 4 条即可满足相同车流。',
      '增设复式收费与便携式手持收费机，在节假日拥堵节点将人工服务时间由 15 秒压缩至 7 秒。'
    ],
    tags: ['多通道排队', '智能交通ITS', '潮汐车道调度', '拥堵削峰']
  }
];
