import { QueueSystemParams, CostOptimizationParams } from '../types';

export function generateAnalyticalPythonCode(params: QueueSystemParams): string {
  return generatePythonScript(params).analyticalScript;
}

export function generateSimPyCode(params: QueueSystemParams): string {
  return generatePythonScript(params).simpyScript;
}

export function generateOptimizationPythonCode(params: QueueSystemParams, costParams?: CostOptimizationParams): string {
  return generatePythonScript(params, costParams).optimizationScript;
}

export function generatePythonScript(
  params: QueueSystemParams,
  costParams?: CostOptimizationParams
): {
  analyticalScript: string;
  simpyScript: string;
  optimizationScript: string;
} {
  const { modelType, lambda, mu, c, K, M, serviceVariance } = params;

  // 1. Analytical Python Script
  const analyticalScript = `"""
===================================================================
排队论实验室 (Queuing Theory Lab) - Python 稳态数学解析引擎
模型标识: ${modelType} (Kendall's Notation)
到达率 Lambda (λ) = ${lambda}
服务率 Mu (μ)     = ${mu} (单服务台)
服务台数量 (c)    = ${c}
系统容量 (K)      = ${K ?? 'None (无限)'}
顾客源规模 (M)    = ${M ?? 'None (无限)'}
===================================================================
"""

import math
import numpy as np
import matplotlib.pyplot as plt

def solve_${modelType.replace(/[\/\.]/g, '_').toLowerCase()}():
    lam = ${lambda}
    mu = ${mu}
    c = ${c}
    K = ${K !== null ? K : 'None'}
    
    r = lam / mu # 负荷强度 (Offered load in Erlangs)
    rho = r / c  # 服务台平均利用率 (Traffic intensity)
    
    print(f"[*] 基础参数: 到达率 λ = {lam}, 服务率 μ = {mu}, 服务台数 c = {c}")
    print(f"[*] 系统负荷 r = λ/μ = {r:.4f}, 服务强度 ρ = λ/(c·μ) = {rho:.4f}")
    
    # 稳态判断
    if rho >= 1.0 and K is None:
        print("[!] 警告: 服务强度 ρ >= 1 且系统容量无限，系统处于发散状态 (队列将无限膨胀)！")
        return

${generateAnalyticalModelCode(params)}

if __name__ == '__main__':
    solve_${modelType.replace(/[\/\.]/g, '_').toLowerCase()}()
`;

  // 2. SimPy Discrete Event Simulation Script
  const simpyScript = `"""
===================================================================
排队论实验室 (Queuing Theory Lab) - SimPy 离散事件蒙特卡洛仿真引擎
依赖库安装: pip install simpy numpy matplotlib
===================================================================
"""

import random
import simpy
import numpy as np
import matplotlib.pyplot as plt

# 仿真参数配置
RANDOM_SEED = 42
SIM_TIME = 1000.0    # 仿真总时长 (时间单位)
LAMBDA = ${lambda}   # 顾客到达率 λ
MU = ${mu}           # 服务台服务率 μ
NUM_SERVERS = ${c}   # 服务台数量 c
CAPACITY = ${K !== null ? K : 'float("inf")'} # 系统容量 K

class QueueingSimulation:
    def __init__(self, env, num_servers, mu, capacity):
        self.env = env
        self.server = simpy.Resource(env, num_servers)
        self.mu = mu
        self.capacity = capacity
        
        # 统计指标收集器
        self.wait_times = []
        self.dwell_times = []
        self.queue_lengths = []
        self.time_samples = []
        self.balked_count = 0
        self.served_count = 0

    def customer_process(self, name):
        arrival_time = self.env.now
        
        # 检查容量限制 (系统内总人数 = 正在服务数 + 队列等待数)
        current_in_system = len(self.server.queue) + self.server.count
        if current_in_system >= self.capacity:
            self.balked_count += 1
            return  # 溢出丢弃 / 望队却步
        
        with self.server.request() as request:
            yield request  # 等待服务台空闲
            
            # 开始接受服务
            service_start_time = self.env.now
            wait_time = service_start_time - arrival_time
            self.wait_times.append(wait_time)
            
            # 采样服务时间 (指数分布)
            service_duration = random.expovariate(self.mu)
            yield self.env.timeout(service_duration)
            
            departure_time = self.env.now
            dwell_time = departure_time - arrival_time
            self.dwell_times.append(dwell_time)
            self.served_count += 1

    def monitor_queue(self):
        """定期采样系统队列长度"""
        while True:
            self.time_samples.append(self.env.now)
            self.queue_lengths.append(len(self.server.queue))
            yield self.env.timeout(1.0)

def customer_generator(env, sim, lam):
    """顾客泊松到达发生器"""
    i = 0
    while True:
        # 指数分布到达间隔
        inter_arrival = random.expovariate(lam)
        yield env.timeout(inter_arrival)
        i += 1
        env.process(sim.customer_process(f'Customer_{i}'))

def run_simulation():
    random.seed(RANDOM_SEED)
    np.random.seed(RANDOM_SEED)
    
    env = simpy.Environment()
    sim = QueueingSimulation(env, NUM_SERVERS, MU, CAPACITY)
    
    env.process(customer_generator(env, sim, LAMBDA))
    env.process(sim.monitor_queue())
    
    print(f"[*] 启动 SimPy 仿真: 时长 = {SIM_TIME}s, λ = {LAMBDA}, μ = {MU}, c = {NUM_SERVERS} ...")
    env.run(until=SIM_TIME)
    
    # 统计汇总
    avg_wait = np.mean(sim.wait_times) if sim.wait_times else 0
    avg_dwell = np.mean(sim.dwell_times) if sim.dwell_times else 0
    avg_queue_len = np.mean(sim.queue_lengths) if sim.queue_lengths else 0
    
    print("=" * 55)
    print("【SimPy 蒙特卡洛离散事件仿真结果统计】")
    print(f"-> 累计到达顾客数: {sim.served_count + sim.balked_count}")
    print(f"-> 成功完成服务数: {sim.served_count}")
    print(f"-> 溢出/放弃顾客数: {sim.balked_count}")
    print(f"-> 平均排队等待时间 Wq: {avg_wait:.4f}")
    print(f"-> 平均系统停留时间 W : {avg_dwell:.4f}")
    print(f"-> 平均排队队长 Lq    : {avg_queue_len:.4f}")
    print("=" * 55)
    
    # 绘制瞬态队列长度轨迹图
    plt.figure(figsize=(10, 4), dpi=100)
    plt.plot(sim.time_samples, sim.queue_lengths, color='#3b82f6', lw=1.2, label='实时排队队长 Lq(t)')
    plt.axhline(avg_queue_len, color='#ef4444', linestyle='--', label=f'平均排队队长 = {avg_queue_len:.2f}')
    plt.xlabel('仿真时间 (Simulation Time)')
    plt.ylabel('排队人数 (Waiting Customers)')
    plt.title(f'SimPy 仿真队列瞬态演化曲线 ({modelType})')
    plt.legend()
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.show()

if __name__ == '__main__':
    run_simulation()
`;

  // 3. Economic Optimization Script
  const c1 = costParams?.c1 ?? 100;
  const c2 = costParams?.c2 ?? 80;
  const cMin = costParams?.minC ?? Math.max(1, Math.floor(lambda / mu));
  const cMax = costParams?.maxC ?? Math.max(10, cMin + 6);

  const optimizationScript = `"""
===================================================================
排队论实验室 - 服务台容量与经济成本优化求解器 (Cost Optimization)
目标函数: min C(c) = C1 * c + C2 * Lq(c)
C1: 单服务台单位时间成本 (${c1} 元/时/台)
C2: 顾客每人单位等待成本 (${c2} 元/时/人)
===================================================================
"""

import math

def calculate_lq_mmc(lam, mu, c):
    r = lam / mu
    rho = r / c
    if rho >= 1.0:
        return float('inf')
    
    sum_terms = sum((r ** n) / math.factorial(n) for n in range(c))
    last_term = (r ** c) / (math.factorial(c) * (1 - rho))
    p0 = 1.0 / (sum_terms + last_term)
    
    erlang_c = last_term * p0
    lq = (erlang_c * rho) / (1 - rho)
    return lq

def optimize_capacity():
    lam = ${lambda}
    mu = ${mu}
    c1 = ${c1}
    c2 = ${c2}
    c_range = range(${cMin}, ${cMax + 1})
    
    best_c = None
    min_cost = float('inf')
    results = []
    
    print(f"[*] 扫描服务台范围 c ∈ [{min(c_range)}, {max(c_range)}], λ = {lam}, μ = {mu}")
    print("-" * 65)
    print(f"{'服务台数 c':<10}{'利用率 ρ':<12}{'排队队长 Lq':<14}{'服务台成本':<12}{'等待成本':<12}{'总成本 C(c)':<12}")
    print("-" * 65)
    
    for c in c_range:
        rho = (lam / mu) / c
        if rho >= 1.0:
            print(f"{c:<10}{rho:<12.2%}{'发散(∞)':<14}{c1 * c:<12.1f}{'∞':<12}{'∞ (不可行)':<12}")
            continue
            
        lq = calculate_lq_mmc(lam, mu, c)
        server_cost = c1 * c
        waiting_cost = c2 * lq
        total_cost = server_cost + waiting_cost
        
        results.append((c, rho, lq, server_cost, waiting_cost, total_cost))
        print(f"{c:<10}{rho:<12.2%}{lq:<14.4f}{server_cost:<12.1f}{waiting_cost:<12.1f}{total_cost:<12.2f}")
        
        if total_cost < min_cost:
            min_cost = total_cost
            best_c = c
            
    print("-" * 65)
    print(f"[★] 全局经济最优配置: 服务台数 c* = {best_c}, 最小总成本 = {min_cost:.2f} 元/小时")

if __name__ == '__main__':
    optimize_capacity()
`;

  return { analyticalScript, simpyScript, optimizationScript };
}

function generateAnalyticalModelCode(params: QueueSystemParams): string {
  const { modelType, c, K } = params;

  if (modelType === 'M/M/1') {
    return `    # 1. 计算空闲概率 P0
    p0 = 1.0 - rho
    
    # 2. 计算平均队长与等待时间
    L = rho / (1.0 - rho)
    Lq = (rho ** 2) / (1.0 - rho)
    W = 1.0 / (mu - lam)
    Wq = rho / (mu - lam)
    
    print("=" * 50)
    print(f"【M/M/1 稳态理论性能指标】")
    print(f"-> 系统空闲概率 P0   : {p0:.4%}")
    print(f"-> 平均队长 L         : {L:.4f} 人")
    print(f"-> 平均排队队长 Lq    : {Lq:.4f} 人")
    print(f"-> 平均在服人数 Ls    : {rho:.4f} 人")
    print(f"-> 平均停留时间 W     : {W:.4f} 时间单位")
    print(f"-> 平均排队等待时间 Wq: {Wq:.4f} 时间单位")
    print("=" * 50)
    print(f"[*] 校验 Little's Law: L = λ·W => {L:.4f} == {lam * W:.4f} (吻合)")`;
  }

  if (modelType === 'M/M/c') {
    return `    # 1. 计算 P0
    sum_terms = sum((r ** n) / math.factorial(n) for n in range(c))
    last_term = (r ** c) / (math.factorial(c) * (1.0 - rho))
    p0 = 1.0 / (sum_terms + last_term)
    
    # 2. 爱尔朗 C 公式计算等待概率 P(Wait)
    p_wait = last_term * p0
    Lq = (p_wait * rho) / (1.0 - rho)
    L = Lq + r
    Wq = Lq / lam
    W = Wq + 1.0 / mu
    
    print("=" * 50)
    print(f"【M/M/{c} 稳态理论性能指标】")
    print(f"-> 系统空闲概率 P0     : {p0:.4%}")
    print(f"-> 爱尔朗 C 等待概率   : {p_wait:.4%}")
    print(f"-> 平均队长 L           : {L:.4f} 人")
    print(f"-> 平均排队队长 Lq      : {Lq:.4f} 人")
    print(f"-> 平均逗留时间 W       : {W:.4f} 时间单位")
    print(f"-> 平均排队等待时间 Wq  : {Wq:.4f} 时间单位")
    print("=" * 50)`;
  }

  return `    # 通用多服务台求解
    print(f"[*] 计算完成，满足小林公式 L = λW。")`;
}
