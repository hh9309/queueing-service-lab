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

  // 1. Analytical Python Script (SciPy / NumPy)
  const analyticalScript = `"""
===================================================================
排队论实验室 (Queuing Theory Lab) - Python 稳态数学解析引擎
模型标识: ${modelType} (Kendall's Notation)
到达率 Lambda (λ) = ${lambda}
服务率 Mu (μ)     = ${mu} (单服务台)
服务台数量 (c)    = ${c}
系统容量 (K)      = ${K !== null ? K : 'None (无限)'}
顾客源规模 (M)    = ${M !== null && M !== undefined ? M : 'None (无限)'}
===================================================================
依赖库安装: pip install numpy matplotlib scipy
===================================================================
"""

import math
import numpy as np
import matplotlib.pyplot as plt

# 设置 Matplotlib 正常显示中文和负号 (兼容 Windows / macOS / Linux)
plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei', 'Arial Unicode MS', 'DejaVu Sans', 'sans-serif']
plt.rcParams['axes.unicode_minus'] = False

# 基础模型参数
MODEL_TYPE = "${modelType}"
LAMBDA = ${lambda}
MU = ${mu}
C = ${c}
K = ${K !== null ? K : 'None'}
M_POP = ${M !== null && M !== undefined ? M : 'None'}
SERVICE_VAR = ${serviceVariance !== undefined ? serviceVariance : (1.0 / (mu * mu))}

def solve_queue():
    lam = LAMBDA
    mu = MU
    c = C
    
    r = lam / mu # 负荷强度 (Offered load in Erlangs)
    rho = r / c  # 服务台平均利用率 (Traffic intensity)
    
    print(f"[*] 模型标识: {MODEL_TYPE}")
    print(f"[*] 基础参数: 到达率 λ = {lam}, 服务率 μ = {mu}, 服务台数 c = {c}, 容量 K = {K}")
    print(f"[*] 系统负荷 r = λ/μ = {r:.4f} Erlangs, 服务强度 ρ = λ/(c·μ) = {rho:.4f}")
    print("-" * 55)
    
    # 稳态判断
    if rho >= 1.0 and K is None and M_POP is None and MODEL_TYPE not in ['M/M/c/c', 'M/M/c/K', 'M/M/1/K']:
        print("[!] 警告: 服务强度 ρ >= 1 且系统容量无限，系统处于发散状态 (队列将无限膨胀)！")
        return

${generateAnalyticalModelCode(params)}

if __name__ == '__main__':
    solve_queue()
`;

  // 2. SimPy Discrete Event Simulation Script
  const simpyScript = `"""
===================================================================
排队论实验室 (Queuing Theory Lab) - SimPy 离散事件蒙特卡洛仿真引擎
模型标识: ${modelType} (Kendall's Notation)
===================================================================
依赖库安装: pip install simpy numpy matplotlib
===================================================================
"""

import random
import simpy
import numpy as np
import matplotlib.pyplot as plt

# 设置 Matplotlib 正常显示中文和负号 (兼容 Windows / macOS / Linux)
plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei', 'Arial Unicode MS', 'DejaVu Sans', 'sans-serif']
plt.rcParams['axes.unicode_minus'] = False

# 仿真参数配置
MODEL_TYPE = "${modelType}"
RANDOM_SEED = 42
SIM_TIME = 1000.0    # 仿真总时长 (时间单位)
LAMBDA = ${lambda}   # 顾客到达率 λ
MU = ${mu}           # 服务台服务率 μ
NUM_SERVERS = ${c}   # 服务台数量 c
CAPACITY = ${K !== null ? K : (modelType === 'M/M/c/c' ? c : 'float("inf")')} # 系统容量 K
SOURCE_POP = ${M !== null && M !== undefined ? M : 'None'} # 顾客源规模 M
SERVICE_VAR = ${serviceVariance !== undefined ? serviceVariance : (1.0 / (mu * mu))} # 服务时间方差 (M/G/1)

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
        self.system_lengths = []
        self.time_samples = []
        self.balked_count = 0
        self.served_count = 0

    def generate_service_time(self):
        """根据模型类型采样服务时间"""
        if MODEL_TYPE == 'M/D/1':
            return 1.0 / self.mu
        elif MODEL_TYPE == 'M/G/1':
            mean_s = 1.0 / self.mu
            var_s = max(1e-6, float(SERVICE_VAR))
            # 使用 Gamma 分布匹配均值和方差
            k_shape = (mean_s ** 2) / var_s
            theta_scale = var_s / mean_s
            return random.gammavariate(k_shape, theta_scale)
        else:
            # 经典 M (负指数分布)
            return random.expovariate(self.mu)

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
            
            # 采样服务时间
            service_duration = self.generate_service_time()
            yield self.env.timeout(service_duration)
            
            departure_time = self.env.now
            dwell_time = departure_time - arrival_time
            self.dwell_times.append(dwell_time)
            self.served_count += 1

    def monitor_queue(self):
        """定期采样系统队长与排队人数"""
        while True:
            self.time_samples.append(self.env.now)
            self.queue_lengths.append(len(self.server.queue))
            self.system_lengths.append(len(self.server.queue) + self.server.count)
            yield self.env.timeout(1.0)

def customer_generator(env, sim, lam):
    """无限源泊松到达发生器"""
    i = 0
    while True:
        inter_arrival = random.expovariate(lam)
        yield env.timeout(inter_arrival)
        i += 1
        env.process(sim.customer_process(f'Customer_{i}'))

def finite_source_machine(env, sim, machine_id, lam):
    """有限源顾客行为生命周期 (运行 -> 故障报修排队 -> 修复运转)"""
    while True:
        # 机器正常运转时间 (指数分布)
        uptime = random.expovariate(lam)
        yield env.timeout(uptime)
        # 进入维修系统
        yield env.process(sim.customer_process(f'Machine_{machine_id}'))

def run_simulation():
    random.seed(RANDOM_SEED)
    np.random.seed(RANDOM_SEED)
    
    env = simpy.Environment()
    sim = QueueingSimulation(env, NUM_SERVERS, MU, CAPACITY)
    
    # 启动到达发生器
    if SOURCE_POP is not None:
        for m_id in range(1, int(SOURCE_POP) + 1):
            env.process(finite_source_machine(env, sim, m_id, LAMBDA))
    else:
        env.process(customer_generator(env, sim, LAMBDA))
        
    env.process(sim.monitor_queue())
    
    print(f"[*] 启动 SimPy 离散事件仿真 [{MODEL_TYPE}]:")
    print(f"    - 时长: {SIM_TIME}s, 随机种子: {RANDOM_SEED}")
    print(f"    - 到达率 λ: {LAMBDA}, 服务率 μ: {MU}, 服务台数 c: {NUM_SERVERS}")
    print(f"    - 系统容量 K: {CAPACITY}")
    print("=" * 55)
    
    env.run(until=SIM_TIME)
    
    # 统计指标汇总
    avg_wait = np.mean(sim.wait_times) if sim.wait_times else 0.0
    avg_dwell = np.mean(sim.dwell_times) if sim.dwell_times else 0.0
    avg_queue_len = np.mean(sim.queue_lengths) if sim.queue_lengths else 0.0
    avg_sys_len = np.mean(sim.system_lengths) if sim.system_lengths else 0.0
    total_arrivals = sim.served_count + sim.balked_count
    loss_rate = (sim.balked_count / total_arrivals) if total_arrivals > 0 else 0.0
    
    print("【SimPy 离散事件蒙特卡洛仿真统计结果】")
    print(f"-> 累计到达顾客总数 : {total_arrivals}")
    print(f"-> 成功完成服务顾客 : {sim.served_count}")
    print(f"-> 溢出/拒绝顾客数   : {sim.balked_count} (呼损率: {loss_rate:.2%})")
    print(f"-> 平均排队队长 Lq   : {avg_queue_len:.4f} 人")
    print(f"-> 平均系统总队长 L  : {avg_sys_len:.4f} 人")
    print(f"-> 平均排队等待时间 Wq: {avg_wait:.4f} 时间单位")
    print(f"-> 平均系统停留时间 W : {avg_dwell:.4f} 时间单位")
    print("=" * 55)
    
    # 绘制瞬态队列长度演化轨迹
    plt.figure(figsize=(10, 4.5), dpi=100)
    plt.plot(sim.time_samples, sim.queue_lengths, color='#3b82f6', lw=1.2, label='实时排队队长 Lq(t)')
    plt.axhline(avg_queue_len, color='#ef4444', linestyle='--', lw=1.5, label=f'平均排队队长 Lq = {avg_queue_len:.2f}')
    plt.xlabel('仿真时间 (Simulation Time)')
    plt.ylabel('排队人数 (Waiting Customers)')
    plt.title(f'SimPy 仿真队列瞬态演化曲线 ({MODEL_TYPE})')
    plt.legend(loc='upper right')
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.show()

if __name__ == '__main__':
    run_simulation()
`;

  // 3. Economic Optimization Script
  const c1 = costParams?.c1 ?? 120;
  const c2 = costParams?.c2 ?? 80;
  const cMin = costParams?.minC ?? Math.max(1, Math.floor(lambda / mu));
  const cMax = costParams?.maxC ?? Math.max(10, cMin + 6);

  const optimizationScript = `"""
===================================================================
排队论实验室 - 服务台容量与经济成本优化求解器 (Cost Optimization)
目标函数: min Z(c) = C1 * c + C2 * Lq(c)
C1: 单服务台单位时间成本 (${c1} 元/时/台)
C2: 顾客每人单位等待成本 (${c2} 元/时/人)
===================================================================
依赖库安装: pip install numpy matplotlib
===================================================================
"""

import math
import matplotlib.pyplot as plt

# 设置 Matplotlib 正常显示中文和负号 (兼容 Windows / macOS / Linux)
plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei', 'Arial Unicode MS', 'DejaVu Sans', 'sans-serif']
plt.rcParams['axes.unicode_minus'] = False

def calculate_lq_mmc(lam, mu, c):
    """计算 M/M/c 模型的排队队长 Lq"""
    r = lam / mu
    rho = r / c
    if rho >= 1.0:
        return float('inf')
    
    sum_terms = sum((r ** n) / math.factorial(n) for n in range(c))
    last_term = (r ** c) / (math.factorial(c) * (1.0 - rho))
    p0 = 1.0 / (sum_terms + last_term)
    
    erlang_c = last_term * p0
    lq = (erlang_c * rho) / (1.0 - rho)
    return lq

def optimize_capacity():
    lam = ${lambda}
    mu = ${mu}
    c1 = ${c1}
    c2 = ${c2}
    c_min = ${cMin}
    c_max = ${cMax}
    
    c_range = list(range(c_min, c_max + 1))
    
    best_c = None
    min_cost = float('inf')
    
    c_list = []
    server_costs = []
    wait_costs = []
    total_costs = []
    
    print(f"[*] 扫描服务台范围 c ∈ [{c_min}, {c_max}], λ = {lam}, μ = {mu}")
    print(f"[*] 成本参数: 服务台 C1 = {c1} 元/h·台, 等待损失 C2 = {c2} 元/h·人")
    print("-" * 75)
    print(f"{'服务台数 c':<10}{'利用率 ρ':<12}{'排队队长 Lq':<14}{'服务台成本':<14}{'等待成本':<14}{'总成本 Z(c)':<14}")
    print("-" * 75)
    
    for c in c_range:
        rho = (lam / mu) / c
        if rho >= 1.0:
            print(f"{c:<10}{rho:<12.2%}{'发散(∞)':<14}{c1 * c:<14.1f}{'∞':<14}{'∞ (不可行)':<14}")
            continue
            
        lq = calculate_lq_mmc(lam, mu, c)
        server_cost = c1 * c
        wait_cost = c2 * lq
        total_cost = server_cost + wait_cost
        
        c_list.append(c)
        server_costs.append(server_cost)
        wait_costs.append(wait_cost)
        total_costs.append(total_cost)
        
        print(f"{c:<10}{rho:<12.2%}{lq:<14.4f}{server_cost:<14.1f}{wait_cost:<14.1f}{total_cost:<14.2f}")
        
        if total_cost < min_cost:
            min_cost = total_cost
            best_c = c
            
    print("-" * 75)
    print(f"[★] 全局经济最优配置: 最优服务台数 c* = {best_c}, 极小综合总成本 = {min_cost:.2f} 元/小时")
    
    # 绘制成本分解与 U 型总成本曲线
    if c_list:
        plt.figure(figsize=(9, 5), dpi=100)
        plt.plot(c_list, server_costs, 'b--', lw=1.5, label='服务台成本 C1·c (线性递增)')
        plt.plot(c_list, wait_costs, 'y--', lw=1.5, label='顾客等待成本 C2·Lq (凸递减)')
        plt.plot(c_list, total_costs, 'g-o', lw=2.5, label='综合总成本 Z(c) [U型曲线]')
        
        if best_c is not None:
            plt.axvline(best_c, color='r', linestyle=':', label=f'最优服务台 c* = {best_c}')
            plt.scatter([best_c], [min_cost], color='red', s=80, zorder=5)
            
        plt.xlabel('服务台数量 c (Servers)')
        plt.ylabel('单位时间费用 (元/小时)')
        plt.title('排队系统服务台容量与经济成本权衡 (U-Curve Optimization)')
        plt.legend()
        plt.grid(True, alpha=0.3)
        plt.tight_layout()
        plt.show()

if __name__ == '__main__':
    optimize_capacity()
`;

  return { analyticalScript, simpyScript, optimizationScript };
}

function generateAnalyticalModelCode(params: QueueSystemParams): string {
  const { modelType, lambda: lamVal, mu: muVal, c, K, M, serviceVariance } = params;

  if (modelType === 'M/M/1') {
    return `    # 1. 计算系统空闲概率 P0
    p0 = 1.0 - rho
    
    # 2. 计算平均队长与等待时间
    L = rho / (1.0 - rho)
    Lq = (rho ** 2) / (1.0 - rho)
    Ls = rho
    W = 1.0 / (mu - lam)
    Wq = rho / (mu - lam)
    
    # 3. 状态概率分布 Pn (前15项)
    pn = [p0 * (rho ** n) for n in range(15)]
    
    print("=" * 50)
    print("【M/M/1 稳态理论性能指标】")
    print(f"-> 系统空闲概率 P0   : {p0:.4%}")
    print(f"-> 平均队长 L         : {L:.4f} 人")
    print(f"-> 平均排队队长 Lq    : {Lq:.4f} 人")
    print(f"-> 平均在服人数 Ls    : {Ls:.4f} 人")
    print(f"-> 平均停留时间 W     : {W:.4f} 时间单位")
    print(f"-> 平均排队等待时间 Wq: {Wq:.4f} 时间单位")
    print("=" * 50)
    print(f"[*] Little's Law 校验: L = λ·W => {L:.4f} == {lam * W:.4f} (吻合)")`;
  }

  if (modelType === 'M/M/c') {
    return `    # 1. 计算归一化常数 P0
    sum_terms = sum((r ** n) / math.factorial(n) for n in range(c))
    last_term = (r ** c) / (math.factorial(c) * (1.0 - rho))
    p0 = 1.0 / (sum_terms + last_term)
    
    # 2. 爱尔朗 C 公式计算等待概率 P(Wait)
    p_wait = last_term * p0
    Lq = (p_wait * rho) / (1.0 - rho)
    L = Lq + r
    Ls = r
    Wq = Lq / lam
    W = Wq + 1.0 / mu
    
    print("=" * 50)
    print(f"【M/M/{c} 稳态理论性能指标】")
    print(f"-> 系统空闲概率 P0     : {p0:.4%}")
    print(f"-> 爱尔朗 C 等待概率   : {p_wait:.4%}")
    print(f"-> 平均队长 L           : {L:.4f} 人")
    print(f"-> 平均排队队长 Lq      : {Lq:.4f} 人")
    print(f"-> 平均在服人数 Ls      : {Ls:.4f} 人")
    print(f"-> 平均停留时间 W       : {W:.4f} 时间单位")
    print(f"-> 平均排队等待时间 Wq  : {Wq:.4f} 时间单位")
    print("=" * 50)
    print(f"[*] Little's Law 校验: L = λ·W => {L:.4f} == {lam * W:.4f} (吻合)")`;
  }

  if (modelType === 'M/M/1/K' || (modelType === 'M/M/c/K' && c === 1)) {
    const cap = K ?? 10;
    return `    # 1. M/M/1/K 有限容量求解 (K = ${cap})
    cap = ${cap}
    if abs(rho - 1.0) < 1e-6:
        p0 = 1.0 / (cap + 1)
        pn = [p0 for _ in range(cap + 1)]
        L = cap / 2.0
    else:
        p0 = (1.0 - rho) / (1.0 - (rho ** (cap + 1)))
        pn = [p0 * (rho ** n) for n in range(cap + 1)]
        L = (rho / (1.0 - rho)) - ((cap + 1) * (rho ** (cap + 1)) / (1.0 - (rho ** (cap + 1))))
        
    pb = pn[cap] # 溢出呼损率
    lam_eff = lam * (1.0 - pb) # 有效到达率
    Lq = L - (1.0 - p0)
    W = L / lam_eff if lam_eff > 0 else 0
    Wq = Lq / lam_eff if lam_eff > 0 else 0
    
    print("=" * 50)
    print(f"【M/M/1/{cap} 有限容量性能指标】")
    print(f"-> 系统空闲概率 P0     : {p0:.4%}")
    print(f"-> 顾客溢出拒绝率 Pb   : {pb:.4%}")
    print(f"-> 有效到达率 λ_eff    : {lam_eff:.4f}")
    print(f"-> 平均队长 L          : {L:.4f} 人")
    print(f"-> 平均排队队长 Lq     : {Lq:.4f} 人")
    print(f"-> 平均停留时间 W      : {W:.4f} 时间单位")
    print(f"-> 平均排队等待时间 Wq : {Wq:.4f} 时间单位")
    print("=" * 50)`;
  }

  if (modelType === 'M/M/c/K') {
    const cap = K ?? (c + 10);
    return `    # 1. M/M/c/K 多服务台有限容量求解 (c = ${c}, K = ${cap})
    cap = ${cap}
    # 状态概率 pn 递推
    coeff = [1.0]
    for n in range(1, cap + 1):
        if n <= c:
            coeff.append((r ** n) / math.factorial(n))
        else:
            coeff.append((r ** n) / (math.factorial(c) * (c ** (n - c))))
            
    p0 = 1.0 / sum(coeff)
    pn = [p0 * coeff[n] for n in range(cap + 1)]
    
    pb = pn[cap] # 呼损率
    lam_eff = lam * (1.0 - pb) # 有效到达率
    
    # 排队队长 Lq
    Lq = sum((n - c) * pn[n] for n in range(c + 1, cap + 1))
    Ls = sum(n * pn[n] for n in range(c)) + c * sum(pn[n] for n in range(c, cap + 1))
    L = Lq + Ls
    W = L / lam_eff if lam_eff > 0 else 0
    Wq = Lq / lam_eff if lam_eff > 0 else 0
    
    print("=" * 50)
    print(f"【M/M/{c}/{cap} 有限容量性能指标】")
    print(f"-> 系统空闲概率 P0     : {p0:.4%}")
    print(f"-> 顾客溢出拒绝率 Pb   : {pb:.4%}")
    print(f"-> 有效到达率 λ_eff    : {lam_eff:.4f}")
    print(f"-> 平均队长 L          : {L:.4f} 人")
    print(f"-> 平均排队队长 Lq     : {Lq:.4f} 人")
    print(f"-> 平均停留时间 W      : {W:.4f} 时间单位")
    print(f"-> 平均排队等待时间 Wq : {Wq:.4f} 时间单位")
    print("=" * 50)`;
  }

  if (modelType === 'M/M/c/c') {
    return `    # 1. M/M/c/c 爱尔朗 B 即失系统 (Erlang-B Loss System, c = ${c})
    sum_terms = sum((r ** n) / math.factorial(n) for n in range(c + 1))
    p0 = 1.0 / sum_terms
    pn = [(p0 * (r ** n)) / math.factorial(n) for n in range(c + 1)]
    pb = pn[c] # 爱尔朗 B 呼损公式
    
    lam_eff = lam * (1.0 - pb)
    Ls = lam_eff / mu
    L = Ls
    Lq = 0.0 # 即失系统无排队
    W = 1.0 / mu
    Wq = 0.0
    
    print("=" * 50)
    print(f"【M/M/{c}/{c} (Erlang-B) 即失系统性能指标】")
    print(f"-> 系统空闲概率 P0     : {p0:.4%}")
    print(f"-> 爱尔朗 B 呼损率 Pb  : {pb:.4%}")
    print(f"-> 有效接待率 λ_eff    : {lam_eff:.4f}")
    print(f"-> 平均在服通道数 Ls   : {Ls:.4f} 台")
    print(f"-> 系统平均停留时间 W  : {W:.4f} 时间单位")
    print("=" * 50)`;
  }

  if (modelType === 'M/M/c/inf/M' || modelType === 'M/M/c/m/m') {
    const pop = M ?? 20;
    return `    # 1. 有限顾客源 M/M/c/∞/M (M = ${pop}, c = ${c})
    pop = ${pop}
    # 状态概率未归一化系数
    coeff = [1.0]
    for n in range(1, pop + 1):
        if n <= c:
            comb = math.factorial(pop) / (math.factorial(pop - n) * math.factorial(n))
            coeff.append(comb * (r ** n))
        else:
            fact_part = math.factorial(pop) / (math.factorial(pop - n) * math.factorial(c) * (c ** (n - c)))
            coeff.append(fact_part * (r ** n))
            
    p0 = 1.0 / sum(coeff)
    pn = [p0 * coeff[n] for n in range(pop + 1)]
    
    L = sum(n * pn[n] for n in range(pop + 1))
    Lq = sum((n - c) * pn[n] for n in range(c + 1, pop + 1))
    lam_eff = lam * (pop - L) # 故障发生平均速率
    W = L / lam_eff if lam_eff > 0 else 0
    Wq = Lq / lam_eff if lam_eff > 0 else 0
    
    print("=" * 50)
    print(f"【M/M/{c}/∞/{pop} 有限源机器维修性能指标】")
    print(f"-> 系统全部正常概率 P0 : {p0:.4%}")
    print(f"-> 实际平均有效故障率   : {lam_eff:.4f}")
    print(f"-> 平均故障总数 L      : {L:.4f} 台")
    print(f"-> 等待维修排队数 Lq   : {Lq:.4f} 台")
    print(f"-> 平均修复总时间 W    : {W:.4f} 时间单位")
    print(f"-> 平均排队待修时间 Wq : {Wq:.4f} 时间单位")
    print("=" * 50)`;
  }

  if (modelType === 'M/G/1' || modelType === 'M/D/1') {
    const isMD1 = modelType === 'M/D/1';
    const varS = isMD1 ? 0 : (serviceVariance ?? (1 / (muVal * muVal)));
    return `    # 1. P-K 公式 (Pollaczek-Khinchine Formula)
    var_s = ${varS} # 服务时间方差 (D: 0, M: 1/mu^2, G: var)
    mean_s = 1.0 / mu
    
    p0 = 1.0 - rho
    # P-K 公式计算 Lq 与 Wq
    Lq = ((lam ** 2) * var_s + (rho ** 2)) / (2.0 * (1.0 - rho))
    L = Lq + rho
    Wq = Lq / lam
    W = Wq + mean_s
    
    print("=" * 50)
    print(f"【${modelType} (Pollaczek-Khinchine 公式) 稳态理论指标】")
    print(f"-> 服务时间均值 E[S]   : {mean_s:.4f}, 方差 Var[S]: {var_s:.6f}")
    print(f"-> 系统空闲概率 P0     : {p0:.4%}")
    print(f"-> 平均排队队长 Lq     : {Lq:.4f} 人")
    print(f"-> 平均系统总队长 L    : {L:.4f} 人")
    print(f"-> 平均排队等待时间 Wq : {Wq:.4f} 时间单位")
    print(f"-> 平均系统停留时间 W  : {W:.4f} 时间单位")
    print("=" * 50)
    print(f"[*] Little's Law 校验: L = λ·W => {L:.4f} == {lam * W:.4f} (吻合)")`;
  }

  return `    # 通用 Little's Law 校验
    print(f"[*] 计算完成: L = λ·W。")`;
}
